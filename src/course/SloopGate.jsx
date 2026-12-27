// SloopGate.jsx: the SLOOP course is hands-on, like the SHRUB course's Fm1Gate: the quiz, the exercises and Mark Complete
// open while an FM-1 with SLOOP answers. The lesson text and the practice desk stay open without one.
import { useState } from "react";
import { connectFm1, midiSupported } from "./fm1.js";
import { useFm1 } from "./Fm1Gate.jsx";
import { useSloop, versionNow } from "./sloopLink.js";
export { useSloop };

export function SloopGate({ sloop }) {
  const conn = useFm1();
  const [say, setSay] = useState("");
  const [choices, setChoices] = useState(null);
  async function go(name) {
    setSay("Looking for your FM-1…");
    const r = await connectFm1(name, /felucca|sloop/i);
    if (r.choices) { setChoices(r.choices); setSay("More than one FM-1 found. Choose one below."); return; }
    setChoices(null); setSay(r.ok ? "" : r.error);
  }
  if (sloop) return <p className="sc-gate ok" role="status">✓ Your FM-1 is connected, with {sloop.version}. The quiz and the exercises are open.</p>;
  const other = conn && versionNow() && !/SLOOP/i.test(versionNow());
  return (
    <section className="sc-gate wait" aria-labelledby="sc-gate-h" role="region">
      <h2 id="sc-gate-h"><span className="sc-gate-dot" aria-hidden="true" /> {conn ? "Waiting for SLOOP to answer" : "Connect your FM-1 to take this course"}</h2>
      <p>This is a hands-on course: the quiz, the exercises and Mark Complete open when an FM-1 with SLOOP is connected. Plug it in with a USB
        data cable and turn it on. This page only <b>reads</b> your FM-1. It never changes or saves anything in it.</p>
      {conn && <p className="sc-error" role="status">{other ? "This FM-1 has another firmware. Lesson 1 shows how to get SLOOP." : "Your FM-1 is plugged in, but SLOOP hasn't answered yet. Is SLOOP on it? On Windows, close every other program that uses the FM-1 (FM-1 Big Screen, SLOOP's web editor)."}</p>}
      {!midiSupported() ? <p className="sc-error">This browser can't talk to an FM-1. Please open this page in Chrome or Edge on a computer.</p>
        : choices ? <div className="row">{choices.map((n) => <button key={n} type="button" onClick={() => go(n)}>{n}</button>)}</div>
          : !conn && <button type="button" className="fm1p-big" onClick={() => go()}>Connect my FM-1</button>}
      {say && <p className="status" role="status">{say}</p>}
    </section>
  );
}
