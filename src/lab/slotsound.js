// slotsound.js: a SLOOP user sample slot (slot.hdr 480 bytes + slot.bin IMA ADPCM, the files the FM-1 gets) played in
// the browser as SLOOP plays it: the nearest of its zones re-pitched, the tail looped, and an envelope like the
// preset's (a piano fades on its own; a sustained sound holds while the key is down). Used by Simply The Best.

const IMA_STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97,
  107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963,
  1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484,
  7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const IMA_IDX = [-1, -1, -1, -1, 2, 4, 6, 8];

function decode(bytes, n) {
  const out = new Float32Array(n);
  let pred = 0, idx = 0;
  for (let i = 0; i < n; i++) {
    const nib = (bytes[i >> 1] >> ((i & 1) * 4)) & 15;
    const st = IMA_STEP[idx];
    let d = st >> 3;
    if (nib & 4) d += st;
    if (nib & 2) d += st >> 1;
    if (nib & 1) d += st >> 2;
    pred = Math.max(-32768, Math.min(32767, nib & 8 ? pred - d : pred + d));
    idx = Math.max(0, Math.min(88, idx + IMA_IDX[nib & 7]));
    out[i] = pred / 32768;
  }
  return out;
}

/** The slot's files as bytes: { hdr: Uint8Array(480), data: Uint8Array, sound: preset } (fetched once). */
const cache = new Map();
export function fetchSlot(base) {
  if (!cache.has(base)) {
    cache.set(base, Promise.all(["slot.hdr", "slot.bin", "sound.json"].map((f) => fetch(base + f).then((r) => {
      if (!r.ok) throw new Error(f + " " + r.status);
      return f.endsWith(".json") ? r.json() : r.arrayBuffer();
    }))).then(([hdr, data, sound]) => ({ hdr: new Uint8Array(hdr).slice(0, 480), data: new Uint8Array(data), sound })));
  }
  return cache.get(base);
}

export class SlotSound {
  constructor(ctx, out, files, kind) {
    this.ctx = ctx; this.out = out; this.kind = kind; this.zones = []; this.voices = new Map();
    const h = new DataView(files.hdr.buffer, files.hdr.byteOffset, 480);
    const count = h.getUint8(6), rate = 22050;
    for (let k = 0; k < count; k++) {
      const o = 32 + 28 * k;
      const off = h.getUint32(o, true), n = h.getUint32(o + 4, true), ls = h.getUint32(o + 8, true), le = h.getUint32(o + 12, true);
      const root = h.getInt16(o + 20, true) / 16, lo = h.getUint8(o + 25), hi = h.getUint8(o + 26);
      const buf = ctx.createBuffer(1, n, rate);
      buf.copyToChannel(decode(files.data.subarray(off), n), 0);
      this.zones.push({ buf, root, lo, hi, ls: ls / rate, le: le / rate });
    }
  }

  down(midi, when = 0, vel = 0.8) {
    const t = this.ctx.currentTime + when;
    const z = this.zones.find((z) => midi >= z.lo && midi <= z.hi) || this.zones[0];
    const src = this.ctx.createBufferSource();
    src.buffer = z.buf;
    src.playbackRate.value = 2 ** ((midi - z.root) / 12);
    src.loop = true; src.loopStart = z.ls; src.loopEnd = z.le;
    const g = this.ctx.createGain();
    if (this.kind === "piano") {
      g.gain.setValueAtTime(vel, t);
      g.gain.setTargetAtTime(0, t + 0.9, 1.6);      // the long piano fade (SLOOP's DEC on a looped tail)
    } else {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel * 0.8, t + 0.03);
    }
    src.connect(g).connect(this.out);
    src.start(t);
    const v = { src, g };
    (this.voices.get(midi) || this.voices.set(midi, []).get(midi)).push(v);
    return v;
  }

  up(v, when = 0, fade = 0.3) {
    const t = this.ctx.currentTime + when;
    v.g.gain.cancelScheduledValues(t);
    v.g.gain.setTargetAtTime(0, t, fade / 3);
    v.src.stop(t + fade * 2);
  }

  stopAll() {
    for (const vs of this.voices.values()) for (const v of vs) { try { this.up(v, 0, 0.1); } catch { /* already stopped */ } }
    this.voices.clear();
  }
}

/** The same phrase for every sound (as on the FM-1 contest recordings): a chord, a little melody, a low and a high note. */
export const PHRASE = [[0.0, [48, 52, 55, 60], 1.3, 0.75], [1.5, [64], 0.32, 0.8], [1.85, [62], 0.32, 0.75], [2.2, [60], 0.32, 0.75],
  [2.55, [67], 0.32, 0.8], [2.9, [72], 1.2, 0.85], [4.3, [36], 1.1, 0.85], [5.6, [84], 0.9, 0.8]];
export const PHRASE_SECONDS = 7.5;

export function playPhrase(sound) {
  for (const [st, notes, len, vel] of PHRASE) {
    for (const m of notes) { const v = sound.down(m, st, vel / Math.sqrt(notes.length)); sound.up(v, st + len); }
  }
}
