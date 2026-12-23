// test_fm1.mjs: unit tests for "Show me" / "Check my FM-1" (src/course/fm1.js, src/course/shrubDemos.js), with a fake
// MIDI output that records every message and a fake clock (no real FM-1, no waiting).
//   node tools/test_fm1.mjs
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { buttonMsg, turnMsg, programMsg, noteOn, ALL_NOTES_OFF, HELLO_ALL, parseIn, paintRow, SIZE, Fm1Driver, newTurnState, noteTurn, runCheck, BTN, ScreenWatch, headerBits, bitsToHex, hexToBits, matchPage, hasPage, NeedHand, bitsDistance } from "../src/course/fm1.js";
import { ACTIONS, SLOTS, runDemo, playable } from "../src/course/shrubDemos.js";
import { calibrate, nameCycle, pagesFile } from "../src/course/shrubCalibrate.js";
import { FakeShrub, headerPixels } from "./fake_shrub.mjs";

let fails = 0, passes = 0;
const ok = (c, what) => { if (c) passes++; else { fails++; console.log("FAIL " + what); } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hex = (m) => m.map((b) => b.toString(16).padStart(2, "0")).join(" ");

// ---- byte builders
ok(eq(buttonMsg("EDIT", true), [0xF0, 0x7D, 0x46, 0x53, 0x07, 6, 1, 0xF7]), "EDIT down");
ok(eq(buttonMsg("HOME", false), [0xF0, 0x7D, 0x46, 0x53, 0x07, 8, 0, 0xF7]), "HOME up");
ok(eq(buttonMsg("REC", true)[5], 13) && eq(buttonMsg("OCT-", true)[5], 0), "button ids");
let threw = false; try { buttonMsg("SAVE", true); } catch { threw = true; }
ok(threw, "SAVE can't be built");
ok(eq(turnMsg("K1", 1), [0xF0, 0x7D, 0x46, 0x53, 0x04, 2, 1, 0xF7]), "K1 +1");
ok(eq(turnMsg("PRESETS", -1), [0xF0, 0x7D, 0x46, 0x53, 0x04, 6, 0x7F, 0xF7]), "PRESETS -1 = 7F");
ok(turnMsg("SELECT", -60)[6] === 0x44 && turnMsg("SELECT", 60)[6] === 60 && turnMsg("SELECT", 200)[6] === 60, "turns clamp to ±60, 7-bit two's complement");
ok(eq(programMsg(84), [0xC0, 83]) && eq(programMsg(1), [0xC0, 0]), "program = slot - 1, channel 1");
ok(eq(noteOn(60), [0x90, 60, 100]) && eq(ALL_NOTES_OFF, [0xB0, 123, 0]), "notes and all notes off");

// ---- what the FM-1 sends
ok(eq(parseIn([0xB0, 74, 20]), { kind: "cc", cc: 74, value: 20 }), "CC in");
ok(eq(parseIn([0xC0, 41]), { kind: "program", slot: 42 }), "program in = slot");
ok(eq(parseIn([0xF0, 0x7D, 0x46, 0x53, 0x02, ...Buffer.from("042  SHRUB LEAD"), 0xF7]), { kind: "sound", name: "042 SHRUB LEAD" }), "sound name in");
const px = new Uint8ClampedArray(SIZE * SIZE * 4);
const white = 0xFFFF;   // RGB565 in 7 + 7 + 2 bits
ok(paintRow(px, [0xF0, 0x7D, 0x46, 0x53, 0x01, 5, 0, 10, 0, 3, white & 127, (white >> 7) & 127, white >> 14, 0xF7]), "a row paints");
ok(px[(5 * SIZE + 10) * 4] === 255 && px[(5 * SIZE + 12) * 4 + 2] === 255 && px[(5 * SIZE + 13) * 4 + 3] === 0, "3 white pixels at row 5, x 10..12");

// ---- checks
const st = newTurnState();
ok(!runCheck({ type: "program", slot: 84, say: "" }, st).ok, "no program yet: not ok");
noteTurn(st, { kind: "program", slot: 84 });
noteTurn(st, { kind: "cc", cc: 74, value: 90 }); noteTurn(st, { kind: "cc", cc: 74, value: 25 });
noteTurn(st, { kind: "cc", cc: 71, value: 60 });
ok(runCheck({ type: "program", slot: 84, say: "" }, st).ok, "program 84 ok");
ok(runCheck({ type: "cc-max", cc: 74, max: 32, say: "" }, st).ok, "cutoff last 25 <= 32");
const r71 = runCheck({ type: "cc-min", cc: 71, min: 70, say: "" }, st);
ok(!r71.ok && /RES is at 47%/.test(r71.why), "res 60 < 70, says where it is: " + r71.why);
ok(!runCheck({ type: "cc-any", cc: 73, say: "" }, st).ok, "untouched knob: not ok");
ok(runCheck({ type: "cc-span", cc: 74, span: 64, say: "" }, st).ok, "span 65");
noteTurn(st, { kind: "cc", cc: 76, value: 10 }); noteTurn(st, { kind: "cc", cc: 76, value: 100 });
ok(runCheck({ type: "cc-dip-then", cc: 76, low: 20, min: 96, say: "" }, st).ok, "dip then up");

// ---- the demos, against a pretend SHRUB (tools/fake_shrub.mjs) and a fake clock
const course = JSON.parse(readFileSync(`${homedir()}/claude-apps/shrub-course/course.json`, "utf8"));
const demos = JSON.parse(readFileSync(`${homedir()}/claude-apps/shrub-course/demos.json`, "utf8"));
/** A driver wired to a FakeShrub: every message goes to it, its screen rows come back into a ScreenWatch, and time
 *  only moves when the driver waits. */
const fake = ({ pages = null, shrub = {}, onHand = null } = {}) => {
  const sent = []; let now = 0;
  const dev = new FakeShrub(shrub);
  const screen = new ScreenWatch(() => now);
  dev.sink = (m) => screen.feed(m);
  const sleep = async (ms) => { const end = now + ms / 1000; while (now < end - 1e-9) { now = Math.min(end, now + 0.02); dev.tick(now); } };
  const d = new Fm1Driver({ send: (m) => { sent.push({ m: [...m], at: now }); dev.now = now; dev.receive(m); } }, { sleep, screen, pages: pages ?? PAGES, onHand });
  return { d, sent, dev, time: () => now * 1000 };
};
const isSave = (m) => m[0] === 0xF0 && m[4] === 0x07 && m[5] === BTN.SAVE;
const heldAtEnd = (sent) => {               // notes on without a note off, and buttons down without an up
  const notes = new Set(), btns = new Set();
  for (const { m } of sent) {
    if (m[0] === 0x90 && m[2] > 0) notes.add(m[1]);
    if (m[0] === 0x80 || (m[0] === 0x90 && m[2] === 0)) notes.delete(m[1]);
    if (m[0] === 0xB0 && m[1] === 123) notes.clear();
    if (m[0] === 0xF0 && m[4] === 0x07) (m[6] ? btns.add(m[5]) : btns.delete(m[5]));
  }
  return { notes: notes.size, btns: btns.size };
};

// calibration, as #/academy/calibrate runs it, named by what the pretend FM-1 really showed
let PAGES = {};
{
  const { d, dev } = fake({ pages: {} });
  const truth = [];
  const caps = await calibrate(d, { onCapture: () => truth.push(dev.shown) });
  ok(caps.every((c, i) => !c.same ? truth[i] === (c.section === "EDIT" ? ["SUB/NOISE", "FILTER", "OSC A", "OSC B"][caps.filter((x) => x.section === "EDIT").indexOf(c)] : truth[i]) : true), "EDIT captures are the pages pressed to");
  ok(caps.every((c, i) => i === 0 || bitsDistance(c.bits, caps[i - 1].bits) > 12 || c.section !== caps[i - 1].section), "no capture is a stale copy of the page before it");
  ok(caps.length >= 20 && !dev.saves, `calibration recorded ${caps.length} pages, saved nothing`);
  ok(caps.filter((c) => c.section === "ENV").at(-1).same && caps.filter((c) => c.section === "LFO").at(-1).same, "ENV and LFO cycles close on their first page");
  ok(eq(caps.filter((c) => c.section === "EDIT").map((c, i) => truth[caps.indexOf(c)]), ["SUB/NOISE", "FILTER", "OSC A", "OSC B"]), "EDIT anchor order: SUB/NOISE, FILTER, OSC A, OSC B");
  ok(truth[caps.findIndex((c) => c.section === "ENV")] === "ENV 3", "ENV opens the page used last (ENV 3), as the real one does");
  const named = nameCycle("ENV", "ENV 3");
  ok(named(0) === "ENV 3" && named(1) === "MATRIX" && named(2) === "ENV 1", "naming a cycle from its first page");
  PAGES = pagesFile(caps, truth).pages;
  ok(Object.keys(PAGES).length >= 18 && hasPage(PAGES, "ENV 1") && hasPage(PAGES, "FX RACK") && hasPage(PAGES, "ARP"), "pages file has the pages");
  const names = Object.values(PAGES).map((p) => p.name);
  ok(!dev.arp, "calibration never switched the arp on");
  void names;
}

// a slow FM-1 (new pages show 5 s late): no stale captures, and the filter demo still lands on FILTER
{
  const { d, dev } = fake({ pages: {}, shrub: { showDelay: 5 } });
  const truth = [];
  const caps = await calibrate(d, { onCapture: () => truth.push(dev.shown) });
  const edit = caps.filter((c) => c.section === "EDIT").map((c) => truth[caps.indexOf(c)]);
  ok(eq(edit, ["SUB/NOISE", "FILTER", "OSC A", "OSC B"]), `slow FM-1: EDIT captures right (${edit})`);
  const f = fake({ shrub: { showDelay: 5, last: { EDIT: "OSC A", ENV: "ENV 2", LFO: "LFO 3", FX: "CHORUS", GLO: "GLOBAL" } } });
  await runDemo(f.d, "env", demos.env, { upto: 0 });
  ok(f.dev.page === "ENV 1", `slow FM-1: env lands on ENV 1 (got ${f.dev.page})`);
}
for (const l of course.lessons) {
  const lines = demos[l.id] || [];
  if (!playable(lines)) { ok(["install", "editor", "bigger"].includes(l.id) || lines.every((x) => !x.act), `${l.id}: no Show me`); continue; }
  const { d, sent, dev, time } = fake();
  const told = [];
  await runDemo(d, l.id, lines, { onLine: (i) => told.push(i) });
  const last = sent[sent.length - 1].m;
  ok(!sent.some((x) => isSave(x.m)) && !dev.saves, `${l.id}: never SAVE`);
  ok(eq(last, ALL_NOTES_OFF), `${l.id}: ends with all notes off (got ${hex(last)})`);
  const h = heldAtEnd(sent);
  ok(h.notes === 0 && h.btns === 0, `${l.id}: nothing left held (${h.notes} notes, ${h.btns} buttons)`);
  ok(!d.latched && !d.playing && !d.arpOn && !dev.arp, `${l.id}: latch, transport and arp back off`);
  if (SLOTS[l.id]) {
    const pc = sent.findIndex((x) => eq(x.m, programMsg(SLOTS[l.id]))), note = sent.findIndex((x) => x.m[0] === 0x90);
    ok(pc >= 0 && (note < 0 || pc < note), `${l.id}: preset ${SLOTS[l.id]} chosen before any note`);
  }
  ok(sent.some((x) => eq(x.m, HELLO_ALL)), `${l.id}: asks for a whole-screen redraw`);
  ok(eq(told, lines.map((_, i) => i)), `${l.id}: every line told in order`);
  ok(time() > 3000 && time() < 400000, `${l.id}: takes ${Math.round(time() / 1000)} s`);
  for (let i = 0; i < lines.length; i++) {
    const f = fake(); const one = [];
    await runDemo(f.d, l.id, lines, { upto: i, onLine: (j) => one.push(j) });
    ok(eq(one, [i]) && !f.sent.some((x) => isSave(x.m)) && eq(f.sent[f.sent.length - 1].m, ALL_NOTES_OFF), `${l.id} line ${i} alone`);
    ok(heldAtEnd(f.sent).notes === 0, `${l.id} line ${i}: no notes left on`);
  }
}

// the closed loop: the right page whatever page each section was left on
const pageAfter = async (lesson, line, shrub) => {     // the pretend FM-1's page when line `line` is done
  const { d, dev } = fake({ shrub });
  let at = null;
  await runDemo(d, lesson, demos[lesson], { upto: line, onLine: () => {} });
  at = dev.page;
  return { page: at, dev };
};
const LEFT = [
  { EDIT: "OSC B", ENV: "ENV 3", LFO: "CHAOS", FX: "DELAY", GLO: "VOICING" },
  { EDIT: "FILTER", ENV: "MATRIX", LFO: "LFO 2", FX: "REVERB", GLO: "GLOBAL" },
  { EDIT: "SUB/NOISE", ENV: "ENV 1", LFO: "LFO 4", FX: "FX RACK", GLO: "VOICING" },
];
const WANT = [["filter", 0, "FILTER"], ["filter", 3, "FILTER"], ["env", 0, "ENV 1"], ["lfo", 0, "LFO 1"], ["fx", 0, "FX RACK"],
  ["global", 0, "VOICING"], ["global", 1, "GLOBAL"], ["osc", 0, "OSC A"], ["osc", 4, "OSC B"], ["subbass", 0, "SUB/NOISE"],
  ["history", 1, "OSC A"], ["scalearp", 0, "SCALE"], ["drums", 0, "DRUMS"], ["seq", 1, "SEQ"]];
for (const left of LEFT) {
  for (const [lesson, line, page] of WANT) {
    const r = await pageAfter(lesson, line, { last: left });
    ok(r.page === page, `${lesson} line ${line}: on ${page} (left on ${left.EDIT}/${left.ENV}/${left.LFO}/${left.FX}/${left.GLO}) — got ${r.page}`);
  }
}
// the ALGORITHM turns of the filter demo happen on FILTER, and the arp is switched on on the ARP page only
{
  const { d, dev } = fake({ shrub: { last: LEFT[1] } });
  await runDemo(d, "filter", demos.filter);
  const algo = dev.log.filter((x) => x.what.startsWith("ALGORITHM"));
  ok(algo.length && algo.every((x) => x.page === "FILTER"), "filter: every ALGORITHM turn lands on FILTER");
  const a = fake({ shrub: { last: LEFT[0] } });
  let arpWasOn = false;
  await runDemo(a.d, "scalearp", demos.scalearp, { onLine: (i) => { if (i === 3) arpWasOn = a.dev.arp; } });
  ok(arpWasOn && !a.dev.arp, "scalearp: the arp was on during the demo and off at the end");
}
// not recorded yet (no fingerprints): the learner is asked, in plain words, and the demo goes on after "I'm there"
{
  const asked = [];
  let devRef = null;
  const f = fake({ pages: {}, onHand: async (text) => { asked.push(text); devRef.setPage("ENV 1"); } });
  devRef = f.dev;
  await runDemo(f.d, "env", demos.env, { upto: 0 });
  ok(asked.length === 1 && asked[0] === 'Please press ENV until the screen says ENV 1, then press "I\'m there".', "no fingerprints: asks to press ENV until the screen says ENV 1");
  const g = fake({ pages: {} });
  let threwHand = false;
  try { await runDemo(g.d, "env", demos.env, { upto: 0 }); } catch (e) { threwHand = e instanceof NeedHand; }
  ok(threwHand && eq(g.sent[g.sent.length - 1].m, ALL_NOTES_OFF), "without a way to ask, the demo stops (NeedHand), all notes off");
}
// a page it can't reach (this preset's rack has no FX RACK page): it stops pressing and asks
{
  const asked = [];
  const f = fake({ shrub: { fxCycle: ["DISTORTION", "CHORUS", "DELAY"], last: { ...LEFT[0], FX: "CHORUS" } }, onHand: async (t) => { asked.push(t); } });
  await runDemo(f.d, "fx", demos.fx, { upto: 0 });
  const fxPresses = f.dev.log.filter((x) => x.what === "press FX").length;
  ok(asked.length === 1 && /press FX until the screen says FX RACK/.test(asked[0]) && fxPresses <= 7, `unreachable page: asks after ${fxPresses} presses`);
}
// Stop while the arp is on: ARP is pressed only when the ARP page is on screen
{
  const f = fake({ shrub: { last: LEFT[0] } }); let n = 0; const real = f.d.out.send;
  f.d.out.send = (m) => { real(m); if (f.dev.arp && ++n === 5) f.d.stopped = true; };
  try { await runDemo(f.d, "scalearp", demos.scalearp); } catch { /* Stopped */ }
  ok(!f.dev.arp && !f.d.arpOn, "Stop with the arp on, on its page: arp switched off");
  const g = fake({ shrub: { last: LEFT[0] } }); let m2 = 0; const real2 = g.d.out.send;
  g.d.out.send = (m) => { real2(m); if (g.dev.arp && ++m2 === 5) { g.dev.setPage("HOME"); g.dev.shown = "HOME"; g.d.stopped = true; } };
  try { await runDemo(g.d, "scalearp", demos.scalearp); } catch { /* Stopped */ }
  ok(g.dev.arp && g.d.leftOn && /press ARP/.test(g.d.leftOn) && g.dev.log.filter((x) => x.what === "press ARP").length === 2, "Stop with the arp on but another page shown: no blind ARP press, the learner is told");
}
// Stop at many points: nothing left held, latch off
for (const lesson of ["drums", "tour", "subbass", "seq"]) {
  const full = fake(); await runDemo(full.d, lesson, demos[lesson]);
  for (let at = 5; at < full.sent.length; at += Math.max(7, Math.floor(full.sent.length / 25))) {
    const { d, sent } = fake(); let n = 0; const realSend = d.out.send;
    d.out.send = (m) => { realSend(m); if (++n === at) d.stopped = true; };
    try { await runDemo(d, lesson, demos[lesson]); } catch { /* Stopped */ }
    const h = heldAtEnd(sent);
    ok(h.notes === 0 && h.btns === 0 && !d.latched && eq(sent[sent.length - 1].m, ALL_NOTES_OFF), `${lesson}: Stop after message ${at} leaves nothing held`);
  }
}
// header fingerprints: page dots and the level meter don't change the page; different pages do
{
  const px = (name, no, dots) => { const s = new ScreenWatch(() => 0); headerPixels(name, no, dots).forEach((row, y) => { for (let x = 0; x < SIZE; x++) { const o = (y * SIZE + x) * 4; s.pixels[o] = s.pixels[o + 1] = s.pixels[o + 2] = row[x] ? 255 : 0; } }); return headerBits(s.pixels); };
  const pages = { A: { name: "SUB/NOISE", fp: bitsToHex(px("SUB/NOISE", 2, 4)) }, B: { name: "FILTER", fp: bitsToHex(px("FILTER", 0, 4)) } };
  ok(matchPage(px("SUB/NOISE", 0, 4), pages) === "SUB/NOISE", "another page dot: still SUB/NOISE");
  ok(matchPage(px("FILTER", 1, 4), pages) === "FILTER", "FILTER page 2: still FILTER");
  ok(matchPage(px("ENV 1", 0, 0), pages) === null, "an unknown page: null, not a guess");
  ok(eq([...hexToBits(bitsToHex(px("OSC A", 0, 4)))], [...px("OSC A", 0, 4)]), "fingerprint hex round trip");
}
for (const [k, ls] of Object.entries(demos)) for (const x of ls) ok(!x.act || ACTIONS[x.act], `${k}: ${x.act} exists`);

console.log(fails ? `${fails} FAILED, ${passes} passed` : `all ${passes} passed`);
process.exit(fails ? 1 : 0);
