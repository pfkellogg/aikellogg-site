// SlotStory.jsx: what a slot is, so a child can follow it (SLOOP course, the slot lessons): four boxes, empty and full;
// where they are in the FM-1's 1 MB (to scale, the four in pink); the way from a key to the speaker, a step at a time;
// and what the app and the FM-1 say to each other. With an FM-1 connected it shows that FM-1's own slots.
import { useEffect, useState } from "react";
import "./slot-story.css";
import { rich, tx } from "./i18n.js";

// SLOOP 2.8.5's flash: [from, to] in bytes; USR1..3 in a row, USR4 further on (eng_sample.c, editor.c)
const MB = 0x100000, SIZE = 0x14000, AT = [0xa0000, 0xb4000, 0xc8000, 0xe7000];
const FULL = [{ name: "Piano", zones: 6 }, { name: "Eight birds", zones: 8 }, { name: "Palace birds", zones: 8 }, { name: "The band", zones: 1 }];
const EMPTY = [0, 1, 2, 3].map(() => ({ name: "", zones: 0 }));
const WAY = (t, s, name) => [
  [tx("Your key"), tx("You press it. It sends a little message, called a note.")],
  [tx("Track {0}", [t]), tx("The player. It gets the note.")],
  [tx("SET: USR{0}", [s]), tx("The player's sign. It says which box to open.")],
  [tx("Box USR{0}", [s]), name ? tx("Inside: {0}.", [name]) : tx("Empty: no sound.")],
  [tx("Speaker"), tx("You hear it.")],
];
const holds = (s) => (s.zones ? tx("{0}, {1} recording{2}", [s.name || tx("a sound"), s.zones, s.zones === 1 ? "" : "s"]) : tx("empty"));

export default function SlotStory({ desk = null }) {
  const [after, setAfter] = useState(false);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(false);
  const mine = !!(desk && desk.slots && desk.slots.length === 4);
  const slots = mine ? desk.slots.map((s) => ({ name: (s && s.name) || "", zones: (s && s.zones) || 0 })) : after ? FULL : EMPTY;
  // a track that really plays a slot, else track 1 and slot 1
  const on = mine ? desk.tracks.findIndex((t) => t.slot) : -1;
  const track = on >= 0 ? on + 1 : 1, slot = on >= 0 ? desk.tracks[on].slot : 1;
  const way = WAY(track, slot, slots[slot - 1].zones ? slots[slot - 1].name || tx("a sound") : "");
  useEffect(() => {
    if (!run) return undefined;
    const t = setTimeout(() => (step < 4 ? setStep(step + 1) : setRun(false)), 1800);
    return () => clearTimeout(t);
  }, [run, step]);
  return (
    <section className="ss" aria-labelledby="ss-h">
      <h2 id="ss-h">{tx("Four boxes, and they are yours")}</h2>
      <p>{rich("Inside the FM-1 there are four boxes for sounds. They are called <0>USR1, USR2, USR3 and USR4</0>. USR is short for <1>user</1>, and the user is you. A box is also called a <2>slot</2>.", [], [<b />, <b />, <b />])}</p>
      {mine ? <p className="ss-mine">{rich("These are the four boxes in <0>your</0> FM-1 right now.", [], [<b />])}</p> : (
        <div className="ss-ab" role="group" aria-label={tx("Before or after filling the boxes")}>
          <button type="button" className="btn ghost" aria-pressed={!after} onClick={() => setAfter(false)}>{tx("Before")}</button>
          <button type="button" className="btn ghost" aria-pressed={after} onClick={() => setAfter(true)}>{tx("After")}</button>
          <span aria-live="polite">{after ? tx("Four sounds saved. All four boxes are full.") : tx("SLOOP comes like this: four empty boxes.")}</span>
        </div>)}
      <ul className="ss-boxes">{slots.map((s, i) => <li key={i} className={s.zones ? "full" : ""}><b>{rich("USR{0}", [i + 1])}</b><span>{holds(s)}</span></li>)}</ul>

      <h3>{tx("Where are they?")}</h3>
      <p>{tx("This bar is the FM-1's whole memory, 1 MB, drawn to scale. Pink is yours. Dark is SLOOP, its own sounds and your songs. A box stays full when you switch the FM-1 off.")}</p>
      <div className="ss-map" role="img" aria-label={tx("The FM-1's memory. {0}.", [slots.map((s, i) => tx("USR{0}: {1}", [i + 1, holds(s)])).join(". ")])}>
        <span className="ss-fw">{tx("SLOOP and its own sounds")}</span>
        {AT.map((a, i) => <i key={a} className={slots[i].zones ? "full" : ""} style={{ left: `${(a / MB) * 100}%`, width: `${(SIZE / MB) * 100}%` }}><em>{rich("USR{0}", [i + 1])}</em></i>)}
      </div>

      <h3>{tx("How does a box make a sound?")}</h3>
      <p>{tx("A sound in a box is quiet until a key wakes it. Press the button and follow the note.")}</p>
      <ol className="ss-way">{way.map(([a, b], i) => (
        <li key={i} className={`${i === step ? "on" : ""}${i === 3 ? " box" : ""}`} aria-current={i === step ? "step" : undefined}><b>{a}</b><span>{b}</span></li>))}</ol>
      <div className="ss-go">
        <button type="button" className="btn" onClick={() => { setStep(0); setRun(true); }}>{tx("Press the key")}</button>
        <button type="button" className="btn ghost" onClick={() => { setRun(false); setStep((step + 1) % 5); }}>{tx("One step")}</button>
      </div>
      <p>{rich("<0>What mixes everybody up:</0> the FM-1's main screen shows the name of the player's <1>sound setting</1>, such as GM KIT. It doesn't say USR1. Press <2>EDIT</2> and look at <3>SET</3>: that is the box it opens.", [], [<b />, <b />, <b />, <b />])}</p>

      <h3>{tx("What do the app and the FM-1 say?")}</h3>
      <p>{tx("They send short messages through the cable. You don't need to read the numbers: the app does.")}</p>
      <dl className="ss-talk">
        <dt>{tx("App")}</dt><dd>{rich("Hello. Who are you?<0>F0 7D 46 4C 01 F7</0>", [], [<code />])}</dd>
        <dt className="fm">{tx("FM-1")}</dt><dd>{rich("I am {0}.", [mine && desk.version ? desk.version : "SLOOP 2.8.5"])}</dd>
        <dt>{tx("App")}</dt><dd>{rich("What is in my four boxes?<0>F0 7D 46 4C 0F F7</0>", [], [<code />])}</dd>
        <dt className="fm">{tx("FM-1")}</dt><dd>{slots.map((s, i) => tx("USR{0}: {1}.", [i + 1, holds(s)])).join(" ")}</dd>
        <dt>{tx("App")}</dt><dd>{tx("When you press Save: get ready. Here is a piece. Here is the next piece. That's all. Do you have every bit?")}</dd>
        <dt className="fm">{tx("FM-1")}</dt><dd>{tx("OK. OK. OK. Yes, every bit.")}</dd>
      </dl>
    </section>
  );
}
