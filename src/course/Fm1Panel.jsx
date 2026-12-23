// Fm1Panel.jsx: "Try it on your FM-1" under a lesson: Connect my FM-1 (Web MIDI, only from the button), Show me (the
// lesson video's demo, played on the learner's own FM-1, whole or one part at a time), Stop, the FM-1's screen live in
// the page (optional), and Your turn: the lesson's challenge, checked from what the FM-1 sends where that is honest
// (GLOBAL > MIDI OUT: CC / PROGRAM), else a self-check. Practice only: nothing here touches quizzes or points.
import { useEffect, useRef, useState } from "react";
import { connectFm1, connected, disconnectFm1, listen, midiSupported, Fm1Driver, Stopped, NeedHand, HELLO, HELLO_ALL, SIZE, sharedScreen, newTurnState, noteTurn, runCheck } from "./fm1.js";
import PAGES from "./shrubPages.json";
import { playable, runDemo, TELL_ONLY } from "./shrubDemos.js";

export const NEED = "An FM-1 running SHRUB V2.70 (free from shrub.audio), Chrome or Edge on a computer, and a USB cable.";

let running = null;           // the demo playing now (one per tab): its Fm1Driver

export default function Fm1Panel({ lessonId, demo = [], challenge = null, headingLevel = 2 }) {
  const H = `h${headingLevel}`, H3 = `h${Math.min(6, headingLevel + 1)}`;
  const [link, setLink] = useState(() => (connected() ? { name: connected().output.name, canHear: !!connected().input } : null));
  const [choices, setChoices] = useState(null);
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState(false);
  const [lineAt, setLineAt] = useState(null);
  const [screenOn, setScreenOn] = useState(false);
  const [sound, setSound] = useState("");
  const [turn, setTurn] = useState(null);            // null, or {started: true}
  const [results, setResults] = useState(null);
  const [selfDone, setSelfDone] = useState(false);
  const [hand, setHand] = useState(null);           // {text, go}: the learner is asked to go to a page by hand
  const canvas = useRef(null);
  const turnState = useRef(newTurnState());
  const turnOn = useRef(false);
  const dirty = useRef(false);

  // what the FM-1 sends: screen rows, the sound's name, and (during Your turn) CCs and program changes
  useEffect(() => listen((m) => {
    if (!m) return;
    if (m.kind === "row") {
      dirty.current = true;                           // (fm1.js paints it into sharedScreen)
    } else if (m.kind === "sound") {
      setSound((old) => { if (old !== m.name && m.name) setSay(`Your FM-1 is playing ${m.name}.`); return m.name; });
    } else if (turnOn.current && !running) {
      noteTurn(turnState.current, m);
    }
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // the screen: hello every 0.9 s while it is shown (SHRUB stops sending 3 s after the last one); drawn 10 times a second
  useEffect(() => {
    if (!screenOn || !link) return;
    const out = connected() && connected().output;
    if (!out) return;
    try { out.send(HELLO_ALL); } catch { /* gone */ }
    const hello = setInterval(() => { try { out.send(HELLO); } catch { /* gone */ } }, 900);
    const draw = setInterval(() => {
      if (!dirty.current || !canvas.current) return;
      dirty.current = false;
      canvas.current.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(sharedScreen.pixels), SIZE, SIZE), 0, 0);
    }, 100);
    return () => { clearInterval(hello); clearInterval(draw); };
  }, [screenOn, link]);

  // leaving the lesson stops a demo
  useEffect(() => () => { if (running) running.stopped = true; }, [lessonId]);

  async function connect(name) {
    setSay("Looking for your FM-1…");
    const r = await connectFm1(name);
    if (r.choices) { setChoices(r.choices); setSay("More than one FM-1 found. Choose one below."); return; }
    if (!r.ok) { setSay(r.error); return; }
    setChoices(null);
    setLink({ name: r.name, canHear: r.canHear });
    setSay(`Connected to ${r.name}.${r.canHear ? "" : " We can send to it, but can't hear back from it, so checks are self-checks."}`);
  }

  async function show(upto = null) {
    const c = connected();
    if (!c) { setLink(null); setSay("Your FM-1 isn't connected. Press Connect my FM-1."); return; }
    if (running) running.stopped = true;
    // the screen tells Show me which page the FM-1 is on (SHRUB's buttons open the page used last); when it can't be
    // sure, the learner is asked to go there by hand and press "I'm there"
    const onHand = (text) => new Promise((resolve) => { setSay(text); setHand({ text, go: () => { setHand(null); resolve(); } }); });
    const d = new Fm1Driver(c.output, { screen: c.input ? sharedScreen : null, pages: PAGES.pages, onHand });
    running = d;
    setBusy(true); setResults(null);
    setSay(upto === null ? "Show me: starting. Your FM-1 is going to its starting preset…" : "Getting your FM-1 to the right page…");
    try {
      await runDemo(d, lessonId, demo, { upto, onLine: (i, line) => { setLineAt(i); setSay(`${TELL_ONLY.has(line.act) ? "(Only telling, nothing changes.) " : ""}${line.text}`); } });
      setSay(d.leftOn ? `Show me is done. ${d.leftOn}` : "Show me is done. Your turn!");
    } catch (e) {
      if (e instanceof Stopped) setSay(`Stopped. All notes are off.${d.leftOn ? ` ${d.leftOn}` : ""}`);
      else if (e instanceof NeedHand) setSay(e.message);
      else { setSay("Your FM-1 stopped answering. Check the cable, then press Connect my FM-1 again."); disconnectFm1(); setLink(null); }
    } finally {
      if (running === d) running = null;
      setBusy(false); setLineAt(null); setHand(null);
    }
  }

  async function stop() {
    if (running) { running.stopped = true; if (hand) hand.go(); return; }
    const c = connected();
    if (!c) return;
    await new Fm1Driver(c.output).finish();
    setSay("Stopped. All notes are off.");
  }

  function startTurn() {
    turnState.current = newTurnState();
    turnOn.current = true;
    setScreenOn(false);                       // (while SHRUB streams its screen, its knob messages don't get out)
    setTurn({ started: true }); setResults(null); setSelfDone(false);
    setSay("Your turn: go! When you're done, press Check my FM-1.");
  }

  function check() {
    const st = turnState.current;
    const heard = st.programs > 0 || Object.keys(st.cc).length > 0;
    const rs = challenge.checks.map((c) => runCheck(c, st));
    setResults({ rs, heard });
    const good = rs.filter((r) => r.ok).length;
    setSay(rs.every((r) => r.ok) ? `All ${rs.length} checks passed. Well done!`
      : !heard ? "We haven't heard anything from your FM-1 yet. See the note under the results."
        : `${good} of ${rs.length} checks passed. ${rs.find((r) => !r.ok).why}`);
  }

  if (!playable(demo) && !challenge) return null;
  const checks = challenge && challenge.checks && challenge.checks.length && link && link.canHear ? challenge.checks : [];

  return (
    <section className="fm1p" aria-labelledby={`fm1p-${lessonId}`}>
      <H id={`fm1p-${lessonId}`}>Try it on your FM-1</H>
      <p className="fm1p-status" role="status" aria-live="polite">{say || (link ? `Connected to ${link.name}.` : "Not connected yet.")}</p>

      {!midiSupported() ? (
        <p className="fm1p-note">This browser can't talk to an FM-1. Open this page in Chrome or Edge on a computer. You need: {NEED}</p>
      ) : !link ? (
        <div className="fm1p-connect">
          <p>You need: {NEED} Close the SHRUB editor and FM-1 Big Screen first: only one program at a time can use the FM-1.</p>
          {choices ? (
            <div className="row" role="group" aria-label="Choose your FM-1">
              {choices.map((n) => <button key={n} type="button" className="fm1p-big" onClick={() => connect(n)}>Use {n}</button>)}
            </div>
          ) : <button type="button" className="fm1p-big" onClick={() => connect()}>Connect my FM-1</button>}
          <details className="fm1p-help">
            <summary>No FM-1 found?</summary>
            <ul>
              <li>Use a USB data cable (some cables only charge) and turn the FM-1 on.</li>
              <li>Close every other program that uses it: the SHRUB editor, FM-1 Big Screen, your music program, M-VAVE's updater.</li>
              <li>When the browser asks to use MIDI devices, choose Allow. Said no by mistake? Click the icon left of the web address and allow MIDI.</li>
              <li>No SHRUB yet? Install it from shrub.audio (Chrome or Edge), then come back.</li>
              <li>On a phone or an iPad, Web MIDI isn't there: use a computer.</li>
            </ul>
          </details>
        </div>
      ) : (
        <>
          <div className="row fm1p-row">
            <span className="fm1p-ok">✓ {link.name}</span>
            <button type="button" className="ghost" onClick={() => { stop(); disconnectFm1(); setLink(null); setScreenOn(false); setSay("Disconnected."); }}>Disconnect</button>
            <button type="button" className="ghost" aria-pressed={screenOn} onClick={() => setScreenOn(!screenOn)} disabled={!link.canHear}>
              {screenOn ? "Hide the FM-1's screen" : "Show the FM-1's screen here"}
            </button>
          </div>
          {screenOn && (
            <figure className="fm1p-screen">
              <canvas ref={canvas} width={SIZE} height={SIZE} role="img" aria-label={`Your FM-1's screen${sound ? `, playing ${sound}` : ""}`} />
              <figcaption>Your FM-1's screen, live{sound ? `: ${sound}` : ""}. SHRUB repaints it slowly, about every 5 seconds.</figcaption>
            </figure>
          )}
        </>
      )}

      {playable(demo) && link && (
        <div className="fm1p-show">
          <H3>Show me</H3>
          <p className="fm1p-note">This changes the preset and page on your FM-1; it does not save anything.</p>
          <div className="row">
            <button type="button" className="fm1p-big" onClick={() => show()} disabled={busy}>Show me</button>
            <button type="button" className="fm1p-big fm1p-stop" onClick={stop}>Stop</button>
          </div>
          {hand && (
            <div className="fm1p-hand" role="alert">
              <p>{hand.text}</p>
              <button type="button" className="fm1p-big" onClick={hand.go}>I'm there</button>
            </div>
          )}
          <ol className="fm1p-lines">
            {demo.map((l, i) => (
              <li key={i} aria-current={lineAt === i ? "step" : undefined} className={lineAt === i ? "now" : ""}>
                <span>{l.text}{TELL_ONLY.has(l.act) ? " (Show me only tells this one: it never saves or marks favorites.)" : ""}</span>
                {l.act && !TELL_ONLY.has(l.act) && <button type="button" className="ghost" disabled={busy} onClick={() => show(i)} aria-label={`Show me part ${i + 1}: ${l.text}`}>Show me this part</button>}
              </li>
            ))}
          </ol>
        </div>
      )}

      {challenge && (
        <div className="fm1p-turn">
          <H3>Your turn</H3>
          <p className="fm1p-task">{challenge.task}</p>
          {checks.length > 0 ? (
            <>
              <p>We check from what your FM-1 sends: {checks.map((c) => c.say).join("; ")}.{challenge.self ? ` You check: ${challenge.self}` : ""}</p>
              <p className="fm1p-note">Checks need SHRUB's MIDI out on, once: press GLO twice, turn SELECT to MIDI OUT, set CC ON and PROGRAM ON. While the screen is shown here, SHRUB can't send them, so Start my turn hides it.</p>
              <div className="row">
                <button type="button" className="fm1p-big" onClick={startTurn} disabled={busy}>{turn ? "Start again" : "Start my turn"}</button>
                <button type="button" className="fm1p-big" onClick={check} disabled={!turn || busy}>Check my FM-1</button>
              </div>
              {results && (
                <ul className="fm1p-results">
                  {results.rs.map((r, i) => <li key={i} className={r.ok ? "ok" : "no"}><span aria-hidden="true">{r.ok ? "✓ " : "✗ "}</span><span className="sr-only">{r.ok ? "Done: " : "Not yet: "}</span>{r.say}{r.ok ? "" : `. ${r.why}`}</li>)}
                </ul>
              )}
              {results && !results.heard && <p className="fm1p-note">Nothing came from your FM-1. Is MIDI OUT set to CC ON and PROGRAM ON? Is FM-1 Big Screen closed? If the preset is already the right one, turn PRESETS one step away and back so the FM-1 says it.</p>}
              {challenge.self && <button type="button" className="ghost" onClick={() => { setSelfDone(true); setSay("Self-check noted. Nice work!"); }}>{selfDone ? "✓ I checked the rest myself" : "I checked the rest myself"}</button>}
            </>
          ) : challenge.checks && challenge.checks.length && !link ? (
            <p className="fm1p-note">Connect your FM-1 above, and we can check this for you from what it sends.</p>
          ) : (
            <>
              <p><b>Self-check.</b> {link && !link.canHear ? "We can't hear your FM-1, so " : "Your FM-1 doesn't send what this needs, so "}you check it: {challenge.self || "you did each part of the task."}</p>
              <button type="button" className="fm1p-big" onClick={() => { setSelfDone(true); setSay("Self-check noted. Nice work!"); }}>{selfDone ? "✓ Done" : "I did it"}</button>
            </>
          )}
          <p className="status">Practice only: it doesn't change your quiz or your points.</p>
        </div>
      )}
    </section>
  );
}
