// lendcore.js: the heart of "Lend your FM-1" (#/lend-fm1), shared with the test bots (fm1-remote/test).
// No browser APIs here: the page gives it a WebSocket and MIDI ports.
//
// Safety: only these messages from Patrick's FM-1 Big Screen ever reach the helper's FM-1 (everything else is
// dropped and counted): the screen requests of the three Big Screen mirrors (ours "FS", konsumer's v2 "BS", Charles
// Vestal's fm1-base 0x50, Steve Nilsen's PANEL OUT "PO" in Arctic Scream), and the firmware's name and build questions (updater 17 and 49, read only). Knobs, MASTER and
// button presses (FS 04 06 07, fm1-base 0x54, its console keys) only if the helper ticked "let it turn my knobs".
// Never: firmware installs or erases, settings, volume, notes.

export const RELAY = "wss://remote.aikellogg.com";

/** The FM-1's port names, as FM-1 Big Screen finds them (main.rs is_fm1). */
/** The room's public count (FM-1s lending now, lent so far, most at once), from the relay; null if it can't be had. */
export async function roomCount(relay, room) {
  try {
    const r = await fetch(`${relay.replace(/^ws/, "http")}/room/${room}/count`, { cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

export function isFm1(name) {
  const n = (name || "").toLowerCase();
  const updater = ["felucca", "sloop", "clipper", "ota", "sinco"].some((h) => n.includes(h));
  const felucca = (n.includes("jiant") && !n.includes("update")) || n.includes("choralroot");
  return (n.includes("fm1") || n.includes("fm-1") || felucca || n.includes("usb composite") || n.startsWith("usb-midi") ||
    n.startsWith("usb midi") || updater) && !n.includes("bridge") && !n.includes("remote");
}

/** An updater-framed message (F0, 7-bit packed [0, 89, command, ...], F7): its command, else -1. */
export function updaterCommand(m) {
  if (m.length < 10 || m[0] !== 0xf0 || m[m.length - 1] !== 0xf7) return -1;
  const raw = [];
  let bits = 0, value = 0;
  for (let i = 1; i < m.length - 1 && raw.length < 3; i++) {
    if (m[i] > 127) return -1;
    value |= m[i] << bits;
    bits += 7;
    if (bits >= 8) { raw.push(value & 255); value >>= 8; bits -= 8; }
  }
  return raw.length === 3 && raw[0] === 0 && raw[1] === 89 ? raw[2] : -1;
}

const is = (m, a, b) => m.length >= 6 && m[0] === 0xf0 && m[1] === 0x7d && m[2] === a && m[3] === b && m[m.length - 1] === 0xf7;
const FS = (m) => is(m, 0x46, 0x53);
const BS = (m) => is(m, 0x42, 0x53);
const CONSOLE = (m) => is(m, 0x4c, 0x43);
const FL = (m) => is(m, 0x46, 0x4c);                   // the Felucca family's editor: 01 = "what firmware are you?"
const PO = (m) => m.length >= 6 && m[0] === 0xf0 && m[1] === 0x7d && m[2] === 0x50 && m[3] === 0x4f && m[m.length - 1] === 0xf7;

/** May this message from the Big Screen go to the helper's FM-1? */
export function allowed(m, knobs) {
  if (FS(m)) return m[4] <= 1 || (knobs && (m[4] === 4 || m[4] === 6 || m[4] === 7));
  if (BS(m)) return m[4] === 0;                        // v2 hello
  if (FL(m)) return m.length === 6 && m[4] === 1;      // its name only (read only)
  if (PO(m)) return m[4] >= 1 && m[4] <= 3;            // Arctic Scream's PANEL OUT (Steve Nilsen): HELLO, BYE, STATE; it only reports
  if (CONSOLE(m)) return knobs;                        // fm1-base: Key Lights keys through its console
  const c = updaterCommand(m);
  if (c === 17 || c === 49 || c === 0x50) return true; // name, build, fm1-base mirror on
  if (c === 0x54) return knobs;                        // fm1-base remote: knobs, MASTER, buttons
  return false;
}

/** Which Big Screen this FM-1 speaks, from a message it sent (null: can't tell from this one). */
export function mirrorOf(m) {
  if (FS(m) && [1, 2, 5].includes(m[4])) return "Big Screen";
  if (BS(m)) return "Big Screen v2";
  if (PO(m) && m[4] === 1) return "PANEL OUT";
  const c = updaterCommand(m);
  if (c >= 0x50 && c <= 0x53) return "fm1-base mirror";
  return null;
}

/** A batch: [len hi, len lo, bytes...] per message. */
export function pack(list) {
  let n = 0;
  for (const m of list) n += 2 + m.length;
  const out = new Uint8Array(n);
  let i = 0;
  for (const m of list) { out[i++] = m.length >> 8; out[i++] = m.length & 255; out.set(m, i); i += m.length; }
  return out;
}

export function unpack(b) {
  const list = [];
  for (let i = 0; i + 2 <= b.length;) {
    const n = (b[i] << 8) | b[i + 1];
    i += 2;
    if (i + n > b.length) break;
    list.push(b.subarray(i, i + n));
    i += n;
  }
  return list;
}

/**
 * One lending: joins the FM-1 (send(bytes) to it; call fromFm1(bytes) with what it sends) to a room.
 * ws: an open-able WebSocket (constructed by the caller with RELAY/room/<code>?role=lend&name=&knobs=).
 * on(event): {t: "status"} changes for the page.
 */
export function lend({ ws, send, knobs, on = () => {}, every = 25 }) {
  const st = { joined: false, host: false, id: 0, toFm1: 0, fromFm1: 0, blocked: 0, bytesOut: 0, mirror: null, closed: false, why: "" };
  let queue = [];
  ws.binaryType = "arraybuffer";
  ws.onmessage = (e) => {
    if (typeof e.data === "string") {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === "welcome") { st.joined = true; st.id = m.id; st.host = m.host; }
      else if (m.t === "host") st.host = true;
      else if (m.t === "nohost") st.host = false;
      else if (m.t === "count") st.count = { now: m.now, lent: m.lent, most: m.most };
      else if (m.t === "ping") ws.send(JSON.stringify({ t: "pong", ts: m.ts, kind: st.mirror }));
      on(st);
      return;
    }
    for (const m of unpack(new Uint8Array(e.data))) {
      if (allowed(m, knobs)) { send(m); st.toFm1++; } else st.blocked++;
    }
  };
  ws.onclose = (e) => { st.closed = true; st.why = e.reason || ""; clearInterval(timer); on(st); };
  const timer = setInterval(() => {
    if (!queue.length || ws.readyState !== 1) return;
    const b = pack(queue);
    queue = [];
    if (ws.bufferedAmount > 512 * 1024) return;          // the line is slower than the FM-1: drop, the screen catches up
    ws.send(b);
    st.bytesOut += b.length;
  }, every);
  return {
    st,
    fromFm1(m) {
      if (st.closed) return;
      st.fromFm1++;
      if (!st.mirror) {
        const k = mirrorOf(m);
        if (k) { st.mirror = k; if (ws.readyState === 1) ws.send(JSON.stringify({ t: "mirror", kind: k })); on(st); }
      }
      queue.push(m instanceof Uint8Array ? m : Uint8Array.from(m));
    },
    stop() { clearInterval(timer); try { ws.close(1000, "stopped"); } catch {} st.closed = true; },
  };
}
