// Smk37.jsx: SLOOP Pro 2.8.5 + Big Screen for the SMK-37 (#/smk37): a test build nobody has tried on a real keyboard.
// "It worked / It did not work" + stars: the tally in the Worker's votes (contest smk37-sloop, choice worked-<model> or
// failed-<model>), the stars and words in its reviews (fw:sloop-smk37). ~/claude-apps/smk37-port/reports.sh lists them.
import { useEffect, useState } from "react";
import { API, Stars, Picker } from "./Ratings.jsx";

const ITEM = "fw:sloop-smk37", CONTEST = "smk37-sloop";
const FW = "/smk37-sloop/firmware/";
const APK = "https://github.com/pfkellogg/fm1-big-screen-android/releases/latest/download/FM-1-Mirror-Spyglass-android.apk";
const SOURCE = "https://github.com/pfkellogg/sloop-fm1/tree/smk37-big-screen";
const MODELS = [["pro", "SMK-37 Pro"], ["starrykey", "Starrykey 37 Play"], ["elite", "SMK-37 Elite"], ["mke", "MKE-P37"]];

const hit = (id) => fetch(`${API}/hit/${id}`, { method: "POST" }).catch(() => {});

function Report() {
  const [votes, setVotes] = useState(null);
  const [rev, setRev] = useState({ summary: {}, reviews: [] });
  const [f, setF] = useState({ worked: "", model: "", stars: 0, name: "", text: "", website: "" });
  const [state, setState] = useState(null);   // null | "sending" | "ok" | error text
  const load = () => {
    fetch(`${API}/votes?contest=${CONTEST}`).then((r) => r.json()).then((d) => setVotes(d.counts || {})).catch(() => {});
    fetch(`${API}/reviews?item=${ITEM}`).then((r) => r.json()).then(setRev).catch(() => {});
  };
  useEffect(load, []);
  const sum = (p) => Object.entries(votes || {}).filter(([k]) => k.startsWith(p)).reduce((a, [, n]) => a + n, 0);
  const yes = sum("worked-"), no = sum("failed-"), s = rev.summary[ITEM];

  async function post(path, body) {
    const r = await fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "");
  }
  async function send(e) {
    e.preventDefault();
    if (!f.worked || !f.model || !f.stars) { setState("Please choose your keyboard, worked or did not work, and 1 to 5 stars."); return; }
    if (f.website) { setState("ok"); return; }   // (a bot filled the hidden field)
    setState("sending");
    try {
      const model = MODELS.find((m) => m[0] === f.model)[1];
      await post("/review", { item: ITEM, stars: f.stars, name: f.name, website: "",
                              text: `[${f.worked === "worked" ? "IT WORKED" : "IT DID NOT WORK"}, ${model}] ${f.text}`.trim() });
      await post("/vote", { contest: CONTEST, choice: `${f.worked}-${f.model}` });
      setState("ok"); load();
    } catch (err) {
      setState(err.message || "That didn't go through. Please try again.");
    }
  }
  const big = (on, c) => ({ fontSize: "1.3rem", fontWeight: 700, padding: "16px 22px", borderRadius: 14, border: `3px solid ${c}`, background: on ? c : "#111", color: on ? "#000" : "#fff" });

  return (
    <section className="contest" id="report">
      <h2>Did it work?</h2>
      <p className="lead">
        {votes === null ? "Counting…" : yes + no === 0 ? <b>Nobody has reported yet. You could be the first.</b>
          : <><b>✓ Worked: {yes}</b> &nbsp; <b>✗ Did not work: {no}</b></>}
        {s && s.n > 0 && <> &nbsp; <Stars value={s.avg} /> {s.avg} out of 5</>}
      </p>
      {state === "ok" ? (
        <p className="fyf-sent" role="status"><b>Thank you!</b> Your report is in. {f.worked === "failed" && "Sorry it did not work. See “If it does not start” above."}</p>
      ) : (
        <form className="fyf-form" onSubmit={send}>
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
      {rev.reviews.map((r) => (
        <div key={r.id} style={{ marginTop: 16 }}>
          <Stars value={r.stars} /> <b>{r.name || "Somebody"}</b> · {new Date(r.at * 1000).toLocaleDateString()}
          <p style={{ margin: "4px 0" }}>{r.text}</p>
        </div>
      ))}
    </section>
  );
}

export default function Smk37() {
  const [saved, setSaved] = useState(false);
  const [mine, setMine] = useState(false);
  const ready = saved && mine;
  const BIG = { fontSize: "1.35rem", fontWeight: 700, padding: "18px 26px", display: "inline-block", margin: "0 14px 12px 0", borderRadius: 14, textDecoration: "none",
                background: ready ? "#ffd21f" : "#333", color: ready ? "#000" : "#aaa", pointerEvents: ready ? "auto" : "none" };
  const off = ready ? {} : { "aria-disabled": true, tabIndex: -1 };
  return (
    <div className="lab">
      <h1>SLOOP + Big Screen for the <span className="y">SMK-37</span></h1>
      <div role="note" style={{ border: "4px solid #ff4040", background: "#300", borderRadius: 14, padding: "16px 20px", margin: "16px 0", fontSize: "1.2rem" }}>
        <p style={{ fontSize: "1.8rem", fontWeight: 800, margin: "0 0 8px", color: "#ffd21f" }}>⛔ NOT FOR THE FM-1</p>
        <p style={{ margin: 0 }}>
          Only for the M-VAVE <b>SMK-37 Pro, SMK-37 Elite, MKE-P37</b> and <b>Starrykey 37 Play</b>.<br />
          <b>Use it at your own risk. It is not tested on real hardware.</b> It works in an emulator, a pretend keyboard inside a
          computer. Nobody has tried it on a real one yet. No warranty and no liability.
        </p>
      </div>
      <p className="lead">
        This is SLOOP Pro 2.8.5 with its own original sounds. It also sends the keyboard's little screen to FM-1 Big Screen,
        so you can see it large on your Android tablet, TV or computer, and turn its knobs from there.
      </p>

      <h2>1. Back up first</h2>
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

      <h2>2. Install the firmware</h2>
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

      <h2>3. Get FM-1 Big Screen for Android</h2>
      <p><a style={{ ...BIG, background: "#ffd21f", color: "#000", pointerEvents: "auto" }} href={APK}>Download the Android app</a></p>
      <ol>
        <li>Open this page on your Android tablet or phone, and press <b>Download the Android app</b>.</li>
        <li>Open the file. If Android asks, allow your browser to install apps, then press <b>Install</b>.</li>
        <li>Open FM-1 Big Screen. Plug the keyboard into the tablet with a USB cable, and press <b>Allow</b> if it asks.</li>
        <li>The keyboard's screen should come up large.</li>
      </ol>
      <p>The app is made for the FM-1, and has not been tried with a real SMK-37 either. On a computer: <a href="#/fm1-big-screen">FM-1 Big Screen for Mac, Windows and Linux</a>.</p>

      <h2>If it does not start</h2>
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
