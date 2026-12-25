// serumLink.js: the Serum 2 course talks to FL Studio through the Serum Course Link script
// (serum-course/fl-studio/device_SerumCourseLink.py) over a MIDI loopback bus: the IAC Driver on a Mac, loopMIDI on
// Windows. The page asks which Serum 2 knobs to watch; FL Studio sends every change. SysEx F0 7D 53 43 <cmd> ... F7:
//   page -> FL: 01 hello | 03 watch list (names, each ended by 00)
//   FL -> page: 02 status (the plugin's name, empty when no Serum 2 is in the project) | 04 name 00 v-lo v-hi text
// Notes come from any MIDI keyboard the browser can see (the same notes FL Studio plays), for the notes/chord checks.
// It only reads Serum; nothing here changes the learner's sound.
import { useEffect, useState } from "react";

const HDR = [0xF0, 0x7D, 0x53, 0x43];
const LOOPBACK = /iac|loopmidi|loopbe|bus|virtual/i;
const enc = (s) => Array.from(new TextEncoder().encode(s)).filter((c) => c >= 32 && c < 127);
const dec = (a) => new TextDecoder().decode(new Uint8Array(a));

let access = null, plugin = null, lastSeen = 0, watchList = [];
const values = {};                 // name -> {v, text}
const listeners = new Set(), linkListeners = new Set();

export const midiSupported = () => typeof navigator !== "undefined" && !!navigator.requestMIDIAccess;
/** What the link sees now: {plugin: "Serum 2"} once FL Studio answered with a Serum 2 in the project, else null. */
export const linked = () => (plugin && Date.now() - lastSeen < 8000 ? { plugin } : null);
export const valueOf = (name) => values[name] || null;
/** Whether FL Studio's Serum Course Link answered in the last few seconds (even with no Serum 2 in the project). */
export const flHeard = () => Date.now() - lastSeen < 8000;
/** Whether a MIDI keyboard (any input that isn't the loopback bus) is plugged in, for the notes and chord checks. */
export const hasKeyboard = () => !!access && [...access.inputs.values()].some((i) => !LOOPBACK.test(i.name));
export function onLink(fn) { linkListeners.add(fn); return () => linkListeners.delete(fn); }
/** Every parsed message: {kind: "param", name, v, text} | {kind: "note" | "off", note}. */
export function listen(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const tellLink = () => { const l = linked(); linkListeners.forEach((f) => f(l)); };

function send(bytes) {
  if (!access) return;
  const outs = [...access.outputs.values()];
  const loop = outs.filter((o) => LOOPBACK.test(o.name));
  for (const o of loop.length ? loop : outs) { try { o.send(bytes); } catch { /* a port that went away */ } }
}

function onMessage(e) {
  const d = Array.from(e.data);
  if (d[0] === 0xF0) {
    if (d[1] !== 0x7D || d[2] !== 0x53 || d[3] !== 0x43) return;
    const cmd = d[4], body = d.slice(5, -1);
    if (cmd === 2) { plugin = dec(body).trim() || null; lastSeen = Date.now(); tellLink(); }
    if (cmd === 4) {
      const z = body.indexOf(0);
      if (z < 1 || body.length < z + 3) return;
      const msg = { kind: "param", name: dec(body.slice(0, z)), v: body[z + 1] | (body[z + 2] << 7), text: dec(body.slice(z + 3)).trim() };
      values[msg.name] = { v: msg.v, text: msg.text };
      lastSeen = Date.now();
      listeners.forEach((f) => f(msg));
    }
    return;
  }
  const st = d[0] & 0xF0;
  if (st === 0x90 && d[2] > 0) listeners.forEach((f) => f({ kind: "note", note: d[1] }));
  else if (st === 0x80 || (st === 0x90 && d[2] === 0)) listeners.forEach((f) => f({ kind: "off", note: d[1] }));
}

function wire() {
  for (const i of access.inputs.values()) i.onmidimessage = onMessage;
}

/** Ask the browser for MIDI (with SysEx), then say hello. {ok} or {ok: false, error}. */
export async function connectLink() {
  if (!midiSupported()) return { ok: false, error: "no-midi" };
  try {
    if (!access) {
      access = await navigator.requestMIDIAccess({ sysex: true });
      access.onstatechange = () => { wire(); hello(); };
      wire();
    }
    hello();
    return { ok: true };
  } catch {
    return { ok: false, error: "denied" };
  }
}

/** Quietly reconnect when the site already has MIDI permission (no prompt). */
export async function lookForLink() {
  if (access) { hello(); return linked(); }
  try {
    const p = navigator.permissions && await navigator.permissions.query({ name: "midi", sysex: true });
    if (p && p.state === "granted") await connectLink();
  } catch { /* browsers without the permission query: wait for the button */ }
  return linked();
}

export function hello() {
  send([...HDR, 1, 0xF7]);
  if (watchList.length) watch(watchList);
}

/** The knobs this page wants; FL Studio sends their values now and every change after. */
export function watch(names) {
  watchList = [...new Set(names)].slice(0, 64);
  const body = [];
  for (const n of watchList) body.push(...enc(n), 0);
  send([...HDR, 3, ...body, 0xF7]);
}

/** The link ({plugin}) or null, kept up to date; says hello every few seconds while the page is open. */
export function useSerumLink() {
  const [l, setL] = useState(() => linked());
  useEffect(() => {
    const off = onLink(setL);
    lookForLink().then(() => setL(linked()));
    const id = setInterval(() => { hello(); setL(linked()); }, 3000);
    return () => { off(); clearInterval(id); };
  }, []);
  return l;
}
