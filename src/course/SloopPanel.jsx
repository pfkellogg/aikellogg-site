// SloopPanel.jsx: the SLOOP course's exercises under a lesson. Each one is watched live on the learner's own FM-1
// (sloopLink.js reads what SLOOP reports: tracks, sounds, steps, effects, sections and the four slots) and graded with the
// shared checks.js; when every check passes, the course Worker grades it again (/course/exercise) and saves it.
// Self-check exercises get an "I did it" tick (this device). The last 90 seconds count when Start is pressed.
import { useEffect, useMemo, useRef, useState } from "react";
import { coursePost } from "./api.js";
import { gradeExercise as grade, newTurnState, noteTurn } from "./checks.js";
const gradeExercise = (ex, st) => grade(ex, st, {});
import * as SLOOP_LINK from "./sloopLink.js";
import { setSelfCheck, useLocalProgress } from "./localProgress.js";
import { rich, tx } from "./i18n.js";

const RECENT_MS = 90000;      // what came in this long ago still counts when Start is pressed
const CHECK_MS = 180000;      // a check watches for at most 3 minutes

// The S1Vave course uses it too, with its own link (s1vaveLink.js: the same four functions).
export default function SloopPanel({ lessonId, exercises = [], learner = null, linkOk = false, course: COURSE = "sloop", link = SLOOP_LINK }) {
  const { listen, listenNotes, sayAll, valueOf } = link;
  const local = useLocalProgress(COURSE);
  const list = exercises || [];
  // every value this lesson's checks read
  const names = useMemo(() => [...new Set(list.flatMap((ex) => (ex.checks || []).flatMap((c) => c.names || [c.name]).filter(Boolean)))], [list]);
  const [say, setSay] = useState("");
  const [cur, setCur] = useState(null);
  const [results, setResults] = useState(null);
  const [checking, setChecking] = useState(false);
  const [saved, setSaved] = useState({});            // exercise id -> "saved" | "local"
  const [, setTick] = useState(0);                   // re-draw the knob values
  const turnState = useRef(newTurnState());
  const turnOn = useRef(false);
  const recent = useRef([]);                         // [{at, m}]: the last 90 s of knob moves and notes
  const recentFrom = useRef(0);                      // an exercise passed: what came before it doesn't count again
  const timer = useRef(null);
  const sending = useRef(false);

  useEffect(() => {
    const hear = (m) => {
    if (!m || (m.kind === "param" && !names.includes(m.name))) return;
    const now = Date.now(), R = recent.current;
    R.push({ at: now, m });
    while (R.length && (R[0].at < now - RECENT_MS || R.length > 6000)) R.shift();
    if (turnOn.current) noteTurn(turnState.current, m);
    };
    const a = listen(hear), b = listenNotes(hear);
    return () => { a(); b(); };
  }, [names, link]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const id = setInterval(() => setTick((n) => n + 1), 400); return () => clearInterval(id); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { turnOn.current = false; setCur(null); setResults(null); setSay(""); setChecking(false); }, [lessonId]);

  function startTurn(i) {
    const ex = list[i];
    const st = newTurnState(), from = Math.max(Date.now() - RECENT_MS, recentFrom.current);
    for (const e of recent.current) if (e.at >= from) noteTurn(st, e.m);
    turnState.current = st;
    turnOn.current = true;
    sayAll(names);                                  // the FM-1 as it is now: what it already shows counts
    setCur(i); setResults(null);
    const g = gradeExercise(ex, st);
    if (g.ok) { setResults({ rs: g.results, heard: true }); passed(ex, true); return; }
    setChecking(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!turnOn.current) return;
      turnOn.current = false; setChecking(false);
      setSay(tx("Time's up for this check. Press Start again when you're ready."));
    }, CHECK_MS);
    setSay(tx("Exercise {0}: go! We're watching your FM-1. What you did in the last 90 seconds counts too.", [i + 1]));
  }

  function stopCheck() { turnOn.current = false; clearTimeout(timer.current); setChecking(false); setSay(tx("Stopped checking.")); }

  async function passed(ex, already = false) {
    if (sending.current) return;
    sending.current = true;
    turnOn.current = false; clearTimeout(timer.current); setChecking(false);
    recentFrom.current = Date.now();                // one move counts for one exercise
    const pre = already ? tx("Already done: we checked what you just did. ") : "";
    if (!learner || !learner.token) {
      setSaved((o) => ({ ...o, [ex.id]: "local" }));
      setSay(pre + tx("All checks passed. Well done! Join the course (top of the page) and your exercises count toward the lesson."));
    } else {
      const r = await coursePost("/course/exercise", { token: learner.token, lang: "en", exercise: ex.id, state: turnState.current }).catch(() => ({ ok: false }));
      if (r.ok && r.passed) {
        setSaved((o) => ({ ...o, [ex.id]: "saved" }));
        setSay(pre + tx("All checks passed, and saved. ") + (r.left ? tx("Exercises left in this lesson: {0}.", [r.left]) : tx("Every exercise in this lesson is done!")));
        learner.refresh();
      } else {
        setSay(tx(r.error) || tx("All checks passed here, but the course server didn't confirm it. Press Check now again in a moment."));
        turnOn.current = true; setChecking(true);
      }
    }
    sending.current = false;
  }

  function check(quiet = false) {
    if (cur === null) return;
    const ex = list[cur], st = turnState.current;
    const heard = st.notes.length > 0 || Object.keys(st.params || {}).length > 0;
    const g = gradeExercise(ex, st);
    if (quiet && !g.ok) { setResults({ rs: g.results, heard }); return; }
    setResults({ rs: g.results, heard });
    if (g.ok) { passed(ex); return; }
    const good = g.results.filter((r) => r.ok).length;
    setSay(!heard ? tx("Nothing has come from your FM-1 yet. Is it connected (top of the page)?") : tx("{0} of {1} checks passed. {2}", [good, g.results.length, g.results.find((r) => !r.ok).why]));
  }

  // while an exercise is on, grade twice a second (live ticks), and finish it the moment it is right
  useEffect(() => {
    if (cur === null || !checking) return undefined;
    const id = setInterval(() => { if (turnOn.current) check(true); }, 500);
    return () => clearInterval(id);
  }, [cur, checking]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!list.length) return null;
  const serverDone = (learner && learner.me && learner.me.exercises) || {};
  const isDone = (ex) => serverDone[ex.id] || saved[ex.id] || (local.self[ex.id] && "self");
  const nCheck = list.filter((ex) => ex.checks && ex.checks.length).length;
  const nDone = list.filter((ex) => ex.checks && ex.checks.length && serverDone[ex.id]).length;
  const valueText = (name) => { const v = valueOf(name); return v ? (v.text || `${Math.round((v.v / 16383) * 100)}%`) : null; };

  return (
    <section className="fm1p" aria-labelledby={`srp-${lessonId}`}>
      <h2 id={`srp-${lessonId}`}>{rich("Exercises ({0})", [list.length])}</h2>
      <p className="fm1p-status" role="status" aria-live="polite">{say || (linkOk ? tx("Your FM-1 is connected. Press Start on an exercise.") : tx("Connect your FM-1 (top of the page) to do the exercises."))}</p>
      <p>{nCheck ? <>{rich("Press Start on an exercise, before or after you do it on your FM-1: what you did in the last 90 seconds counts, and we tell you the moment it's right. To pass this lesson you need its quiz and the {0} exercises we can check.{1}", [nCheck, learner && learner.me ? tx(" {0} of {1} done.", [nDone, nCheck]) : ""])}</> : tx("These exercises are self-checks: you judge them yourself.")}</p>
      <p className="fm1p-note">{tx("The page reads your FM-1 and ticks each line when it's right. It never changes your music. Stopped or playing, both work.")}</p>
      <ol className="fm1p-exlist">
        {list.map((ex, i) => {
          const can = ex.checks && ex.checks.length;
          const done = isDone(ex);
          const live = cur === i && results;
          return (
            <li key={ex.id} className={`fm1p-ex${cur === i ? " now" : ""}${done ? " done" : ""}`}>
              <div className="fm1p-ex-top">
                <p className="fm1p-ex-head"><b>{i + 1}. {ex.title}</b>{ex.level ? <span className={`fm1p-lvl ${ex.level}`}> · {tx(ex.level)}</span> : null}
                  {done ? <span className="fm1p-done"> · ✓ {done === "self" ? tx("you checked it") : done === "local" ? tx("passed (join to count it)") : tx("passed")}</span> : null}</p>
                {can && linkOk ? (
                  <span className="fm1p-ex-go">
                    <button type="button" className="fm1p-big" onClick={() => startTurn(i)}>{cur === i ? tx("Start again") : done ? tx("Do it again") : tx("Start")}</button>
                    {cur === i && <button type="button" className="fm1p-big ghost" onClick={() => check()}>{tx("Check now")}</button>}
                    {cur === i && checking && <button type="button" className="fm1p-big ghost" onClick={stopCheck}>{tx("Stop")}</button>}
                  </span>
                ) : null}
              </div>
              <p className="fm1p-task">{ex.task}</p>
              {ex.listen && <p className="fm1p-listen"><b>{tx("Listen:")}</b> {ex.listen}</p>}
              {ex.hint && <details><summary>{tx("Hint")}</summary><p>{ex.hint}</p></details>}
              {can ? (
                <>
                  <p className="fm1p-note"><b>{tx("We check:")}</b></p>
                  <ul className="fm1p-results">
                    {ex.checks.map((c, k) => {
                      const shown = live ? live.rs[k] : null;
                      const val = c.name ? valueText(c.name) : null;
                      return (
                        <li key={k} className={shown ? (shown.ok ? "ok" : "no") : ""}>
                          <span aria-hidden="true">{shown ? (shown.ok ? "✓ " : "✗ ") : "○ "}</span>
                          <span className="sr-only">{shown ? (shown.ok ? tx("Done: ") : tx("Not yet: ")) : ""}</span>
                          {c.say}
                          {c.name && val !== null && !(shown && !shown.ok) ? <span className="srp-val"> · {c.name}: <b>{val}</b></span> : null}
                          {shown && !shown.ok ? `. ${shown.why}` : ""}
                        </li>
                      );
                    })}
                  </ul>
                  {ex.self && <p className="fm1p-note">{rich("You check: {0}", [ex.self])}</p>}
                  {!linkOk ? <p className="fm1p-note">{tx("Connect your FM-1 above to do this one.")}</p>
                    : <p className="fm1p-note">{tx("Did it already? Press Start: the last 90 seconds count.")}</p>}
                  {live && !results.heard && <p className="fm1p-note">{COURSE === "sloop" ? tx("Nothing came from your FM-1 yet. Is the cable in, and SLOOP on it?") : COURSE === "infekt" ? tx("Nothing came from your FM-1 yet. Is the cable in, and InfeKt on it?") : tx("Nothing came from your FM-1 yet. Is the cable in, and S1Vave on it?")}</p>}
                </>
              ) : (
                <>
                  <p><b>{tx("Self-check.")}</b> {ex.self || tx("Check each part of the task yourself.")}</p>
                  <button type="button" className="ghost" aria-pressed={!!local.self[ex.id]} onClick={() => setSelfCheck(COURSE, ex.id, !local.self[ex.id])}>{local.self[ex.id] ? tx("✓ I did it (press again to undo)") : tx("I did it")}</button>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
