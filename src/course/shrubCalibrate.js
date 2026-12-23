// shrubCalibrate.js: record the page fingerprints Show me needs (src/course/shrubPages.json), on a real FM-1 running
// SHRUB V2.70: walk each section with its button, wait for the screen stream to settle after each press, and keep
// the header's fingerprint (fm1.js headerBits). Run from the hidden page #/academy/calibrate.
//
// The EDIT parts come in a known order from the anchor (hold SEQ + EDIT). ENV, LFO, FX and GLO open the page used
// last, so their first capture can be any page of the cycle: the person running it says which one it is (the page
// shows each capture), and the rest follow in order. FX's pages depend on the preset's rack, so FX is recorded on
// preset 41 (the FX lesson's) and named by hand. ARP and SEL are pressed once only, from HOME (a second press would
// switch the arp or a scale setting). Nothing is saved on the FM-1.
import { bitsToHex, bitsDistance } from "./fm1.js";

export const FIRMWARE = "SHRUB V2.70";
export const SECTIONS = [
  { id: "EDIT", anchor: true, names: ["SUB/NOISE", "FILTER", "OSC A", "OSC B"] },
  { id: "SUB1", sub1: true, names: ["SUB/NOISE"] },                       // SUB/NOISE page 1 (other page dots)
  { id: "ENV", button: "ENV", cycle: ["ENV 1", "ENV 2", "ENV 3", "MATRIX"] },
  { id: "LFO", button: "LFO", cycle: ["LFO 1", "LFO 2", "LFO 3", "LFO 4", "CHAOS"] },
  { id: "FX", button: "FX", cycle: null, slot: 41, max: 10 },
  { id: "GLO", button: "GLO", cycle: ["VOICING", "GLOBAL"] },
  { id: "SEL", button: "SEL", once: "SCALE" },
  { id: "ARP", button: "ARP", once: "ARP" },
  { id: "SEQ", button: "SEQ", once: "SEQ" },
  { id: "DRUMS", combo: ["SEQ", "HOME"], once: "DRUMS" },
];

/**
 * Walk every section. onCapture(capture) is told as each page is recorded: {section, button, guess, bits, hex,
 * same (for the last of a cycle: it matched the first, so the cycle is complete)}. Returns all captures.
 */
export async function calibrate(d, { slot = 84, onCapture = () => {}, onSay = () => {} } = {}) {
  const caps = [];
  const grab = async (section, button, guess, act) => {
    const at = d.screen.now(), before = d.lastHeader();
    await act();
    const bits = await d.settled(at + 0.3, 24, before);
    if (!bits) throw new Error(`The screen didn't settle after ${button}. Is the FM-1 sending its screen?`);
    const c = { section, button, guess, bits, hex: bitsToHex(bits) };
    caps.push(c); onCapture(c);
    return c;
  };
  for (const s of SECTIONS) {
    onSay(`Recording ${s.id}…`);
    await d.home(s.slot || slot);
    if (s.anchor) {
      await grab(s.id, "SEQ + EDIT", s.names[0], () => d.combo("SEQ", "EDIT"));
      for (const n of s.names.slice(1)) await grab(s.id, "EDIT", n, () => d.press("EDIT"));
    } else if (s.sub1) {
      await grab(s.id, "SEQ + EDIT, SELECT -2", "SUB/NOISE", async () => { await d.combo("SEQ", "EDIT"); await d.wait(0.6); d.turn("SELECT", -2); await d.wait(0.4); });
    } else if (s.once) {
      await grab(s.id, s.combo ? s.combo.join(" + ") : s.button, s.once, () => (s.combo ? d.combo(s.combo[0], s.combo[1]) : d.press(s.button)));
    } else {
      const n = s.cycle ? s.cycle.length : s.max;
      const first = await grab(s.id, s.button, s.cycle ? s.cycle[0] : "", () => d.press(s.button));
      for (let i = 1; i <= n; i++) {
        const c = await grab(s.id, s.button, s.cycle ? s.cycle[i % n] : "", () => d.press(s.button));
        if (bitsDistance(c.bits, first.bits) <= 25) { c.same = true; break; }   // back at the first: the cycle is done
      }
    }
  }
  await d.home(slot);
  onSay("All sections recorded. Check the names, then download the file.");
  return caps;
}

/** The names for a section's captures when the first one is `firstName` (the rest follow the cycle). */
export function nameCycle(section, firstName) {
  const s = SECTIONS.find((x) => x.id === section);
  if (!s || !s.cycle) return null;
  const k = Math.max(0, s.cycle.indexOf(firstName));
  return (i) => s.cycle[(k + i) % s.cycle.length];
}

/** shrubPages.json from the captures and their names (one entry per capture; the repeat that closed a cycle is
 *  left out). Keys are unique ("SUB/NOISE", "SUB/NOISE 2"); `name` is the page. */
export function pagesFile(caps, names) {
  const pages = {};
  caps.forEach((c, i) => {
    if (c.same) return;
    const name = (names[i] || c.guess || "").trim();
    if (!name) return;
    let key = name, k = 2;
    while (pages[key]) key = `${name} ${k++}`;
    pages[key] = { name, button: c.button, fp: c.hex };
  });
  return { firmware: FIRMWARE, made: new Date().toISOString().slice(0, 10), pages };
}
