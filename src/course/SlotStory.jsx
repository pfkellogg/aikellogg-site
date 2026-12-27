// SlotStory.jsx: what a slot is, so a child can follow it (SLOOP course, the slot lessons): four boxes, empty and full;
// where they are in the FM-1's 1 MB (to scale, the four in pink); the way from a key to the speaker, a step at a time;
// and what the app and the FM-1 say to each other. With an FM-1 connected it shows that FM-1's own slots.
import { useEffect, useState } from "react";
import "./slot-story.css";

// SLOOP 2.8.5's flash: [from, to] in bytes; USR1..3 in a row, USR4 further on (eng_sample.c, editor.c)
const MB = 0x100000, SIZE = 0x14000, AT = [0xa0000, 0xb4000, 0xc8000, 0xe7000];
const FULL = [{ name: "Piano", zones: 6 }, { name: "Eight birds", zones: 8 }, { name: "Palace birds", zones: 8 }, { name: "The band", zones: 1 }];
const EMPTY = [0, 1, 2, 3].map(() => ({ name: "", zones: 0 }));
const WAY = (t, s, name) => [
  ["Your key", "You press it. It sends a little message, called a note."],
  [`Track ${t}`, "The player. It gets the note."],
  [`SET: USR${s}`, "The player's sign. It says which box to open."],
  [`Box USR${s}`, name ? `Inside: ${name}.` : "Empty: no sound."],
  ["Speaker", "You hear it."],
];
const holds = (s) => (s.zones ? `${s.name || "a sound"}, ${s.zones} recording${s.zones === 1 ? "" : "s"}` : "empty");

export default function SlotStory({ desk = null }) {
  const [after, setAfter] = useState(false);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(false);
  const mine = !!(desk && desk.slots && desk.slots.length === 4);
  const slots = mine ? desk.slots.map((s) => ({ name: (s && s.name) || "", zones: (s && s.zones) || 0 })) : after ? FULL : EMPTY;
  // a track that really plays a slot, else track 1 and slot 1
  const on = mine ? desk.tracks.findIndex((t) => t.slot) : -1;
  const track = on >= 0 ? on + 1 : 1, slot = on >= 0 ? desk.tracks[on].slot : 1;
  const way = WAY(track, slot, slots[slot - 1].zones ? slots[slot - 1].name || "a sound" : "");
  useEffect(() => {
    if (!run) return undefined;
    const t = setTimeout(() => (step < 4 ? setStep(step + 1) : setRun(false)), 1800);
    return () => clearTimeout(t);
  }, [run, step]);
  return (
    <section className="ss" aria-labelledby="ss-h">
      <h2 id="ss-h">Four boxes, and they are yours</h2>
      <p>Inside the FM-1 there are four boxes for sounds. They are called <b>USR1, USR2, USR3 and USR4</b>. USR is short for <b>user</b>, and the user is you. A box is also called a <b>slot</b>.</p>
      {mine ? <p className="ss-mine">These are the four boxes in <b>your</b> FM-1 right now.</p> : (
        <div className="ss-ab" role="group" aria-label="Before or after filling the boxes">
          <button type="button" className="btn ghost" aria-pressed={!after} onClick={() => setAfter(false)}>Before</button>
          <button type="button" className="btn ghost" aria-pressed={after} onClick={() => setAfter(true)}>After</button>
          <span aria-live="polite">{after ? "Four sounds saved. All four boxes are full." : "SLOOP comes like this: four empty boxes."}</span>
        </div>)}
      <ul className="ss-boxes">{slots.map((s, i) => <li key={i} className={s.zones ? "full" : ""}><b>USR{i + 1}</b><span>{holds(s)}</span></li>)}</ul>

      <h3>Where are they?</h3>
      <p>This bar is the FM-1's whole memory, 1 MB, drawn to scale. Pink is yours. Dark is SLOOP, its own sounds and your songs. A box stays full when you switch the FM-1 off.</p>
      <div className="ss-map" role="img" aria-label={`The FM-1's memory. ${slots.map((s, i) => `USR${i + 1}: ${holds(s)}`).join(". ")}.`}>
        <span className="ss-fw">SLOOP and its own sounds</span>
        {AT.map((a, i) => <i key={a} className={slots[i].zones ? "full" : ""} style={{ left: `${(a / MB) * 100}%`, width: `${(SIZE / MB) * 100}%` }}><em>USR{i + 1}</em></i>)}
      </div>

      <h3>How does a box make a sound?</h3>
      <p>A sound in a box is quiet until a key wakes it. Press the button and follow the note.</p>
      <ol className="ss-way">{way.map(([a, b], i) => (
        <li key={i} className={`${i === step ? "on" : ""}${i === 3 ? " box" : ""}`} aria-current={i === step ? "step" : undefined}><b>{a}</b><span>{b}</span></li>))}</ol>
      <div className="ss-go">
        <button type="button" className="btn" onClick={() => { setStep(0); setRun(true); }}>Press the key</button>
        <button type="button" className="btn ghost" onClick={() => { setRun(false); setStep((step + 1) % 5); }}>One step</button>
      </div>
      <p><b>What mixes everybody up:</b> the FM-1's main screen shows the name of the player's <b>sound setting</b>, such as GM KIT. It doesn't say USR1. Press <b>EDIT</b> and look at <b>SET</b>: that is the box it opens.</p>

      <h3>What do the app and the FM-1 say?</h3>
      <p>They send short messages through the cable. You don't need to read the numbers: the app does.</p>
      <dl className="ss-talk">
        <dt>App</dt><dd>Hello. Who are you?<code>F0 7D 46 4C 01 F7</code></dd>
        <dt className="fm">FM-1</dt><dd>I am {mine && desk.version ? desk.version : "SLOOP 2.8.5"}.</dd>
        <dt>App</dt><dd>What is in my four boxes?<code>F0 7D 46 4C 0F F7</code></dd>
        <dt className="fm">FM-1</dt><dd>{slots.map((s, i) => `USR${i + 1}: ${holds(s)}.`).join(" ")}</dd>
        <dt>App</dt><dd>When you press Save: get ready. Here is a piece. Here is the next piece. That's all. Do you have every bit?</dd>
        <dt className="fm">FM-1</dt><dd>OK. OK. OK. Yes, every bit.</dd>
      </dl>
    </section>
  );
}
