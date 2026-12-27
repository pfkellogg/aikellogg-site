// sloopLink.js: the SLOOP course reads the learner's FM-1 through SLOOP's own editor protocol (web/EDITOR_PROTOCOL.md
// in isod89/sloop-fm1): SysEx F0 7D 46 4C <cmd> <args> F7, one reply per request. READ ONLY: every request here is a
// question (READS lists the only commands that can be sent), so nothing in the learner's music can change. The one thing
// the page plays is notes, when the learner presses the on-page keys.
// What it reads becomes named values ({kind: "param", name, v 0..16383, text}), the shape checks.js already grades.
import { useEffect, useState } from "react";
import { connected, listen as listenFm1, onConn } from "./fm1.js";

const READS = { INFO: 1, GET: 2, DESC: 5, NAMES: 10, SMP_INFO: 15, UP_LIST: 16, TRACK: 27, TRACK_DUMP: 29, TRACK_STEP: 30, DRUM_STEP: 33, BK_LIST: 34, LOCK_GET: 37, MICRO_GET: 39, FILL_GET: 41, PROJECT: 9 };
const ALLOWED = new Set(Object.values(READS));
export const LANES = ["Kick", "Kick 2", "Snare", "Clap", "Hat", "Open hat", "Pedal hat", "Rim", "Snare 2", "Low tom", "Hi tom", "Crash", "Ride", "Shaker", "Conga", "Cowbell"];
export const COLORS = ["#6ea8ff", "#58d98a", "#f2c04c", "#ff8a5c"];
// a track's parameters the course reads: name -> id (firmware/src/core.h, SLOOP 2.8.5)
const P = { level: 0, attack: 1, decay: 2, sustain: 3, release: 4, "LFO rate": 9, vibrato: 13, wobble: 14, tremolo: 16, arp: 17, "arp rate": 18, "arp octaves": 19, key: 25, scale: 26, keys: 27, transpose: 28, length: 29, division: 30, swing: 31, gate: 32, drive: 33, chorus: 34, delay: 35, reverb: 36, voice: 37, glide: 38, pan: 39, mute: 40, slicer: 45, chord: 49, filter: 50, strum: 51, "voice leading": 52, insert: 53, "insert mix": 57 };
const G = { Tempo: 0, Swing: 1, Click: 2, "Delay time": 4, "Delay feedback": 5, "Reverb size": 8, "Drum level": 25, "Drum reverb": 26, Dust: 27, Duck: 28, "Master filter": 29, Texture: 37, "Texture level": 38 };
const E0 = 63, KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

const listeners = new Set(), linkers = new Set();
let version = "", lastSeen = 0, desk = null, values = {}, busy = null, input = null, timer = null, paused = false, sentAt = {};
const names = {}, descs = {};
const rd14 = (b, i) => (b[i] | (b[i + 1] << 7)) - 8192;
const cstr = (b, i) => { let j = i; while (j < b.length && b[j]) j++; return [String.fromCharCode(...b.slice(i, j)), j + 1]; };
const u35 = (b, i) => b[i] + b[i + 1] * 128 + b[i + 2] * 16384 + b[i + 3] * 2097152 + b[i + 4] * 268435456;

export const linked = () => (version && Date.now() - lastSeen < 6000 ? { version } : null);
export const getDesk = () => desk;
export const valueOf = (n) => values[n] || null;
export function listen(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function onLink(fn) { linkers.add(fn); return () => linkers.delete(fn); }
export const isPaused = () => paused;
export function setPaused(v) { paused = v; linkers.forEach((f) => f(linked())); }
const tell = () => linkers.forEach((f) => f(linked()));

// one question at a time; the answer has the same command (and, for `want`, the same first bytes)
let waiting = null;
function onMidi(e) {
  const d = e.data;
  if (d[0] !== 0xF0 || d[1] !== 0x7D || d[2] !== 0x46 || d[3] !== 0x4C || !waiting) return;
  const b = Array.from(d.slice(4, -1));
  if (b[0] !== waiting.cmd || waiting.want.some((x, i) => b[i + 1] !== x)) return;
  const w = waiting; waiting = null; clearTimeout(w.t); lastSeen = Date.now(); w.ok(b);
}
function ask(cmd, args = [], want = args) {
  if (!ALLOWED.has(cmd)) throw new Error("only questions are sent");
  if (cmd === READS.PROJECT && args[0] !== 2) throw new Error("only questions are sent");      // 0 loads, 1 saves
  if (cmd === READS.TRACK && args.length) throw new Error("only questions are sent");          // with a track it selects
  if ((cmd === READS.TRACK_STEP && args.length !== 2) || (cmd === READS.DRUM_STEP && args.length !== 1)) throw new Error("only questions are sent");
  const c = connected();
  if (!c || !c.input) return Promise.reject(new Error("no FM-1"));
  return new Promise((ok, no) => {
    waiting = { cmd, want, ok, t: setTimeout(() => { waiting = null; no(new Error("no answer")); }, 700) };
    c.output.send([0xF0, 0x7D, 0x46, 0x4C, cmd, ...args, 0xF7]);
  });
}

function put(name, v, text) {
  const q = { v: Math.max(0, Math.min(16383, Math.round(v))), text: String(text).replace(/[^ -~]/g, "").trim().slice(0, 60) };
  const o = values[name];
  values[name] = q;
  if (!o || o.v !== q.v || o.text !== q.text) listeners.forEach((f) => f({ kind: "param", name, ...q }));
}
/** Say every value now (an exercise starts: it needs the state as it is, not only what changes). */
export function sayAll(list) { for (const n of list) if (values[n]) listeners.forEach((f) => f({ kind: "param", name: n, ...values[n] })); }

async function desc(scope, id) {
  const k = `${scope}/${id}`;
  if (descs[k]) return descs[k];
  const b = await ask(READS.DESC, [scope, id]);
  const d = { fmt: b[3], min: rd14(b, 4), max: rd14(b, 6), opts: [] };
  let [, i] = cstr(b, 10); [, i] = cstr(b, i);
  while (i < b.length) { const [s, j] = cstr(b, i); d.opts.push(s); i = j; }
  return (descs[k] = d);
}
const show = (d, v) => (d.fmt === 8 && d.opts[v - d.min] !== undefined ? d.opts[v - d.min] : d.fmt === 11 ? (v ? "ON" : "OFF") : String(v));
async function presetName(engine, preset) {
  if (!names[engine]) {
    const b = await ask(READS.NAMES, [engine]);
    const out = []; let i = 3;
    for (let k = 0; k < b[2]; k++) { const [s, j] = cstr(b, i); out.push(s); i = j; }
    names[engine] = out;
  }
  return names[engine][preset] || "";
}

let round = 0;
/** Read the whole desk once (about a tenth of a second). */
async function readDesk() {
  const tr = await ask(READS.TRACK, [], []);
  const D = { selected: tr[1], tracks: [], drums: [], slots: [], sections: [] };
  const solo = tr[tr.length - 1];
  for (let t = 0, i = 3; t < 4; t++, i += 6) D.tracks.push({ engine: tr[i], preset: tr[i + 1], level: rd14(tr, i + 2), mute: !!tr[i + 4], rec: !!tr[i + 5], solo: !!(solo & (1 << t)), steps: [] });
  // the slots: name, keys and size; the checksum tells whether a slot's sound changed (every third round)
  const si = await ask(READS.SMP_INFO);
  for (let k = 0, i = 3; k < si[1]; k++) { const zones = si[i]; const [nm, j] = cstr(si, i + 1); D.slots.push({ name: nm.trim(), zones, kb: si[j] }); i = j + 1; }
  if (desk && round % 3) D.crc = desk.crc;
  else {
    const b = await ask(READS.BK_LIST, [], [0]);
    D.crc = {};
    for (let i = 3; i + 10 < b.length; i += 11) D.crc[b[i]] = { len: u35(b, i + 1), crc: u35(b, i + 6) };
  }
  for (let k = 0; k < 4; k++) { const p = await ask(READS.PROJECT, [2, k]); D.sections.push(!!p[3]); }
  // tracks 1-3
  for (let t = 0; t < 4; t++) {
    const b = await ask(READS.TRACK_DUMP, [t]);
    const val = (id) => rd14(b, 4 + 2 * id), T = D.tracks[t], n = t + 1;
    T.length = val(P.length);
    if (t < 3) {
      const set = val(E0);
      T.slot = T.engine === 4 && set >= 8 ? set - 7 : 0;
      T.sound = T.slot ? `USR${T.slot}` : await presetName(T.engine, T.preset);
      let hits = 0, chords = 0, rat = 0, ties = 0, nts = [];
      for (let s = 0; s < Math.min(T.length, 32); s++) {
        const q = await ask(READS.TRACK_STEP, [t, s]);
        const on = q[3] > 0 && q[8] === 0;
        T.steps.push(on ? 2 : q[8] === 1 ? 1 : 0);
        if (on) { hits++; if (q[3] >= 3) chords++; if ((q[13] & 3) || (q[12] & 2)) rat++; nts.push(KEYS[q[4] % 12]); }
        if (q[8] === 1) ties++;
      }
      put(`Track ${n} notes`, hits, hits); put(`Track ${n} chords`, chords, chords); put(`Track ${n} ratchets`, rat, rat); put(`Track ${n} long notes`, ties, ties);
    } else {
      T.slot = 0;
      const d = await desc(0, E0).catch(() => null);
      T.kit = set4(val(E0)); T.sound = T.kit || (d ? "" : "");
    }
    for (const [k, id] of Object.entries(P)) {
      if (t === 3 && !["length", "division", "swing", "pan", "mute", "filter", "insert", "slicer"].includes(k)) continue;
      const v = val(id);
      let text;
      if (k === "key") text = KEYS[((v % 12) + 12) % 12];
      else if (k === "level" || k === "length") text = v;
      else if (k === "filter") text = v === 0 ? "OFF" : v < 0 ? `LP ${-v}` : `HP ${v}`;
      else text = show(await desc(0, id), v);
      put(`Track ${n} ${k}`, v + 8192, text);
    }
    put(`Track ${n} sound`, T.engine * 128 + T.preset + T.slot * 2048 + (T.kitN || 0), T.sound || "?");
    put(`Track ${n} solo`, T.solo ? 1 : 0, T.solo ? "ON" : "OFF");
  }
  // the drums: 16 sounds, levels and repeats
  const len = Math.min(D.tracks[3].length, 32), lanes = LANES.map(() => []);
  let hits = 0, ghost = 0, hard = 0, rat = 0;
  for (let s = 0; s < len; s++) {
    const b = await ask(READS.DRUM_STEP, [s]);
    const on = b[2] | (b[3] << 7) | (b[4] << 14), two = (o, l) => { const bit = 2 * l; const w = u35(b, o); return Math.floor(w / 2 ** bit) % 4; };
    const row = [];
    for (let l = 0; l < 16; l++) if (on & (1 << l)) { const lv = two(5, l), r = two(10, l); lanes[l].push(s + 1); hits++; if (lv === 1) ghost++; if (lv === 3) hard++; if (r) rat++; row.push({ l, lv, r }); }
    D.drums.push(row); D.tracks[3].steps.push(row.length ? 2 : 0);
  }
  LANES.forEach((nm, l) => put(`${nm} steps`, lanes[l].length, lanes[l].join(" ") || "none"));
  put("Drum hits", hits, hits); put("Ghost hits", ghost, ghost); put("Hard hits", hard, hard); put("Repeated hits", rat, rat);
  for (const t of [0, 1, 2, 3]) {
    const lk = await ask(READS.LOCK_GET, [t]); put(`Track ${t + 1} locks`, lk[2], lk[2]);
    const mi = await ask(READS.MICRO_GET, [t]); const nz = mi.slice(2).filter((x) => x !== 64).length; put(`Track ${t + 1} nudges`, nz, nz);
    const fi = await ask(READS.FILL_GET, [t]); let raw = [], q = fi.slice(2);
    for (let i = 0; i < q.length; i += 8) for (let k = 1; k < 8 && i + k < q.length; k++) raw.push(q[i + k] | (((q[i] >> (k - 1)) & 1) << 7));
    let only = 0; raw.slice(0, 16).forEach((x) => { for (let k = 0; k < 4; k++) if (((x >> (2 * k)) & 3) === 1) only++; }); put(`Track ${t + 1} fill steps`, only, only);
  }
  for (const [k, id] of Object.entries(G)) { const b = await ask(READS.GET, [1, id]); const v = rd14(b, 3); put(k, v + 8192, ["Tempo", "Swing", "Dust", "Duck", "Drum level", "Drum reverb", "Texture level", "Delay feedback", "Reverb size"].includes(k) ? v : k === "Master filter" ? (v === 0 ? "OFF" : v < 0 ? `LP ${-v}` : `HP ${v}`) : show(await desc(1, id), v)); if (k === "Tempo") D.tempo = v; }
  put("Track", D.selected + 1, D.selected + 1);
  const rec = D.tracks.findIndex((t) => t.rec); put("Recording", rec + 1, rec < 0 ? "off" : `track ${rec + 1}`);
  D.slots.forEach((s, k) => {
    const o = D.crc[32 + k], full = s.zones > 0;
    put(`Slot ${k + 1}`, full ? 1 : 0, full ? s.name || "a sound" : "empty");
    put(`Slot ${k + 1} keys`, s.zones, s.zones);
    put(`Slot ${k + 1} checksum`, full && o ? 1 + (o.crc % 16382) : 0, full && o ? o.crc.toString(16).padStart(8, "0") : "empty");
  });
  const full = D.slots.filter((s) => s.zones > 0).length; put("Slots with a sound", full, full);
  const playing = [0, 1, 2].filter((t) => D.tracks[t].slot).length; put("Tracks playing a slot", playing, playing);
  "ABCD".split("").forEach((x, k) => put(`Section ${x}`, D.sections[k] ? 1 : 0, D.sections[k] ? "saved" : "empty"));
  const sec = D.sections.filter(Boolean).length; put("Sections saved", sec, sec);
  if (!(round % 4)) { let used = 0, h = 7; for (const a of [0, 16]) { const b = await ask(READS.UP_LIST, [a, 16]); for (const x of b.slice(4)) h = (h * 31 + x) % 65521; let i = 4; for (let k = 0; k < b[2]; k++) { if (b[i]) used++; i = cstr(b, i + 2)[1]; } } put("Your sounds", used, used); put("Your sound list", h % 16383, `${used} saved`); }
  round++;
  desk = D;
}
const KITS = ["ACOUSTIC", "DEEP", "TIGHT", "BRIGHT", "DUST", "808", "909", "606", "80S", "VINTAGE", "TRAP", "DRILL", "BOOMBAP", "LO-FI", "PHONK", "HOUSE", "D.HOUSE", "TECHNO", "MINIMAL", "ELECTRO", "DISCO", "GARAGE", "JUNGLE", "DUBSTEP", "DEMBOW", "AMAPIANO", "AFRO", "LATIN", "TRIBAL", "SYNTHWV", "CHIP", "ARCADE", "GLITCH", "INDUSTR", "HYPER", "AMBIENT", "JAZZ", "USR1", "USR2", "USR3", "USR4", "USR3+4", "SYN1", "SYN2", "SYN3", "SYN4"];
function set4(v) { return KITS[v] || `KIT ${v + 1}`; }

export async function tick() {
  if (busy) return busy;
  const c = connected();
  if (!c || !c.input) { if (version) { version = ""; desk = null; tell(); } return null; }
  if (input !== c.input) { if (input) input.removeEventListener("midimessage", onMidi); input = c.input; input.addEventListener("midimessage", onMidi); version = ""; }
  if (paused) return null;
  busy = (async () => {
    try {
      if (!version) { const b = await ask(READS.INFO, [], []); version = cstr(b, 1)[0].replace(/^FELUCCA\s+/, ""); }
      if (/SLOOP/i.test(version)) await readDesk();
      sentAt.ok = Date.now();
    } catch { if (Date.now() - lastSeen > 6000) { version = ""; desk = null; } }
    busy = null; tell();
  })();
  return busy;
}
export const isSloop = () => /SLOOP/i.test(version);
export const versionNow = () => version;

/** {version, desk} kept up to date while a page of the course is open. */
export function useSloop() {
  const [, set] = useState(0);
  useEffect(() => {
    const re = () => set((n) => n + 1);
    const a = onLink(re), b = onConn(() => tick());
    tick();
    if (!timer) timer = { n: 0, id: setInterval(tick, 700) };
    timer.n++;
    return () => { a(); b(); if (--timer.n === 0) { clearInterval(timer.id); timer = null; } };
  }, []);
  return linked() && isSloop() ? { version, desk } : null;
}

/** The keys the learner plays by hand come as notes from the FM-1. */
export const listenNotes = (fn) => listenFm1((m) => { if (m && (m.kind === "note" || m.kind === "off")) fn(m); });

/** Play one note on a track (1-3: MIDI channels 1-3; drums: channel 10). Returns the function that lets it go. */
export function playNote(track, note, vel = 100) {
  const c = connected(); if (!c) return () => {};
  const ch = track === 3 ? 9 : track;
  c.output.send([0x90 | ch, note, vel]);
  let up = false;
  return () => { if (up) return; up = true; try { c.output.send([0x80 | ch, note, 0]); } catch { /* unplugged */ } };
}
