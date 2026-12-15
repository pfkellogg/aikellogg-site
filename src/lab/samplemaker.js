// samplemaker.js: turns any recording (a mic take, a WAV or MP3) into a SLOOP user sample slot, the same bytes as
// SLOOP's own slot builder (tools/sampleio.py user_slot; web/EDITOR_PROTOCOL.md "User sample slot"): 22050 Hz mono,
// IMA ADPCM, one zone across the whole keyboard. Used by the Sample Maker page (src/pages/SampleMaker.jsx).
import { crc32 } from "./sloopslots.js";

export const RATE = 22050;
export const MAX_BYTES = 0x14000 - 512;                 // a slot is 80 KiB, its header takes 512
export const MAX_SAMPLES = MAX_BYTES * 2;               // 4 bits a sample
export const MAX_SECONDS = MAX_SAMPLES / RATE;          // 7.38 s

const IMA_STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97,
  107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963,
  1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484,
  7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const IMA_IDX = [-1, -1, -1, -1, 2, 4, 6, 8];

/** Any AudioBuffer -> mono Float32Array at 22050 Hz (the browser's own resampler, channels mixed down). */
export async function toSlotRate(buf) {
  const n = Math.max(1, Math.round(buf.duration * RATE));
  const off = new OfflineAudioContext(1, n, RATE);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start();
  return (await off.startRendering()).getChannelData(0).slice();
}

/** Where the sound starts and ends: the first and last points above a small part of its peak. */
export function findSound(x) {
  let pk = 0;
  for (const v of x) pk = Math.max(pk, Math.abs(v));
  if (pk < 1e-4) return [0, x.length];
  const on = pk * 0.03, off = pk * 0.01;
  let a = 0, b = x.length - 1;
  while (a < x.length && Math.abs(x[a]) < on) a++;
  while (b > a && Math.abs(x[b]) < off) b--;
  a = Math.max(0, a - Math.round(0.01 * RATE));             // keep 10 ms before the attack
  b = Math.min(x.length, b + Math.round(0.05 * RATE));      // and 50 ms after the last sound
  return [a, b];
}

/** The part [a, b) as int16, peak at 30000 (as sampleio.to_int16), with short fades so it starts and ends at 0. */
export function toInt16(x, a, b, fadeIn = 0.004, fadeOut = 0.02) {
  const y = x.subarray(a, Math.min(b, a + MAX_SAMPLES));
  let pk = 1e-9;
  for (const v of y) pk = Math.max(pk, Math.abs(v));
  const fi = Math.min(y.length >> 2, Math.round(fadeIn * RATE)), fo = Math.min(y.length >> 2, Math.round(fadeOut * RATE));
  const s = new Int16Array(y.length);
  for (let i = 0; i < y.length; i++) {
    let g = 30000 / pk;
    if (i < fi) g *= i / fi;
    if (i >= y.length - fo) g *= (y.length - 1 - i) / fo;
    s[i] = Math.max(-32768, Math.min(32767, Math.trunc(y[i] * g)));
  }
  return s;
}

/** IMA ADPCM, 4 bit, low nibble first, from predictor 0 and step index 0 (sampleio.ima_encode). */
export function imaEncode(s, loopStart = 0) {
  let pred = 0, idx = 0, at = [0, 0];
  const out = new Uint8Array((s.length + 1) >> 1);
  for (let n = 0; n < s.length; n++) {
    if (n === loopStart) at = [pred, idx];
    const step = IMA_STEP[idx];
    let diff = s[n] - pred, code = 0;
    if (diff < 0) { code = 8; diff = -diff; }
    let vd = step >> 3;
    if (diff >= step) { code |= 4; diff -= step; vd += step; }
    if (diff >= step >> 1) { code |= 2; diff -= step >> 1; vd += step >> 1; }
    if (diff >= step >> 2) { code |= 1; vd += step >> 2; }
    pred = code & 8 ? pred - vd : pred + vd;
    pred = Math.max(-32768, Math.min(32767, pred));
    idx = Math.max(0, Math.min(88, idx + IMA_IDX[code & 7]));
    out[n >> 1] |= code << ((n & 1) * 4);
  }
  out.at = at;                                           // the ADPCM state at the loop start (the header keeps it)
  return out;
}

/** For a sound that repeats while held: a loop over its steady middle (after the attack, before the last tenth),
 * crossfaded so its end flows into its start, as SLOOP's LOOP+TAIL plays it. Returns [ls, le]. */
export function loopMiddle(s) {
  const n = s.length;
  const ls = Math.min(Math.round(0.3 * RATE), Math.floor(n * 0.25)), le = Math.max(ls + 64, Math.floor(n * 0.9));
  const X = Math.min(Math.round(0.06 * RATE), ls - 1, le - ls);
  for (let i = 0; i < X; i++) {
    const a = (i + 1) / X;
    s[le - X + 1 + i] = Math.round((1 - a) * s[le - X + 1 + i] + a * s[ls - X + i]);
  }
  return [ls, le];
}

/** The slot's files: hdr (480 bytes, as SLOOP's SMP_END takes it) and the ADPCM data. One zone, keys 0..127, played at
 * its own pitch on `root`. loop: 0 once to the end, 2 its steady middle again and again while the key is held, then the end. */
export function buildSlot(s, name, root = 60, loop = 0) {
  const [ls, le] = loop ? loopMiddle(s) : [0, s.length - 1];
  const data = imaEncode(s, ls);
  if (data.length > MAX_BYTES) throw new Error("Too long for a slot");
  const hdr = new Uint8Array(480), h = new DataView(hdr.buffer);
  h.setUint32(0, 0x504d5346, true); h.setUint16(4, 1, true); h.setUint8(6, 1); h.setUint8(7, 0);
  slotName(name).split("").forEach((c, i) => h.setUint8(8 + i, c.charCodeAt(0)));
  h.setUint32(16, data.length, true); h.setUint32(20, crc32(data), true);
  const z = 32;
  h.setUint32(z, 0, true); h.setUint32(z + 4, s.length, true); h.setUint32(z + 8, ls, true); h.setUint32(z + 12, le, true);
  h.setUint32(z + 16, Math.round(RATE / 44100 * 65536), true);
  h.setInt16(z + 20, root * 16, true); h.setInt16(z + 22, data.at[0], true);
  h.setUint8(z + 24, data.at[1]); h.setUint8(z + 25, 0); h.setUint8(z + 26, 127); h.setUint8(z + 27, loop);
  return { hdr, data };
}

/** 8 printable characters, capitals (the FM-1's screen font), at least one. */
export function slotName(s) {
  return (String(s || "").toUpperCase().replace(/[^\x20-\x7E]/g, "").trim().slice(0, 8)) || "MY SOUND";
}

/** The user preset that plays the slot: the SAMPLE engine (4), as AIK GRAND's but held while the key is down:
 * ATK 0, DEC 70, SUS full, REL short; LOOP on (it only matters for a looping sound). set_id is P_E0, SET. */
export function presetFor(loop) {
  const values = [97, 0, 70, 127, loop ? 30 : 40, 0, 0, 0, 17, 60, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 64, 0, 127, 0, 0, 0, 0, 0, 0, 64,
    2, 0, 64, 0, 6, 8, 24, 0, 0, 0, 0, 0, 0, 0, 40, 0, 1, 1, 127, 0, 0, 0, 0, 0, 64, 96, 96, 127, 0, 0, 0, 0, 0, 0, 0, 0, 1, 127,
    0, 0, 0];
  return { engine: 4, p_count: 71, set_id: 63, values };
}

// ---- tier 2: a sound for FM-1 Big Screen (and the FM-1 Roadee): mellotron-<id>.zip, 35 FLAC strips 043.flac ..
// 077.flac (keys G2 .. F5), full quality, as the app's own sounds. The Mac and Windows app finds it in Downloads.

export const STRIP_RATE = 44100, LOW = 43, HIGH = 77, MAX_STRIP_SECONDS = 30;

/** A sound id the apps take: lowercase letters and digits, "my" in front so it never replaces one of ours. */
export function soundId(name) {
  const w = String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20) || "sound";
  return w.startsWith("my") ? w : "my" + w;
}

/** The 35 strips: the part [a, b) of x (at `rate`), played on each key from its root, 16-bit PCM. */
export async function makeStrips(x, rate, a, b, root, progress = () => {}) {
  const part = x.subarray(a, Math.min(b, a + MAX_STRIP_SECONDS * rate));
  let pk = 1e-9;
  for (const v of part) pk = Math.max(pk, Math.abs(v));
  const src = new AudioBuffer({ length: part.length, numberOfChannels: 1, sampleRate: rate });
  src.copyToChannel(Float32Array.from(part, (v) => v * 0.89 / pk), 0);
  const out = {};
  for (let k = LOW; k <= HIGH; k++) {
    const r = 2 ** ((k - root) / 12);
    const n = Math.max(1, Math.min(MAX_STRIP_SECONDS * STRIP_RATE, Math.floor(src.duration / r * STRIP_RATE)));
    const off = new OfflineAudioContext(1, n, STRIP_RATE);
    const s = off.createBufferSource();
    s.buffer = src; s.playbackRate.value = r; s.connect(off.destination); s.start();
    const y = (await off.startRendering()).getChannelData(0);
    const fo = Math.min(n >> 2, Math.round(0.02 * STRIP_RATE));
    const pcm = new Int16Array(n);
    for (let i = 0; i < n; i++) {
      const g = i >= n - fo ? (n - 1 - i) / fo : 1;
      pcm[i] = Math.max(-32768, Math.min(32767, Math.round(y[i] * g * 32767)));
    }
    out[String(k).padStart(3, "0") + ".flac"] = flac16(pcm, STRIP_RATE);
    progress((k - LOW + 1) / (HIGH - LOW + 1));
  }
  return out;
}

// FLAC, mono 16 bit, VERBATIM subframes (no compression: any FLAC reader takes it), frames of 4096 samples.
const CRC8 = new Uint8Array(256), CRC16 = new Uint16Array(256);
for (let i = 0; i < 256; i++) {
  let c = i; for (let k = 0; k < 8; k++) c = c & 0x80 ? ((c << 1) ^ 0x07) & 0xff : (c << 1) & 0xff; CRC8[i] = c;
  let d = i << 8; for (let k = 0; k < 8; k++) d = d & 0x8000 ? ((d << 1) ^ 0x8005) & 0xffff : (d << 1) & 0xffff; CRC16[i] = d;
}
function utf8num(v) {
  if (v < 0x80) return [v];
  const out = [];
  const bits = [0, 7, 11, 16, 21, 26, 31]; let n = 2; while (v >= 2 ** bits[n]) n++;
  for (let i = n - 1; i > 0; i--) { out.unshift(0x80 | (v & 0x3f)); v = Math.floor(v / 64); }
  out.unshift(((0xff00 >> n) & 0xff) | v);
  return out;
}
export function flac16(pcm, rate) {
  const BS = 4096, frames = [];
  const si = new Uint8Array(42); const sv = new DataView(si.buffer);
  si.set([0x66, 0x4c, 0x61, 0x43, 0x80, 0, 0, 34]);
  sv.setUint16(8, BS); sv.setUint16(10, BS);                         // min / max block size (the last may be less: allowed)
  // 20 bits rate, 3 bits channels-1 (0), 5 bits bps-1 (15), 36 bits total samples
  const n = pcm.length;
  sv.setUint8(18, (rate >> 12) & 0xff); sv.setUint8(19, (rate >> 4) & 0xff);
  sv.setUint8(20, ((rate & 0xf) << 4) | (0 << 1) | (15 >> 4));
  sv.setUint8(21, ((15 & 0xf) << 4) | Math.floor(n / 2 ** 32) & 0xf);
  sv.setUint32(22, n >>> 0);
  for (let f = 0, s = 0; s < n; f++, s += BS) {
    const len = Math.min(BS, n - s), last = len !== BS;
    const h = [0xff, 0xf8, ((last ? 7 : 12) << 4) | 9, 0x08, ...utf8num(f)];
    if (last) h.push((len - 1) >> 8, (len - 1) & 0xff);
    let c8 = 0; for (const x of h) c8 = CRC8[c8 ^ x]; h.push(c8);
    const fr = new Uint8Array(h.length + 1 + len * 2 + 2);
    fr.set(h); fr[h.length] = 0x02;                                     // VERBATIM, no wasted bits
    const dv = new DataView(fr.buffer);
    for (let i = 0; i < len; i++) dv.setInt16(h.length + 1 + i * 2, pcm[s + i]);
    let c16 = 0; for (let i = 0; i < fr.length - 2; i++) c16 = ((c16 << 8) & 0xffff) ^ CRC16[(c16 >> 8) ^ fr[i]];
    dv.setUint16(fr.length - 2, c16);
    frames.push(fr);
  }
  const out = new Uint8Array(42 + frames.reduce((a, f) => a + f.length, 0));
  out.set(si); let o = 42; for (const f of frames) { out.set(f, o); o += f.length; }
  return out;
}

/** A zip (stored, no compression) of { name: Uint8Array }. */
export function zipStore(files) {
  const parts = [], dir = []; let off = 0;
  const enc = new TextEncoder();
  for (const [name, data] of Object.entries(files)) {
    const nm = enc.encode(name), c = crc32(data);
    const lh = new Uint8Array(30 + nm.length), l = new DataView(lh.buffer);
    l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint32(14, c, true);
    l.setUint32(18, data.length, true); l.setUint32(22, data.length, true); l.setUint16(26, nm.length, true); lh.set(nm, 30);
    const ch = new Uint8Array(46 + nm.length), d = new DataView(ch.buffer);
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint32(16, c, true);
    d.setUint32(20, data.length, true); d.setUint32(24, data.length, true); d.setUint16(28, nm.length, true);
    d.setUint32(42, off, true); ch.set(nm, 46);
    parts.push(lh, data); dir.push(ch); off += lh.length + data.length;
  }
  const size = dir.reduce((a, x) => a + x.length, 0);
  const end = new Uint8Array(22), e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, dir.length, true); e.setUint16(10, dir.length, true);
  e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...dir, end], { type: "application/zip" });
}
