// checks.js: the FM-1 exercise checks, shared word for word by the page (live feedback) and the course Worker (which
// grades again before an exercise counts). No imports: the Worker keeps a copy (bigscreen-dl-counter/src/checks.js,
// made by its tools/sync_checks.sh). Everything here works from what SHRUB sends with GLOBAL > MIDI OUT set to CC ON
// and PROGRAM ON: program changes, knob CCs, notes, pitch bend, mod wheel and the sustain pedal.

export const SHRUB_CC = {
  1: "MOD WHEEL", 5: "PORTA TIME", 16: "MACRO 1", 17: "MACRO 2", 18: "MACRO 3", 19: "MACRO 4", 20: "A WT POS", 21: "B WT POS",
  22: "A WARP", 23: "B WARP", 24: "A LEVEL", 25: "B LEVEL", 26: "SUB LEVEL", 27: "NOISE LEVEL", 28: "A DETUNE", 29: "B DETUNE",
  30: "A BLEND", 64: "SUSTAIN PEDAL", 70: "DRIVE", 71: "RES", 72: "ENV 1 RELEASE", 73: "ENV 1 ATTACK", 74: "CUTOFF",
  75: "ENV 1 DECAY", 76: "LFO 1 RATE", 77: "LFO 2 RATE", 78: "ENV 1 SUSTAIN", 79: "FILTER FAT", 81: "ENV 2 ATTACK",
  82: "ENV 2 DECAY", 83: "ENV 2 SUSTAIN", 85: "ENV 2 RELEASE", 86: "LFO 3 RATE", 87: "LFO 4 RATE", 113: "ARP RATE", 114: "ARP GATE",
};
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT = { DB: "C#", EB: "D#", GB: "F#", AB: "G#", BB: "A#" };
const pc = (name) => { const n = String(name).toUpperCase().replace("♯", "#").replace("♭", "B"); return NAMES.indexOf(FLAT[n] || n); };

/** A fresh "your turn" record. Plain JSON, so it can be sent to the Worker as it is. */
export function newTurnState() {
  return { program: null, programs: 0, seen: [], cc: {}, notes: [], held: [], chord: 0, bend: 0 };
}

/** Note one parsed message ({kind: "program" | "cc" | "note" | "off" | "bend", ...}) in the record. */
export function noteTurn(state, msg) {
  if (!msg) return;
  if (msg.kind === "program") { state.program = msg.slot; state.programs++; if (!state.seen.includes(msg.slot)) state.seen.push(msg.slot); }
  if (msg.kind === "cc") {
    const c = state.cc[msg.cc] || { n: 0, first: msg.value, last: msg.value, min: msg.value, max: msg.value };
    c.n++; c.last = msg.value; c.min = Math.min(c.min, msg.value); c.max = Math.max(c.max, msg.value);
    state.cc[msg.cc] = c;
  }
  if (msg.kind === "note") {
    if (!state.notes.includes(msg.note) && state.notes.length < 128) state.notes.push(msg.note);
    if (!state.held.includes(msg.note)) state.held.push(msg.note);
    state.chord = Math.max(state.chord, state.held.length);
  }
  if (msg.kind === "off") state.held = state.held.filter((n) => n !== msg.note);
  if (msg.kind === "bend" && Math.abs(msg.value - 8192) > 1200) state.bend++;
}

/** Whether a record sent by a browser is well formed; returns a clean copy, or null. (The Worker grades only this.) */
export function cleanState(s) {
  if (!s || typeof s !== "object") return null;
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const out = newTurnState();
  if (s.program !== null && s.program !== undefined) { if (!int(s.program, 1, 128)) return null; out.program = s.program; }
  if (!int(s.programs, 0, 1e6) || !int(s.chord, 0, 128) || !int(s.bend, 0, 1e6)) return null;
  out.programs = s.programs; out.chord = s.chord; out.bend = s.bend;
  if (!Array.isArray(s.notes) || s.notes.length > 128 || !s.notes.every((n) => int(n, 0, 127))) return null;
  out.notes = [...new Set(s.notes)];
  if (!Array.isArray(s.seen) || s.seen.length > 128 || !s.seen.every((n) => int(n, 1, 128))) return null;
  out.seen = [...new Set(s.seen)];
  if (out.program !== null && !out.seen.includes(out.program)) return null;
  if (!s.cc || typeof s.cc !== "object" || Object.keys(s.cc).length > 128) return null;
  for (const [k, c] of Object.entries(s.cc)) {
    if (!int(Number(k), 0, 127) || !c || !int(c.n, 1, 1e6) || !int(c.last, 0, 127) || !int(c.min, 0, 127) || !int(c.max, 0, 127)) return null;
    if (c.min > c.last || c.max < c.last) return null;
    out.cc[Number(k)] = { n: c.n, first: int(c.first, 0, 127) ? c.first : c.last, last: c.last, min: c.min, max: c.max };
  }
  return out;
}

/** One check against the record: {ok, say, why}. `why` explains a miss in plain words. */
export function runCheck(check, state) {
  const c = check.cc !== undefined ? state.cc[check.cc] : null;
  const name = check.cc !== undefined ? (SHRUB_CC[check.cc] || `CC ${check.cc}`) : "";
  const pct = (v) => `${Math.round((v / 127) * 100)}%`;
  const yes = { ok: true, say: check.say };
  const no = (why) => ({ ok: false, say: check.say, why });
  const notTurned = no(`We haven't seen ${name} move yet. Turn it on the FM-1.`);
  const notes = state.notes || [];
  switch (check.type) {
    case "program":
      return (state.seen || []).includes(check.slot) ? yes
        : no(state.program ? `We haven't seen preset ${check.slot} yet (your FM-1 is on ${state.program}). Turn PRESETS to ${check.slot}.` : `Turn PRESETS to preset ${check.slot}. (Already on it? Turn PRESETS one step away and back, so the FM-1 says it.)`);
    case "program-any":
      return state.programs > 0 ? yes : no("We haven't seen a preset change yet. Turn PRESETS.");
    case "cc-any":
      return c ? yes : notTurned;
    case "cc-max":
      if (!c) return notTurned;
      return c.last <= check.max ? yes : no(`${name} is at ${pct(c.last)}. Bring it down to ${pct(check.max)} or less.`);
    case "cc-min":
      if (!c) return notTurned;
      return c.last >= check.min ? yes : no(`${name} is at ${pct(c.last)}. Bring it up to ${pct(check.min)} or more.`);
    case "cc-between":
      if (!c) return notTurned;
      return c.last >= check.min && c.last <= check.max ? yes : no(`${name} is at ${pct(c.last)}. Aim for ${pct(check.min)} to ${pct(check.max)}.`);
    case "cc-span":
      if (!c) return notTurned;
      return c.max - c.min >= check.span ? yes : no(`${name} moved ${pct(c.max - c.min)} of its range. Turn it further.`);
    case "cc-dip-then":
      if (!c) return notTurned;
      return c.min <= check.low && c.last >= check.min ? yes
        : no(c.min > check.low ? `Turn ${name} all the way down first.` : `Now turn ${name} up to ${pct(check.min)} or more.`);
    case "notes":
      return notes.length >= check.count ? yes : no(`We heard ${notes.length} different note${notes.length === 1 ? "" : "s"}. Play ${check.count} or more.`);
    case "note-names": {
      const have = new Set(notes.map((n) => n % 12));
      const miss = check.names.filter((x) => !have.has(pc(x)));
      return miss.length ? no(`Still to play: ${miss.join(", ")}.`) : yes;
    }
    case "chord":
      return (state.chord || 0) >= check.count ? yes : no(`The most notes you held at once was ${state.chord || 0}. Hold ${check.count} keys down together.`);
    case "octaves": {
      const n = new Set(notes.map((x) => Math.floor(x / 12))).size;
      return n >= check.count ? yes : no(`We heard notes in ${n} octave${n === 1 ? "" : "s"}. Use OCT- or OCT+ and play again.`);
    }
    case "bend":
      return state.bend > 0 ? yes : no("We haven't seen the pitch bend move. Push it while a note plays.");
    case "modwheel":
      return state.cc[1] ? yes : no("We haven't seen the mod wheel move yet.");
    case "sustain":
      return state.cc[64] ? yes : no("We haven't seen the sustain pedal yet. Press it.");
    default:
      return no("This part can't be checked.");
  }
}

/** Every check of an exercise: {ok, results}. An exercise with no checks is never "ok" here (it's a self-check). */
export function gradeExercise(ex, state) {
  const results = (ex.checks || []).map((c) => runCheck(c, state));
  return { ok: results.length > 0 && results.every((r) => r.ok), results };
}
