// checks.js: the FM-1 exercise checks, shared word for word by the page (live feedback) and the course Worker (which
// grades again before an exercise counts). No imports: the Worker keeps a copy (bigscreen-dl-counter/src/checks.js,
// made by its tools/sync_checks.sh). Everything here works from what SHRUB sends with GLOBAL > MIDI OUT set to CC ON
// and PROGRAM ON: program changes, knob CCs, notes, pitch bend, mod wheel and the sustain pedal.
// The Serum 2 course adds "param" messages: a Serum 2 knob, read by name in FL Studio by the Serum Course Link script
// ({name, v: 0..16383, text: what Serum shows}), and the check types param, param_text, swept and changed.

// The page's language: src/main.jsx hands over the translator (i18n.js tx); the Worker keeps the English.
let tx = (s, vals) => (vals ? s.replace(/\{(\d+)\}/g, (m, k) => vals[k]) : s);
export const setWords = (f) => { tx = f; };
const lb = (name) => tx(name);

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
  return { program: null, programs: 0, seen: [], cc: {}, notes: [], held: [], chord: 0, bend: 0, params: {}, played: false };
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
  if (msg.kind === "played") state.played = true;   // Serum course, no MIDI keyboard: the learner ticks "I played it"
  if (msg.kind === "param") {
    state.params = state.params || {};
    const p = state.params[msg.name];
    if (!p && Object.keys(state.params).length >= 64) return;
    const q = p || { n: 0, first: msg.v, last: msg.v, min: msg.v, max: msg.v, text: "" };
    q.n++; q.last = msg.v; q.min = Math.min(q.min, msg.v); q.max = Math.max(q.max, msg.v); q.text = String(msg.text || "").trim().slice(0, 60);
    state.params[msg.name] = q;
  }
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
  if (s.played !== undefined && typeof s.played !== "boolean") return null;
  out.played = s.played === true;
  if (s.params !== undefined) {
    if (!s.params || typeof s.params !== "object" || Object.keys(s.params).length > 64) return null;
    for (const [k, p] of Object.entries(s.params)) {
      if (!/^[ -~]{1,40}$/.test(k) || !p || !int(p.n, 1, 1e6) || !int(p.last, 0, 16383) || !int(p.min, 0, 16383) || !int(p.max, 0, 16383)) return null;
      if (p.min > p.last || p.max < p.last || typeof p.text !== "string" || p.text.length > 60) return null;
      out.params[k] = { n: p.n, first: int(p.first, 0, 16383) ? p.first : p.last, last: p.last, min: p.min, max: p.max, text: p.text };
    }
  }
  return out;
}

/** One check against the record: {ok, say, why}. `why` explains a miss in plain words. */
export function runCheck(check, state, opts = {}) {
  if (opts.allowPlayed && state.played && (check.type === "notes" || check.type === "chord")) return { ok: true, say: check.say, self: true };
  const c = check.cc !== undefined ? state.cc[check.cc] : null;
  const name = check.cc !== undefined ? (SHRUB_CC[check.cc] || tx("CC {0}", [check.cc])) : "";
  const pct = (v) => `${Math.round((v / 127) * 100)}%`;
  const yes = { ok: true, say: check.say };
  const no = (why) => ({ ok: false, say: check.say, why });
  const notTurned = no(tx("We haven't seen {0} move yet. Turn it on the FM-1.", [name]));
  const notes = state.notes || [];
  switch (check.type) {
    case "program":
      return (state.seen || []).includes(check.slot) ? yes
        : no(state.program ? tx("We haven't seen preset {0} yet (your FM-1 is on {1}). Turn PRESETS to {2}.", [check.slot, state.program, check.slot]) : tx("Turn PRESETS to preset {0}. (Already on it? Turn PRESETS one step away and back, so the FM-1 says it.)", [check.slot]));
    case "program-any":
      return state.programs > 0 ? yes : no(tx("We haven't seen a preset change yet. Turn PRESETS."));
    case "cc-any":
      return c ? yes : notTurned;
    case "cc-max":
      if (!c) return notTurned;
      return c.last <= check.max ? yes : no(tx("{0} is at {1}. Bring it down to {2} or less.", [name, pct(c.last), pct(check.max)]));
    case "cc-min":
      if (!c) return notTurned;
      return c.last >= check.min ? yes : no(tx("{0} is at {1}. Bring it up to {2} or more.", [name, pct(c.last), pct(check.min)]));
    case "cc-between":
      if (!c) return notTurned;
      return c.last >= check.min && c.last <= check.max ? yes : no(tx("{0} is at {1}. Aim for {2} to {3}.", [name, pct(c.last), pct(check.min), pct(check.max)]));
    case "cc-span":
      if (!c) return notTurned;
      return c.max - c.min >= check.span ? yes : no(tx("{0} moved {1} of its range. Turn it further.", [name, pct(c.max - c.min)]));
    case "cc-dip-then":
      if (!c) return notTurned;
      return c.min <= check.low && c.last >= check.min ? yes
        : no(c.min > check.low ? tx("Turn {0} all the way down first.", [name]) : tx("Now turn {0} up to {1} or more.", [name, pct(check.min)]));
    case "notes":
      return notes.length >= check.count ? yes : no(tx("We heard {0} different note{1}. Play {2} or more.", [notes.length, notes.length === 1 ? "" : "s", check.count]));
    case "note-names": {
      const have = new Set(notes.map((n) => n % 12));
      const miss = check.names.filter((x) => !have.has(pc(x)));
      return miss.length ? no(tx("Still to play: {0}.", [miss.join(", ")])) : yes;
    }
    case "chord": {
      const k = check.size || check.count;
      return (state.chord || 0) >= k ? yes : no(tx("The most notes you held at once was {0}. Hold {1} keys down together.", [state.chord || 0, k]));
    }
    case "param": case "param_text": case "swept": case "changed": {
      const p = (state.params || {})[check.name];
      const unseen = no(tx("We can't see {0} yet. Is the lesson connected? Look at the box at its top.", [lb(check.name)]));
      if (!p) return unseen;
      const v = p.last / 16383, lo = p.min / 16383, hi = p.max / 16383, now = p.text ? tx(" (it shows {0})", [p.text]) : "";
      if (check.type === "param") {
        if (check.below !== undefined && v >= check.below) return no(tx("{0} is too high{1}. Turn it down.", [lb(check.name), now]));
        if (check.above !== undefined && v <= check.above) return no(tx("{0} is too low{1}. Turn it up.", [lb(check.name), now]));
        if (check.between && (v < check.between[0] || v > check.between[1])) return no(tx("{0} is {1}{2}. Aim for the middle of its range.", [lb(check.name), v < check.between[0] ? tx("too low") : tx("too high"), now]));
        return yes;
      }
      if (check.type === "param_text") {
        const t = p.text.toLowerCase(), want = String(check.is ?? check.contains).toLowerCase();
        return (check.is !== undefined ? t === want : t.includes(want)) ? yes : no(tx("{0} shows {1}. Set it to {2}.", [lb(check.name), p.text || tx("something else"), check.is ?? check.contains]));
      }
      if (check.type === "swept")
        return lo <= check.from_below && hi >= check.to_above ? yes : no(lo > check.from_below ? tx("Take {0} lower first, then all the way up.", [lb(check.name)]) : tx("Now take {0} higher.", [lb(check.name)]));
      return p.max > p.min ? yes : no(tx("We haven't seen {0} move yet{1}.", [lb(check.name), now]));
    }
    // the SLOOP course (sloopLink.js): what the FM-1 itself reports, by name
    case "num": case "steps": case "back": case "not": {
      const p = (state.params || {})[check.name];
      if (!p) return no(tx("We can't read {0} yet. Is the FM-1 connected, with this course's firmware on it?", [lb(check.name)]));
      if (check.type === "num") {
        const n = Number.parseFloat(p.text);
        if (Number.isNaN(n)) return no(tx("{0} shows {1}.", [lb(check.name), p.text]));
        if (check.min !== undefined && n < check.min) return no(tx("{0}: {1}. You need {2} or more.", [lb(check.name), p.text, check.min]));
        if (check.max !== undefined && n > check.max) return no(tx("{0}: {1}. Bring it to {2} or less.", [lb(check.name), p.text, check.max]));
        return yes;
      }
      if (check.type === "steps") {
        const have = new Set(p.text.split(" ")), miss = check.has.filter((x) => !have.has(String(x)));
        return miss.length ? no(tx("{0} now: {1}. Still to add: {2}.", [lb(check.name), p.text, miss.join(", ")])) : yes;
      }
      if (check.type === "not") return p.text.toLowerCase() !== String(check.is).toLowerCase() ? yes : no(tx("{0} is still {1}.", [lb(check.name), p.text]));
      if (p.max === p.min) return no(tx("{0} hasn't changed yet. Change it first.", [lb(check.name)]));
      return p.last === p.first ? yes : no(tx("{0} changed. Now put it back as it was.", [lb(check.name)]));
    }
    case "anychange": {   // any one of these named values changed (a sound went into any of the four slots)
      return check.names.some((n) => { const p = (state.params || {})[n]; return p && p.max > p.min; }) ? yes : no(tx("No slot has changed yet. Press Start first, then save a sound into a slot."));
    }
    case "octaves": {
      const n = new Set(notes.map((x) => Math.floor(x / 12))).size;
      return n >= check.count ? yes : no(tx("We heard notes in {0} octave{1}. Use OCT- or OCT+ and play again.", [n, n === 1 ? "" : "s"]));
    }
    case "bend":
      return state.bend > 0 ? yes : no(tx("We haven't seen the pitch bend move. Push it while a note plays."));
    case "modwheel":
      return state.cc[1] ? yes : no(tx("We haven't seen the mod wheel move yet."));
    case "sustain":
      return state.cc[64] ? yes : no(tx("We haven't seen the sustain pedal yet. Press it."));
    default:
      return no(tx("This part can't be checked."));
  }
}

/** Every check of an exercise: {ok, results}. An exercise with no checks is never "ok" here (it's a self-check). */
export function gradeExercise(ex, state, opts = {}) {
  const results = (ex.checks || []).map((c) => runCheck(c, state, opts));
  return { ok: results.length > 0 && results.every((r) => r.ok), results };
}
