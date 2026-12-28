// SlotLab.jsx: a practice Slot Editor in the page, for the SLOOP course's slot lessons. Same four steps as the real one
// in FM-1 Big Screen (open a slot, pick a sound, change it, save it), with Before and After, Undo, effects that combine,
// a 7.4-second limit and one key that plays a slot. The sounds are made here by code (no recordings), and nothing is
// sent to the FM-1: a safe place to try before doing it for real.
import { useEffect, useRef, useState } from "react";
import { rich, tx } from "./i18n.js";

const R = 22050, MAX = 7.4;
const SOUNDS = { Piano: 3.2, Birds: 2.4, Drums: 4.8, Bells: 3.6, "The whole band": 4.8 };
const FX = { Echo: tx("repeats, softer each time"), Cathedral: tx("a big stone room"), "Taj Mahal": tx("a very long marble echo"), Tube: tx("a warm, dirty amp"), "Old radio": tx("thin, no lows"), "Under water": tx("dark, no highs"), Arena: tx("huge, with a slap from the back wall"), Backwards: tx("from its end to its start") };
// Music: one key plays the sound in the style's rhythm. Each: seconds a step, steps in all, [step, pitch, steps long, loudness].
const C = 1, F = 4 / 3, G = 1.5, LO = .5, m3 = 1.2;
const MUSIC = {
  Reggae: [tx("on the off-beats"), .2, 16, [[2, C, 1, 1], [6, C, 1, 1], [10, F, 1, 1], [14, F, 1, 1], [0, LO, 2, .6], [8, LO * F, 2, .6]]],
  Waltz: [tx("counts in three"), .28, 12, [[0, LO, 1, 1], [1, C, 1, .6], [2, C, 1, .6], [3, LO * F, 1, 1], [4, F, 1, .6], [5, F, 1, .6], [6, LO * G, 1, 1], [7, G, 1, .6], [8, G, 1, .6], [9, C, 3, .9]]],
  Salsa: [tx("a two-three clave"), .15, 32, [2, 4, 8, 11, 14, 18, 20, 24, 27, 30].map((s, i) => [s, [C, m3, G, C, F][i % 5], 2, .9])],
  Disco: [tx("low, high, low, high"), .125, 32, [...Array(16)].map((_, i) => [i * 2, (i % 2 ? C : LO) * (i > 7 ? F : 1), 2, i % 2 ? .7 : 1])],
  "Heavy metal": [tx("low and driving"), .1, 32, [0, 1, 2, 4, 5, 6, 8, 10, 12, 13, 14, 16, 17, 18, 20, 21, 22, 24, 28].map((s) => [s, s < 24 ? LO : LO * (s < 28 ? m3 : F), s > 22 ? 4 : 1, 1])],
};
function rhythm(d, [, step, steps, hits]) {
  const o = new Float32Array(Math.floor(step * steps * R));
  hits.forEach(([s, p, n, g]) => { const a = Math.floor(s * step * R), l = Math.floor(n * step * R * .95); for (let i = 0; i < l && a + i < o.length; i++) { const q = i * p, k = Math.floor(q); if (k + 1 >= d.length) break; o[a + i] += g * (d[k] * (1 - q + k) + d[k + 1] * (q - k)) * Math.min(1, i / 60, (l - i) / 400); } });
  return o;
}
let ctx = null;
const audio = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); return ctx; };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };

function tone(d, at, f, len, amp, parts) {
  const s = Math.floor(at * R);
  for (let i = 0; i < len * R && s + i < d.length; i++) { const t = i / R; let v = 0; parts.forEach(([m, a, dec]) => { if (f * m < R / 2) v += a * Math.sin(2 * Math.PI * f * m * t) * Math.exp(-t * dec); }); d[s + i] += amp * v * Math.min(1, t * 300); }
}
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const PNO = [[1, 1, 1.6], [2, .5, 2.4], [3, .28, 3.2], [4, .16, 4.4], [5, .08, 6]], BEL = [[1, 1, 1.2], [2.76, .6, 2], [5.4, .3, 4]];
function make(kind) {
  seed = 7;
  const d = new Float32Array(Math.floor(SOUNDS[kind] * R));
  const piano = (o = 0) => [60, 64, 67, 72, 71, 67, 64, 60].forEach((n, i) => tone(d, o + i * .3, hz(n), 1.6, .3, PNO));
  const birds = (o = 0, k = 1) => { for (let b = 0; b < 4 * k; b++) { let ph = 0; const s = Math.floor((o + b * .6) * R); for (let i = 0; i < .4 * R && s + i < d.length; i++) { const t = i / R; ph += (2 * Math.PI * (2600 + 700 * Math.sin(t * (30 + b * 9)) + 900 * t * (b % 2 ? 1 : -1))) / R; d[s + i] += .22 * Math.sin(ph) * Math.sin(Math.PI * t / .4) * (.6 + .4 * Math.sin(t * 90)); } } };
  const drums = () => { for (let b = 0; b < 16; b++) { const s = Math.floor(b * .3 * R); if (b % 4 === 0) for (let i = 0; i < .3 * R && s + i < d.length; i++) { const t = i / R; d[s + i] += .6 * Math.sin(2 * Math.PI * (45 * t + 6 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 11); } if (b % 4 === 2) for (let i = 0; i < .18 * R && s + i < d.length; i++) d[s + i] += .3 * rnd() * Math.exp(-i / R * 24); let last = 0; for (let i = 0; i < .05 * R && s + i < d.length; i++) { const x = rnd(); d[s + i] += .16 * (x - last) * Math.exp(-i / R * 90); last = x; } } };
  if (kind === "Piano") piano(); if (kind === "Birds") birds(); if (kind === "Drums") drums();
  if (kind === "Bells") [72, 79, 76, 84, 79].forEach((n, i) => tone(d, i * .45, hz(n), 2, .2, BEL));
  if (kind === "The whole band") { drums(); piano(0); piano(2.4); birds(1.2, 1); }
  return d;
}
async function render(src, fx) {
  let d = src;
  if (fx.has("Backwards")) d = Float32Array.from(d).reverse();
  const mus = Object.keys(MUSIC).filter((n) => fx.has(n)).map((n) => rhythm(d, MUSIC[n])); // several styles play at once
  if (mus.length) { d = new Float32Array(Math.max(...mus.map((m) => m.length))); mus.forEach((m) => m.forEach((x, i) => { d[i] += x; })); }
  const tail = fx.has("Taj Mahal") ? 3.5 : fx.has("Arena") ? 2.6 : fx.has("Cathedral") ? 2 : fx.has("Echo") ? 1.2 : 0;
  const len = Math.min(MAX * R, d.length + tail * R), oc = new OfflineAudioContext(1, Math.floor(len), R);
  const b = oc.createBuffer(1, d.length, R); b.copyToChannel(d, 0);
  const s = oc.createBufferSource(); s.buffer = b; let node = s;
  const then = (x) => { node.connect(x); node = x; };
  if (fx.has("Tube")) { const w = oc.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = Math.tanh(4.5 * x + .25) * .75 - .18; } w.curve = c; then(w); }
  if (fx.has("Old radio")) { const f = oc.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1500; f.Q.value = 1.1; then(f); }
  if (fx.has("Under water")) { const f = oc.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 480; f.Q.value = 2; then(f); }
  if (fx.has("Echo")) { const g = oc.createGain(), dl = oc.createDelay(1), fb = oc.createGain(); dl.delayTime.value = .3; fb.gain.value = .45; node.connect(g); node.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(g); node = g; }
  for (const [n, sec, wet] of [["Cathedral", 2.2, .5], ["Arena", 3, .45], ["Taj Mahal", 4.5, .6]]) if (fx.has(n)) { const ir = oc.createBuffer(1, sec * R, R), q = ir.getChannelData(0); seed = 99; for (let i = 0; i < q.length; i++) q[i] = rnd() * Math.exp(-3.4 * i / q.length); const c = oc.createConvolver(), g = oc.createGain(), w = oc.createGain(); w.gain.value = wet; c.buffer = ir; node.connect(g); node.connect(c); c.connect(w); w.connect(g); node = g; }
  node.connect(oc.destination); s.start();
  const o = Float32Array.from((await oc.startRendering()).getChannelData(0));
  let pk = 1e-6; for (const x of o) pk = Math.max(pk, Math.abs(x)); for (let i = 0; i < o.length; i++) o[i] *= .8 / pk;
  const f = Math.min(o.length, R * .05); for (let i = 0; i < f; i++) o[o.length - 1 - i] *= i / f;
  return o;
}
function Wave({ data }) {
  const c = useRef(null);
  useEffect(() => {
    const g = c.current.getContext("2d"), W = 900, H = 110; g.clearRect(0, 0, W, H); if (!data) return;
    g.fillStyle = "#f2c04c"; const w = Math.max(4, Math.round((data.length / R / MAX) * W));
    for (let x = 0; x < w; x += 4) { let p = 0; const a = Math.floor((x / w) * data.length), b = Math.floor(((x + 4) / w) * data.length); for (let i = a; i < b; i += 3) p = Math.max(p, Math.abs(data[i])); g.fillRect(x, H / 2 - p * 52, 3, Math.max(2, p * 104)); }
  }, [data]);
  return <canvas ref={c} width={900} height={110} className="lab-wave" aria-hidden="true" />;
}
const empty = () => [null, null, null, null];

export default function SlotLab() {
  const [slots, setSlots] = useState(empty);          // {name, data} saved in the practice slots
  const [undo, setUndo] = useState(() => [undefined, undefined, undefined, undefined]);
  const [k, setK] = useState(null), [pick, setPick] = useState(null), [fx, setFx] = useState(() => new Set());
  const [raw, setRaw] = useState(null), [out, setOut] = useState(null), [after, setAfter] = useState(true);
  const [say, setSay] = useState(tx("Step 1: open a slot.")), [on, setOn] = useState(false);
  const [did, setDid] = useState(() => new Set());
  const src = useRef(null);
  const stop = () => { if (src.current) { try { src.current.stop(); } catch { /* ended */ } src.current = null; } setOn(false); };
  const play = (d, rate = 1) => { stop(); if (!d) return; const a = audio(), b = a.createBuffer(1, d.length, R); b.copyToChannel(d, 0); const s = a.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(a.destination); s.onended = () => { if (src.current === s) { src.current = null; setOn(false); } }; s.start(); src.current = s; setOn(true); };
  useEffect(() => stop, []);
  const done = (x) => setDid((o) => new Set(o).add(x));
  async function change(r, f, then = true) { const o = await render(r, f); setOut(o); setAfter(true); if (then) play(o); }
  function open(i) { stop(); setK(i); setFx(new Set()); const s = slots[i]; setPick(s ? s.name : null); setRaw(s ? s.data : null); setOut(s ? s.data : null); setSay(s ? tx("Slot {0} has {1}. Change it, or pick another sound.", [i + 1, tx(s.name)]) : tx("Slot {0} is empty. Step 2: pick a sound.", [i + 1])); done("open"); }
  function choose(n) { const r = make(n); setPick(n); setRaw(r); setFx(new Set()); change(r, new Set()); setSay(tx("Step 3: change it. Try one effect, then add another.")); done("pick"); }
  function toggle(n) { const f = new Set(fx); if (f.has(n)) f.delete(n); else f.add(n); setFx(f); change(raw, f); setSay(f.size ? tx("Now: {0}. Compare Before and After. Nothing is saved yet.", [[...f].map((x) => tx(x)).join(" + ")]) : tx("No effect: the plain sound again.")); done("fx"); if (f.size > 1) done("two"); if (MUSIC[n] && f.has(n)) done("music"); }
  function save() { setUndo((u) => u.map((x, i) => (i === k ? slots[k] : x))); setSlots((s) => s.map((x, i) => (i === k ? { name: pick, data: out, fx: [...fx] } : x))); setRaw(out); setFx(new Set()); setSay(tx("Step 4 done: saved in practice slot {0}. A slot is silent until a key plays it, so press a key below.", [k + 1])); done("save"); }
  function back() { const o = undo[k]; setSlots((s) => s.map((x, i) => (i === k ? o : x))); setUndo((u) => u.map((x, i) => (i === k ? undefined : x))); setPick(o ? o.name : null); setRaw(o ? o.data : null); setOut(o ? o.data : null); setFx(new Set()); stop(); setSay(o ? tx("The sound from before is back.") : tx("The slot is empty again.")); done("undo"); }
  const secs = out ? out.length / R : 0, saved = slots.filter(Boolean).length;
  const GOALS = [["open", tx("Open a slot")], ["pick", tx("Pick a sound")], ["two", tx("Combine two effects")], ["music", tx("Give it a music style")], ["ba", tx("Compare Before and After")], ["save", tx("Save it")], ["key", tx("Play the slot with a key")], ["undo", tx("Undo a save")], ["four", tx("Fill all four slots")]];
  if (saved === 4 && !did.has("four")) done("four");
  return (
    <section className="lab" aria-labelledby="lab-h">
      <h2 id="lab-h">{tx("Practice desk: a slot editor to play with")}</h2>
      <p>{tx("The same four steps as the real Slot Editor, safe to try: these are practice slots in this page, and your FM-1 isn't touched.")}</p>
      <p className="lab-say" role="status" aria-live="polite">{say}</p>
      <div className="lab-row" role="group" aria-label={tx("Practice slots")}>{slots.map((s, i) => <button key={i} type="button" className={`lab-slot${k === i ? " now" : ""}${s ? " full" : ""}`} aria-pressed={k === i} onClick={() => open(i)}><b>{rich("USR{0}", [i + 1])}</b> {s ? [s.name, ...s.fx].map((x) => tx(x)).join(" + ") : tx("empty")}</button>)}</div>
      {k !== null && <>
        <p className="lab-l">{tx("Put a sound here")}</p>
        <div className="lab-row">{Object.keys(SOUNDS).map((n) => <button key={n} type="button" className="btn ghost" aria-pressed={pick === n} onClick={() => choose(n)}>{tx(n)}</button>)}</div>
        {out && <>
          <Wave data={after ? out : raw} />
          <p className="lab-meter">{rich("{0} of {1} seconds used{2}", [secs.toFixed(1), MAX, secs >= MAX - .05 ? tx(". The slot is full: the end is cut off.") : ""])}</p>
          <div className="lab-row">
            <button type="button" className="btn" onClick={() => (on ? stop() : play(after ? out : raw))}>{on ? tx("Pause") : tx("Play")}</button>
            <button type="button" className="btn ghost" aria-pressed={!after} onClick={() => { setAfter(false); play(raw); if (fx.size) done("ba"); }}>{tx("Before")}</button>
            <button type="button" className="btn ghost" aria-pressed={after} onClick={() => { setAfter(true); play(out); }}>{tx("After")}</button>
          </div>
          <p className="lab-l">{tx("Try any, together too")}</p>
          <div className="lab-row">{Object.entries(FX).map(([n, w]) => <button key={n} type="button" className="btn ghost lab-fx" aria-pressed={fx.has(n)} onClick={() => toggle(n)}>{tx(n)}<small>{w}</small></button>)}</div>
          <p className="lab-l">{tx("Music: one key plays the style")}</p>
          <div className="lab-row">{Object.entries(MUSIC).map(([n, [w]]) => <button key={n} type="button" className="btn ghost lab-fx" aria-pressed={fx.has(n)} onClick={() => toggle(n)}>{tx(n)}<small>{w}</small></button>)}</div>
          <div className="lab-row"><button type="button" className="btn" onClick={save}>{rich("Save in USR{0}", [k + 1])}</button><button type="button" className="btn ghost" disabled={undo[k] === undefined} onClick={back}>{undo[k] === null ? tx("Undo: empty again") : tx("Undo: the sound from before")}</button></div>
        </>}
        <p className="lab-l">{slots[k] ? tx("Keys: play slot {0}", [k + 1]) : tx("Keys: save a sound first, then play it here")}</p>
        <div className="lab-row">{[[-5, "G3, lower"], [0, "C4"], [4, "E4"], [7, "G4, higher"]].map(([n, l]) => <button key={n} type="button" className="lab-key" disabled={!slots[k]} onPointerDown={() => { play(slots[k].data, 2 ** (n / 12)); done("key"); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { play(slots[k].data, 2 ** (n / 12)); done("key"); } }}>{l}</button>)}</div>
      </>}
      <ul className="lab-goals" aria-label={tx("Things to try")}>{GOALS.map(([id, l]) => <li key={id} className={did.has(id) ? "ok" : ""}>{did.has(id) ? "✓" : "○"} {l}</li>)}</ul>
    </section>
  );
}
