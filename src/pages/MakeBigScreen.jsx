// MakeBigScreen.jsx: pick an FM-1 firmware from The Firmware Hub, "Get the Big Screen build" (made ahead of time), download it, and see what it
// will look like in FM-1 Big Screen (Smooth and the looks: src/lab/bigscreen.js, the app's own code ported).
// The builds are made ahead of time from each author's source (github.com/pfkellogg/fm1-big-screen-builds); the
// button checks the author's original at the Hub, then fetches and checks the Big Screen build.
import { NewestVersions } from "../components/AppVersion.jsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RatingLine } from "./Ratings.jsx";
import Video from "../components/Video.jsx";
import { LOOKS, SIDE, SCALE, fromImageData, paint, smooth, draw } from "../lab/bigscreen.js";

const BUILDS_REPO = "https://github.com/pfkellogg/fm1-big-screen-builds";
// The download counter (a Cloudflare Worker of aikellogg.com's own): one count per Big Screen download.
const COUNTER = "https://dl.aikellogg.com";
function countDownload(id, done) {
  fetch(`${COUNTER}/hit/${encodeURIComponent(id)}`, { method: "POST", keepalive: true })
    .then((r) => r.json()).then((j) => j && typeof j.n === "number" && done && done(id, j.n)).catch(() => {});
}
const APP = "https://github.com/pfkellogg/fm1-big-screen/releases/latest";
const ANDROID = "https://github.com/pfkellogg/fm1-big-screen-android/releases/latest";
const FM1LIVE = "https://apps.apple.com/app/fm-1-live/id6836087409";
const MFLASHER = "https://github.com/jvitkauskas/m-flasher/releases/latest";
const HUB = "https://thefirmwarehub.com";

async function sha256(buf) {
  const h = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function Preview({ fw }) {
  const small = useRef(null), big = useRef(null);
  const [look, setLook] = useState("color");
  const [smoothOn, setSmoothOn] = useState(true);
  const [px, setPx] = useState(null);
  useEffect(() => {
    setPx(null);
    if (!fw.preview) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = SIDE;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      setPx(fromImageData(ctx.getImageData(0, 0, SIDE, SIDE)));
    };
    img.src = fw.preview;
  }, [fw]);
  useEffect(() => {
    if (!px) return;
    const p = paint(px, look);
    draw(small.current, p, SIDE);
    if (smoothOn) draw(big.current, smooth(p), SIDE * SCALE);
    else draw(big.current, p, SIDE);
  }, [px, look, smoothOn]);
  if (!fw.preview)
    return (
      <div className="bs-nopreview">
        {fw.card && <img src={fw.card} alt={`${fw.name}'s card on The Firmware Hub (by ${fw.author})`} />}
        <p className="status">
          No screen picture of {fw.name} yet (it has no emulator we can run). Above: its card on The Firmware Hub, by{" "}
          {fw.author}. In FM-1 Big Screen its real screen shows big, with Smooth and the look you choose.
        </p>
      </div>
    );
  return (
    <div className="bs-preview">
      <p className="lead">
        This is what <b>{fw.name}</b> will look like in FM-1 Big Screen: its real start screen, from its own emulator.
        On the left, the FM-1's true size; on the right, big, with <b>Smooth</b> (the jaggies taken off, crisp edges)
        and the look you choose.
      </p>
      <div className="row">
        <button className={smoothOn ? "" : "ghost"} onClick={() => setSmoothOn(!smoothOn)} aria-pressed={smoothOn}>
          Smooth: {smoothOn ? "on" : "off"}
        </button>
        <select value={look} onChange={(e) => setLook(e.target.value)} aria-label="Look">
          {LOOKS.map(([k, n]) => (
            <option key={k} value={k}>{n}</option>
          ))}
        </select>
      </div>
      <div className="bs-screens">
        <figure>
          <canvas ref={small} className="bs-small" width={SIDE} height={SIDE} />
          <figcaption>The FM-1 (1.54 inches)</figcaption>
        </figure>
        <figure className="bs-bigfig">
          <canvas ref={big} className={"bs-big" + (smoothOn ? "" : " pixel")} />
          <figcaption>FM-1 Big Screen{smoothOn ? ", Smooth on" : ", Smooth off (exactly as the FM-1 sends it)"}</figcaption>
        </figure>
      </div>
    </div>
  );
}

// No room as it is: "Squeeze it" says what's switched off to make room, then it's made like any other.
function Squeeze({ fw, onDownload }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [fw]);
  if (!open)
    return (
      <div>
        <p><b>{fw.name} has no room for Big Screen as it is:</b> its memory is full.</p>
        <button onClick={() => setOpen(true)}>Squeeze it</button>
      </div>
    );
  return (
    <div>
      {fw.squeezed.every((w) => w.startsWith("nothing")) ? (
        <p>Nothing is switched off: to fit, the Big Screen part keeps its buffer in {fw.name}'s spare memory.</p>
      ) : (
        <>
          <p>To make room, this Big Screen version of {fw.name} has these switched off:</p>
          <ul>{fw.squeezed.filter((w) => !w.startsWith("nothing")).map((w) => <li key={w}>{w}</li>)}</ul>
        </>
      )}
      <p className="status">Everything else is {fw.author}'s {fw.name} as released. The original is always on The Firmware Hub.</p>
      <Maker fw={fw} onDownload={onDownload} />
    </div>
  );
}

function Maker({ fw, onDownload }) {
  const [steps, setSteps] = useState([]);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setSteps([]);
    setFile(null);
  }, [fw]);
  const say = (s) => setSteps((a) => [...a, s]);
  async function make() {
    setBusy(true);
    setSteps([]);
    setFile(null);
    try {
      if (fw.hub_pkg && fw.hub_sha256) {
        say(`Getting ${fw.name} ${fw.version}, the author's original, from The Firmware Hub…`);
        const o = await fetch(fw.hub_pkg).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)));
        const ok = (await sha256(o)) === fw.hub_sha256;
        say(ok ? `✓ The original checks out (${(o.byteLength / 1024).toFixed(0)} KB, the Hub's checksum).`
               : "⚠ The Hub's file has changed since the Big Screen build was made: a newer version may be out.");
      }
      say(`Getting the Big Screen build, made ahead of time from ${fw.author}'s source, version ${fw.built_version} (${fw.via || "our Big Screen code"}, Big Knobs and Key Lights)…`);
      const b = await fetch(fw.fwsc).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)));
      if ((await sha256(b)) !== fw.sha256) throw new Error("the Big Screen file didn't check out: try again");
      say(`✓ Ready: ${fw.name} ${fw.built_version} + Big Screen (${(b.byteLength / 1024).toFixed(0)} KB, checked).`);
      setFile(URL.createObjectURL(new Blob([b], { type: "application/octet-stream" })));
    } catch (e) {
      say(`✗ ${e && e.message ? e.message : "couldn't download (" + e + ")"}`);
    }
    setBusy(false);
  }
  const name = `${fw.id}-${fw.built_version}-bigscreen${fw.state === "squeeze" ? "-squeezed" : ""}.fwsc`;
  return (
    <div>
      <div className="row">
        <button onClick={make} disabled={busy}>{busy ? "Getting it…" : "Get the Big Screen build"}</button>
        {file && (
          <a className="btn" href={file} download={name} onClick={() => countDownload(fw.id, onDownload)}>⬇ Download {name}</a>
        )}
        {file && fw.res && (
          <a className="btn" href={fw.res}>⬇ Its resources file (-res.bin)</a>
        )}
      </div>
      {file && fw.res && (
        <p className="status">
          {fw.name} keeps its sounds in a resources file too: install the <code>.fwsc</code>, then send the{" "}
          <code>-res.bin</code> with {fw.author}'s own <code>tools/fm1_resources.py</code> (from its repository).
        </p>
      )}
      {steps.length > 0 && (
        <ol className="bs-steps">
          {steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      )}
    </div>
  );
}

export default function MakeBigScreen() {
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [parent, setParent] = useState("all");
  const [sort, setSort] = useState("downloads");
  const [readyOnly, setReadyOnly] = useState(false);
  // A firmware's own link: aikellogg.com/#/make-big-screen?fw=<id> opens the page with it chosen (choosing one puts
  // its id in the address, ready to copy)
  const [params, setParams] = useSearchParams();
  const [sel, setSel] = useState(() => params.get("fw"));
  const chosen = useRef(null);
  const [copied, setCopied] = useState(false);
  const choose = (id) => { setSel(id); setCopied(false); setParams({ fw: id }, { replace: true }); };
  // Big Screen downloads, counted on this site (from 2026-11-25): {total, counts: {id: n}}
  const [dl, setDl] = useState({ total: 0, counts: {} });
  const dlOf = (id) => dl.counts[id] || 0;
  const counted = (id, n) => setDl((d) => ({ total: d.total + Math.max(0, n - (d.counts[id] || 0)), counts: { ...d.counts, [id]: n } }));
  useEffect(() => {
    fetch(`${COUNTER}/counts`, { cache: "no-store" }).then((r) => r.json()).then((j) => j && j.counts && setDl(j)).catch(() => {});
  }, []);
  useEffect(() => {
    fetch("bigscreen/builds.json", { cache: "no-cache" }).then((r) => r.json()).then(setData).catch(() => setData(false));
  }, []);
  const ready = (f) => f.state === "built" || f.state === "squeeze";
  // the types and parents there are, most common first, each with how many
  const tally = (key) => {
    const m = new Map();
    for (const f of (data && data.firmwares) || []) for (const v of [].concat(f[key] || [])) m.set(v, (m.get(v) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const kinds = useMemo(() => tally("kinds"), [data]);
  const parents = useMemo(() => tally("parent"), [data]);
  const list = useMemo(() => {
    if (!data) return [];
    const t = q.trim().toLowerCase();
    const out = data.firmwares.filter((f) =>
      (!t || `${f.name} ${f.author} ${(f.kinds || []).join(" ")} ${f.parent}`.toLowerCase().includes(t)) &&
      (kind === "all" || (f.kinds || []).includes(kind)) &&
      (parent === "all" || f.parent === parent) &&
      (!readyOnly || ready(f)));
    const by = {
      bigscreen: (a, b) => dlOf(b.id) - dlOf(a.id) || (b.installs || 0) - (a.installs || 0),
      downloads: (a, b) => (b.installs || 0) - (a.installs || 0),
      name: (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
      newest: (a, b) => String(b.date || "").localeCompare(String(a.date || "")),
    }[sort];
    return [...out].sort(by);
  }, [data, q, kind, parent, sort, readyOnly, dl]);
  const fw = data && sel ? data.firmwares.find((f) => f.id === sel) : null;
  // opened from a firmware's link: show it (once the list is in)
  const linked = useRef(params.get("fw"));
  useEffect(() => {
    if (fw && linked.current === fw.id && chosen.current) {
      linked.current = null;
      setTimeout(() => chosen.current && chosen.current.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    }
  }, [fw]);
  const link = fw ? `https://aikellogg.com/#/make-big-screen?fw=${encodeURIComponent(fw.id)}` : "";

  return (
    <div className="detail bs">
      <div className="bs-disclaimer" role="note" aria-label="Disclaimer">
        <p className="bs-disclaimer-title">⚠ Use at your own risk</p>
        <p>
          These are <b>unofficial builds</b>, made by us from each author's published source. Most have been tested on
          only a few FM-1s, or none. They are <b>not made, checked or supported</b> by the firmware authors, by The
          Firmware Hub, or by M-VAVE: please don't ask them for help with these builds.
        </p>
        <p>
          <b>Back up your FM-1 with <a href={MFLASHER}>M-Flasher</a> before you install anything</b>, so you can always
          put it back exactly as it was. They come <b>with no warranty</b>: if something goes wrong, restore your backup,
          or install the author's original from <a href={HUB}>The Firmware Hub</a>.
        </p>
      </div>
      <p className="kicker">M-VAVE FM-1 · free · unofficial builds</p>
      <h1>Big Screen Firmwares</h1>
      <p className="lead">
        Download Big Screen builds of FM-1 firmwares from <a href={HUB}>The Firmware Hub</a>, made ahead of time
        from each author's source (you don't build anything): the firmware's screen shown big on your computer, tablet or TV in the free <a href={APP}>FM-1 Big Screen</a> app. It also gets{" "}
        <b>Big Knobs</b> (the FM-1's eight knobs, big, turned from the app) and <b>Key Lights</b> (the FM-1's lit
        keys and buttons, big, where your fingers don't hide them).
      </p>
      <NewestVersions />
      <p className="note">
        <b>New: the Juno Chorus</b> (Dec 24, 2026). In <a href={APP}>FM-1 Big Screen 1.4.4</a> (Mac, Windows, Linux) and{" "}
        <a href={ANDROID}>1.7.6</a> (Android tablet, Fire Stick, onn TV stick), the famous stereo chorus of the Roland Juno-60
        on the FM-1's own sound, with any firmware: buttons I, II and I+II, as on the Juno-60. Free. Video:{" "}
        <a href="https://youtu.be/0T5dvIeBDwM">The Juno Chorus for Your FM-1</a>.
      </p>
      <p className="note">
        <b>New: a Sampler, a truer Leslie</b> (Dec 20, 2026). In{" "}
        <a href={APP}>FM-1 Big Screen 1.3.69</a> (Mac, Windows, Linux), the <b>Sampler</b> button opens 16 pads beside
        the FM-1's screen, which stays big: a built-in kit, 16 steps and 4 patterns, loops in time with the tempo, a mixer
        with echo and room. Record the FM-1 into a pad, or let <b>Auto-sample</b> play it note by note so a pad plays the
        FM-1's sound up and down your keyboard. The <b>Leslie</b> now sounds like a real spinning cabinet, and the
        on-screen keys follow the FM-1's track. Video: <a href="https://youtu.be/qZkq1Sz6Jxg">A Sampler Inside FM-1 Big Screen</a>.
      </p>
      <p className="note">
        <b>New: Shimmer, the cinematic sound out of the box</b> (Dec 18, 2026). In{" "}
        <a href={APP}>FM-1 Big Screen 1.3.66</a> (Mac, Windows, Linux), the <b>Shimmer</b> button puts the FM-1's sound
        in a big, glowing space with any firmware and nothing to buy: a reverb whose tail climbs an octave, and echoes
        that bounce left and right. It's the "Blade Runner" sound players make in a music program with two paid plug-ins.
        Thanks to Noob Tones, whose Blade Runner video on the FM-1 inspired it. Its sliders stay until you click Buttons (1.3.66).
      </p>
      <p className="note">
        <b>New: the Keystation's own buttons work the FM-1</b> (Dec 18, 2026). In{" "}
        <a href={APP}>FM-1 Big Screen 1.3.64</a> (Mac, Windows, Linux), a Keystation 49 MK3's buttons do something on
        the FM-1, not only light up on screen: Play, Stop and Rec; Up and Down turn SELECT; Left and Right pick the sound
        before or after; the middle button presses SEL. The app also finds the FM-1 every time it opens (1.3.63, and
        iPad and iPhone 1.1.1). And the new way the screen goes out is on video:{" "}
        <a href="https://youtu.be/wbFrQYOAYTk">FM-1 Big Screen - The New Way</a>.
      </p>
      <p className="note">
        <b>New: each keyboard plays its own sound</b> (Dec 18, 2026). In{" "}
        <a href={APP}>FM-1 Big Screen 1.3.62</a> (Mac, Windows, Linux) and <a href={ANDROID}>Android 1.6.40</a>, each
        keyboard picks the FM-1 track it plays (1, 2, 3 or drums) or the app's own sound, like the sitar. Your music
        program can play the FM-1 track by track, and <b>FM-1 Knobs is now free</b> with Big Screen (it was $15).{" "}
        <a href="https://youtu.be/xZdgauVCSk4">Watch it</a>.
      </p>
      <p className="note">
        <b>New: your keyboard's own controls beside the FM-1's screen</b> (Dec 16, 2026). In{" "}
        <a href={APP}>FM-1 Big Screen 1.3.59</a> (Mac, Windows, Linux) and <a href={ANDROID}>Android 1.6.37</a>, plug in
        an <b>Arturia MiniLab 3</b> and it's found by itself: its knobs and sliders show on the left and, in big letters
        on the right, what you touched and its value. An <b>M-Audio Keystation</b> shows its volume, pitch and mod, with
        Stop, Play and Rec for the FM-1. You can drag or touch them too, and the FM-1's screen stays the same size.{" "}
        <a href="https://youtu.be/t82dDfEfYfU">Watch the video</a>. On Android, <b>Smooth</b> now keeps up while you
        turn a knob (1.6.36) and on busy, moving screens like DARK-1's (1.6.37): if you had turned it off, try it on again.
      </p>
      <p className="note">
        <b>New: the app in 5 more languages</b> (Dec 15, 2026). <a href={APP}>FM-1 Big Screen 1.3.57</a> (Mac, Windows,
        Linux) and <a href={ANDROID}>Android 1.6.33</a> speak Spanish, Portuguese, French, German and Italian, as well as
        English. They follow your computer's or tablet's language by themselves. To choose one: on a computer, the{" "}
        <b>Look</b> menu &gt; <b>Language</b>; on Android, press and hold the look button (Color), then <b>Language</b>.
        Screen reader labels are translated too; the spoken voice stays English for now. Corrections from native
        speakers are welcome.
      </p>
      <p className="note">
        <b>New: Volume Clamping, kids can't blast it</b> (SLOOP 2.8.5 Big Screen build, Dec 14, 2026). Set a top limit
        and the FM-1 is never louder than that, whoever turns MASTER; it stays on the FM-1 after a power-off. Set it in{" "}
        <a href={APP}>FM-1 Big Screen 1.3.55</a> (Mac, Windows, Linux) or <a href={ANDROID}>Android 1.6.30</a> with the{" "}
        <b>Volume clamping</b> menu (OFF, 10% to 95%), or on the FM-1: hold <b>ENV + LFO</b> for a second and turn{" "}
        <b>MASTER</b>. While it's on, PLAY glows dim red and the app shows a red light. SLOOP is isod89's; Volume
        Clamping is our addition.{" "}
        Video: <a href="https://youtu.be/Mkve1UoV2so">Volume Clamping: Kids Can't Blast It</a>.
      </p>
      <p className="note">
        <b>New: FAST screen for PERF-1</b> (PERF-1 1.1.0 Big Screen build, Dec 14, 2026). The whole screen now arrives
        in 0.6 s instead of 2 s, even while PERF-1 is playing, so the big screen keeps up with the FM-1. PERF-1 is
        deamonSLINKY's (GPL-3.0); Big Screen and the FAST fix are our addition. Source:{" "}
        <a href="https://pfkellogg.github.io/fm1-big-screen-builds/fw/perf1-1.1.0-bigscreen.patch">the complete
        changes to PERF-1 1.1.0</a>.
      </p>
      <p className="note">
        <b>New: FAST screen for DARK-1</b> (DARK-1 1.0.7 Big Screen build, Dec 14, 2026). The whole screen now arrives
        in 0.34 s instead of 0.72 s, even while DARK-1 is playing, so the big screen keeps up with the FM-1. DARK-1 is
        Polystellarflow's (GPL-3.0); Big Screen and the FAST fix are our addition. Source:{" "}
        <a href="https://pfkellogg.github.io/fm1-big-screen-builds/fw/dark1-1.0.7-bigscreen.patch">the complete
        changes to DARK-1 1.0.7</a>.
      </p>
      <p className="note">
        <b>New: Macros, one click instead of many presses.</b> In <a href={APP}>FM-1 Big Screen 1.3.54</a> (Mac,
        Windows, Linux), click <b>Macros</b> or press <b>K</b>: a window beside the big screen with 72 one-click jobs for
        SLOOP (tempo, the metronome, mutes and solos, the arpeggiator, key, scale and chords, pattern length, MIDI
        channels, sections). Anything that saves or erases asks first. Other firmwares are coming.{" "}
        Video: <a href="https://youtu.be/X-9_XVQMpP8">One Click Instead of Many Presses</a> (German: <a href="https://youtu.be/U_0YZ5yzuaE">Ein Klick statt vieler Tastendrücke</a>).
      </p>
      <p className="note">
        <b>New: dim the FM-1's own screen</b> (builds from Dec 10, 2026 on). In <a href={APP}>FM-1 Big Screen 1.3.53</a> (Mac,
        Windows, Linux), a slider under the knobs sets it to 100%, 50%, 25% or 12%; it's remembered. The firmware draws the
        picture darker, so there's no flicker (a few firmwares with no memory to spare don't have it).
      </p>
      <Video id="D2QvIkfW0oM" title="245 FM-1 Firmwares on a Big Screen" caption="How many work, how they get Big Screen (built here, squeezed, or built in by their authors), the most popular, and how to get them (2:21)." />
      <p className="note">
        <b>New in the app</b> (<a href={APP}>Mac, Windows, Linux 1.3.41</a> · <a href={ANDROID}>Android and Fire TV 1.6.23</a>; on a Fire TV,
        type <b>dl.aikellogg.com/tv</b> in Downloader): <b>The Lookout</b>, nobody waits: with no synth plugged in, the built-in
        AIK Piano plays at once; with no MIDI keyboard, there's one on the screen; plug something in later and a big notice says so{" "}
        (<a href="https://youtu.be/iMVbKmeWJhE">video</a>). And <b>four AIK Piano flavors</b> for the AIK Piano and the AIK Grand
        Piano: Regular, Stretched, Rick's flavor (quarter-comma meantone, <a href="https://youtu.be/MuuqBqdE2Kc">video</a>) and
        Adaptive, pure in every key: it follows what you play.
      </p>

      {data === null && <p className="status">Loading the list…</p>}
      {data === false && <p className="status">The list didn't load. Please try again later.</p>}
      {data && (
        <section>
          <h2>1. Choose a firmware</h2>
          <p className="status">
            {data.counts.built} Big Screen builds ready · {data.counts.squeeze || 0} ready once squeezed ·{" "}
            {data.counts.already} already Big Screen in their own release (not our builds, but they show big in the app just the same) ·{" "}
            {data.counts.unavailable} not available yet
          </p>
          <p className="status">
            🔇 <b>New (December 30, 2026): {data.firmwares.filter((x) => x.mute).length} of our builds can be muted.</b> Press <b>Mute</b> in the FM-1 Big Screen app: the
            FM-1's speaker and headphones go silent, and its USB sound keeps going. We tested each one on a pretend FM-1 in a computer.
            Mute was also heard working on one real FM-1, with OFFWORLD. A very busy firmware can take a few seconds to react.
          </p>
          <p className="bs-dl-total"><b>{dl.total.toLocaleString()}</b> Big Screen download{dl.total === 1 ? "" : "s"} from this page so far</p>
          <p className="status bs-own-screen">
            <b>SHRUB</b> by Steve Duda (Xfer Records, the maker of Serum) is <b>no longer supported</b> in FM-1 Big Screen.
            It is a wonderful synth, but it is not built to share its screen in an optimized way, so its picture arrives slowly.
            Please use Steve's own <a href="https://shrub.audio/editor/">online editor</a>, or
            his <a href="https://shrub.audio/plugin/">plug-in</a> in your favorite DAW. SHRUB also speaks its screen out loud with Charles
            Vestal's <a href="https://charlesvestal.github.io/fm1-reader/">FM-1 Screen Reader</a>.
          </p>
          <div className="row">
            <input type="text" placeholder="Search by name, author, type or parent…" value={q}
              onChange={(e) => setQ(e.target.value)} aria-label="Search the firmwares"
              onKeyDown={(e) => {
                // Enter opens the first match and scrolls to its download section
                if (e.key !== "Enter" || !q.trim() || !list.length) return;
                e.preventDefault();
                const bare = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
                const exact = list.find((f) => bare(f.name) === bare(q));
                choose((exact || list[0]).id);
                setTimeout(() => chosen.current && chosen.current.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
              }} />
          </div>
          <div className="bs-kinds" role="group" aria-label="Type">
            <button className={kind === "all" ? "on" : ""} aria-pressed={kind === "all"} onClick={() => setKind("all")}>All types</button>
            {kinds.map(([k, n]) => (
              <button key={k} className={kind === k ? "on" : ""} aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k[0].toUpperCase() + k.slice(1)} <span>{n}</span>
              </button>
            ))}
          </div>
          <div className="row bs-filters">
            <label>Parent{" "}
              <select value={parent} onChange={(e) => setParent(e.target.value)}>
                <option value="all">All parents</option>
                {parents.map(([p, n]) => <option key={p} value={p}>{p} ({n})</option>)}
              </select>
            </label>
            <label>Sort{" "}
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="bigscreen">Most Big Screen downloads</option>
                <option value="downloads">Most downloaded on the Hub</option>
                <option value="name">Name, A to Z</option>
                <option value="newest">Newest</option>
              </select>
            </label>
            <label className="bs-check">
              <input type="checkbox" checked={readyOnly} onChange={(e) => setReadyOnly(e.target.checked)} />{" "}
              Ready to download only
            </label>
            <span className="status">{list.length} shown</span>
          </div>
          <div className="bs-list" role="listbox" aria-label="Firmwares">
            {list.map((f) => (
              <button key={f.id} role="option" aria-selected={f.id === sel}
                className={`bs-item ${f.state}${f.id === sel ? " sel" : ""}`} onClick={() => choose(f.id)}>
                <b>{f.name}</b> <span className="by">by {f.author}</span>
                <span className="meta">
                  {dlOf(f.id).toLocaleString()} Big Screen download{dlOf(f.id) === 1 ? "" : "s"} · {(f.installs || 0).toLocaleString()} on the Hub ·{" "}
                  {(f.kinds || []).join(", ")} · on {f.parent}
                </span>
                <span className="tag">{f.state === "built" ? "Big Screen ready" : f.state === "squeeze" ? "Squeeze it" : f.state === "already" ? (f.why.includes("my FM-1 Big Screen code") ? "Already Big Screen" : "Already big") : "Not yet"}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {fw && (
        <section className="contest" ref={chosen}>
          <h2>2. {fw.name} {fw.version}</h2>
          <p className="bs-link">
            <button type="button" className="bs-copy" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(link); setCopied(true); }}>
              {copied ? "✓ Link copied" : "🔗 Copy this firmware's link"}
            </button>{" "}
            <span className="status">{link}</span>
          </p>
          <p>
            By <a href={fw.repo ? `https://github.com/${fw.repo}` : fw.home || fw.install}>{fw.author}</a> · {fw.lic || "license: see its repository"} ·{" "}
            {fw.kind}
          </p>
          <p className="status">{fw.what}</p>
          <p className="status">⬇ {dlOf(fw.id).toLocaleString()} Big Screen download{dlOf(fw.id) === 1 ? "" : "s"} from this page · {(fw.installs || 0).toLocaleString()} downloads of the original on The Firmware Hub</p>
          <RatingLine item={`fw:${fw.id}`} label={fw.state === "built" || fw.state === "squeeze" ? "this build" : fw.name} />
          {(fw.state === "built" || fw.state === "squeeze") && (
            <>
              {fw.state === "squeeze" ? <Squeeze fw={fw} onDownload={counted} /> : <Maker fw={fw} onDownload={counted} />}
              {fw.mute && <p className="status">🔇 <b>Mute works</b> from the FM-1 Big Screen app (tested on a pretend FM-1, not on a real one).</p>}
              {!fw.master && <p className="status">Big Knobs: the seven turning knobs (MASTER stays on the FM-1 itself).</p>}
              {!fw.redraw && (
                <p className="status">
                  When the app first connects, the parts of the screen that don't change show up as the FM-1 redraws
                  them: change page once and it's all there.
                </p>
              )}
            </>
          )}
          {fw.state === "already" && (
            <p>
              <b>{fw.why}.</b>{" "}
              {fw.why.startsWith("Has ")
                ? <>It isn't one we can show big yet. Get it from <a href={HUB}>The Firmware Hub</a>.</>
                : <>This Big Screen isn't one of our builds: it's in {fw.author}'s own release. <b>You can still use the
                  free <a href={APP}>FM-1 Big Screen</a> app to see it big, just like the others
                  {fw.why.includes("fm1-base") ? ", with the spyglass, Big Knobs and Key Lights." : ", with the spyglass."}</b>
                  {!fw.why.includes("fm1-base") && <> (Big Knobs and Key Lights need the firmware's help, and this
                  release doesn't have it yet.)</>} There's nothing to
                  make: {fw.install ? <>install it from {fw.author}'s own page.</> : <>download the author's own file, straight from The Firmware Hub.</>}</>}
            </p>
          )}
          {fw.state === "already" && fw.hub_pkg && !fw.why.startsWith("Has ") && (
            <div className="row">
              <a className="btn" href={fw.hub_pkg} download onClick={() => countDownload(fw.id, counted)}>⬇ Download {fw.name} {fw.version} (the author's own)</a>
            </div>
          )}
          {fw.state === "already" && !fw.hub_pkg && fw.install && (
            <div className="row">
              <a className="btn" href={fw.install} target="_blank" rel="noopener" onClick={() => countDownload(fw.id, counted)}>⬇ Install {fw.name} {fw.version} from {fw.author}'s page</a>
            </div>
          )}
          {fw.state === "unavailable" && (
            <p>
              <b>Not available yet:</b> {fw.why}. <a href={HUB}>The original is on The Firmware Hub.</a>
            </p>
          )}
        </section>
      )}

      {fw && (fw.state === "built" || fw.state === "squeeze") && (
        <section>
          <h2>3. What it will look like</h2>
          <Preview fw={fw} />
        </section>
      )}

      <section>
        <h2>Installing it</h2>
        <ol>
          <li><b>Back up your FM-1 first</b> with <a href={MFLASHER}>M-Flasher</a> (free, Mac, Windows, Linux): it saves everything, and puts it all back.</li>
          {fw?.state === "already" && !fw.hub_pkg && fw.install
            ? <li>Close M-Flasher. In Chrome or Edge, open <a href={fw.install} target="_blank" rel="noopener">{fw.author}'s own page</a> and follow its steps to install {fw.name}.</li>
            : <li>In M-Flasher, install the <code>.fwsc</code> file you downloaded.</li>}
          <li>Open the free <a href={APP}>FM-1 Big Screen</a> app (Mac, Windows, Linux) or <a href={ANDROID}>FM-1 Big Screen + Spyglass</a> (Android, Fire TV) and plug the FM-1 in with USB. The screen shows by itself; the <b>Knobs</b> and <b>Lights</b> buttons on the app's bar show the big knobs and the key lights. On an iPhone or iPad, use Steve Nilsen's free <a href={FM1LIVE}>FM-1 Live</a> (also for Mac and Android).</li>
        </ol>
        <p className="status">
          Going back is easy: install the original from The Firmware Hub, or restore your M-Flasher backup.
        </p>
      </section>

      <section>
        <h2>Good to know</h2>
        <ul>
          <li><b>Unofficial builds.</b> Each is the author's own firmware, the released version, with only the Big Screen, Big Knobs and Key Lights code added. Please don't ask its author for help with the Big Screen part: ask me (Contact me, at the bottom of the page).</li>
          <li><b>Made automatically, from each author's source.</b> One of them (Felucca) has been tested on a real FM-1; the others are built and checked, not tried on the instrument. If one misbehaves, the original is a click away.</li>
          <li><b>With nobody watching, nothing changes:</b> the FM-1 sends its screen only while the app asks.</li>
          <li><b>The source:</b> every build's changes are published at <a href={BUILDS_REPO}>{BUILDS_REPO.replace("https://", "")}</a>, under each firmware's own license, with credit to its author. Authors: if you'd rather yours weren't here, or you'd like Big Screen in your own release, just say.</li>
          {data && <li className="foot">{data.attribution}. Card pictures and descriptions belong to their makers.</li>}
        </ul>
      </section>
    </div>
  );
}
