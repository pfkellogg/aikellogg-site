// Fm1Gate.jsx: the course is hands-on. Each lesson watches for the learner's FM-1 (src/course/fm1.js lookForFm1 /
// onConn): until one is connected, the page waits and says "Connect your FM-1 to take this course", and the quiz, the
// FM-1 exercises and Mark Complete stay closed (the lesson text stays readable). Once the browser has allowed MIDI for
// the site, the FM-1 is found by itself, and found again when it is plugged back in.
import { useEffect, useState } from "react";
import { connectFm1, connected, lookForFm1, midiSupported, onConn } from "./fm1.js";
import { t } from "./i18n.js";

/** The connected FM-1 ({output, input, access}) or null, kept up to date. */
export function useFm1() {
  const [c, setC] = useState(() => connected());
  useEffect(() => {
    const off = onConn(setC);
    let alive = true;
    const look = async () => { const x = await lookForFm1(); if (alive) setC(x); };
    look();
    const id = setInterval(() => { if (!connected()) look(); }, 2500);
    return () => { alive = false; off(); clearInterval(id); };
  }, []);
  return c;
}

export function Fm1Gate({ conn }) {
  const [say, setSay] = useState("");
  const [choices, setChoices] = useState(null);
  async function go(name) {
    setSay(t("Looking for your FM-1…"));
    const r = await connectFm1(name);
    if (r.choices) { setChoices(r.choices); setSay(t("More than one FM-1 found. Choose one below.")); return; }
    setChoices(null);
    setSay(r.ok ? "" : r.error);
  }
  if (conn) {
    return <p className="sc-gate ok" role="status">✓ {t("Your FM-1 is connected: {name}. The quiz and the exercises are open.", { name: conn.output.name })}</p>;
  }
  return (
    <section className="sc-gate wait" aria-labelledby="sc-gate-h" role="region">
      <h2 id="sc-gate-h"><span className="sc-gate-dot" aria-hidden="true" /> {t("Connect your FM-1 to take this course")}</h2>
      <p>{t("This is a hands-on course: the quiz, the FM-1 exercises and Mark Complete open when your FM-1 is connected. Plug it in with a USB cable and turn it on. We're watching for it.")}</p>
      {!midiSupported() ? <p className="sc-error">{t("This browser can't talk to an FM-1. Please open this page in Chrome or Edge on a computer.")}</p>
        : choices ? <div className="row">{choices.map((n) => <button key={n} type="button" onClick={() => go(n)}>{n}</button>)}</div>
          : <button type="button" className="fm1p-big" onClick={() => go()}>{t("Connect my FM-1")}</button>}
      {say && <p className="status" role="status">{say}</p>}
    </section>
  );
}
