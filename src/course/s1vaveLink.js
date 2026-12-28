// s1vaveLink.js: the S1Vave course reads the learner's FM-1 through what S1Vave V3.0 (AndrewGG88, GPL-3.0) already answers:
//  1. "which pattern is loaded?" (SysEx F0 pack7(00 59 24 len24 7F chunk ~sum) F7, answered with 25): the sequencer, and the
//     proof that this is S1Vave (its patterns start with "SVS1"). Nothing else is sent until that proof is there.
//  2. "say all your settings" (controller 119, value 0): S1Vave sends its 87 settings and 8 switches as controllers.
// READ ONLY: these two questions are the only things sent (QUESTIONS), besides notes when the learner presses the on-page keys.
// Never sent, on purpose: controller 119 with 127 (it saves), and the preset question 20: in V3.0 its answer is longer than
// the FM-1's buffer for it (ota.c, 145 bytes into 136).
// Every value becomes a named one ({kind: "param", name, v 0..16383, text as on the FM-1's screen}), the shape checks.js grades.
import { useEffect, useState } from "react";
import { connected, listen as listenFm1, onConn } from "./fm1.js";
import DATA from "./s1vaveData.json" with { type: "json" };

const BYCC = {}; DATA.params.forEach((p, i) => { BYCC[p[1]] = i; });
const PRESET = new Map(DATA.presets.map((h, i) => [h, i + 1]));
const ARP_TYPE = ["UP", "DOWN", "UP.DW", "UP.2", "DW.2", "U.D.2", "RAND", "RND.2"], ARP_RATE = ["1/4", "1/8", "1/16", "1/32", "8T", "16T", "32T"], DIV = ["1/4", "1/8", "1/16", "1/32", "1/8T", "1/16T"];
const SW = { 111: ["ARP", (v) => (v ? "ON" : "OFF")], 112: ["ARP TYPE", (v) => ARP_TYPE[v]], 113: ["ARP RATE", (v) => ARP_RATE[v]], 114: ["HOLD", (v) => (v ? "ON" : "OFF")], 116: ["NOTE PRI", (v) => (v ? "LOW" : "LAST")], 117: ["PLAY", (v) => (v ? "ON" : "OFF")] };
const DUMP_END = 118, OSC2 = 36;                   // the last message of an answer; a setting only V3.0 has
const STEPS = 64, TIE = 127, OFF = 0x80;           // steps of each track the page looks at (4 bars)

const listeners = new Set(), linkers = new Set();
let found = false, old = false, lastSeen = 0, desk = null, values = {}, raw = [], got = new Set(), busy = null, input = null, timer = null, paused = false, chan = 0, tempoCc = 0, dumped = null, round = 0;

export const linked = () => (found && Date.now() - lastSeen < 9000 ? { version: old ? "S1Vave" : "S1Vave V3.0" } : null);
export const isOld = () => old;
export const getDesk = () => desk;
export const valueOf = (n) => values[n] || null;
export function listen(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function onLink(fn) { linkers.add(fn); return () => linkers.delete(fn); }
export const isPaused = () => paused;
const tell = () => linkers.forEach((f) => f(linked()));
export function setPaused(v) { paused = v; tell(); }
/** Say every value now (an exercise starts: it needs the state as it is, not only what changes). */
export function sayAll(list) { for (const n of list) if (values[n]) listeners.forEach((f) => f({ kind: "param", name: n, ...values[n] })); }

function put(name, v, text) {
  const q = { v: Math.max(0, Math.min(16383, Math.round(v))), text: String(text).slice(0, 60) }, o = values[name];
  values[name] = q;
  if (!o || o.v !== q.v || o.text !== q.text) listeners.forEach((f) => f({ kind: "param", name, ...q }));
}

// ---- the two questions
export function pack7(b) { const o = []; let a = 0, n = 0; for (const x of b) { a |= x << n; n += 8; while (n >= 7) { o.push(a & 127); a >>= 7; n -= 7; } } if (n) o.push(a & 127); return o; }
export function unpack7(b) { const o = []; let a = 0, n = 0; for (const x of b) { a |= (x & 127) << n; n += 7; if (n >= 8) { o.push(a & 255); a >>= 8; n -= 8; } } return o; }
const QUESTIONS = {
  pattern: (chunk) => { const body = [0x7F, chunk & 31]; return [0xF0, ...pack7([0, 0x59, 0x24, 2, 0, 0, ...body, ~(body[0] + body[1]) & 255]), 0xF7]; },
  settings: (ch) => [0xB0 | (ch & 15), 119, 0],
};
let waiting = null;
function askPattern(chunk) {
  const c = connected();
  if (!c || !c.input) return Promise.reject(new Error("no FM-1"));
  return new Promise((ok, no) => {
    waiting = { chunk, ok, t: setTimeout(() => { waiting = null; no(new Error("no answer")); }, 900) };
    c.output.send(QUESTIONS.pattern(chunk));
  });
}
/** Ask for the settings and wait until they are all here (S1Vave sends one each time round its main loop). */
function askSettings(ch) {
  const c = connected();
  if (!c) return Promise.resolve(false);
  return new Promise((ok) => {
    let last = got.size; got = new Set();
    let quiet = setInterval(() => { if (got.size === last) { done(false); } last = got.size; }, 700);
    const done = (r) => { clearInterval(quiet); dumped = null; ok(r); };
    dumped = () => done(true);
    c.output.send(QUESTIONS.settings(ch));
  });
}

function onMidi(e) {
  const d = e.data;
  if (d[0] === 0xF0) {
    if (d[1] === 0x7D || !waiting) return;
    const m = unpack7(d.slice(1, -1));
    if (m[0] !== 0 || m[1] !== 0x59 || m[2] !== 0x25 || m.length < 10 || m[7] !== waiting.chunk) return;
    const body = m.slice(6, 6 + m[3]), sum = body.reduce((a, x) => a + x, 0);
    if ((~sum & 255) !== m[6 + m[3]]) return;
    const w = waiting; waiting = null; clearTimeout(w.t); w.ok(body.slice(3));
    return;
  }
  if ((d[0] & 0xF0) !== 0xB0 || !found) return;
  const cc = d[1], v = d[2];
  chan = d[0] & 15; lastSeen = Date.now(); got.add(cc);
  if (cc === 115) tempoCc = v;
  else if (SW[cc]) { const [n, f] = SW[cc]; put(n, v, f(v)); }
  else if (cc === DUMP_END) { if (dumped) dumped(); }
  else if (BYCC[cc] !== undefined) setting(BYCC[cc], v);
}
function setting(i, v) {
  const [name, , max, texts] = DATA.params[i];
  raw[i] = v;
  put(name, (v / max) * 16383, texts ? texts[v] ?? v : v);
}
function afterSettings() {
  if (raw.filter((x) => x !== undefined).length < DATA.params.length) return;
  let h = 2166136261;
  for (const x of raw) h = Math.imul(h ^ x, 16777619) >>> 0;
  const n = PRESET.get(h);
  put("Preset", n || 0, n ? (n === 96 ? "INIT" : `${String(n).padStart(3, "0")}`) : "edited");
  put("Sound", 1 + (h % 16382), h.toString(16));
}

// ---- the sequencer: pattern_t in S1Vave's obv_seq.h (20 bytes, then 256 steps of 8; track B from the end backwards)
async function readPattern() {
  const mem = {}, need = async (from, to) => { for (let c = Math.floor(from / 96); c <= Math.floor((to - 1) / 96); c++) if (!mem[c]) mem[c] = await askPattern(c); };
  await need(0, 20);
  const at = (o) => mem[Math.floor(o / 96)][o % 96];
  if (String.fromCharCode(at(0), at(1), at(2), at(3)) !== "SVS1") throw new Error("not S1Vave");
  const T = [];
  for (let t = 0; t < 2; t++) {
    const o = 4 + t * 8, sgn = (x) => (x > 127 ? x - 256 : x);
    T.push({ len: at(o) | (at(o + 1) << 8), div: at(o + 2), swing: at(o + 3), transp: sgn(at(o + 4)), mute: !!at(o + 5), own: t ? at(o + 6) : 0, steps: [] });
  }
  for (let t = 0; t < 2; t++) {
    const n = Math.min(STEPS, T[t].len), pos = (i) => 20 + 8 * (t ? 255 - i : i);
    if (n) await need(Math.min(pos(0), pos(n - 1)), Math.max(pos(0), pos(n - 1)) + 8);
    for (let i = 0; i < n; i++) { const o = pos(i); T[t].steps.push({ notes: [0, 1, 2, 3].map((k) => at(o + k)).filter(Boolean), vel: at(o + 4), gate: at(o + 5), rat: at(o + 6) & 3, off: !!(at(o + 6) & OFF), chance: at(o + 7) }); }
  }
  await need(2111, 2112);
  return { T, tempo: at(2111) };
}
function sayPattern({ T, tempo }) {
  T.forEach((k, t) => {
    const n = `Track ${"AB"[t]}`, on = k.steps.map((s, i) => (s.notes.length && !s.off ? i + 1 : 0)).filter(Boolean), hit = (f) => k.steps.filter((s) => s.notes.length && !s.off && f(s)).length;
    put(`${n} steps`, on.length, on.join(" ") || "none"); put(`${n} notes`, on.length, on.length);
    put(`${n} length`, k.len, k.len || "OFF"); put(`${n} speed`, k.div, DIV[k.div] || k.div); put(`${n} swing`, k.swing, `${k.swing}%`);
    put(`${n} transpose`, k.transp + 64, k.transp > 0 ? `+${k.transp}` : k.transp); put(`${n} mute`, k.mute ? 1 : 0, k.mute ? "ON" : "OFF");
    put(`${n} chords`, hit((s) => s.notes.length > 1), hit((s) => s.notes.length > 1));
    put(`${n} long notes`, hit((s) => s.gate >= TIE), hit((s) => s.gate >= TIE));
    put(`${n} ratchets`, hit((s) => s.rat), hit((s) => s.rat)); put(`${n} chance steps`, hit((s) => s.chance < 100), hit((s) => s.chance < 100));
  });
  put("Track B own sound", T[1].own ? 1 : 0, T[1].own ? "ON" : "OFF");
  // a tempo goes up to 240, but a controller stops at 127: the pattern knows the whole number
  const bpm = !tempoCc || (tempo & 127) === tempoCc ? tempo : tempoCc < 40 ? tempoCc + 128 : tempoCc;
  if (bpm) put("Tempo", bpm, bpm);
  desk = { tracks: T, tempo: bpm };
}

export async function tick() {
  if (busy) return busy;
  const c = connected();
  if (!c || !c.input) { if (found) { found = false; desk = null; tell(); } return null; }
  if (input !== c.input) { if (input) input.removeEventListener("midimessage", onMidi); input = c.input; input.addEventListener("midimessage", onMidi); found = false; raw = []; chan = 0; }
  if (paused) return null;
  busy = (async () => {
    try {
      const p = await readPattern();
      const first = !found;
      found = true; lastSeen = Date.now();
      if (first || round % 2 === 0) {
        let ok = await askSettings(chan);
        for (let ch = 0; first && !ok && !got.size && ch < 16; ch++) ok = await askSettings(ch);   // (GLO 3/4 MIDI CH can be another one)
        old = ok && !got.has(OSC2);
        if (ok) afterSettings();
      }
      round++;
      sayPattern(p); lastSeen = Date.now();
    } catch { if (Date.now() - lastSeen > 9000) { found = false; desk = null; } }
    busy = null; tell();
  })();
  return busy;
}

/** {version, desk} kept up to date while a page of the course is open; null until S1Vave V3.0 answers. */
export function useS1vave() {
  const [, set] = useState(0);
  useEffect(() => {
    const re = () => set((n) => n + 1);
    const a = onLink(re), b = onConn(() => tick());
    tick();
    if (!timer) timer = { n: 0, id: setInterval(tick, 900) };
    timer.n++;
    return () => { a(); b(); if (--timer.n === 0) { clearInterval(timer.id); timer = null; } };
  }, []);
  const l = linked();
  return l && !old ? { version: l.version, desk } : null;
}
/** The keys the learner plays by hand come as notes from the FM-1. */
export const listenNotes = (fn) => listenFm1((m) => { if (m && (m.kind === "note" || m.kind === "off")) fn(m); });
/** Play one note on the FM-1 from the page. Returns the function that lets it go. */
export function playNote(note, vel = 100) {
  const c = connected(); if (!c) return () => {};
  c.output.send([0x90 | chan, note, vel]);
  let up = false;
  return () => { if (up) return; up = true; try { c.output.send([0x80 | chan, note, 0]); } catch { /* unplugged */ } };
}
