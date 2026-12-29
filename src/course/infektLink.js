// infektLink.js: the InfeKt course reads the learner's FM-1 through what InfeKt-FM1 1.32.2 (J0KERPACK, GPL-3.0) already offers over USB:
//  1. its editor's questions (F0 7D 52 45 .. F7): 01 "hello, I'm here", 02 "say the whole sound". After a hello it says each change itself.
//  2. its screen reader's questions (F0 7D 53 52 .. F7): 01 "I'm listening", 03 "say everything on the screen", answered in plain
//     words: "SEQ A, P1 STOP 1x. LENGTH 16 ... 4 STEPS ON: 1 C4, 5 C4". That's how the sequencer, the drums and the settings are seen.
// READ ONLY: those four questions and the two goodbyes are all that is ever sent (QUESTIONS), besides notes for the on-page keys.
// Every value becomes a named one ({kind: "param", name, v 0..16383, text as on the FM-1's screen}), the shape checks.js grades.
import { useEffect, useState } from "react";
import { connected, listen as listenFm1, onConn } from "./fm1.js";
import DATA from "./infektData.json" with { type: "json" };

export const QUESTIONS = {
  hello: [0xF0, 0x7D, 0x52, 0x45, 1, 0xF7], sound: [0xF0, 0x7D, 0x52, 0x45, 2, 0xF7], bye: [0xF0, 0x7D, 0x52, 0x45, 4, 0xF7],
  listen: [0xF0, 0x7D, 0x53, 0x52, 1, 1, 0xF7], screen: [0xF0, 0x7D, 0x53, 0x52, 3, 0xF7], unlisten: [0xF0, 0x7D, 0x53, 0x52, 2, 0xF7],
};
const GONE = 7000, WAVE0 = 4;
const listeners = new Set(), linkers = new Set();
let found = false, version = "", editor = false, lastSeen = 0, heardAt = 0, askedAt = 0, buf = null, part = 0, values = {}, input = null, timer = null, paused = false, screen = "", desk = {}, news = 0, saves = 0, answered = true;

export const linked = () => (found && Date.now() - lastSeen < GONE ? { version: `InfeKt-FM1 ${version}` } : null);
/** An InfeKt that answers the editor but has no screen reader (before 1.26.4) can't show its sequencer: too old for the course. */
export const isOld = () => editor && !found;
export const getDesk = () => desk;
export const getScreen = () => screen;
export const valueOf = (n) => values[n] || null;
export function listen(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function onLink(fn) { linkers.add(fn); return () => linkers.delete(fn); }
export const isPaused = () => paused;
const tell = () => linkers.forEach((f) => f(linked()));
export function setPaused(v) { paused = v; if (v) goodbye(); tell(); }
/** Say every value now (an exercise starts: it needs the state as it is, not only what changes). */
export function sayAll(list) { for (const n of list) if (values[n]) listeners.forEach((f) => f({ kind: "param", name: n, ...values[n] })); }
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return 1 + (h % 16382); };
function put(name, text, v) {
  text = String(text).slice(0, 60);
  const q = { v: v === undefined ? hash(text) : Math.max(0, Math.min(16383, Math.round(v))), text }, o = values[name];
  values[name] = q;
  if (!o || o.v !== q.v || o.text !== q.text) listeners.forEach((f) => f({ kind: "param", name, ...q }));
}

// ---- 1. the sound: the edit buffer, byte by byte, as the knobs' names and texts (ui.c value_text)
export const unpack = (d, n) => Array.from({ length: n }, (_, i) => (d[i] & 127) | (((d[n + Math.floor(i / 7)] >> (i % 7)) & 1) << 7));
const sg = (n) => (n > 0 ? `+${n}` : String(n)), wave = (w) => (w < 2 ? ["SINE", "TRI"][w] : `WAVE ${w}`), two = (c) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, "0")}`;
const NOTE = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], noteName = (n) => `${NOTE[n % 12]}${Math.floor(n / 12) - 1}`;
export function textOf([, byte, kind, list], b) {
  const v = b[byte];
  switch (kind) {
    case "BI": case "SEMI": return sg(v - 64);
    case "BPM": return v + 63;
    case "OFFON": case "O3ON": return v ? "ON" : "OFF";
    case "PLUS1": return v + 1;
    case "ROOM": return Math.min(v, 3) + 1;
    case "UNI": return v ? v + 1 : "OFF";
    case "NOTE": return noteName(v);
    case "SHAPE": { const w = b[byte + 2]; return !v ? wave(w) : v === 127 ? "SQUARE" : v < 64 ? `${w < 2 ? wave(w) : `W${w}`}>SAW ${v}` : v === 64 ? "SAW 64" : `SAW>SQR ${v}`; }
    case "ENUM": { const L = DATA.lists[list]; return v < L.length ? L[v] : list === "LFOSH" || list === "FXSH" || list === "O3" ? wave(v - WAVE0) : v; }
    case "SXEN": return DATA.lists[list][v] ?? v;
    case "SXAMT": return v || "OFF";
    case "SXMS": return Math.floor(20 * 10 ** (v / 127) + 0.5);
    case "SXKHZ": return (Math.floor(15 * 10 ** ((v * 0.82390874) / 127) + 0.5) / 10).toFixed(1);
    case "SXS": return v ? two(Math.floor((300 * v * v + 8064) / 16129)) : "OFF";
    case "SXGL": return two(Math.floor((50 * 2 ** (Math.min(v, 15) / 5)) + 0.5));
    default: return v;   // NUM, FXT, and DRY (its knob's number: 0 is full level, 127 is silent)
  }
}
function sayKnobs(from = 0, to = 999) {
  for (const p of DATA.params) {
    if (p[2] === "WPW") {   // one knob, two jobs: the wave while SHAPE is under 64, the pulse width from there on (ui.c p_byte)
      const [o] = p[0].split(" WAVE"), saw = buf[p[1] - 2] >= 64;
      put(`${o} WAVE`, wave(buf[p[1]]), buf[p[1]] * 128); put(`${o} PW`, saw ? buf[p[1] - 1] : "--", saw ? buf[p[1] - 1] * 128 : 0);
    } else if ((p[1] >= from && p[1] < to) || p[2] === "SHAPE") put(p[0], textOf(p, buf), (buf[p[1]] / 127) * 16383);
  }
  put("Sound name", String.fromCharCode(...buf.slice(240, 250).filter((x) => x > 31 && x < 127)).trim());
  let h = 0; for (const x of buf) h = Math.imul(h ^ x, 16777619) >>> 0;
  put("Sound", h.toString(16), 1 + (h % 16382));
}
function stat(d) {   // part, state, the patch's number, its tag
  if (d[0] !== part) { part = d[0]; put("Part", "AB"[part] || "A"); }
  put("Preset", String.fromCharCode(...d.slice(4, 8)).trim());
}
function onEditor(d) {
  editor = true;
  if (d[4] === 0x41) stat(d.slice(9, 17));
  else if (d[4] === 0x42) { stat(d.slice(5, 13)); const n = (d[13] << 7) | d[14]; buf = unpack(d.slice(15, -1), n); sayKnobs(); }
  else if (d[4] === 0x48 || d[4] === 0x45 || d[4] === 0x46) stat(d.slice(5, 13));
  else if (d[4] === 0x49 && buf) { const o = d[6] * 32, n = Math.min(32, buf.length - o); if (d[5] === part && n > 0) { buf.splice(o, n, ...unpack(d.slice(7, -1), n)); sayKnobs(o, o + n); } }
}

// ---- 2. what it says about its screen
const MODES = { note: (x) => /^[A-G]#?-?\d/.test(x) };
function steps(name, s) {   // "... BASE C4. STEP 1, .... 4 STEPS ON: 1 C4, 5 FING 3 3/16 ALIGN -3/8 VEL 111, 9 CHORD ..,"
  const head = s.match(/, P(\d+) (PLAY|STOP) (\S+?)(, (?:STEP )?RECORD ON|, STEP REC[^.]*)?\. LENGTH (\d+), DIV (\S+), PATTERN (\d+)(?:, BASE ([A-G]#?-?\d+|OFF))?/);
  if (/PATTERN NONE/.test(s)) { put(`${name} pattern`, "NONE", 0); put(`${name} steps`, "none", 0); put(`${name} step count`, 0, 0); return { name, len: 16, on: [], none: true }; }
  if (!head) return null;
  put(`${name} pattern`, head[7], +head[7]); put(`${name} length`, head[5], +head[5]); put(`${name} speed`, head[6]); if (head[8]) put(`${name} base`, head[8]);
  put("Sequencer", head[2]); put("Record", head[4] ? "ON" : "OFF", head[4] ? 1 : 0);
  const d = { name, len: +head[5], play: head[2] === "PLAY", on: [], pattern: +head[7] };
  const m = s.match(/(\d+) STEPS? ON: ([^.]*)/);
  if (!m && !/NO STEPS ON/.test(s)) return null;
  const list = m ? m[2].split(",").map((x) => x.trim()).filter(Boolean).map((x) => { const [, n, r] = x.match(/^(\d+) ?(.*)$/) || []; return n ? { n: +n, what: r } : null; }).filter(Boolean) : [];
  d.on = list.map((x) => x.n); d.list = list;
  const cnt = m ? +m[1] : 0, hit = (f) => list.filter((x) => f(x.what)).length;
  put(`${name} steps`, d.on.join(" ") || "none", cnt); put(`${name} step count`, cnt, cnt);
  put(`${name} long steps`, hit((w) => /(^| )(\d+\/\d+|\d+ BARS?|\d+)( |$)/.test(w.replace(/FING \d|VEL \d+|ALIGN \S+|^CHORD[^/]*/g, ""))), hit((w) => /\d\/\d/.test(w.replace(/ALIGN \S+/g, ""))));
  put(`${name} loudness steps`, hit((w) => /VEL/.test(w)), hit((w) => /VEL/.test(w))); put(`${name} moved steps`, hit((w) => /ALIGN/.test(w)), hit((w) => /ALIGN/.test(w)));
  put(`${name} finger steps`, hit((w) => /FING|F POLY/.test(w)), hit((w) => /FING|F POLY/.test(w))); put(`${name} chord steps`, hit((w) => /CHORD/.test(w)), hit((w) => /CHORD/.test(w)));
  const pitches = new Set(list.map((x) => x.what.split(" ")[0]).filter(MODES.note)); put(`${name} pitches`, pitches.size, pitches.size);
  return d;
}
const GLO = ["TEMPO", "TRANSPOSE", "VELOCITY", "MULTI", "USB HOST", "AUTO SAVE", "MODE", "SPLIT", "MOD WHEEL", "IN PORTS", "OUT", "CLOCK", "THRU", "LATENCY", "REVERB", "PATCH ARP", "KEY LATCH", "REC QUANT", "PRECOUNT", "DRUM OUT", "KEY LIGHTS", "KEY NOTES", "BOOT ANIM", "ALGO KNOB", "HOLD MODE", "BLUETOOTH", "AUTO CONNECT", "UNISON AUTO", "PLAY OVER", "SWING SRC", "SWING", "METRONOME", "DIV", "STEP SOUND"];
function items(s) { for (const x of s.split(/[.,] /)) for (const g of GLO) if (x.startsWith(`${g} `) && !/ OF \d+$/.test(x)) put(g === "TEMPO" ? "Tempo" : g, x.slice(g.length + 1).replace(/[,.]$/, "").replace(/ BPM$/, ""), g === "TEMPO" ? parseInt(x.slice(6), 10) : undefined); }
export function onSay(s) {
  let m;
  if (/^HOME[.,]/.test(s) || /^SEQ [AB]|^DRUM|^LAUNCHER|^PLAY MODE|^GLOBAL|^PRESETS|^SAVE\b|^(FX|FILTERS|OSCS|ENV|LFO|ARP|MATRIX)[ ,]|^(MULTI|MODE|MIDI|AUDIO|SEQ|LOOK & FEEL|ABOUT|BLUETOOTH|CHANNELS|VOICES|MIDI CC)\. /.test(s)) {
    screen = s; put("Page", s.replace(/^(SEQ [AB]|DRUMS|LAUNCHER),.*/s, "$1").split(/, \d+ OF \d+|\. /)[0]);
    if (answered) news = Date.now(); else answered = true;   // (a page it says by itself is the short form: ask for the whole of it)
  } else news = Date.now();
  if (/^HOME\. .*BPM/.test(s)) {
    if ((m = s.match(/^HOME\. (?:[AB]:)?\S+ (~?)/))) put("Sound changed", m[1] ? "YES" : "NO", m[1] ? 1 : 0);
    if ((m = s.match(/BPM (\d+), HOLD (ON|OFF), OCTAVE ([+-]?\d+), TRANSP ([+-]?\d+)/))) { put("Tempo", m[1], +m[1]); put("HOLD", m[2], m[2] === "ON" ? 1 : 0); put("Octave", sg(+m[3]), 64 + +m[3]); put("TRANSPOSE", sg(+m[4]), 64 + +m[4]); }
  } else if ((m = s.match(/^Hold (ON|OFF)/i))) put("HOLD", m[1], m[1] === "ON" ? 1 : 0);
  else if ((m = s.match(/^Tempo (\d+)/))) put("Tempo", m[1], +m[1]);
  else if ((m = s.match(/^Octave ([+-]?\d+)/))) put("Octave", sg(+m[1]), 64 + +m[1]);
  else if ((m = s.match(/^VOL ([AB]) (\d+)/))) put(`VOL ${m[1]}`, m[2], +m[2]);
  else if ((m = s.match(/^PLAY OVER (ON|OFF)/i))) put("PLAY OVER", m[1]);
  else if ((m = s.match(/^Edit PART ([AB])/))) put("Part", m[1]);
  else if (/^Play mode (ON|OFF)/.test(s)) put("Play mode", s.slice(10));
  else if (/^Record (ON|OFF)/.test(s)) put("Record", s.slice(7), /ON/.test(s) ? 1 : 0);
  else if (/^Step REC (ON|OFF)/.test(s)) put("Step REC", s.slice(9), /ON/.test(s) ? 1 : 0);
  else if (/^Seq (PLAY|STOP)/.test(s)) put("Sequencer", s.slice(4));
  else if (/^(Saved |PATTERN \d+ SAVED|KIT SAVED|SET \d+ SAVED)/i.test(s)) put("Saved", s, ++saves);
  else if (/UNDO$/.test(s)) put("Undo", "DONE", ++saves);
  else if ((m = s.match(/^SEQ ([AB]), /))) { const d = steps(`SEQ ${m[1]}`, s); if (d) desk = { ...desk, [m[1]]: d, view: m[1] }; }
  else if (/^DRUMS, /.test(s)) {
    if ((m = s.match(/P(\d+) (PLAY|STOP) .*?LENGTH (\d+), DIV (\S+), PATTERN (\d+), INST (\w+)/))) {
      const inst = m[6], on = s.match(new RegExp(`${inst}, (\\d+) STEPS? ON: ([\\d, ]*)`)), list = on ? on[2].split(",").map((x) => parseInt(x, 10)).filter(Boolean) : [], w = s.match(/WITH STEPS: ([A-Z ]+)\./), parts = w ? w[1].trim().split(" ") : [];
      put("Drums pattern", m[5], +m[5]); put("Drums length", m[3], +m[3]); put("Sequencer", m[2]); put("Drum instrument", inst); put("Record", /RECORD ON/.test(s) ? "ON" : "OFF", /RECORD ON/.test(s) ? 1 : 0);
      put(`${inst} steps`, list.join(" ") || "none", list.length); put(`${inst} step count`, on ? +on[1] : 0, on ? +on[1] : 0); put("Drums in use", parts.length, parts.length);
      const muted = s.match(/MUTED?:? ([A-Z ]+)/); put("Drums muted", muted ? muted[1].trim() : "none");
      desk = { ...desk, view: "D", D: { ...(desk.D || {}), len: +m[3], play: m[2] === "PLAY", inst, parts, on: { ...((desk.D && desk.D.pattern === +m[5] && desk.D.on) || {}), [inst]: list }, pattern: +m[5] } };
    }
  } else if ((m = s.match(/^DRUM KIT\. (\w\w) /))) {
    const i = m[1]; for (const x of s.matchAll(/\b(LEVEL|TUNE|DECAY|ATTACK|SWEEP|MODEL|PAN|SEND|DRIVE|AMOUNT|TONE) ([^,.]+)/g)) put(`${/BUS/.test(s) ? "BUS" : i} ${x[1]}`, x[2], /^[+-]?\d+/.test(x[2]) ? 200 + parseInt(x[2], 10) : undefined);
  } else if (/^LAUNCHER, /.test(s)) {
    const rows = [...s.matchAll(/ROW (\d+), (?:A (\w+), B (\w+), DRUMS (\w+), )?(NO|REP|\dx)/g)];
    for (const r of rows) put(`Row ${r[1]}`, r[5]);
    for (const r of rows) if (r[2]) { put(`Row ${r[1]} A`, r[2]); put(`Row ${r[1]} drums`, r[4]); }
    put("Sequencer", /^LAUNCHER, (PLAY|RUN)/.test(s) ? "PLAY" : "STOP");
    if ((m = s.match(/VOL A (\d+)/))) put("VOL A", m[1], +m[1]); if ((m = s.match(/DRUMS (\d+), TEMPO/))) put("Drums volume", m[1], +m[1]);
    desk = { ...desk, view: "L", rows: rows.map((r) => ({ n: +r[1], a: r[2], b: r[3], d: r[4], mode: r[5] })) };
  }
  if (/^(GLOBAL|MULTI|MODE|MIDI|AUDIO|SEQ|LOOK & FEEL|BLUETOOTH|VOICES|CLOCK)\. |^SEQ [AB] EDIT|^DRUMS EDIT/.test(s) || GLO.some((g) => s.startsWith(`${g} `))) items(s);
}
function onReader(d) {
  const t = d.slice(6, -1);
  lastSeen = Date.now();
  if (d[4] === 1) { const [name] = String.fromCharCode(...t).split("\0"), m = name.match(/^INFEKT\S* (.*)$/i); if (m) { version = m[1]; if (!found) { found = true; put("Saved", "-", 0); put("Undo", "-", 0); put("Step REC", "OFF", 0); put("Play mode", "OFF"); put("PLAY OVER", "OFF"); } } }
  else if (d[4] === 16) { heardAt = Date.now(); onSay(String.fromCharCode(...t)); }
}
function onMidi(e) {
  const d = Array.from(e.data);
  if (d[0] !== 0xF0) { if ((d[0] & 0xF0) === 0x90) news = Date.now(); return; }
  if (d[1] !== 0x7D) return;
  if (d[2] === 0x52 && d[3] === 0x45) { lastSeen = Date.now(); onEditor(d); } else if (d[2] === 0x53 && d[3] === 0x52) onReader(d);
}
const send = (q) => { const c = connected(); if (c) try { c.output.send(QUESTIONS[q]); } catch { /* unplugged */ } };
function goodbye() { if (found || editor) { send("bye"); send("unlisten"); } }

let beat = 0;
export async function tick() {
  const c = connected();
  if (!c || !c.input) { if (found || editor) { found = editor = false; buf = null; desk = {}; tell(); } return; }
  if (input !== c.input) { if (input) input.removeEventListener("midimessage", onMidi); input = c.input; input.addEventListener("midimessage", onMidi); found = editor = false; buf = null; desk = {}; beat = 0; }
  if (paused) return;
  const now = Date.now();
  if (beat++ % 3 === 0) { send("listen"); send("hello"); }
  if (editor && !buf) send("sound");
  // the whole screen again when something was just said or played, and now and then
  if (found && (news >= askedAt || heardAt > askedAt + 1500 || now - askedAt > 2600)) { askedAt = now; answered = false; send("screen"); }
  if (found && now - lastSeen > GONE) { found = editor = false; buf = null; }
  tell();
}

/** {version, desk, screen} kept up to date while a page of the course is open; null until InfeKt-FM1 answers. */
export function useInfekt() {
  const [, set] = useState(0);
  useEffect(() => {
    const re = () => set((n) => n + 1);
    const a = onLink(re), b = onConn(() => tick());
    tick();
    if (!timer) timer = { n: 0, id: setInterval(tick, 600) };
    timer.n++;
    return () => { a(); b(); if (--timer.n === 0) { clearInterval(timer.id); timer = null; goodbye(); } };
  }, []);
  const l = linked();
  return l ? { version: l.version, desk, screen } : null;
}
/** The keys the learner plays by hand come as notes from the FM-1. */
export const listenNotes = (fn) => listenFm1((m) => { if (m && (m.kind === "note" || m.kind === "off")) fn(m); });
/** Play one note on the FM-1 from the page. Returns the function that lets it go. */
export function playNote(note, vel = 100) {
  const c = connected(); if (!c) return () => {};
  c.output.send([0x90, note, vel]);
  let up = false;
  return () => { if (up) return; up = true; try { c.output.send([0x80, note, 0]); } catch { /* unplugged */ } };
}
