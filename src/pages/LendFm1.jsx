// LendFm1.jsx: "Lend your FM-1" (#/lend-fm1?room=CODE). Someone with an FM-1 plugs it in, and Patrick's FM-1 Big Screen
// shows it next to the others (testing Big Screen with many real FM-1s). The page joins their FM-1 to the room on the
// relay (remote.aikellogg.com, fm1-remote/relay) and lets only the safe messages through (lab/lendcore.js).
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RELAY, isFm1, lend, roomCount } from "../lab/lendcore.js";

const MAKE = "#/make-big-screen";

export default function LendFm1() {
  const [params] = useSearchParams();
  const room = (params.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  // a local relay, only while testing the page on this computer
  const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const relay = (local && params.get("relay")) || RELAY;
  const testPort = local ? params.get("port") : null;   // tests on this computer: lend this port, never a real FM-1
  const [name, setName] = useState(() => localStorage.getItem("lend-name") || "");
  const [knobs, setKnobs] = useState(false);
  const [ports, setPorts] = useState(null);          // [{id, name}] when there are several to pick from
  const [pick, setPick] = useState("");
  const [st, setSt] = useState(null);                // lendcore's status, copied for React
  const [msg, setMsg] = useState("");
  const [portName, setPortName] = useState("");
  const job = useRef(null);
  const access = useRef(null);
  const [startedAt, setStartedAt] = useState(0);
  const [count, setCount] = useState(null);          // everyone sees it: {now, lent, most}

  useEffect(() => {                                   // while not lending, ask every 10 s (lending: the relay tells us)
    if (!room) return;
    let gone = false;
    const get = () => roomCount(relay, room).then((c) => !gone && c && setCount(c));
    get();
    const t = setInterval(get, 10000);
    return () => { gone = true; clearInterval(t); };
  }, [room, relay]);
  const shown = (st && !st.closed && st.count) || count;

  useEffect(() => () => stop(), []);
  const live = !!st && !st.closed;
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => job.current && setSt({ ...job.current.st }), 1000);   // the counters, once a second
    return () => clearInterval(t);
  }, [live]);

  function stop() {
    if (job.current) { job.current.stop(); job.current = null; }
    for (const i of access.current?.inputs.values() || []) i.onmidimessage = null;
  }

  async function start() {
    setMsg("");
    if (!navigator.requestMIDIAccess) { setMsg("This browser can't talk to an FM-1. Please use Chrome or Edge on a computer."); return; }
    let a;
    try {
      a = await navigator.requestMIDIAccess({ sysex: true });
    } catch {
      setMsg("The browser didn't allow MIDI. Click the icon at the left of the address bar, allow MIDI devices, and try again.");
      return;
    }
    access.current = a;
    const ins = [...a.inputs.values()], outs = [...a.outputs.values()];
    let inp, out;
    if (testPort) {
      inp = ins.find((p) => p.name === testPort);
      out = outs.find((o) => o.name === testPort);
    } else if (pick) {
      inp = ins.find((p) => p.id === pick);
      out = outs.find((o) => o.name === inp?.name) || outs.find((o) => isFm1(o.name));
    } else {
      const fm = ins.filter((p) => isFm1(p.name));
      if (fm.length === 0) {
        setMsg("No FM-1 found. Plug it in with a USB cable that carries data, turn it on, and try again.");
        if (ins.length) setPorts(ins.map((p) => ({ id: p.id, name: p.name })));
        return;
      }
      if (fm.length > 1) { setPorts(fm.map((p) => ({ id: p.id, name: p.name }))); setMsg("Several found: pick your FM-1, then Lend again."); return; }
      inp = fm[0];
      out = outs.find((o) => o.name === inp.name) || outs.find((o) => isFm1(o.name));
    }
    if (!inp || !out) { setMsg("Couldn't open that FM-1 both ways. Unplug it, plug it back in, and try again."); return; }
    localStorage.setItem("lend-name", name);
    const ws = new WebSocket(`${relay}/room/${room}?role=lend&name=${encodeURIComponent(name)}&knobs=${knobs ? 1 : 0}`);
    setStartedAt(Date.now());
    const j = lend({ ws, knobs, send: (m) => out.send(m), on: (s) => setSt({ ...s }) });
    job.current = j;
    inp.onmidimessage = (e) => j.fromFm1(e.data);
    setPortName(inp.name);
    setSt({ ...j.st });
    ws.onerror = () => setMsg("Couldn't reach Patrick's Big Screen. Check your internet and try again.");
  }

  if (!room)
    return (
      <div className="detail lend">
        <p className="kicker">M-VAVE FM-1 · FM-1 Big Screen</p>
        <h1>Lend your FM-1</h1>
        <p className="lead">This page needs the link Patrick sent you (it ends with <code>?room=</code> and a code). Please open that link.</p>
      </div>
    );

  const on = st && !st.closed;
  const waiting = on && st.host && !st.mirror && Date.now() - startedAt > 10000;
  return (
    <div className="detail lend">
      <p className="kicker">M-VAVE FM-1 · FM-1 Big Screen · room {room}</p>
      <h1>Lend your FM-1</h1>
      {shown && (
        <div className="lend-count" aria-live="polite">
          <div><b>{shown.now}</b><span>FM-1{shown.now === 1 ? "" : "s"} on the Big Screen now</span></div>
          <div><b>{shown.lent}</b><span>lent so far</span></div>
          <div><b>{shown.most}</b><span>most at once</span></div>
        </div>
      )}
      <p className="lead">
        <b>Help test FM-1 Big Screen with many real FM-1s.</b> Plug your FM-1 into this computer and press Lend. Patrick's
        FM-1 Big Screen shows its screen next to the others, from wherever you are. Keep this page open while you lend it.
      </p>

      {!on && (
        <section className="contest">
          <ol>
            <li>Your FM-1 needs a <b>Big Screen firmware</b> (any one from <a href={MAKE}>Big Screen FWs</a>).</li>
            <li>Plug it into this computer with USB and turn it on. Use <b>Chrome or Edge</b>.</li>
            <li>Press <b>Lend my FM-1</b>. The browser asks to use MIDI devices: allow it.</li>
          </ol>
          <div className="fyf-form">
            <label>Your first name or city (Patrick sees it)
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Ana, Bogotá…" autoComplete="off" />
            </label>
            <label className="lend-check">
              <input type="checkbox" checked={knobs} onChange={(e) => setKnobs(e.target.checked)} />
              Let Patrick turn my knobs and press my buttons from his Big Screen (to test Big Knobs and the lock)
            </label>
            {ports && (
              <label>Which one is your FM-1?
                <select value={pick} onChange={(e) => setPick(e.target.value)}>
                  <option value="">Pick…</option>
                  {ports.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            )}
          </div>
          <div className="row"><button onClick={start}>Lend my FM-1</button></div>
          {msg && <p className="status" role="alert">{msg}</p>}
        </section>
      )}

      {st && (
        <section className="contest" aria-live="polite">
          <h2>{st.closed ? "Stopped" : !st.joined ? "Connecting…" : st.host ? "You're lending your FM-1" : "Waiting for Patrick's Big Screen"}</h2>
          <ul className="lend-st">
            <li>FM-1: <b>{portName}</b></li>
            <li>Big Screen: <b>{st.mirror ? `your FM-1 is sending its screen (${st.mirror})` : "no screen from your FM-1 yet"}</b></li>
            <li>Sent: {(st.bytesOut / 1024).toFixed(0)} KB · asked by Big Screen: {st.toFm1} · blocked: {st.blocked}</li>
            {st.closed && st.why && <li>Why: {st.why}</li>}
          </ul>
          {waiting && (
            <p className="status" role="alert">
              Your FM-1 isn't sending its screen. It needs a firmware with Big Screen in it: pick yours on{" "}
              <a href={MAKE}>Big Screen FWs</a>, install it, and lend it again.
            </p>
          )}
          <div className="row">
            {on ? <button onClick={() => { stop(); setSt((s) => ({ ...s, closed: true })); }}>Stop lending</button>
                : <button onClick={() => { setSt(null); }}>Lend again</button>}
          </div>
        </section>
      )}

      <section>
        <h2>What goes over the internet</h2>
        <ul>
          <li><b>From your FM-1 to Patrick:</b> its screen, its name and version, its lit keys and buttons, and notes you play on it.</li>
          <li><b>From Patrick to your FM-1:</b> only "show me your screen" and "what's your name". If you ticked the box, also knob
            turns and button presses. <b>Never</b> firmware installs, settings, volume or notes: this page blocks them (the "blocked" count).</li>
          <li>It all goes through a relay on aikellogg.com, so nobody sees your internet address. Patrick sees the name you typed, only while you lend.</li>
          <li><b>The only thing kept:</b> a count of how many FM-1s were lent, the most at once, and which firmwares they ran
            ("SLOOP 2.8.5", "Arctic Scream"…). Not your name, city, address or when. Your screen and notes aren't recorded.</li>
          <li>Stop any time: press Stop lending, close this page, or unplug the FM-1.</li>
        </ul>
      </section>
    </div>
  );
}
