// fake_shrub.mjs: a pretend FM-1 running SHRUB V2.70, for the tests (tools/test_fm1.mjs). It behaves as the real one
// was seen to (2026-12-23, read off its screen after each press): EDIT, ENV, LFO, FX and GLO open the page used LAST,
// then step on; hold SEQ + EDIT is SUB/NOISE page 3; HOME toggles HOME / MACROS; PRESETS goes HOME; ARP opens its
// page, then switches the arp; a program change doesn't change the page. It streams its screen row by row (a whole
// screen every 4.6 s, only while hellos keep coming), and a new page shows on the stream about a second late.
// The header is a made-up pattern per page name (plus page dots), not SHRUB's font: the closed loop only needs it
// stable and different per page.
import { SIZE, HEAD } from "../src/course/fm1.js";

export const CYCLES = {
  EDIT: ["SUB/NOISE", "FILTER", "OSC A", "OSC B"],
  ENV: ["ENV 1", "ENV 2", "ENV 3", "MATRIX"],
  LFO: ["LFO 1", "LFO 2", "LFO 3", "LFO 4", "CHAOS"],
  FX: ["FX RACK", "DISTORTION", "CHORUS", "DELAY", "REVERB"],
  GLO: ["VOICING", "MAIN OUT", "GLOBAL"],   // (SHRUB V2.73: a 2nd press is MAIN OUT, the output page)
};
const BTN_NAMES = ["OCT-", "OCT+", "FX", "SEL", "ENV", "LFO", "EDIT", "GLO", "HOME", "SAVE", "ARP", "SEQ", "PLAY", "REC"];
const ENC_NAMES = ["SELECT", "ALGORITHM", "K1", "K2", "K3", "K4", "PRESETS"];

function rng(seed) { let x = seed || 1; return () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); }
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) & 0x7fffffff, 7);

/** The header bits (1 = lit) of a page, as rows of SIZE pixels: its name pattern, then dots (pageNo = which is long). */
export function headerPixels(name, pageNo = 0, dots = 0) {
  const rows = [];
  const r = rng(hash(name));
  const w = Math.min(120, 10 + name.length * 9);
  for (let y = 0; y <= HEAD.y1 + 1; y++) {
    const row = new Uint8Array(SIZE);
    if (y >= 4 && y <= 15) for (let x = HEAD.x0 + 2; x < HEAD.x0 + w; x++) row[x] = r() < 0.38 ? 1 : 0;
    if (y >= 8 && y <= 11) for (let k = 0; k < dots; k++) {
      const x0 = HEAD.x0 + w + 6 + k * 7;
      for (let x = x0; x < x0 + (k === pageNo ? 5 : 2) && x < HEAD.x1; x++) row[x] = 1;
    }
    for (let x = 170; x < 230; x++) row[x] = Math.random() < 0.5 ? 1 : 0;   // the level meter (not in the fingerprint)
    rows.push(row);
  }
  return rows;
}

export class FakeShrub {
  constructor({ last = { EDIT: "OSC B", ENV: "ENV 3", LFO: "CHAOS", FX: "DELAY", GLO: "VOICING" }, page = "HOME", fxCycle, showDelay = 1.0 } = {}) {
    this.showDelay = showDelay;   // how late a new page shows on the stream (the real one: 1 to 5 s)
    this.last = { ...last };
    this.page = page;
    this.pageNo = 0;            // SELECT page within the part
    this.shown = page;          // what the stream shows (a second behind)
    this.shownNo = 0;
    this.showAt = 0;
    this.arp = false;
    this.preset = 1;
    this.held = new Set();
    this.usedWhileHeld = false;
    this.saves = 0;
    this.lastHello = -99;
    this.row = 0;
    this.nextRowAt = 0;
    this.now = 0;
    this.log = [];              // [{at, page, what}]
    this.cycles = { ...CYCLES, ...(fxCycle ? { FX: fxCycle } : {}) };
    this.sink = null;           // f(bytes): where screen rows go
  }
  setPage(p, no = 0) { this.page = p; this.pageNo = no; this.showAt = this.now + this.showDelay; }
  receive(m) {
    const t = this.now;
    if (m[0] === 0xF0 && m[1] === 0x7D && m[2] === 0x46 && m[3] === 0x53) {
      if (m[4] === 0x00 || m[4] === 0x01) { this.lastHello = t; if (m[4] === 0x01) this.row = 0; return; }
      if (m[4] === 0x07) return this.button(BTN_NAMES[m[5]], m[6] === 1);
      if (m[4] === 0x04) {
        const enc = ENC_NAMES[m[5]], n = m[6] >= 64 ? m[6] - 128 : m[6];
        this.log.push({ at: t, page: this.page, what: `${enc} ${n}` });
        if (enc === "PRESETS") { this.preset = Math.max(1, Math.min(128, this.preset + n)); this.setPage("HOME"); }
        if (enc === "SELECT") this.setPage(this.page, Math.max(0, Math.min(3, this.pageNo + n)));
      }
      return;
    }
    if ((m[0] & 0xF0) === 0xC0) this.preset = m[1] + 1;
  }
  button(b, down) {
    if (b === "SAVE") { this.saves++; return; }
    if (down) {
      if (this.held.size) this.usedWhileHeld = true;
      if (this.held.has("SEQ") && b === "EDIT") { this.setPage("SUB/NOISE", 2); this.last.EDIT = "SUB/NOISE"; this.held.add(b); return; }
      if (this.held.has("SEQ") && b === "HOME") { this.setPage("DRUMS"); this.held.add(b); return; }
      this.held.add(b);
      if (b === "SEQ") { this.usedWhileHeld = false; return; }   // (decided when it's let go)
      const cyc = this.cycles[b];
      if (cyc) {
        const next = cyc.includes(this.page) ? cyc[(cyc.indexOf(this.page) + 1) % cyc.length] : this.last[b];
        this.setPage(next); this.last[b] = next;
      } else if (b === "HOME") this.setPage(this.page === "HOME" ? "MACROS" : "HOME");
      else if (b === "SEL") this.setPage("SCALE");
      else if (b === "ARP") { if (this.page === "ARP") this.arp = !this.arp; else this.setPage("ARP"); }
      this.log.push({ at: this.now, page: this.page, what: `press ${b}` });
    } else {
      this.held.delete(b);
      if (b === "SEQ" && !this.usedWhileHeld) this.setPage("SEQ");
    }
  }
  /** Time passes: the stream sends the rows due, while a hello came in the last 3 s. */
  tick(now) {
    this.now = now;
    if (now >= this.showAt) { this.shown = this.page; this.shownNo = this.pageNo; }
    if (now - this.lastHello > 3) { this.nextRowAt = now; return; }
    const head = headerPixels(this.shown, this.shownNo, this.cycles.EDIT.includes(this.shown) ? 4 : 0);
    while (this.nextRowAt <= now) {
      const y = this.row;
      const px = y < head.length ? head[y] : new Uint8Array(SIZE);
      const m = [0xF0, 0x7D, 0x46, 0x53, 0x01, y & 127, y >> 7, 0, 0];
      for (let x = 0; x < SIZE;) {                 // runs of the same colour: white or black
        let n = 1;
        while (x + n < SIZE && px[x + n] === px[x] && n < 127) n++;
        const c = px[x] ? 0xFFFF : 0x0000;
        m.push(n, c & 127, (c >> 7) & 127, c >> 14);
        x += n;
      }
      m.push(0xF7);
      if (this.sink) this.sink(m);
      this.row = (this.row + 1) % SIZE;
      this.nextRowAt += 4.6 / SIZE;
    }
  }
}
