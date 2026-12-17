// ScreenProtocols.jsx: "Three Ways Out": every protocol that sends the M-VAVE FM-1's screen out (FM-1 Big Screen v1,
// Charles Vestal's fm1-base mirror, David Konsumer's Big Screen v2), their licenses, how they are alike and differ, the
// others we know of, and every Firmware Hub firmware in its group, live from bigscreen/builds.json (the same list as
// #/make-big-screen), plus what isn't yet and why, and FM-1 Squeeze for firmware makers.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const VIDEO = "5azxltD_0FU"; // "Three Ways Out" on YouTube (2026-12-17)

const C = { v1: "#ffce28", fb: "#3cd6ff", v2: "#ff5ccd", sq: "#ff9628", no: "#96a2ba" };

const PROTOCOLS = [
  {
    k: "v1", n: 1, name: "FM-1 Big Screen protocol, v1", by: "Patrick Kellogg (aikellogg.com)", lic: "MIT",
    msg: "F0 7D 'F' 'S' 01 row col runs… F7",
    points: ["Whatever the firmware draws also goes out, as runs of colour", "Short messages, 70 bytes at most, so they share the USB line with your notes",
      "Sends the sound's name too", "Later added Big Knobs (04, 06), Key Lights (05) and button presses (07)"],
    link: ["The protocol", "https://github.com/pfkellogg/fm1_open/blob/screen-out/BIG_SCREEN.md"],
  },
  {
    k: "fb", n: 2, name: "fm1-base mirror", by: "Charles Vestal (fm1-base)", lic: "MPL-2.0",
    msg: "F0 pack7( 00 59 cmd len body ~sum ) F7",
    points: ["Turned on with one line in the firmware's fm1.toml: mirror = true", "Every message wrapped like a firmware update, with a checksum",
      "Rectangles (run-length RGB565) and fills", "Its own lights (0x53) and remote control (0x54)"],
    link: ["fm1-base", "https://github.com/charlesvestal/fm1-base"],
  },
  {
    k: "v2", n: 3, name: "Big Screen v2", by: "David Konsumer (bigscreen.h)", lic: "MIT",
    msg: "F0 7D 'B' 'S' … changed tiles … F7",
    points: ["Built on top of our v1, and his code credits us by name", "One small C file, no malloc, nothing but stdint.h", "Cuts the screen into tiles and keeps a tiny checksum of each",
      "Sends only the tiles that changed, compressed", "Falls back to v1 for viewers that only know v1"],
    link: ["bigscreen.h", "https://github.com/konsumer/foma/tree/main/bigscreen"],
  },
];

const OTHERS = [
  ["TRAPSTATION OS", "its own mirror, for its own box (BBL JAM BOX)"],
  ["FNTSMG-1", "its own, inside its web app, Estación"],
  ["SHRUB touch screen", "Jordan Hindo is building it; the protocol isn't published yet"],
  ["RemoteFM1", "by Michael P Jones: a fourth screen protocol that runs the other way. The app draws the screen and sends it INTO the FM-1, as tiles (on its own, RemoteFM1 can use the fm1-base mirror to send its screen out)"],
];

function group(fw) {
  const w = fw.why || "", v = fw.via || "";
  if (fw.state === "already") return w.includes("my FM-1 Big Screen code") ? "v1" : w.includes("fm1-base") ? "fb" : "v2";
  if (fw.state === "squeeze") return "sq";
  if (fw.state === "built") return v.includes("fm1-base") ? "fb" : "v1";
  return "no";
}

const GROUPS = [
  ["v1", "Our protocol (v1)"], ["fb", "fm1-base mirror"], ["v2", "Big Screen v2"], ["sq", "Fits after FM-1 Squeeze"], ["no", "Not yet"],
];

export default function ScreenProtocols() {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    fetch("bigscreen/builds.json", { cache: "no-cache" }).then((r) => r.json()).then(setData).catch(() => setData(false));
  }, []);
  const g = useMemo(() => {
    const out = { v1: [], fb: [], v2: [], sq: [], no: [] };
    (data?.firmwares || []).forEach((fw) => out[group(fw)].push(fw));
    Object.values(out).forEach((l) => l.sort((a, b) => (b.installs || 0) - (a.installs || 0)));
    return out;
  }, [data]);
  const total = data?.firmwares?.length || 0;
  const big = g.v1.length + g.fb.length + g.v2.length;
  const why = useMemo(() => {
    const m = {};
    g.no.forEach((fw) => { const k = fw.why || "unknown"; m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [g]);
  const own = (fw) => fw.state === "already";

  return (
    <div className="detail sp">
      <style>{CSS}</style>
      <p className="kicker">M-VAVE FM-1 · for players and firmware makers</p>
      <h1>Three Ways Out</h1>
      <p className="lead">
        The FM-1's screen is tiny: 240 × 240 pixels. To show it big, the firmware itself has to send the picture out over the
        USB cable, as MIDI system exclusive (SysEx) messages. The way it does that is a <b>protocol</b>. We looked at every
        FM-1 firmware on The Firmware Hub{total ? `, ${total} of them` : ""}. Three protocols do almost all the work, and{" "}
        <Link to="/fm1-big-screen">FM-1 Big Screen</Link> understands all three.
      </p>
      {VIDEO && (
        <div className="sp-video"><iframe src={`https://www.youtube-nocookie.com/embed/${VIDEO}`} title="Three Ways Out" allowFullScreen /></div>
      )}

      <h2>The three protocols</h2>
      <div className="sp-cards">
        {PROTOCOLS.map((p) => (
          <div className="sp-card" key={p.k} style={{ "--c": C[p.k] }}>
            <div className="sp-num">{p.n}</div>
            <h3>{p.name}</h3>
            <p className="sp-by">{p.by}</p>
            <code className="sp-msg">{p.msg}</code>
            <ul>{p.points.map((t) => <li key={t}>{t}</li>)}</ul>
            <p><span className="sp-lic">{p.lic} license</span> <a href={p.link[1]}>{p.link[0]}</a></p>
          </div>
        ))}
      </div>

      <p className="sp-note">
        <b>One idea grows into a better one.</b> David built Big Screen v2 on top of our v1, and his code credits it by name:
        "version 1 (pfkellogg's screen_mirror)". That's the best part of an open community. We share something, someone takes it
        further, and every FM-1 player gets a better big screen. Thank you, David.
      </p>

      <h2>About the licenses</h2>
      <p>
        <b>MIT</b> is about as free as code gets: anyone may use it, copy it, change it and even sell it, in open or closed
        firmware, as long as the copyright notice and the license text stay with it. Our protocol (v1) and David's (v2) are MIT.{" "}
        <b>MPL-2.0</b> (Charles's fm1-base): you may use it in any firmware too, but changes to its own files must be shared.
      </p>

      <div className="sp-two">
        <div>
          <h2>How they are alike</h2>
          <ul>
            <li>MIDI SysEx over USB</li>
            <li>The same 240 × 240 picture, in 16-bit colour (RGB565)</li>
            <li>Silent until a viewer says hello; they stop when it goes quiet</li>
            <li>They send only what changed, not the whole screen every time</li>
          </ul>
        </div>
        <div>
          <h2>How they differ</h2>
          <ul>
            <li><b style={{ color: C.v1 }}>v1</b> follows the drawing: whatever the firmware draws goes out. Hello: <code>F0 7D 'F' 'S'</code></li>
            <li><b style={{ color: C.fb }}>fm1-base</b> wraps everything in checksummed packets, switched on with one setting. Hello: cmd <code>0x50</code></li>
            <li><b style={{ color: C.v2 }}>v2</b> reads the finished picture tile by tile and compresses it. Hello: <code>F0 7D 'B' 'S'</code></li>
          </ul>
        </div>
      </div>

      <h2>More than three? Yes, a few</h2>
      <ul>{OTHERS.map(([n, t]) => <li key={n}><b>{n}</b>: {t}</li>)}</ul>
      <p className="status">FM-1 Big Screen doesn't show these yet.</p>

      <h2>Every firmware, in its group</h2>
      {data === null && <p className="status">Loading the list…</p>}
      {data === false && <p className="status">The list didn't load. Try again later.</p>}
      {total > 0 && (
        <>
          <p>
            <b>{big}</b> of {total} firmwares show on a big screen today ({Math.round((100 * big) / total)}%).
            Updated {data.updated}. Builds marked <i>by us</i> are unofficial Big Screen versions, credited to each author, on the{" "}
            <Link to="/make-big-screen">Big Screen FWs</Link> page.
          </p>
          <div className="sp-groups">
            {GROUPS.map(([k, label]) => (
              <button key={k} className={`sp-g${open === k ? " on" : ""}`} style={{ "--c": C[k] }} onClick={() => setOpen(open === k ? null : k)}>
                <span className="sp-count">{g[k].length}</span>
                <span>{label}</span>
                {(k === "v1" || k === "fb") && <small>{g[k].filter(own).length} by their authors · {g[k].filter((f) => !own(f)).length} by us</small>}
              </button>
            ))}
          </div>
          {open && (
            <div className="sp-list" style={{ "--c": C[open] }}>
              {g[open].map((fw) => (
                <span key={fw.id} title={fw.why || fw.via || ""}>
                  {fw.repo ? <a href={`https://github.com/${fw.repo}`}>{fw.name}</a> : fw.name}
                  <small> {fw.author}{(open === "v1" || open === "fb") && !own(fw) ? " · by us" : ""}</small>
                </span>
              ))}
            </div>
          )}
          <h3>The {g.no.length} that aren't yet, and why</h3>
          <ul>{why.map(([w, n]) => <li key={w}><b>{n}</b>: {w}</li>)}</ul>
        </>
      )}

      <h2>Making firmware?</h2>
      <p>
        <b>Out of room?</b> Try <Link to="/squeeze">FM-1 Squeeze</Link>. It's free. It makes the code smaller, turns off
        developer-only parts, and never lowers a safety check. {g.sq.length ? `${g.sq.length} more firmwares can fit this way.` : ""}
      </p>
      <p><b>Better still, build a protocol in yourself:</b></p>
      <ol>
        <li>Send only what changed.</li>
        <li>Wait for room instead of dropping pieces.</li>
        <li>Stay silent until a viewer says hello.</li>
      </ol>
      <p>
        The full how-to is in the <a href="https://youtu.be/En7lYeFrhkk">Best Practice Guide</a> video and on{" "}
        <Link to="/fix-your-firmware">Fix your firmware</Link>, where you can also send us your firmware to check.
      </p>
      <div className="sp-light">
        <b>Lights on.</b> For years every firmware hid its screen in the dark. Now the protocols are out in the open:
        shared, credited and free to build on. We are now, officially, leaving the dark ages, into the light of FM-1 protocols.
      </div>
      <p className="status">
        Thank you: Charles Vestal (fm1-base), David Konsumer (Big Screen v2), The Firmware Hub (catalog, CC BY 4.0) and every
        firmware author.
      </p>
    </div>
  );
}

const CSS = `
.sp-video{position:relative;padding-top:56.25%;margin:1.2em 0;border-radius:14px;overflow:hidden}
.sp-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.sp-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
.sp-card{border:3px solid var(--c);border-radius:18px;padding:16px 18px;position:relative;background:rgba(255,255,255,.03)}
.sp-card h3{margin:.2em 0 0;padding-right:56px}
.sp-num{position:absolute;right:14px;top:12px;width:44px;height:44px;border-radius:50%;background:var(--c);color:#0a101e;font:700 26px/44px system-ui;text-align:center}
.sp-by{color:var(--c);margin:.2em 0 .6em}
.sp-msg{display:block;font-size:.85em;padding:6px 8px;border-radius:8px;background:rgba(0,0,0,.25);overflow-wrap:anywhere}
.sp-lic{background:var(--c);color:#0a101e;border-radius:999px;padding:2px 12px;font-weight:700;margin-right:8px}
.sp-note{border-left:5px solid #ff5ccd;background:rgba(255,92,205,.08);padding:12px 16px;border-radius:10px;margin:1.2em 0}
.sp-light{margin:1.6em 0;padding:18px 22px;border-radius:16px;color:#2a1e06;background:radial-gradient(circle at 50% 0%,#fff6d8,#ffd76a 70%,#ffc23a);box-shadow:0 0 60px rgba(255,214,110,.45);font-size:1.1em}
.sp-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px}
.sp-groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:1em 0}
.sp-g{border:3px solid var(--c);border-radius:16px;padding:12px;background:transparent;color:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;font:inherit}
.sp-g.on{background:color-mix(in srgb,var(--c) 22%,transparent)}
.sp-count{font-size:2.4em;font-weight:800;color:var(--c);line-height:1}
.sp-g small{opacity:.75}
.sp-list{display:flex;flex-wrap:wrap;gap:8px;border-left:4px solid var(--c);padding:8px 12px;margin-bottom:1em}
.sp-list span{background:rgba(255,255,255,.05);border-radius:10px;padding:4px 10px}
.sp-list small{opacity:.65}
`;
