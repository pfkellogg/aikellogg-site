// fm1.js: talk to an M-VAVE FM-1 running SHRUB from a lesson page (Web MIDI: Chrome and Edge).
//
// To the FM-1 (SHRUB V2.70 takes the FM-1 Big Screen remote):
//   program change, channel 1, program = slot - 1         picks a preset
//   F0 7D 46 53 07 <button> 01 F7, then ... 00 F7          presses and lets go of a button (ids in BTN)
//   F0 7D 46 53 04 <encoder> <clicks, 7-bit signed> F7     turns an encoder (ids in ENC), -60..60 per message
//   F0 7D 46 53 00 F7 (hello) / 01 F7 (hello + whole screen) asks for the screen for ~3 s
//   notes on channel 1; CC 123 (all notes off) at the end and on Stop
// From the FM-1:
//   F0 7D 46 53 01 <y lo hi> <x lo hi> {count, RGB565 in 7+7+2 bits}... F7   a run of screen pixels (240 x 240)
//   F0 7D 46 53 02 <ASCII> F7                                             the sound playing
//   with GLOBAL > MIDI OUT: CC ON / PROGRAM ON, a CC per knob turned and a program change per preset chosen
//   (SHRUB's CC numbers: see SHRUB_CC; from the FM-1 Shrub Bridge's map). While SHRUB streams its screen, its own
//   CCs and notes don't get out: checks pause the screen.
//
// Never SAVE: the byte builder refuses it, so nothing here can write over the learner's presets.

export const BTN = { "OCT-": 0, "OCT+": 1, FX: 2, SEL: 3, ENV: 4, LFO: 5, EDIT: 6, GLO: 7, HOME: 8, SAVE: 9, ARP: 10, SEQ: 11, PLAY: 12, REC: 13 };
export const ENC = { SELECT: 0, ALGORITHM: 1, K1: 2, K2: 3, K3: 4, K4: 5, PRESETS: 6 };
export const SAVE_ID = BTN.SAVE;
export const SHRUB_CC = {
  5: "PORTA TIME", 16: "MACRO 1", 17: "MACRO 2", 18: "MACRO 3", 19: "MACRO 4", 20: "A WT POS", 21: "B WT POS", 22: "A WARP",
  23: "B WARP", 24: "A LEVEL", 25: "B LEVEL", 26: "SUB LEVEL", 27: "NOISE LEVEL", 28: "A DETUNE", 29: "B DETUNE", 30: "A BLEND",
  70: "DRIVE", 71: "RES", 72: "ENV 1 RELEASE", 73: "ENV 1 ATTACK", 74: "CUTOFF", 75: "ENV 1 DECAY", 76: "LFO 1 RATE",
  77: "LFO 2 RATE", 78: "ENV 1 SUSTAIN", 79: "FILTER FAT", 81: "ENV 2 ATTACK", 82: "ENV 2 DECAY", 83: "ENV 2 SUSTAIN",
  85: "ENV 2 RELEASE", 86: "LFO 3 RATE", 87: "LFO 4 RATE", 113: "ARP RATE", 114: "ARP GATE",
};

// ---------------------------------------------------------------- bytes
export function buttonMsg(name, down) {
  const id = BTN[name];
  if (id === undefined) throw new Error(`no button ${name}`);
  if (id === SAVE_ID) throw new Error("SAVE is never sent: Show me must not write presets");
  return [0xF0, 0x7D, 0x46, 0x53, 0x07, id, down ? 1 : 0, 0xF7];
}
export function turnMsg(name, clicks) {
  const id = ENC[name];
  if (id === undefined) throw new Error(`no encoder ${name}`);
  const n = Math.max(-60, Math.min(60, Math.trunc(clicks)));
  return [0xF0, 0x7D, 0x46, 0x53, 0x04, id, n & 0x7F, 0xF7];
}
export const programMsg = (slot) => [0xC0, Math.max(0, Math.min(127, slot - 1))];
export const noteOn = (n, v = 100) => [0x90, n & 0x7F, v & 0x7F];
export const noteOff = (n) => [0x80, n & 0x7F, 0];
export const ALL_NOTES_OFF = [0xB0, 123, 0];
export const HELLO = [0xF0, 0x7D, 0x46, 0x53, 0x00, 0xF7];
export const HELLO_ALL = [0xF0, 0x7D, 0x46, 0x53, 0x01, 0xF7];

// ---------------------------------------------------------------- what the FM-1 sends
/** One incoming MIDI message, as {kind, ...}: "row" {y, x, runs}, "sound" {name}, "cc" {cc, value}, "program" {slot}, or null. */
export function parseIn(m) {
  if (!m || !m.length) return null;
  if (m[0] === 0xF0 && m[1] === 0x7D && m[2] === 0x46 && m[3] === 0x53 && m[m.length - 1] === 0xF7) {
    if (m[4] === 0x01 && m.length >= 10) return { kind: "row", y: m[5] | (m[6] << 7), x: m[7] | (m[8] << 7), data: m };
    if (m[4] === 0x02) {
      const name = String.fromCharCode(...Array.from(m.slice(5, -1)).filter((b) => b >= 0x20 && b < 0x7F)).split(/\s+/).filter(Boolean).join(" ");
      return { kind: "sound", name };
    }
    return null;
  }
  const st = m[0] & 0xF0;
  if (st === 0xB0 && m.length >= 3) return { kind: "cc", cc: m[1], value: m[2] };
  if (st === 0xC0 && m.length >= 2) return { kind: "program", slot: m[1] + 1 };
  return null;
}

export const SIZE = 240;
/** Paint one screen row message into `rgba` (Uint8ClampedArray, 240 * 240 * 4). False if it isn't one. */
export function paintRow(rgba, m) {
  if (m.length < 10 || m[0] !== 0xF0 || m[4] !== 0x01 || m[m.length - 1] !== 0xF7) return false;
  const y = m[5] | (m[6] << 7);
  let x = m[7] | (m[8] << 7);
  if (y >= SIZE) return false;
  for (let i = 9; i + 4 <= m.length - 1; i += 4) {
    const c = m[i + 1] | (m[i + 2] << 7) | (m[i + 3] << 14);
    const r = (c >> 11) & 31, g = (c >> 5) & 63, b = c & 31;
    const R = (r << 3) | (r >> 2), G = (g << 2) | (g >> 4), B = (b << 3) | (b >> 2);
    for (let k = 0; k < m[i]; k++, x++) {
      if (x < SIZE) { const o = (y * SIZE + x) * 4; rgba[o] = R; rgba[o + 1] = G; rgba[o + 2] = B; rgba[o + 3] = 255; }
    }
  }
  return true;
}

// ---------------------------------------------------------------- checks ("Check my FM-1")
/** What the learner has done since "Start my turn": the last program and, per CC, the first, last, lowest, highest
 *  values and whether it went low before going high. */
export function newTurnState() { return { program: null, programs: 0, cc: {} }; }
export function noteTurn(state, msg) {
  if (!msg) return;
  if (msg.kind === "program") { state.program = msg.slot; state.programs++; }
  if (msg.kind === "cc") {
    const c = state.cc[msg.cc] || (state.cc[msg.cc] = { n: 0, first: msg.value, last: msg.value, min: msg.value, max: msg.value });
    c.n++; c.last = msg.value; c.min = Math.min(c.min, msg.value); c.max = Math.max(c.max, msg.value);
    state.cc[msg.cc] = c;
  }
}
/** One check against the state: {ok, say, why}. `why` explains a miss in plain words. */
export function runCheck(check, state) {
  const c = check.cc !== undefined ? state.cc[check.cc] : null;
  const name = check.cc !== undefined ? (SHRUB_CC[check.cc] || `CC ${check.cc}`) : "";
  const pct = (v) => `${Math.round((v / 127) * 100)}%`;
  const notTurned = { ok: false, say: check.say, why: `We haven't seen ${name} move yet. Turn it on the FM-1.` };
  switch (check.type) {
    case "program":
      return state.program === check.slot ? { ok: true, say: check.say }
        : { ok: false, say: check.say, why: state.program ? `Your FM-1 is on preset ${state.program}. Turn PRESETS to ${check.slot}.` : `Turn PRESETS to preset ${check.slot}. (Already on it? Turn PRESETS one step away and back, so the FM-1 says it.)` };
    case "program-any":
      return state.programs > 0 ? { ok: true, say: check.say } : { ok: false, say: check.say, why: "We haven't seen a preset change yet. Turn PRESETS." };
    case "cc-any":
      return c ? { ok: true, say: check.say } : notTurned;
    case "cc-max":
      if (!c) return notTurned;
      return c.last <= check.max ? { ok: true, say: check.say } : { ok: false, say: check.say, why: `${name} is at ${pct(c.last)}. Bring it down to ${pct(check.max)} or less.` };
    case "cc-min":
      if (!c) return notTurned;
      return c.last >= check.min ? { ok: true, say: check.say } : { ok: false, say: check.say, why: `${name} is at ${pct(c.last)}. Bring it up to ${pct(check.min)} or more.` };
    case "cc-between":
      if (!c) return notTurned;
      return c.last >= check.min && c.last <= check.max ? { ok: true, say: check.say }
        : { ok: false, say: check.say, why: `${name} is at ${pct(c.last)}. Aim for ${pct(check.min)} to ${pct(check.max)}.` };
    case "cc-span":
      if (!c) return notTurned;
      return c.max - c.min >= check.span ? { ok: true, say: check.say } : { ok: false, say: check.say, why: `${name} moved ${pct(c.max - c.min)} of its range. Turn it further.` };
    case "cc-dip-then":
      if (!c) return notTurned;
      return c.min <= check.low && c.last >= check.min ? { ok: true, say: check.say }
        : { ok: false, say: check.say, why: c.min > check.low ? `Turn ${name} all the way down first.` : `Now turn ${name} up to ${pct(check.min)} or more.` };
    default:
      return { ok: false, say: check.say, why: "This part can't be checked." };
  }
}

// ---------------------------------------------------------------- which page is shown (closed loop)
// SHRUB's EDIT, ENV, LFO, FX and GLO open the page used last, so pressing a button N times lands anywhere. We read
// the page from the screen stream instead: the header's page name (top rows, left part; the level meter on the right
// is left out), made black and white, compared with the fingerprints recorded on a real FM-1 by #/academy/calibrate
// (src/course/shrubPages.json).
export const HEAD = { y0: 1, y1: 19, x0: 2, x1: 154 };
const HEAD_W = HEAD.x1 - HEAD.x0, HEAD_H = HEAD.y1 - HEAD.y0 + 1;
export const HEAD_BITS = HEAD_W * HEAD_H;

/** The header of the screen as black-and-white bits (Uint8Array, one byte per pixel: 0 or 1). */
export function headerBits(rgba) {
  const bits = new Uint8Array(HEAD_BITS);
  let i = 0;
  for (let y = HEAD.y0; y <= HEAD.y1; y++) {
    for (let x = HEAD.x0; x < HEAD.x1; x++, i++) {
      const o = (y * SIZE + x) * 4;
      bits[i] = rgba[o] * 0.3 + rgba[o + 1] * 0.59 + rgba[o + 2] * 0.11 > 110 ? 1 : 0;
    }
  }
  return bits;
}
const HEX = "0123456789abcdef";
export function bitsToHex(bits) {
  let s = "";
  for (let i = 0; i < bits.length; i += 4) s += HEX[(bits[i] << 3) | ((bits[i + 1] || 0) << 2) | ((bits[i + 2] || 0) << 1) | (bits[i + 3] || 0)];
  return s;
}
export function hexToBits(hex) {
  const bits = new Uint8Array(HEAD_BITS);
  for (let i = 0; i < hex.length && i * 4 < HEAD_BITS; i++) {
    const v = HEX.indexOf(hex[i]);
    for (let k = 0; k < 4 && i * 4 + k < HEAD_BITS; k++) bits[i * 4 + k] = (v >> (3 - k)) & 1;
  }
  return bits;
}
export const hasPage = (pages, page) => Object.entries(pages || {}).some(([k, p]) => (p.name || k) === page);
export function bitsDistance(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d += a[i] !== b[i]; return d; }
const ones = (a) => a.reduce((n, v) => n + v, 0);
/** The recorded page this header is, or null: the nearest fingerprint, near enough (a quarter of its lit pixels, at
 *  least 25: page dots and small redraw differences pass) and clearly nearer than the next one. */
export function matchPage(bits, pages) {
  const scored = Object.entries(pages || {}).map(([key, p]) => {
    const ref = p._bits || (p._bits = hexToBits(p.fp));
    return { name: p.name || key, dist: bitsDistance(bits, ref), lit: Math.max(ones(ref), ones(bits)) };
  }).sort((a, b) => a.dist - b.dist);
  if (!scored.length) return null;
  const best = scored[0], next = scored.find((x) => x.name !== best.name);   // (another page, not another take of it)
  const tol = Math.max(25, best.lit / 4);
  if (best.dist > tol) return null;
  if (next && next.dist - best.dist < tol / 2) return null;
  return best.name;
}

/** The screen as the FM-1 streams it, and the header each time the stream has passed it (a "header frame"). */
export class ScreenWatch {
  constructor(now = () => (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000) {
    this.now = now;
    this.pixels = new Uint8ClampedArray(SIZE * SIZE * 4);
    this.frames = [];          // [{at, bits}], newest last
    this.headPainted = false;
    this.rows = 0;
  }
  feed(m) {
    if (!paintRow(this.pixels, m)) return false;
    this.rows++;
    const y = m[5] | (m[6] << 7);
    if (y >= HEAD.y0 && y <= HEAD.y1) this.headPainted = true;
    else if (y > HEAD.y1 && this.headPainted) {
      this.headPainted = false;
      this.frames.push({ at: this.now(), bits: headerBits(this.pixels) });
      if (this.frames.length > 8) this.frames.shift();
    }
    return true;
  }
}
export const sharedScreen = new ScreenWatch();

// ---------------------------------------------------------------- the driver (Show me)
/** The demo can't be sure which page the FM-1 is on: the learner is asked to go there by hand. */
export class NeedHand extends Error {}

export class Stopped extends Error {}

/** Drives the FM-1 through `out` (anything with send(bytes)). sleep(ms) can be replaced (tests use a fake clock).
 *  quiet: replays the steps before the one asked for (no notes, short waits), to get the FM-1 to the right page. */
export class Fm1Driver {
  /** screen: a ScreenWatch fed by the FM-1 (null: no closed loop); pages: the recorded fingerprints; onHand(text):
   *  a promise that resolves when the learner has done it by hand (else NeedHand is thrown). */
  constructor(out, { sleep, screen = null, pages = null, onHand = null } = {}) {
    this.out = out;
    this.screen = screen;
    this.pages = pages || {};
    this.onHand = onHand;
    this._sleep = sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.stopped = false;
    this.quiet = false;
    this.held = new Set();
    this.buttonsDown = new Set();
    this.latched = false;
    this.playing = false;
    this.arpOn = false;
    this.slotNow = null;
  }
  send(bytes) { if (this.stopped) throw new Stopped(); this.out.send(bytes); }
  async wait(secs) {                          // a wait the FM-1 needs (a press, a preset loading): never shortened
    if (this.stopped) throw new Stopped();
    for (let left = Math.max(0, secs) * 1000; left > 0; left -= 100) {   // (in steps, so Stop is quick)
      await this._sleep(Math.min(100, left));
      if (this.stopped) throw new Stopped();
    }
  }
  t(secs) { return this.wait(this.quiet ? Math.min(Math.max(0, secs), 0.4) : secs); }   // a wait for the eye and ear
  down(b) { this.send(buttonMsg(b, true)); this.buttonsDown.add(b); }
  up(b) { this.send(buttonMsg(b, false)); this.buttonsDown.delete(b); }
  async press(b, hold = 0.12, after = 0.35) {
    this.down(b); await this.wait(hold); this.up(b); await this.wait(after);
    if (b === "PLAY") this.playing = !this.playing;
  }
  async combo(held, b, after = 0.5) { this.down(held); await this.wait(0.25); await this.press(b, 0.12, 0.2); this.up(held); await this.wait(after); }
  async bothOct() {                                  // both octave buttons: the latch on or off
    this.down("OCT-"); this.down("OCT+"); this.latched = !this.latched;
    await this.wait(0.15); this.up("OCT-"); this.up("OCT+");
  }
  turn(enc, n) {
    n = Math.trunc(n);
    while (n) { const k = Math.max(-60, Math.min(60, n)); this.send(turnMsg(enc, k)); n -= k; }
  }
  async sweep(enc, total, secs) {
    if (this.quiet) { this.turn(enc, total); await this.wait(0.05); return; }
    const step = total > 0 ? 1 : -1;
    for (let i = 0; i < Math.abs(total); i++) { this.turn(enc, step); await this.wait(secs / Math.abs(total)); }
  }
  on(notes, vel = 100) { if (this.quiet) return; for (const n of notes) { this.send(noteOn(n, vel)); this.held.add(n); } }
  off(notes) { if (this.quiet) return; for (const n of notes) { this.send(noteOff(n)); this.held.delete(n); } }
  async phrase(seq) { for (const [notes, held, gap] of seq) { this.on(notes); await this.t(held); this.off(notes); await this.t(gap); } }
  async holdFor(notes, secs) { this.on(notes); await this.t(secs); this.off(notes); }
  slot(n) { this.send(programMsg(n)); this.slotNow = n; }
  panic() { this.send(ALL_NOTES_OFF); this.held.clear(); }
  redrawAsk() { this.send(HELLO_ALL); }
  /** A known start: all notes off, the preset (if given) chosen, then PRESETS one step and back, which always lands
   *  on HOME and reloads the sound as saved; then a whole-screen redraw for a Big Screen. */
  async home(n) {
    // (checked on SHRUB V2.70: PRESETS one step and back lands on HOME's main view; turns within ~1 s of a preset
    // loading can be lost, so 2.5 s each; a program change alone doesn't change the page, so it comes last)
    this.panic();
    this.turn("PRESETS", 1); await this.wait(2.5); this.turn("PRESETS", -1); await this.wait(2.5);
    const n2 = n || this.slotNow;
    if (n2) { this.slot(n2); await this.wait(2.5); }
    this.redrawAsk(); await this.t(1.0);
  }

  /** The EDIT parts, from the one fixed place: hold SEQ + press EDIT is always SUB/NOISE page 3 (the bass knobs);
   *  then each EDIT press: FILTER, OSC A, OSC B. "SUB/NOISE" here means its page 1 (SELECT two pages back). */
  async editPart(part) {
    await this.combo("SEQ", "EDIT");
    const steps = { "SUB/NOISE 3": 0, FILTER: 1, "OSC A": 2, "OSC B": 3, "SUB/NOISE": 0 }[part];
    if (steps === undefined) throw new Error(`no EDIT part ${part}`);
    for (let i = 0; i < steps; i++) await this.press("EDIT");
    if (part === "SUB/NOISE") { await this.wait(0.4); this.turn("SELECT", -2); await this.wait(0.4); }
    await this.confirm(part.replace(/ 3$/, ""), "EDIT");
  }

  /** The page on the screen now, once the stream shows the same header twice in a row after `since` (seconds on the
   *  watch's clock); null if it doesn't settle within `maxSecs`. Keeps the stream going (a hello every 0.9 s). */
  /** `before`: the header before a press. SHRUB can take seconds to show a new page, so for the first `grace`
   *  seconds frames that still look like `before` don't count (two stale frames in a row aren't "settled"). */
  async settled(since, maxSecs = 16, before = null, grace = 7) {
    if (!this.screen) return null;
    const w = this.screen;
    let lastHello = -1;
    const t0 = w.now();
    while (w.now() - t0 < maxSecs) {
      if (w.now() - lastHello >= 0.9) { this.send(lastHello < 0 ? HELLO_ALL : HELLO); lastHello = w.now(); }
      const stale = (f) => before && w.now() - t0 < grace && bitsDistance(f.bits, before) <= 12;
      const fr = w.frames.filter((f) => f.at > since && !stale(f));
      if (fr.length >= 2 && bitsDistance(fr[fr.length - 1].bits, fr[fr.length - 2].bits) <= 12) return fr[fr.length - 1].bits;
      await this.wait(0.1);
    }
    return null;
  }
  lastHeader() { const f = this.screen && this.screen.frames.at(-1); return f ? f.bits : null; }
  async whereNow(since, before = null) {
    const bits = await this.settled(since, 16, before);
    return bits ? matchPage(bits, this.pages) : null;
  }
  async askHand(text) {
    if (!this.onHand) throw new NeedHand(text);
    await this.onHand(text);
    if (this.stopped) throw new Stopped();
  }
  /** Go to `page` with `button`, checking the screen: no press if it's there already; else press and look, up to
   *  `tries` times (once: ARP and SEL, whose second press switches something). Can't tell: the learner is asked. */
  async goto(button, page, { tries = 7, once = false } = {}) {
    const say = `Please press ${button} until the screen says ${page}, then press "I'm there".`;
    if (!this.screen || !hasPage(this.pages, page)) {   // (not recorded on a real FM-1 yet)
      return this.askHand(say);
    }
    let where = await this.whereNow(this.screen.now() - 0.01);
    for (let i = 0; where !== page && i < (once ? 1 : tries); i++) {
      const at = this.screen.now(), before = this.lastHeader();
      await this.press(button);
      where = await this.whereNow(at + 0.3, before);
    }
    if (where !== page) await this.askHand(say);
  }
  /** After a fixed route (editPart): check the page when it can be checked; ask only if the screen says otherwise. */
  async confirm(page, button) {
    if (!this.screen || !hasPage(this.pages, page)) return;
    const where = await this.whereNow(this.screen.now() - 0.01);
    if (where !== page) await this.askHand(`Please press ${button} until the screen says ${page}, then press "I'm there".`);
  }
  /** Stop: let every note go and undo what a demo left switched on (latch, transport, arp). Never throws. */
  async finish() {
    const was = this.stopped;
    this.stopped = false;
    const raw = (b) => { try { this.out.send(b); } catch { /* port gone */ } };
    for (const b of this.buttonsDown) raw(buttonMsg(b, false));
    this.buttonsDown.clear();
    for (const n of this.held) raw(noteOff(n));
    this.held.clear();
    raw(ALL_NOTES_OFF);
    const tap = async (b) => { raw(buttonMsg(b, true)); await this._sleep(120); raw(buttonMsg(b, false)); await this._sleep(350); };
    if (this.latched) { raw(buttonMsg("OCT-", true)); raw(buttonMsg("OCT+", true)); await this._sleep(150); raw(buttonMsg("OCT-", false)); raw(buttonMsg("OCT+", false)); this.latched = false; }
    if (this.playing) { await tap("PLAY"); this.playing = false; }
    raw(ALL_NOTES_OFF);
    if (this.arpOn) {
      // ARP's first press opens its page and the second switches the arp: press only when the ARP page is on screen
      let onArp = false;
      if (this.screen && hasPage(this.pages, "ARP")) {
        try { onArp = (await this.whereNow(this.screen.now() - 0.01)) === "ARP"; } catch { onArp = false; }
      }
      if (onArp) { await tap("ARP"); this.arpOn = false; }
      else this.leftOn = "The arp may still be on: press ARP until the ARP page shows, then press ARP once more to switch it off.";
      raw(ALL_NOTES_OFF);
    }
    this.stopped = was;
  }
}

// ---------------------------------------------------------------- the connection (one per tab, kept across lessons)
const PORT_KEY = "aik-fm1-port";
let conn = null;                 // {access, input, output}
const listeners = new Set();     // (kept when the FM-1 is connected again)

export const midiSupported = () => typeof navigator !== "undefined" && typeof navigator.requestMIDIAccess === "function";
export const connected = () => (conn && conn.output && conn.output.state !== "disconnected" ? conn : null);
const looksLikeFm1 = (p) => /fm-?1/i.test(p.name || "");

/** Ask the browser for MIDI (only ever from a button press) and find the FM-1. Returns {ok, error?, choices?}. */
export async function connectFm1(chosenName) {
  if (!midiSupported()) return { ok: false, error: "This browser can't talk to an FM-1. Please open this page in Chrome or Edge on a computer." };
  let access;
  try { access = await navigator.requestMIDIAccess({ sysex: true }); }
  catch { return { ok: false, error: "The browser wasn't allowed to use MIDI. Press Connect again and choose Allow." }; }
  const outs = [...access.outputs.values()].filter(looksLikeFm1);
  const ins = [...access.inputs.values()].filter(looksLikeFm1);
  if (!outs.length) return { ok: false, error: "No FM-1 found. Plug it in with a USB cable, turn it on, close other FM-1 apps (the SHRUB editor, FM-1 Big Screen), then press Connect again." };
  const want = chosenName || sessionStorage.getItem(PORT_KEY);
  if (outs.length > 1 && !outs.some((o) => o.name === want)) return { ok: false, choices: outs.map((o) => o.name) };
  const output = outs.find((o) => o.name === want) || outs[0];
  const input = ins.find((i) => i.name === output.name) || ins[0] || null;
  if (conn && conn.input) conn.input.onmidimessage = null;
  conn = { access, input, output };
  if (input) input.onmidimessage = (e) => {
    const m = parseIn(e.data);
    if (m && m.kind === "row") sharedScreen.feed(e.data);
    for (const f of listeners) f(m, e.data);
  };
  sessionStorage.setItem(PORT_KEY, output.name);
  return { ok: true, name: output.name, canHear: !!input };
}
export function disconnectFm1() {
  if (conn && conn.input) conn.input.onmidimessage = null;
  conn = null;
}
export function listen(f) {
  listeners.add(f);
  return () => listeners.delete(f);
}
