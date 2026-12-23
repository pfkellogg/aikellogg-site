// AcademyCalibrate.jsx: #/academy/calibrate (hidden: no link to it). With an FM-1 running SHRUB V2.70 connected, it
// walks every page Show me needs and records each page header's fingerprint (src/course/shrubCalibrate.js), shows each
// capture big so a person can name it, and gives src/course/shrubPages.json to download. Nothing is saved on the FM-1.
import { useEffect, useRef, useState } from "react";
import { connectFm1, connected, Fm1Driver, Stopped, SIZE, HEAD, HEAD_BITS, sharedScreen, matchPage, HELLO } from "../course/fm1.js";
import { calibrate, nameCycle, pagesFile, SECTIONS, FIRMWARE } from "../course/shrubCalibrate.js";
import CURRENT from "../course/shrubPages.json";

const W = HEAD.x1 - HEAD.x0, H = HEAD.y1 - HEAD.y0 + 1;

function Crop({ bits, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext("2d");
    const img = ctx.createImageData(W, H);
    for (let i = 0; i < HEAD_BITS; i++) { const v = bits[i] ? 255 : 0; img.data.set([v, v, v, 255], i * 4); }
    ctx.putImageData(img, 0, 0);
  }, [bits]);
  return <canvas ref={ref} width={W} height={H} className="cal-crop" role="img" aria-label={label} />;
}

export default function AcademyCalibrate() {
  const [say, setSay] = useState("Connect the FM-1, then press Record all pages.");
  const [link, setLink] = useState(() => (connected() ? connected().output.name : ""));
  const [caps, setCaps] = useState([]);
  const [names, setNames] = useState([]);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState("");
  const drv = useRef(null);
  const canvas = useRef(null);

  useEffect(() => { document.title = "Calibrate Show me · FM-1 Academy"; }, []);
  // the screen, live, and what page it looks like now (with the file in the site, or the one being made)
  useEffect(() => {
    if (!link) return;
    const out = connected().output;
    const hello = setInterval(() => { try { out.send(HELLO); } catch { /* gone */ } }, 900);
    const draw = setInterval(() => {
      if (canvas.current) canvas.current.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(sharedScreen.pixels), SIZE, SIZE), 0, 0);
      const f = sharedScreen.frames.at(-1);
      if (f) {
        const made = caps.length ? pagesFile(caps, names).pages : null;
        setLive(matchPage(f.bits, made || CURRENT.pages) || "(not a recorded page)");
      }
    }, 500);
    return () => { clearInterval(hello); clearInterval(draw); };
  }, [link, caps, names]);

  async function connect() {
    const r = await connectFm1();
    if (!r.ok) { setSay(r.error || "Choose the FM-1 (more than one found): unplug the others."); return; }
    if (!r.canHear) { setSay("Connected, but we can't hear the FM-1: calibration needs its screen."); return; }
    setLink(r.name); setSay(`Connected to ${r.name}. Press Record all pages.`);
  }
  async function run() {
    const c = connected();
    if (!c) return;
    const d = new Fm1Driver(c.output, { screen: sharedScreen });
    drv.current = d;
    setBusy(true); setCaps([]); setNames([]);
    const got = [];
    try {
      await calibrate(d, { onSay: setSay, onCapture: (cap) => { got.push(cap); setCaps([...got]); setNames(got.map((x) => x.guess)); } });
    } catch (e) {
      setSay(e instanceof Stopped ? "Stopped." : `Stopped: ${e.message}`);
    } finally {
      await d.finish();
      setBusy(false);
    }
  }
  const setFirst = (section, first) => {
    const f = nameCycle(section, first);
    let k = 0;
    setNames(caps.map((c, i) => (c.section === section ? f(k++) : names[i])));
  };
  const file = caps.length ? pagesFile(caps, names) : null;
  const text = file ? JSON.stringify(file, null, 1) + "\n" : "";
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    a.download = "shrubPages.json"; a.click();
  };

  return (
    <div className="detail cal">
      <p className="kicker">FM-1 Academy · for the site's owner</p>
      <h1>Calibrate Show me ({FIRMWARE})</h1>
      <p className="lead">Records what each SHRUB page's header looks like, so Show me can tell which page the FM-1 is on.
        It presses buttons and turns PRESETS, never SAVE. It takes about ten minutes; leave the FM-1 alone meanwhile.</p>
      <p className="fm1p-status" role="status" aria-live="polite">{say}</p>
      <div className="row">
        {!link ? <button type="button" className="fm1p-big" onClick={connect}>Connect my FM-1</button>
          : <button type="button" className="fm1p-big" onClick={run} disabled={busy}>Record all pages</button>}
        <button type="button" className="fm1p-big fm1p-stop" onClick={() => { if (drv.current) drv.current.stopped = true; }}>Stop</button>
      </div>
      {link && (
        <div className="cal-live">
          <canvas ref={canvas} width={SIZE} height={SIZE} className="cal-screen" role="img" aria-label="The FM-1's screen" />
          <p>Looks like: <b>{live || "…"}</b> <span className="status">(the file in the site has {Object.keys(CURRENT.pages).length} pages)</span></p>
        </div>
      )}
      {caps.length > 0 && (
        <>
          <h2>Pages recorded ({caps.filter((c) => !c.same).length})</h2>
          <p>Check each name against its picture. ENV, LFO and GLO start on whatever page was used last: if the first
            one is named wrong, choose what it really says, and the rest follow. FX's pages depend on the preset: type their names.</p>
          <ol className="cal-list">
            {caps.map((c, i) => {
              const sec = SECTIONS.find((s) => s.id === c.section);
              const firstOfCycle = sec && sec.cycle && caps.findIndex((x) => x.section === c.section) === i;
              return (
                <li key={i} className={c.same ? "same" : ""}>
                  <Crop bits={c.bits} label={`Capture ${i + 1}, after ${c.button}`} />
                  <span className="cal-after">after {c.button}</span>
                  {c.same ? <span>back at the first page: the cycle is complete (not saved twice)</span>
                    : firstOfCycle ? (
                      <label>It says
                        <select value={names[i]} onChange={(e) => setFirst(c.section, e.target.value)}>
                          {sec.cycle.map((n) => <option key={n}>{n}</option>)}
                        </select>
                      </label>
                    ) : (
                      <label>Name <input value={names[i] || ""} onChange={(e) => setNames(names.map((n, k) => (k === i ? e.target.value : n)))} /></label>
                    )}
                </li>
              );
            })}
          </ol>
          <div className="row">
            <button type="button" className="fm1p-big" onClick={download} disabled={busy}>Download shrubPages.json</button>
            <button type="button" className="ghost" onClick={() => navigator.clipboard.writeText(text).then(() => setSay("Copied."))}>Copy the JSON</button>
          </div>
          <p className="status">Put it in src/course/shrubPages.json and build: Show me then finds pages by itself.</p>
        </>
      )}
    </div>
  );
}
