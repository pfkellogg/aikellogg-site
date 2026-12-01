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
  const req = (cmd, args) => new Promise((resolve, reject) => {
    waiting = { cmd, resolve };
    out.send([0xf0, 0x7d, 0x46, 0x4c, cmd, ...args, 0xf7]);
    setTimeout(() => { if (waiting && waiting.cmd === cmd) { waiting = null; reject(new Error("The FM-1 did not answer: is it running SLOOP?")); } }, 4000);
  });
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
