// InfektDesk.jsx: the learner's own FM-1 with InfeKt-FM1 on it (infektLink.js): what its screen says, in large print and read
// aloud if they like, the patterns, and the settings of the page they have open. And the page finder: every page with its real
// screen (public/infekt-course/screens, drawn by InfeKt-FM1 1.32.2's own code; the numbers in them are only an example).
import { useEffect, useRef, useState } from "react";
import { isPaused, setPaused, valueOf } from "./infektLink.js";
import DATA from "./infektData.json";
import { rich, tx } from "./i18n.js";

const KNOBS = Object.fromEntries(DATA.pages);
// [the button to press, its menu's blocks in order]
export const MENUS = [
  ["HOME", ["HOME"]], ["SEL", ["FILTER 1", "FILTER 2", "FLT MODES", "FILT VELO"]], ["SEL ×2", ["OSC 1", "OSC 2", "OSC 3", "MIX", "MIX 2", "FM/SYNC", "VOICE", "BEND"]],
  ["ENV", ["AMP ENV", "FILT ENV", "SLOPES"]], ["LFO", ["LFO 1", "LFO 1 SET", "LFO 1 MOD", "LFO 2", "LFO 2 SET", "LFO 2 MOD", "LFO 3", "LFO 3 SET"]], ["EDIT", ["SLOT 1"]],
  ["FX", ["DLY/REV", "DELAY", "DELAY MOD", "REVERB", "SHIMMER", "PHASER", "CHORUS", "DIST", "LEVEL"]], ["ARP", ["ARP", "GROOVE"]], ["PLAY", ["PLAY MODE"]],
  ["SEQ", ["SEQ A", "DRUMS", "DRUM KIT", "LAUNCHER"]], ["GLO", ["GLO"]],
];
const EXTRA = { "SEQ A": ["LENGTH", "BASE", "PATTERN", "CLEAR / UNDO"], DRUMS: ["LENGTH", "DIV", "PATTERN", "CLEAR / UNDO"], "DRUM KIT": ["LEVEL", "TUNE", "DECAY", "SWEEP"], LAUNCHER: ["SEQ A", "SEQ B", "DRUMS", "REP"], HOME: ["CUTOFF", "RESO", "ATTACK", "RELEASE"], "PLAY MODE": ["CUTOFF", "RESO", "ATTACK", "RELEASE"], "SLOT 1": ["SOURCE", "DEST", "AMOUNT"] };
const file = (b) => b.replace(/[^A-Z0-9]+/g, "-");
const START = { panel: "HOME", sounds: "HOME", osc: "OSC 1", mix: "MIX", filter: "FILTER 1", filters2: "FILTER 2", env: "AMP ENV", lfo: "LFO 1", matrix: "SLOT 1", fm: "FM/SYNC", fx: "DLY/REV", shimmer: "SHIMMER", voice: "VOICE", play: "PLAY MODE", arp: "ARP", seq: "SEQ A", rec: "SEQ A", drums: "DRUMS", launcher: "LAUNCHER", parts: "GLO", save: "HOME" };
const BLOCKS = MENUS.flatMap(([, b]) => b);

/** The page the FM-1 has open, as the finder knows it ("" when it is a list or a page without a picture). */
function openPage() {
  const p = valueOf("Page") ? valueOf("Page").text : "", last = p.split(", ").pop();
  if (/^DRUM KIT/.test(p)) return "DRUM KIT";
  if (p === "SEQ B") return "SEQ A";
  return p === "GLOBAL" ? "GLO" : BLOCKS.includes(p) ? p : BLOCKS.includes(last) ? last : "";
}

function Row({ name, color, on, len, more }) {
  const n = Math.min(32, Math.max(16, len || 16));
  return (
    <li style={{ "--c": color }}>
      <b className="ld-n">{name}</b><span className="ld-name">{more}</span>
      <span className="ld-steps" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }} role="img" aria-label={tx("Steps with a sound: {0}", [on.join(", ") || tx("none")])}>
        {Array.from({ length: n }, (_, s) => <i key={s} className={`${on.includes(s + 1) ? "on" : ""}${s % 4 === 0 ? " beat" : ""}${s >= (len || 16) ? " off" : ""}`} />)}
      </span>
    </li>
  );
}

export default function InfektDesk({ fw, lesson = "" }) {
  const [at, setAt] = useState(START[lesson] || "HOME");
  const [aloud, setAloud] = useState(false);
  const last = useRef("");
  useEffect(() => { setAt(START[lesson] || "HOME"); }, [lesson]);
  const open = fw ? openPage() : "";
  useEffect(() => { if (open) setAt(open); }, [open]);         // the finder follows the FM-1
  const words = fw ? fw.screen : "";
  const speak = (s) => { const y = window.speechSynthesis; if (!y || !s) return; y.cancel(); const u = new SpeechSynthesisUtterance(s.replace(/~/g, "changed ")); u.lang = "en-US"; y.speak(u); };
  useEffect(() => () => { if (window.speechSynthesis) window.speechSynthesis.cancel(); }, []);
  useEffect(() => {                                           // read aloud: a new page once, after it has settled
    if (!aloud || !words) return undefined;
    const key = words.split(". ")[0];
    if (key === last.current) return undefined;
    const t = setTimeout(() => { last.current = key; speak(words.slice(0, 160)); }, 500);
    return () => clearTimeout(t);
  }, [aloud, words]);
  const menu = MENUS.find(([, b]) => b.includes(at)), names = KNOBS[at] || EXTRA[at] || [], d = fw ? fw.desk : {};
  const show = (n) => { const v = KNOBS[at] && n && fw ? valueOf(`${at} ${n}`) : null; return v ? String(v.text) : ""; };
  const v = (n) => (valueOf(n) ? valueOf(n).text : "…");
  return (
    <section className="ld" aria-labelledby="ld-h">
      <div className="ld-top">
        <h2 id="ld-h">{fw ? tx("Your FM-1 right now") : tx("Find a page")}</h2>
        {fw && <span className="ld-live">{rich("<0/> {0} · {1}", [isPaused() ? tx("Paused") : tx("Live"), fw.version], [<i aria-hidden="true" />])}</span>}
        {fw && <button type="button" className="btn ghost" aria-pressed={isPaused()} onClick={() => setPaused(!isPaused())}>{isPaused() ? tx("Go on") : tx("Pause")}</button>}
      </div>
      {fw && <p className="s1-now">{rich("Preset: <0>{0}</0> · {1} BPM", [`${v("Preset")} ${v("Sound name")}`, v("Tempo")], [<b />])}</p>}
      {fw && words && (
        <div className="ik-say">
          <p className="ik-words" lang="en">{words}</p>
          <button type="button" className="btn" onClick={() => speak(words)}>{tx("🔊 Read it aloud")}</button>{" "}
          <button type="button" className="btn ghost" aria-pressed={aloud} onClick={() => { last.current = ""; setAloud(!aloud); }}>{aloud ? tx("Reading every new page: on") : tx("Read every new page aloud")}</button>
        </div>)}
      {fw && (d.A || d.B || d.D) && <ol className="ld-tracks">
        {d.A && <Row name="A" color="#ff5a4d" on={d.A.on} len={d.A.len} more={tx("{0} steps", [d.A.len])} />}
        {d.B && !d.B.none && <Row name="B" color="#58d98a" on={d.B.on} len={d.B.len} more={tx("{0} steps", [d.B.len])} />}
        {d.D && Object.entries(d.D.on).filter(([k, x]) => x.length || k === d.D.inst).map(([k, x]) => <Row key={k} name={k} color="#f2c04c" on={x} len={d.D.len} more={k === d.D.inst ? tx("chosen") : ""} />)}
      </ol>}
      <p>{fw ? tx("The picture follows your FM-1. You can also press a button here and look around.") : tx("Press a button here, as on the FM-1. Press it again for its next page.")}</p>
      <div className="s1-btns" role="group" aria-label={tx("The FM-1's buttons")}>{MENUS.map(([b, of]) => <button key={b} type="button" className="btn ghost" aria-pressed={b === menu[0]} onClick={() => setAt(b === menu[0] ? of[(of.indexOf(at) + 1) % of.length] : of[0])}>{b}</button>)}</div>
      <div className="s1-page">
        <img src={`/infekt-course/screens/${file(at)}.png`} width="360" height="360" alt={tx("InfeKt's screen: {0}", [at])} />
        <div aria-live="polite">
          <h3>{at} <small>{menu[0]} {menu[1].indexOf(at) + 1}/{menu[1].length}</small></h3>
          {names.length > 0 && <ol className="s1-knobs">{names.map((n, i) => (n ? <li key={i}><span>{tx("KNOB {0}", [i + 1])}</span> <b>{n}</b>{show(n) ? <em>{show(n)}</em> : null}</li> : null))}</ol>}
          <p className="status">{tx("The numbers in the picture are an example.")}</p>
        </div>
      </div>
    </section>
  );
}
