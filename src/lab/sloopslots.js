// sloopslots.js: puts chosen sounds into an FM-1 running SLOOP (2.6 or later) over USB-MIDI, with SLOOP's own editor
// protocol (F0 7D 46 4C cmd args F7; SLOOP web/EDITOR_PROTOCOL.md): each sound's sample into user sample slot
// USR1..USR4 (the slot the person put it in on the page), and a user preset of the same name that plays it. From the
// AIK GRAND installer (public/grand-piano/installer.js), for several sounds at once.

export function pack7(b) {
  const out = [];
  for (let i = 0; i < b.length; i += 7) {
    const g = b.slice(i, i + 7);
    let hi = 0;
    g.forEach((x, j) => { hi |= ((x >> 7) & 1) << j; });
    out.push(hi, ...Array.from(g, (x) => x & 0x7f));
  }
  return out;
}
const v14 = (x) => { x += 8192; return [x & 127, (x >> 7) & 127]; };
function cstr(a, i) { let j = i; while (a[j] !== 0) j++; return [String.fromCharCode(...a.slice(i, j)), j + 1]; }

/** A Web MIDI link to the FM-1: req(cmd, args) sends a request and resolves with the reply's bytes after the cmd. */
export async function connect() {
  if (!navigator.requestMIDIAccess) throw new Error("This browser has no Web MIDI: use Chrome or Edge on a computer");
  const access = await navigator.requestMIDIAccess({ sysex: true });
  const outs = [...access.outputs.values()], ins = [...access.inputs.values()];
  const looks = (p) => /FM-?1|Felucca|SLOOP/i.test(p.name);
  const out = outs.find(looks), inp = ins.find(looks);
  if (!out || !inp) throw new Error("No FM-1 found: plug it in with USB and switch it on");
  let waiting = null;
  inp.onmidimessage = (e) => {
    const d = e.data;
    if (d[0] === 0xf0 && d[1] === 0x7d && d[2] === 0x46 && d[3] === 0x4c && waiting && d[4] === waiting.cmd) {
      const w = waiting; waiting = null; w.resolve(Array.from(d.slice(5, d.length - 1)));
    }
  };
  const req1 = (cmd, args, ms) => new Promise((resolve, reject) => {
    const w = { cmd, resolve };
    waiting = w;
    out.send([0xf0, 0x7d, 0x46, 0x4c, cmd, ...args, 0xf7]);
    setTimeout(() => { if (waiting === w) { waiting = null; reject(new Error("The FM-1 did not answer: is it running SLOOP?")); } }, ms);
  });
  // An answer can get lost when another program (FM-1 Big Screen) talks to the FM-1 at the same time: ask again.
  // Every request here is safe to repeat (a write puts the same bytes at the same place).
  const req = async (cmd, args, tries = 4) => {
    for (let n = 1; ; n++) {
      try { return await req1(cmd, args, n === 1 ? 2500 : 1500); } catch (e) { if (n >= tries) throw e; }
    }
  };
  return { name: out.name, req };
}

/** What's on the FM-1: firmware, sample slots and user presets. */
export async function look(link) {
  const info = await link.req(1, []);
  const [version] = cstr(info, 0);
  const smp = await link.req(15, []);
  const samples = [];
  let k = 2;
  for (let s = 0; s < smp[0]; s++) {
    const zones = smp[k];
    const [name, j] = cstr(smp, k + 1);
    samples.push({ slot: s, zones, name: name.trim() });
    k = j + 1;
  }
  const presets = [];
  for (const start of [0, 16]) {
    const r = await link.req(16, [start, 16]);
    let p = 3;
    for (let n = 0; n < r[1]; n++) {
      const used = r[p], engine = r[p + 1];
      const [name, j] = cstr(r, p + 2);
      presets.push({ slot: r[0] + n, used: !!used, engine, name: name.trim() });
      p = j;
    }
  }
  return { version, sloop: /SLOOP/i.test(version), samples, presets };
}

/** The user preset each sound gets: its own earlier install (same name) first, else an empty one; null when full. */
export function presetPlan(fm1, names) {
  const taken = new Set(), plan = {};
  for (const n of names) {
    const same = fm1.presets.find((p) => p.used && p.name.toUpperCase() === n.toUpperCase() && !taken.has(p.slot));
    const free = fm1.presets.find((p) => !p.used && !taken.has(p.slot));
    const p = same || free;
    plan[n] = p ? p.slot : null;
    if (p) taken.add(p.slot);
  }
  return plan;
}

/** Writes one sound: the sample into sample slot `smp` (0..3) and a preset named `name` into user preset `pre`. */
export async function install(link, files, name, smp, pre, progress = () => {}) {
  const { hdr, data, sound } = files;
  let r = await link.req(11, [smp]);
  if (r[1] !== 0) throw new Error("The FM-1 would not open sample slot USR" + (smp + 1) + " (" + r[1] + ")");
  for (let off = 0; off < data.length; off += 256) {
    const a = 512 + off;
    r = await link.req(12, [smp, a & 0x7f, (a >> 7) & 0x7f, (a >> 14) & 0x7f, ...pack7(data.slice(off, off + 256))]);
    if (r[4] !== 0) throw new Error("Writing the sample failed at " + a + " (" + r[4] + ")");
    progress(Math.min(1, (off + 256) / data.length) * 0.95);
  }
  r = await link.req(13, [smp, ...pack7(hdr)]);
  if (r[1] !== 0) throw new Error("The FM-1 did not accept the sample (" + r[1] + ")");
  const values = sound.values.slice();
  values[sound.set_id] = 8 + smp;                      // SET: USR1..USR4 come after the 8 built-in sets
  const frame = [pre, sound.engine, ...Array.from(name.slice(0, 12), (c) => c.charCodeAt(0)), 0];
  values.forEach((x) => frame.push(...v14(x)));
  for (let i = 0; i < 32; i++) frame.push(0);
  r = await link.req(18, frame);
  if (r[1] === 3) throw new Error("Stop the song on the FM-1 (press STOP), then try again");
  if (r[1] !== 0) throw new Error("The FM-1 did not save the sound (" + r[1] + ")");
  progress(1);
}

// ---- backup and restore (SLOOP's editor protocol v6, SLOOP 2.3+): every object the FM-1 keeps (the working project,
// the settings, projects 1..4, the user preset banks, and since 2.4 the four sample slots USR1..USR4, ids 32..35), in
// the SLOOP web editor's own file format, so either can restore it.

const u35 = (x) => [0, 7, 14, 21, 28].map((s) => Math.floor(x / 2 ** s) & 0x7f);
const rd35 = (a, i) => a[i] + a[i + 1] * 128 + a[i + 2] * 16384 + a[i + 3] * 2097152 + a[i + 4] * 268435456;
export function unpack7(a) {
  const out = [];
  for (let i = 0; i < a.length; i += 8) {
    const hi = a[i];
    for (let j = 1; j < 8 && i + j < a.length; j++) out.push(a[i + j] | (((hi >> (j - 1)) & 1) << 7));
  }
  return out;
}
let CRC_T = null;
export function crc32(b) {
  if (!CRC_T) { CRC_T = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c >>> 0; } }
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Reads everything the FM-1 keeps; resolves with the backup object (JSON-ready). Each object's CRC is checked. */
export async function backup(link, firmware, progress = () => {}) {
  const l = await link.req(34, []);
  if (l[0] !== 0) throw new Error("The FM-1 has no backup (rc " + l[0] + "): it needs SLOOP 2.3 or later");
  const list = [];
  for (let n = 0, p = 2; n < l[1]; n++, p += 11) list.push({ id: l[p], len: rd35(l, p + 1), crc: rd35(l, p + 6) });
  const total = list.reduce((a, o) => a + o.len, 0) || 1;
  let done = 0;
  const objects = [];
  for (const o of list) {
    const data = new Uint8Array(o.len);
    for (let off = 0; off < o.len; off += 256) {
      const cnt = Math.min(256, o.len - off);
      const r = await link.req(35, [o.id, ...u35(off), cnt & 0x7f, cnt >> 7]);
      if (r[1] !== 0) throw new Error("Reading the backup failed (object " + o.id + ", rc " + r[1] + ")");
      const bytes = unpack7(r.slice(9)).slice(0, cnt);
      data.set(bytes, off);
      done += cnt; progress(done / total);
    }
    if (o.len && crc32(data) !== o.crc) throw new Error("The backup of object " + o.id + " did not check out (CRC): nothing was changed");
    objects.push({ id: o.id, len: o.len, crc: o.crc, data: b64(data) });
  }
  return { format: "sloop-backup", version: 1, firmware, date: new Date().toISOString(), objects };
}

/** Checks a backup file (format, lengths, CRCs); throws with the reason when it can't be used. */
export function checkBackup(bk) {
  if (!bk || bk.format !== "sloop-backup" || !Array.isArray(bk.objects)) throw new Error("This is not a SLOOP backup file");
  return bk.objects.map((o) => {
    const data = unb64(o.data || "");
    if (data.length !== o.len || (o.len && crc32(data) !== o.crc)) throw new Error("The backup file is damaged (object " + o.id + "): nothing was changed");
    return { id: o.id, data };
  });
}

/** Writes a checked backup back: samples with SMP_*, everything else with BK_PUT (the song must be stopped). */
export async function restore(link, bk, progress = () => {}) {
  const objs = checkBackup(bk);
  const total = objs.reduce((a, o) => a + o.data.length, 0) || 1;
  let done = 0;
  for (const { id, data } of objs) {
    if (id >= 32 && id <= 35) {
      const smp = id - 32;
      if (!data.length) { const r = await link.req(14, [smp]); if (r[1] !== 0) throw new Error("Emptying USR" + (smp + 1) + " failed"); continue; }
      let r = await link.req(11, [smp]);
      if (r[1] !== 0) throw new Error("The FM-1 would not open USR" + (smp + 1));
      for (let off = 512; off < data.length; off += 256) {
        r = await link.req(12, [smp, off & 0x7f, (off >> 7) & 0x7f, (off >> 14) & 0x7f, ...pack7(data.slice(off, off + 256))]);
        if (r[4] !== 0) throw new Error("Writing USR" + (smp + 1) + " failed at " + off);
        done += 256; progress(done / total);
      }
      r = await link.req(13, [smp, ...pack7(data.slice(0, 480))]);
      if (r[1] !== 0) throw new Error("The FM-1 did not accept USR" + (smp + 1) + " back (" + r[1] + ")");
    } else {
      let r = await link.req(36, [0, id, ...u35(data.length), ...u35(crc32(data))]);
      if (r[2] !== 0) { if (r[2] === 1) continue; throw new Error("Restoring object " + id + " failed to start (" + r[2] + ")"); }   // 1: this firmware has no such object
      for (let off = 0; off < data.length; off += 256) {
        r = await link.req(36, [1, id, ...u35(off), ...pack7(data.slice(off, off + 256))]);
        if (r[2] !== 0) throw new Error("Restoring object " + id + " failed (" + r[2] + ")");
        done += Math.min(256, data.length - off); progress(done / total);
      }
      r = await link.req(36, [2, id]);
      if (r[2] === 3) throw new Error("Stop the song on the FM-1 (press STOP), then restore again");
      if (r[2] !== 0) throw new Error("The FM-1 did not take object " + id + " back (" + r[2] + ")");
    }
  }
  progress(1);
}
