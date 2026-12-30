// Smk37.jsx: Big Screen on the SMK-37 (#/smk37), two ways: Steve Duda's SHRUB (Big Screen built in, nothing of ours to
// flash) and our SLOOP Pro 2.8.5 + Big Screen test build. Neither tried on a real keyboard yet.
// "It worked / It did not work" + stars, per firmware: the tally in the Worker's votes (contest smk37-shrub or smk37-sloop,
// choice worked-<model> or failed-<model>), the stars and words in its reviews (fw:shrub-smk37, fw:sloop-smk37).
// ~/claude-apps/smk37-port/reports.sh lists them.
import { useEffect, useState } from "react";
import { API, Stars, Picker } from "./Ratings.jsx";
import { AndroidVersion, Ver } from "../components/AppVersion.jsx";

const FWS = [["shrub", "SHRUB"], ["sloop", "SLOOP + Big Screen"]];
const ITEM = (fw) => `fw:${fw}-smk37`, CONTEST = (fw) => `smk37-${fw}`;
const SHRUB = "https://shrub.audio/editor/installSMK";
const FW = "/smk37-sloop/firmware/";
const APK = "https://github.com/pfkellogg/fm1-big-screen-android/releases/latest/download/FM-1-Mirror-Spyglass-android.apk";
const SOURCE = "https://github.com/pfkellogg/sloop-fm1/tree/smk37-big-screen";
const MODELS = [["pro", "SMK-37 Pro"], ["starrykey", "Starrykey 37 Play"], ["elite", "SMK-37 Elite"], ["mke", "MKE-P37"]];

const hit = (id) => fetch(`${API}/hit/${id}`, { method: "POST" }).catch(() => {});

function Report() {
  const [votes, setVotes] = useState({});     // per firmware: {choice: n}
  const [revs, setRevs] = useState({});       // per firmware: {summary, reviews}
  const [f, setF] = useState({ fw: "", worked: "", model: "", stars: 0, name: "", text: "", website: "" });
  const [state, setState] = useState(null);   // null | "sending" | "ok" | error text
  const load = () => {
    for (const [k] of FWS) {
      fetch(`${API}/votes?contest=${CONTEST(k)}`).then((r) => r.json()).then((d) => setVotes((v) => ({ ...v, [k]: d.counts || {} }))).catch(() => {});
      fetch(`${API}/reviews?item=${ITEM(k)}`).then((r) => r.json()).then((d) => setRevs((v) => ({ ...v, [k]: d }))).catch(() => {});
    }
  };
  useEffect(load, []);
  const sum = (fw, p) => Object.entries(votes[fw] || {}).filter(([k]) => k.startsWith(p)).reduce((a, [, n]) => a + n, 0);
  const said = FWS.flatMap(([k, name]) => (revs[k]?.reviews || []).map((r) => ({ ...r, fwName: name }))).sort((a, b) => b.at - a.at);

  async function post(path, body) {
    const r = await fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "");
  }
  async function send(e) {
    e.preventDefault();
    if (!f.fw || !f.worked || !f.model || !f.stars) { setState("Please choose your firmware, your keyboard, worked or did not work, and 1 to 5 stars."); return; }
    if (f.website) { setState("ok"); return; }   // (a bot filled the hidden field)
    setState("sending");
    try {
      const model = MODELS.find((m) => m[0] === f.model)[1];
      await post("/review", { item: ITEM(f.fw), stars: f.stars, name: f.name, website: "",
                              text: `[${f.worked === "worked" ? "IT WORKED" : "IT DID NOT WORK"}, ${model}] ${f.text}`.trim() });
      await post("/vote", { contest: CONTEST(f.fw), choice: `${f.worked}-${f.model}` });
      setState("ok"); load();
    } catch (err) {
      setState(err.message || "That didn't go through. Please try again.");
    }
  }
  const big = (on, c) => ({ fontSize: "1.3rem", fontWeight: 700, padding: "16px 22px", borderRadius: 14, border: `3px solid ${c}`, background: on ? c : "#111", color: on ? "#000" : "#fff" });

  return (
    <section className="contest" id="report">
      <h2>Did it work?</h2>
      {FWS.map(([k, name]) => {
        const yes = sum(k, "worked-"), no = sum(k, "failed-"), st = revs[k]?.summary?.[ITEM(k)];
        return (
          <p className="lead" key={k}>
            <b>{name}:</b>{" "}
            {!votes[k] ? "Counting…" : yes + no === 0 ? "Nobody has reported yet. You could be the first."
              : <><b>✓ Worked: {yes}</b> &nbsp; <b>✗ Did not work: {no}</b></>}
            {st && st.n > 0 && <> &nbsp; <Stars value={st.avg} /> {st.avg} out of 5</>}
          </p>
        );
      })}
      {state === "ok" ? (
        <p className="fyf-sent" role="status"><b>Thank you!</b> Your report is in. {f.worked === "failed" && "Sorry it did not work. See the help above."}</p>
      ) : (
        <form className="fyf-form" onSubmit={send}>
          <label>Which firmware did you try?
            <select value={f.fw} onChange={(e) => setF({ ...f, fw: e.target.value })}>
              <option value="">Choose…</option>
              {FWS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Your keyboard
            <select value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })}>
              <option value="">Choose…</option>
              {MODELS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <div role="radiogroup" aria-label="Did it work?" style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            <button type="button" role="radio" aria-checked={f.worked === "worked"} style={big(f.worked === "worked", "#3ddc84")} onClick={() => setF({ ...f, worked: "worked" })}>✓ It worked</button>
            <button type="button" role="radio" aria-checked={f.worked === "failed"} style={big(f.worked === "failed", "#ff6b6b")} onClick={() => setF({ ...f, worked: "failed" })}>✗ It did not work</button>
          </div>
          <Picker value={f.stars} onChange={(n) => setF({ ...f, stars: n })} />
          <label>What happened? (optional)
            <textarea rows={3} maxLength={900} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
          </label>
          <label>Your first name (optional, shown on this page)
            <input maxLength={40} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </label>
          <input name="website" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999 }} />
          <button type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send my report"}</button>
          {state && state !== "sending" && <p className="status" role="alert">{state}</p>}
        </form>
      )}
      {said.map((r) => (
        <div key={r.id} style={{ marginTop: 16 }}>
          <Stars value={r.stars} /> <b>{r.name || "Somebody"}</b> · {r.fwName} · {new Date(r.at * 1000).toLocaleDateString()}
          <p style={{ margin: "4px 0" }}>{r.text}</p>
        </div>
      ))}
    </section>
  );
}

const BTN = { fontSize: "1.35rem", fontWeight: 700, padding: "18px 26px", display: "inline-block", margin: "0 14px 12px 0", borderRadius: 14,
              textDecoration: "none", background: "#ffd21f", color: "#000" };
const WAY = { textAlign: "left", font: "inherit", fontSize: "1.15rem", lineHeight: 1.5, padding: "18px 20px", borderRadius: 14, border: "4px solid", background: "#111", color: "#fff", cursor: "pointer" };
const HEAD = { fontSize: "2rem", marginTop: 48, paddingTop: 20, borderTop: "2px solid #444" };
const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });   // (the address bar's # is the router's)

export default function Smk37() {
  const [saved, setSaved] = useState(false);
  const [mine, setMine] = useState(false);
  const ready = saved && mine;
  const BIG = { ...BTN, background: ready ? "#ffd21f" : "#333", color: ready ? "#000" : "#aaa", pointerEvents: ready ? "auto" : "none" };
  const off = ready ? {} : { "aria-disabled": true, tabIndex: -1 };
  return (
    <div className="lab">
      <h1>Big Screen for the <span className="y">SMK-37</span></h1>
      <p className="lead">
        See your keyboard's little screen large on your Android tablet, phone or TV, and turn its knobs from there.
        There are two ways. Pick one: <b>the keyboard holds one firmware at a time.</b>
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))", gap: 16, margin: "16px 0" }}>
        <button type="button" onClick={() => go("shrub")} style={{ ...WAY, borderColor: "#3ddc84" }}>
          <b style={{ fontSize: "1.5rem", color: "#3ddc84" }}>SHRUB: start here</b><br />
          By Steve Duda, with Big Screen already built in. If you have SHRUB V2.84, there is nothing to flash: you only need our app.
        </button>
        <button type="button" onClick={() => go("sloop")} style={{ ...WAY, borderColor: "#ffd21f" }}>
          <b style={{ fontSize: "1.5rem", color: "#ffd21f" }}>SLOOP + Big Screen</b><br />
          Our own test build, if you want SLOOP. You flash it on the keyboard, at your own risk.
        </button>
      </div>
      <p><b>Neither has been tested on a real SMK-37 yet.</b> Both work in an emulator, a pretend keyboard inside a computer.
        If you try one, please <a href="#report" onClick={(e) => { e.preventDefault(); go("report"); }}>tell us if it worked</a>.</p>
      <p>Have SHRUB on an FM-1 too? <a href="#move" onClick={(e) => { e.preventDefault(); go("move"); }}>Move your SHRUB sounds from the FM-1 to the SMK-37</a>.</p>

      <h2 id="shrub" style={HEAD}>SHRUB on the SMK-37</h2>
      <p className="lead">For the SMK-37 Pro and SMK-37 Elite. We tested the Pro file, V2.84, in the emulator.</p>
      <ol>
        <li>Check that your SHRUB is <b>V2.84</b>. If it is, go to step 3.</li>
        <li>If you do not have it, or it is older: on a computer, in Chrome or Edge, open Steve Duda's own page. Choose <b>Pro</b> or
          <b> Elite</b>, press <b>Use the build on this site</b>, then <b>Install</b>. New to SHRUB? It replaces the firmware you
          have now, so back up first and keep M-VAVE's official firmware for your model.<br />
          <a style={{ ...BTN, marginTop: 10 }} href={SHRUB}>Get SHRUB from shrub.audio</a></li>
        <li>On your Android tablet or phone, download our app, <b>version 1.7.18 or newer</b>. Older ones do not know the SMK-37.<br />
          <a style={{ ...BTN, marginTop: 10 }} href={APK}>Download the Android app</a><AndroidVersion /></li>
        <li>Open the file. If Android asks, allow your browser to install apps, then press <b>Install</b>.</li>
        <li>Plug the keyboard into the tablet with a USB cable, open <b>FM-1 Big Screen</b>, and press <b>Allow</b> if it asks.</li>
        <li>The SHRUB screen should come up large.</li>
      </ol>
      <p>On a computer: <a href="#/fm1-big-screen">FM-1 Big Screen for Mac, Windows and Linux</a>, version 1.4.31 or newer (the newest is <Ver app="desktop" />).</p>
      <p className="note">SHRUB is by Steve Duda, Xfer. It is his firmware, not ours, and it comes only from his site.</p>

      <h2 id="move" style={HEAD}>Move your SHRUB sounds from the FM-1 to the SMK-37</h2>
      <p className="lead">You do it in SHRUB's own editor, on a computer. It copies all 128 sounds, with their wavetables and drum patterns, into one file.</p>
      <div role="note" style={{ border: "4px solid #ffd21f", background: "#2a2200", borderRadius: 14, padding: "16px 20px", margin: "16px 0", fontSize: "1.2rem" }}>
        <b>Not tested on a real SMK-37 yet.</b> We read these steps from Steve Duda's editor and guide. The last part replaces the
        sounds on the SMK-37, so <b>do not skip part 2</b>: it saves them first.
      </div>
      <p>You need Chrome or Edge, a USB data cable, and the same SHRUB version on both keyboards. Close FM-1 Big Screen and every other music app.</p>

      <h3>1. Save the FM-1's sounds in a file</h3>
      <ol>
        <li>Plug the FM-1 into the computer, and switch it on. Leave the SMK-37 unplugged.</li>
        <li>Open the editor.<br />
          <a style={{ ...BTN, marginTop: 10 }} href="https://shrub.audio/editor/" target="_blank" rel="noreferrer">Open SHRUB's editor</a></li>
        <li>Press <b>Connect FM-1/SMK</b>, at the top right. If the browser asks to use MIDI, press <b>Allow</b>.</li>
        <li>Press <b>LIBRARY</b>, at the top.</li>
        <li>Press <b>Get from FM-1</b>. If it asks to replace this bank, press <b>Replace</b>: that is only the list in the editor. Wait until the line at the bottom says <b>The FM-1's bank</b>.</li>
        <li>Press <b>Bank</b>, then <b>Save Bank As…</b></li>
        <li>Name it <b>FM-1 sounds</b>, choose a folder you will find again, and press <b>Save</b>.</li>
      </ol>

      <h3>2. Save the SMK-37's own sounds too</h3>
      <ol>
        <li>Unplug the FM-1. Plug in the SMK-37, and switch it on.</li>
        <li>Press <b>Connect FM-1/SMK</b> again, if it is not connected by itself.</li>
        <li>Check that the button now says <b>Get from SMK</b>. If it still says FM-1, load the page again and press Connect again.</li>
        <li>Press <b>Get from SMK</b>. If it asks to replace this bank, press <b>Replace</b>.</li>
        <li>Press <b>Bank</b>, then <b>Save Bank As…</b></li>
        <li>Name it <b>SMK-37 before</b>, and press <b>Save</b>. This file is your way back.</li>
      </ol>

      <h3>3. Put the FM-1's sounds on the SMK-37</h3>
      <ol>
        <li>Press <b>Bank</b>, then <b>Load Bank…</b></li>
        <li>Choose <b>FM-1 sounds</b>, and press <b>Open</b>. If it asks to replace this bank, press <b>Replace</b>.</li>
        <li>Press <b>Send to SMK</b>.</li>
        <li>It may ask what to do with sounds already on the keyboard. (The question can say FM-1 even when it means your SMK-37.)
          <ul>
            <li>To keep the SMK-37's sounds where the FM-1 has an empty place, press <b>Keep FM-1 presets in blank slots</b>.</li>
            <li>To make it the same as the FM-1, press <b>Overwrite FM-1 as shown</b>. You have the file from part 2.</li>
          </ul></li>
        <li>It may also ask about favorites. <b>Keep Favorites</b> leaves the marks as they are.</li>
        <li>Do not unplug until the line at the bottom says <b>Sent</b>.</li>
        <li>Play a few of your sounds on the SMK-37.</li>
      </ol>
      <p><b>To go back:</b> do part 3 again, and choose <b>SMK-37 before</b>.</p>

      <h3>Only one sound?</h3>
      <ol>
        <li>With the FM-1 connected, choose the sound. Press <b>File</b>, then <b>Save Patch to Disk (.shrub)…</b></li>
        <li>Unplug the FM-1, plug in the SMK-37, and press <b>Connect FM-1/SMK</b>.</li>
        <li>Press <b>File</b>, then <b>Open Patch…</b>, and choose that file.</li>
        <li>Press <b>File</b>, then <b>Save to FM-1 User Presets…</b>, and pick a free place. (It saves on the keyboard that is connected.)</li>
      </ol>
      <p>Did it work? Please <a href="#report" onClick={(e) => { e.preventDefault(); go("report"); }}>tell us</a>, so the next person knows.</p>

      <h2 id="sloop" style={HEAD}>SLOOP + Big Screen on the SMK-37</h2>
      <div role="note" style={{ border: "4px solid #ff4040", background: "#300", borderRadius: 14, padding: "16px 20px", margin: "16px 0", fontSize: "1.2rem" }}>
        <p style={{ fontSize: "1.8rem", fontWeight: 800, margin: "0 0 8px", color: "#ffd21f" }}>⛔ NOT FOR THE FM-1</p>
        <p style={{ margin: 0 }}>
          Only for the M-VAVE <b>SMK-37 Pro, SMK-37 Elite, MKE-P37</b> and <b>Starrykey 37 Play</b>.<br />
          <b>Use it at your own risk. It is not tested on real hardware.</b> Nobody has tried it on a real one yet.
          No warranty and no liability.
        </p>
      </div>
      <p className="lead">This is SLOOP Pro 2.8.5 with its own original sounds. It also sends the keyboard's screen to FM-1 Big Screen.</p>

      <h3>1. Back up first</h3>
      <ol>
        <li>Save your own sounds and settings, with whatever editor you use now.</li>
        <li>Download M-VAVE's official firmware for <b>your exact model</b> from <a href="https://www.m-vave.com/download">m-vave.com/download</a>,
          and keep it, with M-VAVE's updater, M-UPGRADE. That is your way back.</li>
        <li>Best of all is a full copy of the keyboard's memory. It needs a small USB key adapter
          (<a href="https://github.com/isod89/sloop-pro/blob/main/SLOOP-PRO.md#safety">SLOOP Pro's safety notes</a>). The copy
          holds your keyboard's own factory calibration, which nobody else can give you.</li>
      </ol>
      <div className="fyf-form">
        <label className="lend-check"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> <span>I have made my backup, and I have the official firmware for my model.</span></label>
        <label className="lend-check"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> <span>My keyboard is an SMK-37, not an FM-1. I use this at my own risk.</span></label>
      </div>

      <h3>2. Install the firmware</h3>
      {!ready && <p className="status">Tick both boxes above first.</p>}
      <p><a style={BIG} {...off} href={ready ? "/smk37-sloop/webapp/installer/" : undefined} onClick={() => hit("sloop-smk37-installer")}>Open the installer</a></p>
      <ol>
        <li>Use Chrome or Edge on a computer. Close every other music app.</li>
        <li>Plug the keyboard straight into the computer with a USB data cable, and switch it on. It needs M-VAVE's V016 firmware first.</li>
        <li>Press <b>Open the installer</b>. If the browser asks to use MIDI, press <b>Allow</b>.</li>
        <li>Tick the box about the risk. Press <b>Install SLOOP Pro</b>.</li>
        <li>Do not unplug or switch off until it says it is done. It checks which keyboard you have, and it refuses an FM-1.</li>
      </ol>
      <p>
        Or only the file:{" "}
        {ready ? <>
          <a href={FW + "sloop-pro-2.8.5.fwsc"} download="SLOOP-PRO-2.8.5-BigScreen-SMK37-Pro-TEST.fwsc" onClick={() => hit("sloop-smk37-pro")}>SMK-37 Pro and Starrykey 37 Play</a> ·{" "}
          <a href={FW + "sloop-pro-elite-2.8.5.fwsc"} download="SLOOP-PRO-2.8.5-BigScreen-SMK37-Elite-TEST.fwsc" onClick={() => hit("sloop-smk37-elite")}>SMK-37 Elite</a> ·{" "}
          <a href={FW + "sloop-pro-mke-2.8.5.fwsc"} download="SLOOP-PRO-2.8.5-BigScreen-MKE-P37-TEST.fwsc" onClick={() => hit("sloop-smk37-mke")}>MKE-P37</a>
        </> : "tick both boxes above first."}
      </p>

      <h3>3. Get FM-1 Big Screen for Android</h3>
      <p><a style={{ ...BIG, background: "#ffd21f", color: "#000", pointerEvents: "auto" }} href={APK}>Download the Android app</a><AndroidVersion /></p>
      <ol>
        <li>Open this page on your Android tablet or phone, and press <b>Download the Android app</b>.</li>
        <li>Open the file. If Android asks, allow your browser to install apps, then press <b>Install</b>.</li>
        <li>Open FM-1 Big Screen. Plug the keyboard into the tablet with a USB cable, and press <b>Allow</b> if it asks.</li>
        <li>The keyboard's screen should come up large.</li>
      </ol>
      <p>The app is made for the FM-1, and has not been tried with a real SMK-37 either. You need version 1.7.18 or newer. On a computer: <a href="#/fm1-big-screen">FM-1 Big Screen for Mac, Windows and Linux</a>, version 1.4.31 or newer (the newest is <Ver app="desktop" />).</p>

      <h3>If it does not start</h3>
      <ul>
        <li><b>The install stopped:</b> plug the cable in again, open the installer, and press Install again. It carries on.</li>
        <li><b>It does not start:</b> hold <b>OCTAVE−</b> while you switch it on, then install again, or go back to M-VAVE's firmware.</li>
        <li><b>To go back:</b> install your model's official firmware with M-UPGRADE.</li>
        <li>Then please tell us below, so nobody else has the same trouble.</li>
      </ul>

      <Report />

      <p className="note">
        <a href="https://github.com/isod89/sloop-pro">SLOOP Pro</a> is by isod89, with the SMK-37 part by genkigenki. SLOOP is based on Felucca by
        Leo Kuroshita, Hügelton Instruments. Big Screen part by Patrick Kellogg. This changed version is ours: please do not ask them about it.
        Free software, GPL-3.0: <a href={SOURCE}>the source code</a>. Not affiliated with M-VAVE.
      </p>
    </div>
  );
}
