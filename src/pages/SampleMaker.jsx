// SampleMaker.jsx: make your own sound for the FM-1, two ways. Tier 1: a short sound (up to 7.4 s) into one of SLOOP's
// user sample slots, so the FM-1 plays it by itself. Tier 2: a long or rich sound at full quality, played by FM-1 Big
// Screen (and later the FM-1 Roadee) while the FM-1's keys trigger it. Record it with a microphone (or the FM-1's own
// sound), drop in a file, or start from our Mellotron flute. Free.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { connect, look, presetPlan, install, backup } from "../lab/sloopslots.js";
import { SlotSound } from "../lab/slotsound.js";
import {
  RATE, MAX_SECONDS, toSlotRate, findSound, toInt16, buildSlot, slotName, presetFor,
  STRIP_RATE, MAX_STRIP_SECONDS, soundId, makeStrips, zipStore,
} from "../lab/samplemaker.js";

const NOTE = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const noteName = (m) => NOTE[m % 12] + (Math.floor(m / 12) - 1);
const FLUTE = "sample-maker/mellotron-flute-c4.flac";
const KEYS = "awsedftgyhujk";                                // the computer keys play C4 .. C5

function save(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}

export default function SampleMaker() {
  const ac = useRef(null), out = useRef(null);
  const audio = () => {
    if (!ac.current) {
      ac.current = new (window.AudioContext || window.webkitAudioContext)();
      out.current = ac.current.createGain(); out.current.gain.value = 0.9; out.current.connect(ac.current.destination);
    }
    if (ac.current.state === "suspended") ac.current.resume();
    return ac.current;
  };

  // the sound: full quality (src, at the browser's rate) and at the slot's rate (x22)
  const [src, setSrc] = useState(null), [x22, setX22] = useState(null), [from, setFrom] = useState("");
  const [start, setStart] = useState(0), [end, setEnd] = useState(0);
  const [name, setName] = useState("MY SOUND"), [root, setRoot] = useState(60), [loop, setLoop] = useState(false);
  const [msg, setMsg] = useState("");

  const take = async (buf, label) => {
    const mono = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).forEach((v, i) => { mono[i] += v / buf.numberOfChannels; });
    const s = { x: mono, rate: buf.sampleRate };
    const y = await toSlotRate(buf);
    const [a, b] = findSound(mono);
    setSrc(s); setX22(y); setFrom(label);
    setStart(a / s.rate); setEnd(b / s.rate);
    setMsg(`Got it: ${label}, ${(buf.duration).toFixed(1)} seconds. The silence before and after is already trimmed.`);
  };
  const openFile = async (file) => {
    if (!file) return;
    try { await take(await audio().decodeAudioData(await file.arrayBuffer()), file.name); setName(slotName(file.name.replace(/\.[^.]+$/, ""))); }
    catch { setMsg("That file couldn't be read: try a WAV, MP3, FLAC or M4A."); }
  };
  const tryFlute = async () => {
    setMsg("Loading our Mellotron flute…");
    const r = await fetch(FLUTE);
    await take(await audio().decodeAudioData(await r.arrayBuffer()), "our Mellotron flute (C4)");
    setName("MY FLUTE"); setRoot(60); setLoop(true);
  };

  // recording: any input (a microphone, or the FM-1's own USB sound to sample the FM-1 itself)
  const [inputs, setInputs] = useState([]), [inputId, setInputId] = useState("");
  const [rec, setRec] = useState(null), [recT, setRecT] = useState(0);
  const listInputs = async () => {
    const d = (await navigator.mediaDevices.enumerateDevices()).filter((x) => x.kind === "audioinput");
    setInputs(d);
    if (!inputId && d.length) setInputId((d.find((x) => /FM-?1|Felucca|SLOOP/i.test(x.label)) || d[0]).deviceId);
  };
  const startRec = async () => {
    try {
      audio();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: inputId ? { exact: inputId } : undefined,
        echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
      await listInputs();
      const mr = new MediaRecorder(stream), chunks = [], t0 = Date.now();
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop()); clearInterval(tick); setRec(null);
        try { await take(await audio().decodeAudioData(await new Blob(chunks).arrayBuffer()), "your recording"); }
        catch { setMsg("The recording couldn't be read: try again."); }
      };
      const tick = setInterval(() => { const s = (Date.now() - t0) / 1000; setRecT(s); if (s >= MAX_STRIP_SECONDS) mr.stop(); }, 100);
      mr.start(); setRec(mr); setRecT(0); setMsg("Recording… play or sing, then press Stop.");
    } catch { setMsg("The browser couldn't open that input: allow the microphone (the lock by the address), then try again."); }
  };
  useEffect(() => { if (navigator.mediaDevices?.enumerateDevices) listInputs(); }, []);   // eslint-disable-line

  const len = Math.max(0, end - start);
  const fits = len <= MAX_SECONDS + 0.001;

  // tier 1's exact bytes (what the FM-1 gets), and a player for them
  const slot = () => {
    const s = toInt16(x22, Math.floor(start * RATE), Math.floor(end * RATE));
    const { hdr, data } = buildSlot(s, name, root, loop ? 2 : 0);
    return { hdr, data, sound: presetFor(loop) };
  };

  // the waveform, with the part that's kept
  const cv = useRef(null);
  useEffect(() => {
    const c = cv.current; if (!c || !src) return;
    const g = c.getContext("2d"), W = c.width, H = c.height, n = src.x.length, dur = n / src.rate;
    g.fillStyle = "#12121a"; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(255,200,60,.16)"; g.fillRect(start / dur * W, 0, len / dur * W, H);
    g.strokeStyle = "#7fd4ff"; g.beginPath();
    for (let px = 0; px < W; px++) {
      let m = 0; const a = Math.floor(px / W * n), b = Math.floor((px + 1) / W * n);
      for (let i = a; i < b; i++) m = Math.max(m, Math.abs(src.x[i]));
      g.moveTo(px, H / 2 - m * H / 2); g.lineTo(px, H / 2 + m * H / 2);
    }
    g.stroke();
    const cut = Math.min(end, start + MAX_SECONDS);
    if (!fits) { g.fillStyle = "rgba(240,90,90,.25)"; g.fillRect(cut / dur * W, 0, (end - cut) / dur * W, H); }
    g.fillStyle = "#ffc83c"; g.fillRect(start / dur * W - 2, 0, 4, H); g.fillRect(end / dur * W - 2, 0, 4, H);
  }, [src, start, end, len, fits]);

  // play: tier 1 as the FM-1 will (the slot's own bytes), tier 2 at full quality
  const voices = useRef(new Map());
  const play = (midi, tier) => {
    if (!src) return;
    const ctx = audio();
    if (tier === 1) {
      const snd = new SlotSound(ctx, out.current, slot(), "held");
      const v = snd.down(midi);
      if (!loop) v.src.loop = false;
      voices.current.set(midi, { up: () => snd.up(v) });
    } else {
      const a = Math.floor(start * src.rate), b = Math.floor(Math.min(end, start + MAX_STRIP_SECONDS) * src.rate);
      const buf = ctx.createBuffer(1, Math.max(1, b - a), src.rate);
      buf.copyToChannel(src.x.slice(a, b), 0);
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = buf; s.playbackRate.value = 2 ** ((midi - root) / 12); s.connect(g).connect(out.current); s.start();
      voices.current.set(midi, { up: () => { g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); s.stop(ctx.currentTime + 0.3); } });
    }
  };
  const stop = (midi) => { const v = voices.current.get(midi); if (v) { v.up(); voices.current.delete(midi); } };
  const [tier, setTier] = useState(1);
  useEffect(() => {
    const down = (e) => {
      if (e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      const i = KEYS.indexOf(e.key.toLowerCase()); if (i >= 0) play(60 + i, tier);
    };
    const up = (e) => { const i = KEYS.indexOf(e.key.toLowerCase()); if (i >= 0) stop(60 + i); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  });

  // tier 1: onto the FM-1 (SLOOP)
  const [link, setLink] = useState(null), [fm1, setFm1] = useState(null), [smp, setSmp] = useState(3);
  const [busy, setBusy] = useState(false), [zipBusy, setZipBusy] = useState(false), [doBackup, setDoBackup] = useState(true), [status, setStatus] = useState("");
  const findFm1 = async () => {
    setBusy(true); setStatus("Looking for the FM-1… If Chrome asks to let this page use MIDI devices, choose Allow.");
    try {
      const l = await connect(), f = await look(l);
      setLink(l); setFm1(f);
      const empty = f.samples.findIndex((s) => !s.zones);
      if (empty >= 0) setSmp(empty);
      setStatus(f.sloop ? `Connected: ${f.version}.` : `This FM-1 runs "${f.version}". The slots belong to SLOOP: install SLOOP with Big Screen first.`);
    } catch (err) { setStatus(err.message); }
    setBusy(false);
  };
  const putOnFm1 = async () => {
    setBusy(true);
    try {
      const files = slot(), nm = slotName(name);
      const pre = presetPlan(fm1, [nm])[nm];
      if (pre === null || pre === undefined) throw new Error("All 32 user presets are used: free one on the FM-1 (SAVE > USER > ERASE), then try again.");
      if (doBackup) {
        const bk = await backup(link, fm1.version, (f) => setStatus(`Backing up your FM-1 first… ${Math.round(f * 100)}%`));
        save(new Blob([JSON.stringify(bk)], { type: "application/json" }), `fm1-sloop-backup-${bk.date.slice(0, 19).replace(/[:T]/g, "-")}.json`);
      }
      await install(link, files, nm, smp, pre, (f) => setStatus(`${nm} into USR${smp + 1} · ${Math.round(f * 100)}%`));
      setFm1(await look(link));
      setStatus(`Done: ${nm} is in USR${smp + 1}, with a user preset of the same name.${doBackup ? " Your backup went to your Downloads folder first." : ""} On the FM-1, SELECT reaches it after the factory presets.`);
    } catch (err) { setStatus(err.message); }
    setBusy(false);
  };

  // tier 2: the file for Big Screen (and the Roadee)
  const [zipNote, setZipNote] = useState("");
  const makeZip = async () => {
    setZipBusy(true);
    try {
      const id = soundId(name);
      const files = await makeStrips(src.x, src.rate, Math.floor(start * src.rate), Math.floor(end * src.rate), root,
        (f) => setZipNote(`Making 35 keys at full quality… ${Math.round(f * 100)}%`));
      const z = zipStore(files);
      save(z, `mellotron-${id}.zip`);
      setZipNote(`Saved mellotron-${id}.zip (${(z.size / 1048576).toFixed(1)} MB) to your Downloads folder. Open FM-1 Big Screen on the Mac: it adds the sound by itself, and it's in the Sound menu as "${id[0].toUpperCase() + id.slice(1)}".`);
    } catch (err) { setZipNote(err.message); }
    setZipBusy(false);
  };

  const Keys = ({ t }) => (
    <div className="smk-keys" role="group" aria-label={t === 1 ? "Play it as the FM-1 will" : "Play it at full quality"}>
      {Array.from({ length: 13 }, (_, i) => 60 + i).map((m, i) => (
        <button key={m} className={NOTE[m % 12].includes("#") ? "blk" : ""} disabled={!src} aria-label={noteName(m)}
          onPointerDown={() => { setTier(t); play(m, t); }} onPointerUp={() => stop(m)} onPointerLeave={() => stop(m)}>
          {NOTE[m % 12]}<small>{KEYS[i].toUpperCase()}</small>
        </button>
      ))}
    </div>
  );

  return (
    <div className="detail smk">
      <p className="kicker">M-VAVE FM-1 · SLOOP · FM-1 Big Screen · free</p>
      <h1>Sample Maker</h1>
      <p className="lead">
        Make your own sound for the FM-1. Record it with a microphone, drop in a file, or start from our Mellotron flute.
        A short sound goes right into the FM-1. A long or rich one plays at full quality on FM-1 Big Screen, and the FM-1's
        keys still play it.
      </p>

      <h2>1. Your sound</h2>
      <div className="smk-row">
        <button className="btn" onClick={tryFlute} disabled={!!rec}>Try our Mellotron flute</button>
        <label className="btn">Choose a file…<input type="file" accept="audio/*" hidden onChange={(e) => openFile(e.target.files[0])} /></label>
        {!rec
          ? <button className="btn" onClick={startRec}>● Record</button>
          : <button className="btn smk-rec" onClick={() => rec.stop()}>■ Stop ({recT.toFixed(1)} s)</button>}
        {inputs.length > 0 && (
          <label>From <select value={inputId} onChange={(e) => setInputId(e.target.value)}>
            {inputs.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || "a microphone"}</option>)}
          </select></label>
        )}
      </div>
      <p className="smk-small">Tip: pick the FM-1 itself under "From" (its USB sound) to sample the FM-1's own sounds.</p>
      {msg && <p className="smk-msg" role="status">{msg}</p>}

      {src && (
        <>
          <h2>2. Trim it and name it</h2>
          <canvas ref={cv} width={900} height={140} className="smk-wave" aria-label={`Waveform; kept part ${start.toFixed(2)} to ${end.toFixed(2)} seconds`} />
          <div className="smk-grid">
            <label>Start <input type="range" min={0} max={src.x.length / src.rate} step={0.01} value={start}
              onChange={(e) => setStart(Math.min(+e.target.value, end - 0.05))} /> {start.toFixed(2)} s</label>
            <label>End <input type="range" min={0} max={src.x.length / src.rate} step={0.01} value={end}
              onChange={(e) => setEnd(Math.max(+e.target.value, start + 0.05))} /> {end.toFixed(2)} s</label>
            <label>Name <input value={name} maxLength={8} onChange={(e) => setName(e.target.value.toUpperCase())} /></label>
            <label>It sounds as recorded on <select value={root} onChange={(e) => setRoot(+e.target.value)}>
              {Array.from({ length: 49 }, (_, i) => 36 + i).map((m) => <option key={m} value={m}>{noteName(m)}</option>)}
            </select></label>
            <label><input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> Repeat it while the key is held (on the FM-1)</label>
          </div>
          <p className={fits ? "smk-ok" : "smk-warn"}>
            {len.toFixed(2)} seconds kept. {fits
              ? `It fits on the FM-1 (up to ${MAX_SECONDS.toFixed(1)} s): use either way below.`
              : `Longer than the FM-1 holds (${MAX_SECONDS.toFixed(1)} s): the FM-1 gets the first ${MAX_SECONDS.toFixed(1)} s (red shows what's left out). Big Screen plays all of it.`}
          </p>

          <div className="smk-tiers">
            <section className="smk-tier">
              <h2>3a. On the FM-1 itself</h2>
              <p>For short sounds. The FM-1 plays it with no computer attached: 22 kHz, the way SLOOP stores sounds. Needs
                SLOOP (with Big Screen) on the FM-1, and Chrome or Edge.</p>
              <p className="smk-small">Play it as the FM-1 will (keys, or A to K on your keyboard):</p>
              <Keys t={1} />
              {!fm1
                ? <button className="btn" onClick={findFm1} disabled={busy}>Connect my FM-1</button>
                : (
                  <>
                    <div className="smk-slots">
                      {fm1.samples.map((s) => (
                        <button key={s.slot} className={smp === s.slot ? "on" : ""} onClick={() => setSmp(s.slot)}>
                          USR{s.slot + 1}<small>{s.zones ? s.name : "empty"}</small>
                        </button>
                      ))}
                    </div>
                    <label><input type="checkbox" checked={doBackup} onChange={(e) => setDoBackup(e.target.checked)} /> Back up my FM-1 first (recommended)</label>
                    <button className="btn" onClick={putOnFm1} disabled={busy || !fm1.sloop}>
                      Put {slotName(name)} into USR{smp + 1}{fm1.samples[smp]?.zones ? ` (replaces ${fm1.samples[smp].name})` : ""}
                    </button>
                  </>
                )}
              {status && <p className="smk-msg" role="status">{status}</p>}
            </section>

            <section className="smk-tier">
              <h2>3b. On FM-1 Big Screen</h2>
              <p>For long or rich sounds: full quality (44.1 kHz), up to {MAX_STRIP_SECONDS} seconds, the FM-1's keys play
                it through your computer. Makes a sound file for the{" "}
                <Link to="/fm1-big-screen">FM-1 Big Screen</Link> app, like its own 41 sounds.</p>
              <p className="smk-small">Play it at full quality:</p>
              <Keys t={2} />
              <button className="btn" onClick={makeZip} disabled={zipBusy}>Make it for Big Screen</button>
              {zipNote && <p className="smk-msg" role="status">{zipNote}</p>}
              <p className="smk-small">Mac and Windows: the app finds it in your Downloads folder by itself. Android: the
                next version adds "Add a sound from a file". The FM-1 Roadee will play the same file from its microSD card.</p>
            </section>
          </div>
        </>
      )}

      <h2>Which one?</h2>
      <ul>
        <li>Up to 7 seconds, and you want it on stage with nothing else: put it on the FM-1.</li>
        <li>Longer, or you want every bit of the quality: make it for Big Screen. The FM-1 is the keyboard, the computer is the sound.</li>
        <li>Both: do both. The FM-1 keeps its short copy, and Big Screen plays the full one when it's connected.</li>
      </ul>

      <h2>How this compares with RemoteFM1</h2>
      <p>
        <a href="https://remotefm1.com/" target="_blank" rel="noreferrer">RemoteFM1</a>, by Quixotic7, is a different idea and a
        fine one: you install the RemoteFM1 firmware, and the FM-1 becomes a panel (keys, knobs, screen) for a firmware that
        runs on your computer, phone or browser. Some of those firmwares read a folder of samples on the computer.
      </p>
      <p>
        Here the FM-1 keeps its own firmware (SLOOP) and keeps making its own sound. A short sample lives inside the FM-1, and a
        long one plays on Big Screen beside it, so you can use both at once and nothing has to be reflashed. If you'd rather run
        your firmwares on a computer, try RemoteFM1. There's a Big Screen build of it on our{" "}
        <Link to="/bigscreen-fws">Big Screen FWs</Link> page.
      </p>

      <p className="smk-small">
        Made by AIKellogg. The FM-1 slot format is SLOOP's own (Leo Kuroshita, @kurogedelic), and SLOOP's web editor can load
        WAV files too. M-VAVE and FM-1 are trademarks of their owner. Not made or endorsed by them.
      </p>
    </div>
  );
}
