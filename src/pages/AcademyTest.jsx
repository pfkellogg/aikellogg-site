// AcademyTest.jsx: #/academy/test (also #/test-your-knowledge): FM-1 Academy's free teaser, "Test your knowledge:
// FM-1 custom firmware": 15 questions in 15 minutes. Free, no sign-up to play. The questions come from the course
// server when the test starts, without answers; the server keeps the time and grades it (src/teaser.js in the
// Worker). Learners who joined (the course's email flow) are ranked on the leaderboard; a guest can join afterwards
// and save that score, for 30 minutes. Texts: src/course/teaser.json (tools/gen_teaser.mjs).
import StarryNight from "../course/StarryNight.jsx";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import TEASER from "../course/teaser.json";
import CATALOG from "../course/catalog.json";
import { coursePost, courseGet } from "../course/api.js";
import { salesOpen, OPENS_DATE } from "../course/sales.js";
import OpensBanner from "../course/OpensBanner.jsx";
import { JoinBox, useLearner } from "./ShrubCourse.jsx";

const PLAY_KEY = "aik-teaser-play";       // the test in progress (this tab), so a reload doesn't lose it
const LAST_KEY = "aik-teaser-last";       // the last result, until it is saved to the leaderboard or replaced
const GRACE = 10;
const NET = "We couldn't reach the test server. Please try again in a minute.";
const MIN = Math.round(TEASER.time_limit_s / 60);
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.round(s)) % 60).padStart(2, "0")}`;
const spoken = (s) => {
  const m = Math.floor(s / 60), r = Math.round(s) % 60;
  return [m ? `${m} minute${m === 1 ? "" : "s"}` : "", r || !m ? `${r} second${r === 1 ? "" : "s"}` : ""].filter(Boolean).join(" ");
};
const load = (store, k) => { try { return JSON.parse(store.getItem(k) || "null"); } catch { return null; } };
const save = (store, k, v) => { try { if (v) store.setItem(k, JSON.stringify(v)); else store.removeItem(k); } catch { /* private mode */ } };

function Leaderboard({ refreshKey, myName }) {
  const [lb, setLb] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    courseGet("/course/teaser/leaderboard").then((r) => { if (r.ok) { setLb(r); setErr(""); } else setErr(r.error || NET); }).catch(() => setErr(NET));
  }, [refreshKey]);
  return (
    <section aria-labelledby="tt-lb-h">
      <h2 id="tt-lb-h">Leaderboard</h2>
      <p className="status">Each player's best try: the highest score first, then the fastest time. Names only, never emails.</p>
      {err && <p className="sc-error" role="alert">{err}</p>}
      {lb && (lb.leaders.length === 0
        ? <p>No one is on the leaderboard yet. Be the first!</p>
        : <table className="sc-lb">
            <caption>Top {lb.leaders.length} of {lb.players} test{lb.players === 1 ? "" : "s"} taken</caption>
            <thead><tr><th scope="col">Place</th><th scope="col">Name</th><th scope="col">Score</th><th scope="col">Time</th></tr></thead>
            <tbody>
              {lb.leaders.map((r, i) => (
                <tr key={i} className={myName && r.name === myName ? "me" : ""}>
                  <td>{i + 1}</td><td>{r.name}</td><td>{r.score}%</td>
                  <td><span aria-hidden="true">{mmss(r.secs)}</span><span className="sr-only">{spoken(r.secs)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>)}
      {!lb && !err && <p className="status">Loading the leaderboard…</p>}
    </section>
  );
}

function TestPage() {
  const learner = useLearner();
  const [play, setPlay] = useState(() => {
    const p = load(sessionStorage, PLAY_KEY);
    return p && Date.now() < p.deadline + 60 * 60 * 1000 ? p : null;   // (an old one: hand it in, it scores as late)
  });
  const [result, setResult] = useState(() => (load(sessionStorage, PLAY_KEY) ? null : load(localStorage, LAST_KEY)));
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [claim, setClaim] = useState(null);
  const [lbKey, setLbKey] = useState(0);
  const [say, setSay] = useState("");                 // the polite live region: time warnings
  const headRef = useRef(null);
  const qRef = useRef(null);
  const resRef = useRef(null);
  const handing = useRef(false);

  useEffect(() => {
    document.title = `${TEASER.title} · ${CATALOG.academy}`;
    return () => { document.title = "AIKellogg"; };
  }, []);
  useEffect(() => { save(sessionStorage, PLAY_KEY, play); }, [play]);
  useEffect(() => {
    if (!play) return undefined;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [play]);

  const left = play ? Math.ceil((play.deadline - now) / 1000) : 0;
  useEffect(() => {
    if (!play) return;
    if (left === 300) setSay("5 minutes left.");
    else if (left === 60) setSay("1 minute left.");
    else if (left <= 0 && !handing.current) { setSay("Time is up: your answers are being handed in."); handIn(); }
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  async function start() {
    setBusy("start"); setErr(""); setClaim(null);
    try {
      const r = await coursePost("/course/teaser/start", learner.token ? { token: learner.token } : {});
      if (!r.ok) { setErr(r.error || NET); return; }
      const p = { play: r.play, questions: r.questions, answers: r.questions.map(() => null), at: 0,
        deadline: Date.now() + r.time_limit_s * 1000, limit: r.time_limit_s, ranked: r.ranked, ranked_left: r.ranked_left, name: r.name, note: r.note || "" };
      handing.current = false;
      setResult(null); save(localStorage, LAST_KEY, null);
      setNow(Date.now());
      setPlay(p);
      setTimeout(() => qRef.current && qRef.current.focus(), 50);
    } catch { setErr(NET); } finally { setBusy(""); }
  }
  function choose(i) { setPlay({ ...play, answers: play.answers.map((a, k) => (k === play.at ? i : a)) }); }
  function go(k) {
    setPlay({ ...play, at: k });
    setTimeout(() => qRef.current && qRef.current.focus(), 30);
  }
  async function handIn() {
    if (!play || handing.current) return;
    handing.current = true;
    setBusy("submit"); setErr("");
    try {
      const r = await coursePost("/course/teaser/submit", { play: play.play, answers: play.answers });
      if (!r.ok) {
        setErr(r.error || NET);
        handing.current = false;
        if (r.status === 404 || r.status === 409) setPlay(null);
        return;
      }
      const res = { ...r, play: play.play, at: Date.now() };
      setResult(res); save(localStorage, LAST_KEY, res);
      setPlay(null);
      setLbKey((n) => n + 1);
      setTimeout(() => resRef.current && resRef.current.focus(), 50);
    } catch { setErr(NET); handing.current = false; } finally { setBusy(""); }
  }
  async function claimIt(token) {
    setClaim("sending");
    try {
      const r = await coursePost("/course/teaser/claim", { play: result.play, token });
      if (r.ok) {
        const res = { ...result, ranked: true, claim_until: 0 };
        setResult(res); save(localStorage, LAST_KEY, res);
        setClaim({ ok: `Saved: you're on the leaderboard as ${r.name}.` });
        setLbKey((n) => n + 1);
      } else setClaim({ error: r.error || NET });
    } catch { setClaim({ error: NET }); }
  }
  // A guest who joins right after the test: save that score.
  useEffect(() => {
    if (learner.token && result && result.claim_until && !result.ranked && claim === null && Date.now() / 1000 < result.claim_until) claimIt(learner.token);
  }, [learner.token]); // eslint-disable-line react-hooks/exhaustive-deps

  const name = learner.me ? learner.me.name : "";

  // ---- the test
  if (play) {
    const q = play.questions[play.at];
    const n = play.questions.length;
    const answered = play.answers.filter((a) => a !== null).length;
    const last = play.at === n - 1;
    return (
      <div className="detail tt">
        <p className="kicker">{CATALOG.academy} · free test</p>
        <h1 ref={headRef}>{TEASER.title}</h1>
        <p className={`sc-timer ${left <= 60 ? "low" : ""}`} role="timer" aria-label={`Time left: ${spoken(Math.max(0, left))}`}>
          Time left: <b aria-hidden="true">{mmss(left)}</b>
        </p>
        <p className="sr-only" aria-live="polite">{say}</p>
        <p className="status">{play.ranked ? `Ranked try${name ? ` for ${name}` : ""}` : "Playing as a guest"} · {answered} of {n} answered{play.note ? ` · ${play.note}` : ""}</p>
        <fieldset className="sc-q tt-q" key={play.at}>
          <legend tabIndex={-1} ref={qRef}>Question {play.at + 1} of {n}: {q.q}</legend>
          {q.a.map((a, i) => (
            <label key={i} className="sc-a">
              <input type="radio" name={`tt-q${play.at}`} checked={play.answers[play.at] === i} onChange={() => choose(i)} />
              <span>{a}</span>
            </label>
          ))}
        </fieldset>
        <div className="row tt-nav">
          <button type="button" className="ghost" onClick={() => go(play.at - 1)} disabled={play.at === 0}>← Previous</button>
          {!last && <button type="button" onClick={() => go(play.at + 1)}>Next question →</button>}
          {last && <button type="button" onClick={handIn} disabled={busy === "submit"}>{busy === "submit" ? "Handing in…" : "Hand in my answers"}</button>}
        </div>
        <nav aria-label="Go to a question" className="tt-dots">
          {play.questions.map((_, k) => (
            <button key={k} type="button" className={`tt-dot ${k === play.at ? "on" : ""} ${play.answers[k] !== null ? "done" : ""}`}
              aria-current={k === play.at ? "step" : undefined} onClick={() => go(k)}
              aria-label={`Question ${k + 1}${play.answers[k] !== null ? ", answered" : ", not answered"}`}>{k + 1}</button>
          ))}
        </nav>
        {!last && <p><button type="button" className="ghost" onClick={handIn} disabled={busy === "submit"}>{busy === "submit" ? "Handing in…" : `Hand in now (${answered} of ${n} answered)`}</button></p>}
        {err && <p className="sc-error" role="alert">{err}</p>}
      </div>
    );
  }

  // ---- the intro, and the result of the last try
  const canClaim = result && !result.ranked && result.claim_until && Date.now() / 1000 < result.claim_until;
  return (
    <div className="detail tt">
      <p className="kicker">{CATALOG.academy} · free test</p>
      <h1>{TEASER.title}</h1>
      <OpensBanner noLink />

      {result && (
        <section aria-labelledby="tt-res-h" className="tt-result">
          <div className={`sc-result ${result.passed ? "pass" : "fail"}`} tabIndex={-1} ref={resRef}>
            <h2 id="tt-res-h" className="sc-result-big">You scored {result.score}%: {result.correct} of {result.total} right</h2>
            <p>Time: {spoken(result.secs)}.{" "}
              {result.late ? "That was past the time limit, so it isn't ranked." : result.passed ? `That's a pass (${result.pass}% or more): you really know your FM-1 firmware.` : `${result.pass}% is a pass. Read the answers below and try again.`}</p>
            <p>{result.ranked ? "This score counts on the leaderboard." : result.late ? "" : canClaim ? "This score isn't on the leaderboard yet." : "This try isn't on the leaderboard."}</p>
          </div>

          {canClaim && !learner.token && (
            <section className="contest" aria-label="Save this score">
              <JoinBox learner={learner} compact button="Join and save my score" heading="Join to save this score to the leaderboard"
                lead={`Free. Your name goes on the leaderboard, your email stays private. You have until ${new Date(result.claim_until * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} to save this score.`} />
            </section>
          )}
          {canClaim && learner.token && claim === null && (
            <p><button type="button" onClick={() => claimIt(learner.token)}>Save this score to the leaderboard{name ? ` as ${name}` : ""}</button></p>
          )}
          {claim === "sending" && <p className="status" role="status">Saving your score…</p>}
          {claim && claim.ok && <p className="sc-badge pass" role="status">{claim.ok}</p>}
          {claim && claim.error && <p className="sc-error" role="alert">{claim.error}</p>}

          <h2>The answers</h2>
          <ol className="tt-review">
            {result.results.map((r, i) => (
              <li key={i}>
                <fieldset className={`sc-q ${r.correct ? "right" : "wrong"}`}>
                  <legend>{r.q}</legend>
                  <p><b>{r.correct ? "✓ Right." : r.chosen === null ? "✗ Not answered." : "✗ Not quite."}</b>{" "}
                    {!r.correct && r.chosen !== null && <>You chose: {r.chosen_text}. </>}
                    The answer: <b>{r.right_text}</b></p>
                  <p className="sc-why"><b>Why:</b> {r.why}</p>
                  {r.src && <p className="status">From: {r.src}</p>}
                </fieldset>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="tt-start-h">
        <h2 id="tt-start-h">{result ? "Take it again" : "How it works"}</h2>
        {!result && <p className="lead">{TEASER.intro}</p>}
        <ul>
          <li>{TEASER.questions} questions, {MIN} minutes. The clock starts when you press Start and keeps running on our server, even if you close the page.</li>
          <li>Questions come in a new order every time. You can go back and change an answer until you hand in.</li>
          <li>When you hand in, you see every right answer and why.</li>
          <li>Free, and no sign-up to play. To be on the leaderboard, join with your name and email (your email is never shown). Up to 3 ranked tries a day.</li>
        </ul>
        {learner.token
          ? <p className="status">{name ? `You're joined as ${name}: ` : "You're joined: "}your tries are ranked.</p>
          : <p className="status">You're playing as a guest. You can join after the test to save your score.</p>}
        <p><button type="button" className="btn tt-start" onClick={start} disabled={busy === "start"}>{busy === "start" ? "Starting…" : result ? "Start a new test" : "Start the test"}</button></p>
        {err && <p className="sc-error" role="alert">{err}</p>}
      </section>

      <Leaderboard refreshKey={lbKey} myName={name} />

      <section className="fm1-offer" aria-labelledby="tt-more">
        <h2 id="tt-more">{CATALOG.academy}</h2>
        <p>{salesOpen()
          ? "This test is a taste of the Writing custom FM-1 firmware track. The whole course costs US $15."
          : `This test is a teaser, meant to gauge what you really know. ${CATALOG.academy} opens ${OPENS_DATE}, and the whole course will cost US $15.`}</p>
        <p><Link className="btn ghost" to="/academy">See {CATALOG.academy}</Link></p>
        <Share />
      </section>
    </div>
  );
}

const SHARE_URL = "https://aikellogg.com/test/";
function Share() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="row tt-share" aria-label="Share this test">
      <a className="btn" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_URL)}`} target="_blank" rel="noopener noreferrer">Share on Facebook</a>
      <button type="button" className="btn ghost" onClick={() => { navigator.clipboard?.writeText("https://fm1academy.com/test").then(() => setCopied(true)); }}>
        {copied ? "Link copied: fm1academy.com/test" : "Copy the link"}
      </button>
    </div>
  );
}

export default function AcademyTest() {
  useEffect(() => { document.body.classList.add("starry"); return () => document.body.classList.remove("starry"); }, []);
  return (<><StarryNight /><TestPage /></>);
}
