// S1vaveDesk.jsx: what the learner's own FM-1 reports with S1Vave on it (s1vaveLink.js): the preset, the tempo, both tracks'
// steps and the settings of the page picked in the finder. And the page finder: S1Vave's 25 pages and 5 sequencer views, each with
// its real screen (public/s1vave-course/screens, drawn by S1Vave V3.0's own code; the numbers in them are only an example).
import { useEffect, useState } from "react";
import { isPaused, setPaused, valueOf } from "./s1vaveLink.js";
import { rich, tx } from "./i18n.js";

// [button, page, title, the names s1vaveLink.js reports for KNOB 1 to 4 (0: that knob isn't reported)]
export const PAGES = [
  ["HOME", 1, "PERFORM", ["CUTOFF", "RESO", "ENV AMT", "PORTA T"]], ["HOME", 2, "FILTER", ["FLT COL", "FLT LFO", "KEY TRK", "ENV AMT"]],
  ["EDIT", 1, "OSC CORE", ["RANGE", "SQR LVL", "SAW LVL", "SUB LVL"]], ["EDIT", 2, "OSC 2", ["O2 WAVE", "O2 SEMI", "O2 DETN", "O2 LVL"]],
  ["EDIT", 3, "OSC MOD", ["OSC SYNC", "FM DPTH", "RINGMOD", "O2 SHP"]], ["EDIT", 4, "SUB/NOISE", ["SUB TYP", "NOISE", "NOI MOD", "FINE"]],
  ["EDIT", 5, "OSC DRAW", ["DRAW SW", "DRW MLT", 0, 0]], ["EDIT", 6, "OSC CHOP", ["OVRTONE", "COMB", 0, 0]],
  ["ENV", 1, "ENVELOPE", ["ATTACK", "DECAY", "SUSTAIN", "RELEASE"]], ["ENV", 2, "ENV / PWM", ["ENV TRG", "AMP MOD", "PWM SRC", "PW/DUTY"]],
  ["LFO", 1, "LFO", ["LFO RATE", "LFO WAVE", "LFO SYNC", "LFO FAST"]], ["LFO", 2, "LFO MOD", ["LFO PITCH", "FLT LFO", "L2 POL", "LFO KEY TRG"]], ["LFO", 3, "LFO 2", ["L2 RTE", "L2 WAV", "L2 TGT", "L2 AMT"]],
  ["FX", 1, "FX MIX", ["CHORUS", "DLY LVL", "REV LVL", "DLY TIM"]], ["FX", 2, "DELAY", ["DLY LVL", "DLY TIM", "DLY FB", "DLY MOD"]], ["FX", 3, "REVERB", ["REV LVL", "REV TIM", "REV TYP", "PRE-DLY"]],
  ["SEL", 1, "STEREO", ["SPREAD", "DETUNE"]], ["SEL", 2, "ADV SLOT", ["FX MODE", "FX AMT", "FX MIX"]], ["SEL", 3, "PHASER", ["PHR TYP", "PHR MIX", "PHR SPD", "PHR MOD"]],
  ["GLO", 1, "VOICE", ["VOICING", "PORTA M", "TRANSP", "VOLUME"]], ["GLO", 2, "CHORD", ["VOICING", 0, 0, 0]], ["GLO", 3, "GLOBAL", ["Tempo", 0, 0, 0]], ["GLO", 4, "SYSTEM", [0, 0, 0, 0]],
  ["ARP", 1, "ARPEGGIO", ["ARP", "HOLD", "ARP TYPE", "ARP RATE"]], ["ARP", 2, "ARP CONFIG", ["NOTE PRI"]],
  ["SEQ", 1, "TRACKS", []], ["SEQ", 2, "STEPS", []], ["SEQ", 3, "STEP+", []], ["SEQ", 4, "TRACK", []], ["SEQ", 5, "PATTERNS", []],
];
const BUTTONS = ["HOME", "EDIT", "ENV", "LFO", "FX", "SEL", "GLO", "ARP", "SEQ"];
// the page a lesson is about, open when the lesson opens
const START = { osc: "EDIT-1", filter: "HOME-2", env: "ENV-1", lfo: "LFO-1", osc2: "EDIT-2", lfo2: "LFO-3", draw: "EDIT-5", fx: "FX-1", colour: "SEL-1", voice: "GLO-1", arp: "ARP-1", seq: "SEQ-2", tracks: "SEQ-1" };

function Steps({ t, i }) {
  const n = Math.min(32, Math.max(16, t.len)), on = t.steps.map((s) => s.notes.length > 0 && !s.off);
  return (
    <li className={t.mute ? "mute" : ""} style={{ "--c": i ? "#ff9b45" : "#19e0a0" }}>
      <b className="ld-n">{"AB"[i]}</b>
      <span className="ld-name">{t.len ? tx("{0} steps", [t.len]) : tx("off")}{t.mute && <strong>{tx(" muted")}</strong>}{i === 1 && t.own ? <em>{tx("its own sound")}</em> : null}</span>
      <span className="ld-steps" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }} role="img" aria-label={tx("Steps with a sound: {0}", [on.map((x, k) => (x ? k + 1 : 0)).filter(Boolean).join(", ") || tx("none")])}>
        {Array.from({ length: n }, (_, s) => <i key={s} className={`${on[s] ? "on" : ""}${s % 4 === 0 ? " beat" : ""}${s >= t.len ? " off" : ""}`} />)}
      </span>
    </li>
  );
}

export default function S1vaveDesk({ s1, lesson = "" }) {
  const [at, setAt] = useState(START[lesson] || "HOME-1");
  useEffect(() => { setAt(START[lesson] || "HOME-1"); }, [lesson]);
  const page = PAGES.find(([b, n]) => `${b}-${n}` === at), [btn, num, title, names] = page, all = PAGES.filter((p) => p[0] === btn);
  const show = (n) => (n && s1 && valueOf(n) ? valueOf(n).text : "");
  const press = (b) => { const of = PAGES.filter((p) => p[0] === b); setAt(`${b}-${b === btn ? (num % of.length) + 1 : 1}`); };
  return (
    <section className="ld" aria-labelledby="ld-h">
      <div className="ld-top">
        <h2 id="ld-h">{s1 ? tx("Your FM-1 right now") : tx("Find a page")}</h2>
        {s1 && <span className="ld-live">{rich("<0/> {0} · {1}", [isPaused() ? tx("Paused") : tx("Live"), s1.version], [<i aria-hidden="true" />])}</span>}
        {s1 && <button type="button" className="btn ghost" aria-pressed={isPaused()} onClick={() => setPaused(!isPaused())}>{isPaused() ? tx("Go on") : tx("Pause")}</button>}
      </div>
      {s1 && <p className="s1-now">{rich("Preset: <0>{0}</0> · {1} BPM", [valueOf("Preset") ? (valueOf("Preset").text === "edited" ? tx("changed, not saved") : valueOf("Preset").text) : "…", valueOf("Tempo") ? valueOf("Tempo").text : "…"], [<b />])}</p>}
      {s1 && s1.desk && <ol className="ld-tracks">{s1.desk.tracks.map((t, i) => <Steps key={i} t={t} i={i} />)}</ol>}
      <p>{tx("Press a button here, as on the FM-1. Press it again for its next page.")}</p>
      <div className="s1-btns" role="group" aria-label={tx("The FM-1's buttons")}>{BUTTONS.map((b) => <button key={b} type="button" className="btn ghost" aria-pressed={b === btn} onClick={() => press(b)}>{b}</button>)}</div>
      <div className="s1-page">
        <img src={`/s1vave-course/screens/${at}.png`} width="360" height="360" alt={tx("S1Vave's screen: {0}", [title])} />
        <div aria-live="polite">
          <h3>{title} <small>{btn} {num}/{all.length}</small></h3>
          <ol className="s1-knobs">{names.map((n, i) => <li key={i} className={n ? "" : "no"}><span>{tx("KNOB {0}", [i + 1])}</span> {n ? <><b>{n === "Tempo" ? "TEMPO" : n}</b>{show(n) ? <em>{show(n)}</em> : null}</> : <small>{tx("see your FM-1's screen")}</small>}</li>)}</ol>
          <p className="status">{tx("The numbers in the picture are an example.")}</p>
        </div>
      </div>
    </section>
  );
}
