// InfektGate.jsx: the InfeKt course is hands-on, like SLOOP's (SloopGate.jsx): the quiz, the exercises and Mark Complete open
// while an FM-1 with InfeKt-FM1 answers. The lesson text and the page finder stay open without one.
import { useState } from "react";
import { connectFm1, midiSupported } from "./fm1.js";
import { useFm1 } from "./Fm1Gate.jsx";
import { isOld, useInfekt } from "./infektLink.js";
import { rich, tx } from "./i18n.js";
export { useInfekt };

export function InfektGate({ fw }) {
  const conn = useFm1();
  const [say, setSay] = useState("");
  const [choices, setChoices] = useState(null);
  async function go(name) {
    setSay(tx("Looking for your FM-1…"));
    const r = await connectFm1(name, /infekt/i);
    if (r.choices) { setChoices(r.choices); setSay(tx("More than one FM-1 found. Choose one below.")); return; }
    setChoices(null); setSay(r.ok ? "" : r.error);
  }
  if (fw) return <p className="sc-gate ok" role="status">{rich("✓ Your FM-1 is connected, with {0}. The quiz and the exercises are open.", [fw.version])}</p>;
  return (
    <section className="sc-gate wait" aria-labelledby="sc-gate-h" role="region">
      <h2 id="sc-gate-h"><span className="sc-gate-dot" aria-hidden="true" /> {conn ? tx("Waiting for InfeKt to answer") : tx("Connect your FM-1 to take this course")}</h2>
      <p>{rich("This is a hands-on course: the quiz, the exercises and Mark Complete open when an FM-1 with InfeKt-FM1 is connected. Plug it in with a USB data cable and turn it on. This page only <0>asks</0> your FM-1 for its settings. It never changes or saves anything in it.", [], [<b />])}</p>
      {conn && <p className="sc-error" role="status">{isOld() ? tx("This FM-1 has an older InfeKt-FM1. The course needs 1.32 or later: lesson 1 shows how to get it.") : tx("Your FM-1 is plugged in, but InfeKt hasn't answered yet. Is InfeKt-FM1 on it? Close the InfeKt page or editor, and on Windows every other program that uses the FM-1.")}</p>}
      {!midiSupported() ? <p className="sc-error">{tx("This browser can't talk to an FM-1. Please open this page in Chrome or Edge on a computer.")}</p>
        : choices ? <div className="row">{choices.map((n) => <button key={n} type="button" onClick={() => go(n)}>{n}</button>)}</div>
          : !conn && <button type="button" className="fm1p-big" onClick={() => go()}>{tx("Connect my FM-1")}</button>}
      {say && <p className="status" role="status">{say}</p>}
    </section>
  );
}
