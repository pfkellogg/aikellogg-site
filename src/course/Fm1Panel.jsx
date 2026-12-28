// Fm1Panel.jsx: "Try it on your FM-1" under a lesson: Connect my FM-1 (Web MIDI, only from the button), Show me (the
// lesson video's demo, played on the learner's own FM-1, whole or one part at a time), Stop, the FM-1's screen live in
// the page (optional), and Exercises: the lesson's drills, watched live from what the FM-1 sends (GLOBAL > MIDI OUT:
// CC / PROGRAM) and, when every check passes, graded again by the course Worker (/course/exercise), which saves it.
// A lesson counts as passed only with its quiz AND every exercise the FM-1 can prove. Self-checks are practice only.
// What the learner just did counts: the page keeps listening and remembers the last 90 seconds of what the FM-1 sent,
// so Start first grades that (and passes at once if it's already right), then keeps watching. The screen can be
// pinned in a corner, small or big, so it stays in view while the learner scrolls to the exercises.
import { t, LANG, rich, tx } from "./i18n.js";
import { useEffect, useRef, useState } from "react";
import { coursePost } from "./api.js";
import { connectFm1, connected, disconnectFm1, listen, onConn, midiSupported, Fm1Driver, Stopped, NeedHand, HELLO, HELLO_ALL, SIZE, sharedScreen, newTurnState, noteTurn, gradeExercise } from "./fm1.js";
import PAGES from "./shrubPages.json";
import { playable, runDemo, TELL_ONLY } from "./shrubDemos.js";
import FilterScope from "./FilterScope.jsx";
import { setSelfCheck, useLocalProgress } from "./localProgress.js";

export const NEED = tx("An FM-1 running SHRUB (free from shrub.audio), Chrome or Edge on a computer, and a USB cable.");

let running = null;           // the demo playing now (one per tab): its Fm1Driver
const RECENT_MS = 90000;      // what the FM-1 sent this long ago still counts when Start is pressed
const CHECK_MS = 180000;               // a check watches for at most 3 minutes
const PIN_KEY = "fm1ScreenPin";   // "small" | "big" | "off": where the FM-1's screen sits while it is shown
const readPin = () => { try { return localStorage.getItem(PIN_KEY) || "small"; } catch { return "small"; } };

export default function Fm1Panel({ lessonId, demo = [], challenge = null, exercises = null, learner = null, headingLevel = 2, course = "shrub" }) {
  const local = useLocalProgress(course);   // the "I did it" ticks, kept in local storage
  const list = exercises && exercises.length ? exercises : challenge ? [{ id: `${lessonId}-1`, title: t("Your turn"), ...challenge }] : [];
  const H = `h${headingLevel}`, H3 = `h${Math.min(6, headingLevel + 1)}`;
  const [link, setLink] = useState(() => (connected() ? { name: connected().output.name, canHear: !!connected().input } : null));
  // the lesson's lookout (Fm1Gate) may connect the FM-1, or see it unplugged: follow it
  useEffect(() => onConn((c) => setLink(c ? { name: c.output.name, canHear: !!c.input } : null)), []);
  const [choices, setChoices] = useState(null);
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState(false);
  const [lineAt, setLineAt] = useState(null);
  const [screenOn, setScreenOn] = useState(false);
  // while an exercise is checked the screen pauses by itself: SHRUB doesn't send its knob moves while it streams its
  // screen. The last picture stays, dimmed, and the live screen comes back when the check ends (passed, stopped, time up).
  const [checking, setChecking] = useState(false);
  const checkTimer = useRef(null);
  const paused = screenOn && checking;
  const [sound, setSound] = useState("");
  const [turn, setTurn] = useState(null);            // null, or {started: true}
  const [results, setResults] = useState(null);
  const [hand, setHand] = useState(null);           // {text, go}: the learner is asked to go to a page by hand
  const canvas = useRef(null);
  const turnState = useRef(newTurnState());
  const turnOn = useRef(false);
  const dirty = useRef(false);
  const live = useRef({ cc: {}, held: [], at: 0 });
  const recent = useRef([]);                          // [{at, m}]: the FM-1's last 90 s (programs, CCs, notes, bends)
  const recentFrom = useRef(0);                       // an exercise passed: what came before it doesn't count again
  const [pin, setPinState] = useState(readPin);
  const setPin = (v) => { setPinState(v); try { localStorage.setItem(PIN_KEY, v); } catch { /* private mode */ } };   // the FM-1's knobs and held keys right now (the Filter lesson's live picture)

  // what the FM-1 sends: screen rows, the sound's name, and (during Your turn) CCs and program changes
  useEffect(() => listen((m) => {
    if (!m) return;
    if (m.kind === "row") {
      dirty.current = true;                           // (fm1.js paints it into sharedScreen)
    } else if (m.kind === "sound") {
      setSound((old) => { if (old !== m.name && m.name) setSay(t("Your FM-1 is playing {name}.", { name: m.name })); return m.name; });
    } else {
      const L = live.current;
      if (m.kind === "cc") { L.cc[m.cc] = m.value; L.at = Date.now(); }
      if (m.kind === "note" && !L.held.includes(m.note)) { L.held = [...L.held, m.note]; L.at = Date.now(); }
      if (m.kind === "off") L.held = L.held.filter((n) => n !== m.note);
      if (!running) {                                 // (a demo's own moves never count)
        const now = Date.now(), R = recent.current;
        R.push({ at: now, m });
        while (R.length && (R[0].at < now - RECENT_MS || R.length > 4000)) R.shift();
      }
      if (turnOn.current && !running) noteTurn(turnState.current, m);
    }
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // the screen: hello every 0.9 s while it is shown (SHRUB stops sending 3 s after the last one); drawn 10 times a second
  useEffect(() => {
    if (!screenOn || !link || checking) return;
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
  }, [screenOn, link, checking]);

  // leaving the lesson stops a demo
  useEffect(() => () => { if (running) running.stopped = true; }, [lessonId]);

  async function connect(name) {
    setSay(t("Looking for your FM-1…"));
    const r = await connectFm1(name);
    if (r.choices) { setChoices(r.choices); setSay(t("More than one FM-1 found. Choose one below.")); return; }
    if (!r.ok) { setSay(r.error); return; }
    setChoices(null);
    setLink({ name: r.name, canHear: r.canHear });
    setSay(t("Connected to {name}.", { name: r.name }) + (r.canHear ? "" : " " + t("We can send to it, but can't hear back from it, so checks are self-checks.")));
  }

  async function show(upto = null) {
    const c = connected();
    if (!c) { setLink(null); setSay(t("Your FM-1 isn't connected. Press Connect my FM-1.")); return; }
    if (running) running.stopped = true;
    // the screen tells Show me which page the FM-1 is on (SHRUB's buttons open the page used last); when it can't be
    // sure, the learner is asked to go there by hand and press "I'm there"
    const onHand = (text) => new Promise((resolve) => { setSay(text); setHand({ text, go: () => { setHand(null); resolve(); } }); });
    const d = new Fm1Driver(c.output, { screen: c.input ? sharedScreen : null, pages: PAGES.pages, onHand });
    running = d;
    setBusy(true); setResults(null);
    setSay(upto === null ? t("Show me: starting. Your FM-1 is going to its starting preset…") : t("Getting your FM-1 to the right page…"));
    try {
      await runDemo(d, lessonId, demo, { upto, onLine: (i, line) => { setLineAt(i); setSay(`${TELL_ONLY.has(line.act) ? tx("(Only telling, nothing changes.) ") : ""}${line.text}`); } });
      setSay(d.leftOn ? t("Show me is done.") + " " + d.leftOn : t("Show me is done. Your turn!"));
    } catch (e) {
      if (e instanceof Stopped) setSay(t("Stopped. All notes are off.") + (d.leftOn ? " " + d.leftOn : ""));
      else if (e instanceof NeedHand) setSay(e.message);
      else { setSay(t("Your FM-1 stopped answering. Check the cable, then press Connect my FM-1 again.")); disconnectFm1(); setLink(null); }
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
    setSay(t("Stopped. All notes are off."));
  }

  const [cur, setCur] = useState(null);              // the exercise being watched (its index)
  const [saved, setSaved] = useState({});            // exercise id -> "saved" | "self" | "local"
  const sending = useRef(false);
  const serverDone = (learner && learner.me && learner.me.exercises) || {};

  function startTurn(i) {
    // what the FM-1 sent in the last 90 seconds counts: replay it into the record, then grade it right away
    const st = newTurnState(), from = Math.max(Date.now() - RECENT_MS, recentFrom.current);
    for (const e of recent.current) if (e.at >= from) noteTurn(st, e.m);
    turnState.current = st;
    turnOn.current = true;
    setCur(i); setTurn({ started: true }); setResults(null);
    const g = gradeExercise(list[i], st);
    if (g.ok) {
      setResults({ rs: g.results, heard: true });
      passed(list[i], true);
      return;
    }
    beginCheck();
    setSay(t("Exercise {n}: go! We're watching your FM-1.", { n: i + 1 }) + " " + t("What you did in the last 90 seconds counts too."));
  }

  function beginCheck() {
    setChecking(true);                        // (pauses the screen: see paused)
    clearTimeout(checkTimer.current);
    checkTimer.current = setTimeout(() => {   // time up: stop watching, so the screen doesn't stay paused for good
      if (!turnOn.current) return;
      turnOn.current = false; setChecking(false);
      setSay(t("Time's up for this check. Press Start again when you're ready."));
    }, CHECK_MS);
  }
  function endCheck() { clearTimeout(checkTimer.current); setChecking(false); }
  useEffect(() => () => clearTimeout(checkTimer.current), []);
  function stopCheck() {
    turnOn.current = false; endCheck();
    setSay(t("Stopped checking."));
  }

  async function passed(ex, already = false) {
    if (sending.current) return;
    sending.current = true;
    turnOn.current = false;
    endCheck();
    recentFrom.current = Date.now();          // one move counts for one exercise
    const pre = already ? t("Already done: we checked what you just did.") + " " : "";
    if (!learner || !learner.token) {
      setSaved((o) => ({ ...o, [ex.id]: "local" }));
      setSay(pre + t("All checks passed. Well done! Join the course (top of the page) and your exercises count toward the lesson."));
    } else {
      const r = await coursePost("/course/exercise", { token: learner.token, lang: LANG, exercise: ex.id, state: turnState.current }).catch(() => ({ ok: false }));
      if (r.ok && r.passed) {
        setSaved((o) => ({ ...o, [ex.id]: "saved" }));
        setSay(pre + t("All checks passed, and saved.") + " " + (r.left ? t("Exercises left in this lesson: {n}.", { n: r.left }) : t("Every exercise in this lesson is done!")));
        learner.refresh();
      } else {
        setSay(tx(r.error) || t("All checks passed here, but the course server didn't confirm it. Press Check again in a moment."));
        turnOn.current = true; beginCheck();
      }
    }
    sending.current = false;
  }

  function check(quiet = false) {
    if (cur === null) return;
    const ex = list[cur];
    const st = turnState.current;
    const heard = st.programs > 0 || Object.keys(st.cc).length > 0 || st.notes.length > 0;
    const g = gradeExercise(ex, st);
    if (quiet && !g.ok) return;
    setResults({ rs: g.results, heard });
    const good = g.results.filter((r) => r.ok).length;
    if (g.ok) { passed(ex); return; }
    setSay(!heard ? tx("We haven't heard anything from your FM-1 yet. See the note under the results.")
      : tx("{0} of {1} checks passed. {2}", [good, g.results.length, g.results.find((r) => !r.ok).why]));
  }

  // watch: while an exercise is on, grade what the FM-1 sent twice a second, and finish it the moment it is right
  useEffect(() => {
    if (cur === null || !turn) return;
    const t = setInterval(() => { if (turnOn.current) check(true); }, 500);
    return () => clearInterval(t);
  }, [cur, turn]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!playable(demo) && !list.length) return null;
  const hear = !!(link && link.canHear);
  const isDone = (ex) => serverDone[ex.id] || saved[ex.id] || (local.self[ex.id] && "self");
  const nDone = list.filter((ex) => ex.checks && ex.checks.length && serverDone[ex.id]).length;
  const nCheck = list.filter((ex) => ex.checks && ex.checks.length).length;

  return (
    <section className="fm1p" aria-labelledby={`fm1p-${lessonId}`}>
      <H id={`fm1p-${lessonId}`}>{t("Try it on your FM-1")}</H>
      <p className="fm1p-status" role="status" aria-live="polite">{say || (link ? t("Connected to {name}.", { name: link.name }) : t("Not connected yet."))}</p>

      {!midiSupported() ? (
        <p className="fm1p-note">{rich("This browser can't talk to an FM-1. Open this page in Chrome or Edge on a computer. You need: {0}", [NEED])}</p>
      ) : !link ? (
        <div className="fm1p-connect">
          <p>{rich("You need: {0} Close the SHRUB editor and FM-1 Big Screen first: only one program at a time can use the FM-1.", [NEED])}</p>
          {choices ? (
            <div className="row" role="group" aria-label={t("Choose your FM-1")}>
              {choices.map((n) => <button key={n} type="button" className="fm1p-big" onClick={() => connect(n)}>{rich("Use {0}", [n])}</button>)}
            </div>
          ) : <button type="button" className="fm1p-big" onClick={() => connect()}>{t("Connect my FM-1")}</button>}
          <details className="fm1p-help">
            <summary>{t("No FM-1 found?")}</summary>
            <ul>
              <li>{t("Use a USB data cable (some cables only charge) and turn the FM-1 on.")}</li>
              <li>{t("Close every other program that uses it: the SHRUB editor, FM-1 Big Screen, your music program, M-VAVE's updater.")}</li>
              <li>{t("When the browser asks to use MIDI devices, choose Allow. Said no by mistake? Click the icon left of the web address and allow MIDI.")}</li>
              <li>{t("No SHRUB yet? Install it from shrub.audio (Chrome or Edge), then come back.")}</li>
              <li>{t("On a phone or an iPad, Web MIDI isn't there: use a computer.")}</li>
            </ul>
          </details>
        </div>
      ) : (
        <>
          <div className="row fm1p-row">
            <span className="fm1p-ok">✓ {link.name}</span>
            <button type="button" className="ghost" onClick={() => { stop(); disconnectFm1(); setLink(null); setScreenOn(false); setSay(t("Disconnected.")); }}>{t("Disconnect")}</button>
            <button type="button" className="ghost" aria-pressed={screenOn} onClick={() => setScreenOn(!screenOn)} disabled={!link.canHear}>
              {screenOn ? t("Hide the FM-1's screen") : t("Show the FM-1's screen here")}
            </button>
          </div>
          {screenOn && pin !== "off" && (
            <p className="fm1p-note">{t("Your FM-1's screen is pinned in the corner, so it stays in view while you scroll.")}{" "}
              <button type="button" className="ghost" onClick={() => setPin("off")}>{t("Show it here instead")}</button></p>
          )}
          {screenOn && (
            <figure className={`fm1p-screen${pin !== "off" ? ` fm1p-pinned fm1p-pin-${pin}` : ""}${paused ? " fm1p-paused" : ""}`}>
              <div className="fm1p-canvas-wrap">
                <canvas ref={canvas} width={SIZE} height={SIZE} role="img" aria-label={tx("Your FM-1's screen{0}", [sound ? tx(", playing {0}", [sound]) : ""])} />
                {paused && <p className="fm1p-paused-note" role="status">{t("Screen paused while we check your moves: SHRUB can't do both at once.")}</p>}
              </div>
              {pin === "off" ? (
                <figcaption>{rich("Your FM-1's screen, live{0}. SHRUB repaints it slowly, about every 5 seconds. <0/>", [sound ? `: ${sound}` : ""], [<button type="button" className="ghost" onClick={() => setPin("small")}>{t("Pin it in the corner")}</button>])}</figcaption>
              ) : (
                <figcaption className="fm1p-pinbar">
                  <button type="button" onClick={() => setPin(pin === "big" ? "small" : "big")} aria-label={pin === "big" ? t("Smaller") : t("Bigger")}>{pin === "big" ? "−" : "+"}</button>
                  <button type="button" onClick={() => setPin("off")} aria-label={t("Show it here instead")}>⤓</button>
                  <button type="button" onClick={() => setScreenOn(false)} aria-label={t("Hide the FM-1's screen")}>×</button>
                </figcaption>
              )}
            </figure>
          )}
        </>
      )}

      {playable(demo) && link && (
        <div className="fm1p-show">
          <H3>{t("Show me")}</H3>
          <p className="fm1p-note">{t("This changes the preset and page on your FM-1; it does not save anything.")}</p>
          <div className="row">
            <button type="button" className="fm1p-big" onClick={() => show()} disabled={busy}>{t("Show me")}</button>
            <button type="button" className="fm1p-big fm1p-stop" onClick={stop}>{tx("Stop")}</button>
          </div>
          {hand && (
            <div className="fm1p-hand" role="alert">
              <p>{hand.text}</p>
              <button type="button" className="fm1p-big" onClick={hand.go}>{t("I'm there")}</button>
            </div>
          )}
          <ol className="fm1p-lines">
            {demo.map((l, i) => (
              <li key={i} aria-current={lineAt === i ? "step" : undefined} className={lineAt === i ? "now" : ""}>
                <span>{l.text}{TELL_ONLY.has(l.act) ? tx(" (Show me only tells this one: it never saves or marks favorites.)") : ""}</span>
                {l.act && !TELL_ONLY.has(l.act) && <button type="button" className="ghost" disabled={busy} onClick={() => show(i)} aria-label={tx("Show me part {0}: {1}", [i + 1, l.text])}>{t("Show me this part")}</button>}
              </li>
            ))}
          </ol>
        </div>
      )}

      {lessonId === "filter" && link && hear && (
        <div className="fm1p-scope">
          {screenOn && <p className="fm1p-note">{t("While the FM-1's screen is shown here, SHRUB doesn't send its knobs. Hide the screen to see the curve move.")}</p>}
          <FilterScope live={live} />
        </div>
      )}
      {list.length > 0 && (
        <div className="fm1p-turn">
          <H3>{rich("Exercises ({0})", [list.length])}</H3>
          <p>{nCheck ? <>{t("Connect your FM-1 and press Start on an exercise, before or after you do it: what you did in the last 90 seconds counts, and we tell you the moment it's right.")} {t("To pass this lesson you need its quiz and the {n} exercises we can check.", { n: nCheck })}{learner && learner.me ? " " + t("{a} of {b} done", { a: nDone, b: nCheck }) + "." : ""}</> : t("These exercises are self-checks: your FM-1 doesn't send what they need, so you judge them yourself.")}</p>
          {nCheck > 0 && <p className="fm1p-note">{t("Checks need SHRUB's MIDI out on, once: press GLO three times (VOICING, MAIN OUT, then GLOBAL), turn SELECT to MIDI OUT, set CC ON and PROGRAM ON. Close FM-1 Big Screen and the SHRUB editor. While the screen is shown here SHRUB can't send, so starting an exercise hides it.")}</p>}
          <ol className="fm1p-exlist">
            {list.map((ex, i) => {
              const can = ex.checks && ex.checks.length;
              const done = isDone(ex);
              return (
                <li key={ex.id} className={`fm1p-ex${cur === i ? " now" : ""}${done ? " done" : ""}`}>
                  <div className="fm1p-ex-top">
                    <p className="fm1p-ex-head"><b>{i + 1}. {ex.title}</b>{ex.level ? <span className={`fm1p-lvl ${ex.level}`}> · {tx(ex.level)}</span> : null}
                      {done ? <span className="fm1p-done"> · ✓ {done === "self" ? tx("you checked it") : done === "local" ? tx("passed (join to count it)") : tx("passed")}</span> : null}</p>
                    {can && link && hear ? (
                      <span className="fm1p-ex-go">
                        <button type="button" className="fm1p-big" onClick={() => startTurn(i)} disabled={busy}>{cur === i ? t("Start again") : done ? t("Do it again") : t("Start")}</button>
                        {cur === i && <button type="button" className="fm1p-big ghost" onClick={() => check()} disabled={busy}>{t("Check now")}</button>}
                        {cur === i && checking && <button type="button" className="fm1p-big ghost" onClick={stopCheck}>{t("Stop checking")}</button>}
                      </span>
                    ) : null}
                  </div>
                  <p className="fm1p-task">{ex.task}</p>
                  {ex.listen && <p className="fm1p-listen"><b>{t("Listen:")}</b> {ex.listen}</p>}
                  {ex.hint && <details><summary>{tx("Hint")}</summary><p>{ex.hint}</p></details>}
                  {can ? (
                    !link ? <p className="fm1p-note">{t("Connect your FM-1 above to do this one.")}</p>
                      : !hear ? <p className="fm1p-note">{t("We can send to your FM-1 but can't hear it, so this can't be checked yet.")}</p>
                        : (
                          <>
                            <p className="fm1p-note">{rich("We check: {0}.{1} {2}", [ex.checks.map((c) => c.say).join("; "), ex.self ? tx(" You check: {0}", [ex.self]) : "", t("Did it already? Press Start: the last 90 seconds count.")])}</p>
                            {cur === i && results && (
                              <ul className="fm1p-results">
                                {results.rs.map((r, k) => <li key={k} className={r.ok ? "ok" : "no"}><span aria-hidden="true">{r.ok ? "✓ " : "✗ "}</span><span className="sr-only">{r.ok ? t("Done:") + " " : t("Not yet:") + " "}</span>{r.say}{r.ok ? "" : `. ${r.why}`}</li>)}
                              </ul>
                            )}
                            {cur === i && results && !results.heard && <p className="fm1p-note">{t("Nothing came from your FM-1. Is MIDI OUT set to CC ON and PROGRAM ON? Is FM-1 Big Screen closed? If the preset is already the right one, turn PRESETS one step away and back so the FM-1 says it.")}</p>}
                          </>
                        )
                  ) : (
                    <>
                      <p><b>{t("Self-check.")}</b> {ex.self || t("Check each part of the task yourself.")}</p>
                      <button type="button" className="ghost" aria-pressed={!!local.self[ex.id]} onClick={() => setSelfCheck(course, ex.id, !local.self[ex.id])}>{local.self[ex.id] ? "✓ " + t("I did it (press again to undo)") : t("I did it")}</button>
                    </>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
