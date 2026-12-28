// ShrubCourse.jsx: FM-1 Academy · SHRUB track (#/shrub-course), a certification course on the site itself (no WordPress).
// The SHRUB track is FREE (the user's final call, 2026-12-23: this one free for impact, every other track paid): every
// lesson open to everyone who enrols, and the PDF book in 10 languages for everyone who joins (from the course server).
//   #/shrub-course               overview: the rules, syllabus by category, your transcript, final exam, certificate, leaderboard
//   #/shrub-course/<lesson id>   one lesson: goal, video, why it works, steps, tips, then its quiz
//   #/shrub-course/final         the timed final exam
//   #/shrub-course/certificate   your printable certificate (Certificate ID & QR Verifier style) and share buttons
// Anyone can read the lessons; quizzes need joining (name + email). Every quiz comes from the site's Worker
// (dl.aikellogg.com/course/...) shuffled, and is graded there: this page never has the right answers. Lesson text:
// src/course/shrub.json, made by tools/gen_course.mjs from the full course.json. Every count comes from that file.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import COURSE from "../course/shrub.json";
import { LANG, LANGS, setLang, t } from "../course/i18n.js";
import { Fm1Gate, useFm1 } from "../course/Fm1Gate.jsx";
import VIDEOS from "../course/shrubVideos.js";
import { courseGet, coursePost, COURSE_API } from "../course/api.js";
import Video from "../components/Video.jsx";
import Transcript from "../course/Transcript.jsx";
import CertificateCard from "../course/CertificateCard.jsx";
import Fm1Panel from "../course/Fm1Panel.jsx";
import { SHOW_ME, EXERCISES } from "../course/showme.js";
import { markComplete, clearLocal, useLocalProgress } from "../course/localProgress.js";
import { salesOpen, priceText, OPENS_DATE } from "../course/sales.js";
import TEASER from "../course/teaser.json";
import { CourseMap, LessonSteps } from "../course/CourseMap.jsx";
import ShrubHero from "../course/ShrubHero.jsx";
import ShrubStory from "../course/ShrubStory.jsx";
import "../course/shrub-theme.css";

const TOKEN_KEY = "aik-course-shrub-token";
const short = (t) => t.replace(/^\d+\.\s*/, "");
const N = COURSE.lessons.length;
const Q = COURSE.questions;
const FX = COURSE.final_exam;
const PAGE_URL = "https://aikellogg.com/shrub-course/";       // the static landing page (link previews read its tags)
const LABEL = `${COURSE.academy} · ${COURSE.track}`;
const PRICE = COURSE.price_usd;
const FREE = COURSE.lessons.filter((l) => l.free);
// The Christmas gift (catalog "gift": true): until sales open (January 1), everyone who joins gets the whole track, free,
// for good (the Worker keeps it for them); from then on it is US $25 with the Filter lesson free.
export const GIFT = !!(PRICE && COURSE.gift && !salesOpen());
export const PROMO = "The first SHRUB course that checks your playing live on your FM-1, and the most complete.";
export const HEADLINE = `${PROMO} ${N} lessons, ${COURSE.exercises_total} FM-1 exercises (${COURSE.exercises_checked} checked live), ${Q} quiz questions, a final exam and a verifiable certificate.`;
export const GIFT_LINE = `🎁 A Christmas gift, free until New Year's Day: join before ${OPENS_DATE} and the whole course is yours, free, for good. From ${OPENS_DATE} it's US $${PRICE}.`;
// the same lines in the learner's language (src/course/i18n.js), made at render time (the language loads first)
const headlineT = () => t("The first SHRUB course that checks your playing live on your FM-1, and the most complete.") + " " +
  t("{n} lessons, {e} FM-1 exercises ({c} checked live), {q} quiz questions, a final exam and a verifiable certificate.", { n: N, e: COURSE.exercises_total, c: COURSE.exercises_checked, q: Q });
const giftT = () => "🎁 " + t("A Christmas gift, free until New Year's Day: join before {d} and the whole course is yours, free, for good. From {d} it's US ${p}.", { d: new Date("2027-01-01T12:00:00").toLocaleDateString(LANG, { year: "numeric", month: "long", day: "numeric" }), p: PRICE });
const WORD = ["no", "one", "two", "three", "four", "five", "six"];
const andList = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
export const FREE_N = `${WORD[FREE.length] || FREE.length} lesson${FREE.length === 1 ? "" : "s"}`;   // "two lessons"
const FREE_IS = FREE.length === 1 ? "is" : "are";
export const PRICE_LINE = GIFT ? GIFT_LINE : PRICE ? `${priceText(PRICE)} for the whole track. ${andList(FREE.map((l) => `"${short(l.title)}"`))} ${FREE_IS} free to try.` : "Free.";
const videoOf = (l) => VIDEOS[l.id] || l.video || "";
const NET = "We couldn't reach the course server. Your progress is safe; please try again in a minute.";

function useNow(on = true) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    if (!on) return undefined;
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, [on]);
  return now;
}
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

// The learner: their secret token (in this browser only) and what the server knows about them.
export function useLearner() {
  const [token, setTokenState] = useState(() => { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } });
  const [me, setMe] = useState(null);
  const [problem, setProblem] = useState("");
  const setToken = (t) => {
    try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ }
    setTokenState(t);
    if (!t) setMe(null);
  };
  const refresh = async (t = token) => {
    if (!t) { setMe(null); return null; }
    try {
      const r = await coursePost("/course/me", { token: t });
      if (r.status === 401) { setToken(""); setProblem(r.error || ""); return null; }
      if (r.ok) { setMe(r); setProblem(""); return r; }
      setProblem(r.error || NET);
    } catch {
      setProblem(NET);
    }
    return null;
  };
  useEffect(() => { refresh(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  return { token, me, setToken, refresh, problem };
}
const bestScores = (me) => Object.fromEntries(Object.entries(me ? me.scores : {}).map(([k, v]) => [k, v.best]));

// The page in another of the app's 8 languages (src/course/i18n.js: reloads the page in it)
function LangPicker() {
  return (
    <p className="sc-lang no-print">
      <label>🌐 <span className="sr-only">Language</span>
        <select value={LANG} onChange={(e) => setLang(e.target.value)} aria-label="Language">
          {LANGS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
      </label>
    </p>
  );
}

function CreditLine() {
  if (LANG !== "en") return <p className="sc-credit">{COURSE.credit}</p>;
  return (
    <p className="sc-credit">
      {COURSE.credit.replace(/Get SHRUB and its official guide at shrub\.audio\.?$/, "")}
      Get SHRUB and its official guide at <a href="https://shrub.audio">shrub.audio</a>.
    </p>
  );
}

function Rules({ cooldownMin = 10 }) {
  return (
    <section className="sc-rules" aria-labelledby="sc-rules-h">
      <h2 id="sc-rules-h">{t("This is a real challenge")}</h2>
      <ul>
        <li>{t("Every lesson ends with a graded quiz and FM-1 exercises checked live. You pass the quiz with {n}% or more.", { n: COURSE.pass_mark })}</li>
        <li>{t("The questions and their answers come in a new order every time, so you can't learn them by position.")}</li>
        <li>{t("Fail a quiz and you wait {m} minutes before trying that lesson again. We tell you which questions were wrong, not the right answers. The explanations open once you pass.", { m: cooldownMin })}</li>
        <li>{t("Pass all {n} lessons to unlock the final exam: {x} questions drawn at random from all {q}, {m} minutes, pass with {p}%, at most {a} tries in 24 hours.", { n: N, x: FX.questions, q: Q, m: FX.minutes, p: FX.pass_mark, a: FX.attempts_per_day })}</li>
        <li>{t("Pass the final exam to earn your certificate of completion, with a QR code anyone can scan to verify it.")} <b>{COURSE.certificate_title}</b></li>
        {PRICE && !GIFT ? <li>The track costs <b>{priceText(PRICE)}</b>, once. {andList(FREE.map((l) => short(l.title)))} {FREE_IS} free: try {FREE.length === 1 ? "it" : "them"} with your FM-1, and enrol (free) for the quiz.</li> : null}
      </ul>
    </section>
  );
}

// Join by email (or come back with a course key).
export function JoinBox({ learner, compact, heading, lead, button }) {
  const [f, setF] = useState({ name: "", email: "", consent: false, website: "" });
  const [state, setState] = useState(null);
  const [key, setKey] = useState("");
  const [keyState, setKeyState] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function join(e) {
    e.preventDefault();
    if (!f.consent) { setState("Please tick the box to say you've read how we keep your details."); return; }
    setState("sending");
    try {
      const r = await coursePost("/course/join", { course: COURSE.id, ...f });
      if (r.ok && r.token) { learner.setToken(r.token); setState(null); } else setState(r.error || "That didn't go through. Please try again.");
    } catch {
      setState(NET);
    }
  }
  async function useKey(e) {
    e.preventDefault();
    const t = key.trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(t)) { setKeyState("A course key is 64 letters and numbers (0-9 and a-f)."); return; }
    setKeyState("sending");
    const r = await coursePost("/course/me", { token: t }).catch(() => ({ ok: false }));
    if (r.ok) { learner.setToken(t); setKeyState(null); } else setKeyState(r.error || "We don't know that course key.");
  }

  return (
    <div className="sc-join">
      <h2 id="join">{heading || (GIFT ? "🎁 Join free: the whole course is yours" : compact ? "Join to take the quiz" : `Enroll: free to join, ${FREE_N} free`)}</h2>
      {lead ? <p>{lead}</p> : GIFT ? <p>A Christmas gift, free until New Year's Day: join before {OPENS_DATE} and all {N} lessons, the FM-1 exercises, the quizzes, the final exam,
        your certificate and the PDF book in 10 languages are yours, free, for good. Just your name and email.</p> : <p>
        {FREE_N[0].toUpperCase() + FREE_N.slice(1)} {FREE_IS} free for everyone. Enroll to take the graded quizzes and the final exam, keep your
        transcript, appear on the leaderboard and earn your certificate.
      </p>}
      <form className="fyf-form" onSubmit={join}>
        <label>Your name or a nickname (shown on the leaderboard)
          <input value={f.name} onChange={set("name")} maxLength={30} minLength={2} required autoComplete="nickname" />
        </label>
        <label>Your email (private: never shown to anyone)
          <input type="email" value={f.email} onChange={set("email")} maxLength={200} required autoComplete="email" />
        </label>
        <input className="fyf-hp" name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} aria-hidden="true" />
        <div className="sc-privacy" id={compact ? "sc-privacy-c" : "sc-privacy"}>
          <b>How we keep your details.</b> We store your name, your email, your quiz scores and, when you earn one, your
          certificate. Your name and scores appear on the leaderboard (and your scores on your certificate's verify
          page); your email is never shown, never shared and never sold, and we don't add you to any mailing list. If
          you buy the track on Ko-fi, we keep its amount, Ko-fi's order number and a scrambled (hashed) form of the
          email you paid with, never the email itself, so we can unlock it for you. You can delete everything at any
          time with the "Delete my data" button on the course page (a purchase stays on record, so it comes back if you
          enrol again with the email you paid with).
        </div>
        <label className="lend-check">
          <input type="checkbox" checked={f.consent} onChange={set("consent")} required aria-describedby={compact ? "sc-privacy-c" : "sc-privacy"} />
          <span>I have read how my details are kept, and I agree.</span>
        </label>
        <div className="row">
          <button type="submit" disabled={state === "sending"}>{state === "sending" ? (button ? "Saving…" : "Enrolling…") : (button || "Enroll in the course")}</button>
        </div>
        {state && state !== "sending" && <p className="sc-error" role="alert">{state}</p>}
      </form>
      {!compact && (
        <details className="sc-key-in">
          <summary>Already enrolled on another device? Use your course key</summary>
          <form className="fyf-form" onSubmit={useKey}>
            <label>Your course key
              <input value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" spellCheck={false} />
            </label>
            <div className="row"><button type="submit" disabled={keyState === "sending"}>Continue my course</button></div>
            {keyState && keyState !== "sending" && <p className="sc-error" role="alert">{keyState}</p>}
          </form>
        </details>
      )}
    </div>
  );
}

// "You're in", the course key, and Delete my data.
// Mark Complete (LearnDash style), kept in local storage: the button opens once the course server says the lesson's
// quiz and FM-1-checked exercises are passed and every self-check exercise is ticked ("I did it").
function MarkComplete({ lesson, body, learner }) {
  const local = useLocalProgress(COURSE.id);
  const s = learner.me && learner.me.scores[lesson.id];
  const doneAt = local.done[lesson.id];
  const selfs = ((body && body.exercises) || []).filter((e) => !(e.checks && e.checks.length));
  const selfLeft = selfs.filter((e) => !local.self[e.id]).length;
  const quizOk = !!(s && s.quiz_passed);
  const exLeft = s ? Math.max(0, (s.exercises_needed || 0) - (s.exercises_done || 0)) : null;
  const ready = !!(s && s.passed) && selfLeft === 0;
  if (doneAt) {
    return (
      <section className="sc-complete done" aria-labelledby="sc-mc">
        <h2 id="sc-mc">✓ {t("Lesson complete")}</h2>
        <p>{t("You marked it complete on {d}.", { d: new Date(doneAt).toLocaleDateString(LANG) })}</p>
      </section>
    );
  }
  return (
    <section className="sc-complete" aria-labelledby="sc-mc">
      <h2 id="sc-mc">{t("Finish this lesson")}</h2>
      <ul className="sc-mc-list">
        <li className={quizOk ? "ok" : ""}>{quizOk ? "✓" : "○"} {t("Pass the quiz ({n}% or more)", { n: COURSE.pass_mark })}{learner.me ? "" : ": " + t("join the course first")}</li>
        {(exLeft === null || (s && s.exercises_needed > 0)) && <li className={s && exLeft === 0 ? "ok" : ""}>{s && exLeft === 0 ? "✓" : "○"} {t("Do the FM-1 exercises the page checks")}{s ? " (" + t("{a} of {b} done", { a: s.exercises_done, b: s.exercises_needed }) + ")" : ""}</li>}
        {selfs.length > 0 && <li className={selfLeft === 0 ? "ok" : ""}>{selfLeft === 0 ? "✓" : "○"} {t("Tick \"I did it\" on the self-check exercises")} ({selfs.length - selfLeft}/{selfs.length})</li>}
      </ul>
      <button type="button" className="btn" disabled={!ready} aria-disabled={!ready} onClick={() => markComplete(COURSE.id, lesson.id)}>{t("Mark Complete")}</button>
      {!ready && <p className="sc-note">{t("The button opens when everything above is ticked.")}</p>}
    </section>
  );
}

// Reset my course progress: for good, after typing RESET (no browser pop-up). The course server erases every score,
// quiz attempt and FM-1 exercise (it keeps the account, a purchase or the Christmas gift, and any certificate); this
// device forgets its Mark Complete and "I did it" ticks.
function ResetProgress({ learner }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [say, setSay] = useState("");
  async function reset(e) {
    e.preventDefault();
    if (typed.trim() !== "RESET") { setSay("Type RESET in capitals to confirm."); return; }
    setSay("Erasing your progress…");
    if (learner.token) {
      const r = await coursePost("/course/reset", { token: learner.token, confirm: "RESET" }).catch(() => ({ ok: false }));
      if (!r.ok) { setSay(r.error || NET); return; }
    }
    clearLocal(COURSE.id);
    if (learner.token) await learner.refresh();
    setOpen(false); setTyped("");
    setSay("Done. Your course progress is erased, and you start again from lesson 1.");
  }
  return (
    <div className="sc-reset">
      {!open ? <button type="button" className="sc-danger" onClick={() => { setOpen(true); setSay(""); }}>Reset my course progress</button> : (
        <form onSubmit={reset} className="fyf-form" role="group" aria-labelledby="sc-reset-h">
          <p id="sc-reset-h"><b>This erases all your course progress for good. It can't be undone.</b> Every quiz score, FM-1 exercise,
            "I did it" tick and Mark Complete goes. Your account{PRICE ? ", your access to the track" : ""} and any certificate you've earned stay.</p>
          <label>Type RESET to confirm
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          </label>
          <div className="row">
            <button type="submit" className="sc-danger" disabled={typed.trim() !== "RESET"}>Yes, erase my progress</button>
            <button type="button" className="ghost" onClick={() => { setOpen(false); setTyped(""); }}>Keep my progress</button>
          </div>
        </form>
      )}
      {say && <p className="status" role="status" aria-live="polite">{say}</p>}
    </div>
  );
}

function YouBox({ learner }) {
  const { me, token } = learner;
  const [copied, setCopied] = useState(false);
  const [state, setState] = useState(null);
  async function forget() {
    if (!window.confirm("Delete your name, email, scores and certificate from the course? This can't be undone. (A purchase stays on record: enrol again with the email you paid with and it unlocks again.)")) return;
    setState("sending");
    try {
      const r = await coursePost("/course/forget", { token });
      if (r.ok || r.status === 401) { learner.setToken(""); setState("Done: everything about you in this course is deleted."); }
      else setState(r.error || "That didn't go through. Please try again.");
    } catch {
      setState(NET);
    }
  }
  if (!me) return state ? <p className="fyf-sent" role="status">{state}</p> : null;
  const status = me.certificate ? `${COURSE.certificate_title}` : me.final.passed ? "final exam passed" : me.final.open ? "final exam open" : "in progress";
  return (
    <div className="sc-you">
      <p className="sc-you-line">Enrolled as <b>{me.name}</b>: {me.lessons_passed} of {N} lessons passed · {status}{PRICE ? (me.paid ? " · track unlocked" : " · free preview") : ""}.</p>
      <div className="sc-bar" role="progressbar" aria-label="Lessons passed" aria-valuemin={0} aria-valuemax={N} aria-valuenow={me.lessons_passed}>
        <span style={{ width: `${(100 * me.lessons_passed) / N}%` }} />
      </div>
      <details className="sc-key">
        <summary>Your course key (to continue on another device)</summary>
        <p>Keep this key private: it is your sign-in. Paste it on another device under "Use your course key".</p>
        <code className="mycode">{token}</code>
        <div className="row">
          <button type="button" onClick={() => navigator.clipboard?.writeText(token).then(() => setCopied(true))}>{copied ? "Copied" : "Copy my key"}</button>
        </div>
      </details>
      <div className="row">
        <button type="button" className="sc-danger" onClick={forget} disabled={state === "sending"}>Delete my data</button>
      </div>
      <ResetProgress learner={learner} />
      {state && state !== "sending" && <p className="status" role="status">{state}</p>}
    </div>
  );
}

// Buy the track on Ko-fi, or claim a purchase made with another email.
export function BuyTrack({ learner, compact }) {
  const { me, token } = learner;
  const [email, setEmail] = useState("");
  const [state, setState] = useState(null);
  if (!PRICE || (me && me.paid)) return null;
  if (GIFT) return token ? null : (
    <section className="contest sc-buy" aria-labelledby="sc-buy-h">
      <h2 id="sc-buy-h">🎁 Free until {OPENS_DATE}</h2>
      <p>{LANG === "en" ? GIFT_LINE : giftT()} {t("Join above with your name and email.")}</p>
    </section>
  );
  async function claim(e) {
    e.preventDefault();
    setState("sending");
    try {
      const r = await coursePost("/course/claim", { token, email });
      if (r.ok) { setState(null); await learner.refresh(); } else setState(r.error || "That didn't go through. Please try again.");
    } catch { setState(NET); }
  }
  return (
    <section className="contest sc-buy" aria-labelledby="sc-buy-h">
      <h2 id="sc-buy-h">{compact ? `This lesson is in the ${COURSE.track}` : `Get the ${COURSE.track}`}</h2>
      <p className="sc-price"><b>{priceText(PRICE)}</b>, once: all {N} lessons, {Q} quiz questions, the final exam and your certificate.</p>
      {salesOpen() ? <>
        <p>{FREE.map((l, i) => <span key={l.id}>{i ? (i === FREE.length - 1 ? " and " : ", ") : ""}<Link to={`/shrub-course/${l.id}`}>{l.title}</Link></span>)} {FREE_IS} free to try. Pay on Ko-fi with
          {token ? " the email you enrolled with" : " the email you will enrol with"} and the track unlocks by itself (it can take a minute).</p>
        <p><a className="btn" href={COURSE.kofi_url} target="_blank" rel="noopener noreferrer">Buy the {COURSE.track} on Ko-fi (US ${PRICE})</a></p>
      </> : <>
        <p>{COURSE.academy} opens {OPENS_DATE}: the track can't be bought before then. Until then, {FREE.map((l, i) => <span key={l.id}>{i ? (i === FREE.length - 1 ? " and " : ", ") : ""}<Link to={`/shrub-course/${l.id}`}>{l.title}</Link></span>)} {FREE_IS} free,
          and so is <Link to="/academy/test">{TEASER.title}</Link>.</p>
        <p><button type="button" className="btn" disabled>Opens {OPENS_DATE}</button></p>
      </>}
      {token && salesOpen() && (
        <form className="fyf-form" onSubmit={claim}>
          <label>Bought it? Enter the email you paid with
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={200} autoComplete="email" />
          </label>
          <div className="row">
            <button type="submit" disabled={state === "sending"}>{state === "sending" ? "Checking…" : "Unlock my track"}</button>
            <button type="button" className="ghost" onClick={() => learner.refresh()}>I just paid: check again</button>
          </div>
          {state && state !== "sending" && <p className="sc-error" role="alert">{state}</p>}
          <p className="status">We only use it to find your purchase; it is never shown or kept as typed.</p>
        </form>
      )}
    </section>
  );
}

async function share(text, url) {
  if (navigator.share) { try { await navigator.share({ text, url }); return "Shared."; } catch { /* closed */ } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return "Copied: paste it anywhere."; } catch { return ""; }
}

function Leaderboard({ refreshKey, me }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(false);
  const [said, setSaid] = useState("");
  useEffect(() => {
    courseGet(`/course/leaderboard?course=${COURSE.id}`).then((r) => { if (r.ok) setD(r); else setErr(true); }).catch(() => setErr(true));
  }, [refreshKey]);
  const bonus = d ? d.scoring.first_try_bonus : 20, weight = d ? d.scoring.final_weight : 3;
  const mine = d && me ? d.leaders.findIndex((x) => x.name === me.name) : -1;
  return (
    <section aria-labelledby="sc-lb">
      <h2 id="sc-lb">{COURSE.track} leaderboard</h2>
      <p className="status">
        Points: your best score in each lesson (up to 100), plus {bonus} for every lesson passed on the first try, plus
        {" "}{weight} × your best final exam score. Ties go to whoever was certified first.
      </p>
      {err ? <p className="status">The leaderboard isn't available right now.</p> : !d ? <p className="status">Loading…</p> :
        d.leaders.length === 0 ? <p className="status">No one yet: pass a quiz and you'll be the first.</p> : (
          <table className="sc-lb">
            <thead><tr><th scope="col">Rank</th><th scope="col">Name</th><th scope="col">Lessons passed</th><th scope="col">Final exam</th><th scope="col">Points</th></tr></thead>
            <tbody>
              {d.leaders.map((x, i) => (
                <tr key={i} className={i === mine ? "me" : ""}>
                  <td>{i + 1}</td>
                  <td>{x.name} {x.certified && <span className="sc-certified">Certified</span>}</td>
                  <td>{x.lessons_passed} of {N}</td>
                  <td>{x.final === null || x.final === undefined ? "-" : `${x.final}%`}</td>
                  <td>{x.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      {mine >= 0 && (
        <div className="row">
          <button type="button" onClick={async () => setSaid(await share(`I'm #${mine + 1} on the ${COURSE.certificate_title} leaderboard: ${d.leaders[mine].points} points in the ${LABEL}.`, PAGE_URL))}>Share my rank</button>
          {said && <span className="status" role="status">{said}</span>}
        </div>
      )}
    </section>
  );
}

function Syllabus({ me }) {
  const local = useLocalProgress(COURSE.id);   // Mark Complete, on this device
  const scores = me ? me.scores : {};
  const open = !PRICE || (me && me.paid);
  return (
    <section aria-labelledby="sc-syl">
      <h2 id="sc-syl">Syllabus</h2>
      <p className="status">{N} lessons in {COURSE.categories.length} parts, {Q} quiz questions, then the final exam.</p>
      {COURSE.categories.map((cat) => (
        <div key={cat.name} className="sc-cat">
          <h3><span className="sc-swatch" style={{ background: cat.color }} aria-hidden="true" />{cat.name}</h3>
          <ol className="sc-list">
            {cat.lessons.map((id) => {
              const l = COURSE.lessons.find((x) => x.id === id);
              if (!l) return null;
              const s = scores[id];
              const mc = local.done[id];
              return (
                <li key={id} className={mc ? "passed complete" : s && s.passed ? "passed" : ""}>
                  <span className="sc-tick" aria-hidden="true">{mc || (s && s.passed) ? "✓" : ""}</span>
                  <Link to={`/shrub-course/${l.id}`}>{l.title}</Link>
                  {mc ? <span className="sc-free">complete</span> : null}
                  <span className="sc-score">
                    {l.questions} questions
                    {s ? <> · {s.passed ? "passed" : s.quiz_passed ? `quiz passed, ${s.exercises_done} of ${s.exercises_needed} exercises` : "not passed yet"}, best {s.best}%{s.first_try ? " · first try" : ""}</> : ""}
                  </span>
                  {!open && (l.free ? <span className="sc-free">free</span> : <span className="sc-lock"><span aria-hidden="true">🔒 </span>in the track</span>)}
                  {!videoOf(l) && <span className="sc-soon">video soon</span>}
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </section>
  );
}

// The course book (PDF) in 10 languages: for joined learners (and buyers, on a paid track). The Worker checks (/course/pdf) and sends the file;
// it is never a public link.
const BOOK_LANGS = [["en", "English"], ["es", "Español"], ["fr", "Français"], ["de", "Deutsch"], ["pt", "Português"], ["it", "Italiano"], ["ru", "Русский"], ["ja", "日本語"], ["ko", "한국어"], ["zh", "中文"]];
function BookDownload({ learner }) {
  const { me, token } = learner;
  const [lang, setBookLang] = useState(() => (BOOK_LANGS.some(([k]) => k === LANG) ? LANG : "en"));
  const [say, setSay] = useState("");
  if (!(me && (me.paid || !PRICE))) {
    return <p className="sc-note">📄 {t("The whole course as a PDF book, in 10 languages (English, Spanish, French, German, Portuguese, Italian, Russian, Japanese, Korean and Chinese):")} {PRICE && !GIFT ? t("it comes with the track.") : t("join the course (free, just your email) and it's yours to download.")}</p>;
  }
  async function get() {
    setSay("Getting your book…");
    try {
      const r = await fetch(`${COURSE_API}/course/pdf`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, course: COURSE.id, lang }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); setSay(j.error || NET); return; }
      const blob = await r.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = (r.headers.get("Content-Disposition") || "").match(/filename="([^"]+)"/)?.[1] || "SHRUB-Course.pdf";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      setSay("Your book is downloading.");
    } catch { setSay(NET); }
  }
  return (
    <div className="sc-book">
      <label>📄 The whole course as a PDF book, in{" "}
        <select value={lang} onChange={(e) => setBookLang(e.target.value)}>{BOOK_LANGS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
      </label>{" "}
      <button type="button" className="btn" onClick={get}>Download the book</button>
      <p className="status" role="status" aria-live="polite">{say}</p>
    </div>
  );
}

function Overview({ learner }) {
  const { me, token } = learner;
  const local = useLocalProgress(COURSE.id);
  const next = me ? (COURSE.lessons.find((l) => !(me.scores[l.id] && me.scores[l.id].passed)) || null) : COURSE.lessons[0];
  return (
    <div className="detail sc">
      <p className="kicker"><Link to="/academy">{COURSE.academy}</Link> · {COURSE.track} · {COURSE.version}</p>
      <LangPicker />
      <ShrubHero />
      <h1>{COURSE.title}</h1>
      <p className="sc-headline">{LANG === "en" ? HEADLINE : headlineT()}</p>
      <CourseMap course={COURSE} me={me} token={token} local={local} />
      <VersionNote full />
      {PRICE ? <p className="sc-price-line">{GIFT && LANG !== "en" ? giftT() : PRICE_LINE}</p> : null}
      {SHOW_ME && <p><Link className="btn fm1p-try" to="/academy/try">🎹 Try a free lesson with your FM-1</Link></p>}
      <BookDownload learner={learner} />
      <p><Link className="btn sc-test-link" to="/academy/test">⏱ {TEASER.title}: {TEASER.questions} questions, {Math.round(TEASER.time_limit_s / 60)} minutes, free</Link></p>
      <p className="lead">{COURSE.subtitle}</p>
      <p className="sc-note">{COURSE.certificate_note}</p>
      <CreditLine />
      {learner.problem && <p className="sc-error" role="alert">{learner.problem}</p>}

      <Rules cooldownMin={me ? Math.max(1, Math.round(me.cooldown / 60)) : 10} />

      <section className="contest">
        {token && me ? <YouBox learner={learner} /> : token ? <p className="status">Loading your progress…</p> : <JoinBox learner={learner} />}
        {me && next && <p><Link className="btn" to={`/shrub-course/${next.id}`}>{me.lessons_passed ? t("Continue") : t("Start")}: {next.title}</Link></p>}
        {!me && !token && <p><Link className="btn ghost" to={`/shrub-course/${(FREE[0] || COURSE.lessons[0]).id}`}>Read the free lesson first: {short((FREE[0] || COURSE.lessons[0]).title)}</Link></p>}
      </section>

      <BuyTrack learner={learner} />

      <section aria-labelledby="sc-req">
        <h2 id="sc-req">Requirements for the certificate</h2>
        <ol className="sc-req">
          {PRICE ? <li className={me && me.paid ? "done" : ""}>Get the {COURSE.track} ({priceText(PRICE)}){me && me.paid ? ": unlocked" : ""}.</li> : null}
          <li className={me && me.lessons_passed === N ? "done" : ""}>Pass all {N} lessons: each quiz ({COURSE.pass_mark}% or more) and its FM-1 exercises{me ? `: ${me.lessons_passed} of ${N} done` : ""}.</li>
          <li className={me && me.final.passed ? "done" : ""}>Pass the final exam ({FX.pass_mark}% or more, {FX.minutes} minutes){me && me.final.best !== null ? `: your best is ${me.final.best}%` : ""}.</li>
          <li className={me && me.certificate ? "done" : ""}>Claim your certificate: it gets an ID and a QR code that open its verify page.</li>
        </ol>
        {me && me.final.open && !me.final.passed && <p><Link className="btn" to="/shrub-course/final">Go to the final exam</Link></p>}
        {me && me.final.passed && <p><Link className="btn" to="/shrub-course/certificate">{me.certificate ? "See your certificate" : "Claim your certificate"}</Link></p>}
      </section>

      {me && (
        <section aria-labelledby="sc-tr">
          <h2 id="sc-tr">Your transcript</h2>
          <Transcript course={COURSE} scores={bestScores(me)} final={me.final.best} caption="Your scores" />
        </section>
      )}

      <Syllabus me={me} />
      <Leaderboard refreshKey={me ? `${me.lessons_passed}-${me.final.best}` : 0} me={me} />
    </div>
  );
}

// A quiz from the server (a lesson's, or the final exam), shuffled, graded there.
function QuizRunner({ learner, kind, lesson, onDone }) {
  const { token, me } = learner;
  const [att, setAtt] = useState(null);        // {attempt, questions, deadline?}
  const [answers, setAnswers] = useState([]);
  const [res, setRes] = useState(null);
  const [state, setState] = useState(null);
  const [retryAt, setRetryAt] = useState(null);
  const head = useRef(null);
  const sent = useRef(false);
  const now = useNow(!!(retryAt || (att && att.deadline)));
  const final = kind === "final";

  useEffect(() => { setAtt(null); setRes(null); setState(null); setRetryAt(null); }, [lesson]);
  useEffect(() => {
    if (final) setRetryAt(me && !me.final.attempts_left ? me.final.next_at : null);
    else { const s = me && lesson && me.scores[lesson.id]; setRetryAt(s && s.retry_at ? s.retry_at : null); }
  }, [me, lesson, final]);
  useEffect(() => { if (res && head.current) head.current.focus(); }, [res]);

  async function start() {
    setState("starting"); setRes(null);
    try {
      const r = final ? await coursePost("/course/final/start", { token, lang: LANG }) : await coursePost("/course/quiz/start", { token, course: COURSE.id, lesson: lesson.id, lang: LANG });
      if (r.ok) {
        sent.current = false;
        setAtt({ attempt: r.attempt, questions: r.questions, deadline: r.deadline ? Math.floor(Date.now() / 1000) + r.seconds : null });
        setAnswers(r.questions.map(() => null)); setState(null);
      } else {
        if (r.retry_at) setRetryAt(r.retry_at);
        if (r.status === 401) learner.setToken("");
        setState(r.error || t("That didn't go through. Please try again."));
      }
    } catch { setState(t(NET)); }
  }
  async function send(e, auto) {
    if (e) e.preventDefault();
    if (sent.current) return;
    if (!auto) {
      const missing = answers.findIndex((a) => a === null);
      if (missing >= 0) { setState(t("Please answer question {n}.", { n: missing + 1 })); return; }
    }
    sent.current = true;
    setState("sending");
    try {
      const r = await coursePost("/course/quiz", { token, lang: LANG, attempt: att.attempt, answers: answers.map((a) => (a === null ? -1 : a)) });
      if (r.ok) {
        setRes(r); setState(null);
        if (r.retry_at) setRetryAt(r.retry_at);
        await learner.refresh();
        if (onDone) onDone(r);
      } else { sent.current = false; setState(r.error || "That didn't go through. Please try again."); }
    } catch { sent.current = false; setState(NET); }
  }
  // the final exam hands itself in when the time is up
  useEffect(() => {
    if (att && att.deadline && !res && now >= att.deadline) send(null, true);
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  const passMark = final ? FX.pass_mark : COURSE.pass_mark;
  const waiting = retryAt && retryAt > now;
  const count = final ? FX.questions : lesson.questions;
  const idx = lesson ? COURSE.lessons.indexOf(lesson) : -1;
  const nextL = idx >= 0 ? COURSE.lessons[idx + 1] : null;
  const left = att && att.deadline ? att.deadline - now : null;

  return (
    <section className="contest sc-quiz" aria-labelledby="sc-quiz-h">
      <h2 id="sc-quiz-h">{final ? t("Final exam") : t("Quiz")}</h2>
      {res && (
        <div className={`sc-result ${res.passed ? "pass" : "fail"}`} tabIndex={-1} ref={head} role="status">
          <p className="sc-result-big">{res.passed ? t("Passed!") : res.late ? t("Time's up") : t("Not passed yet")}{res.passed ? " " : ": "}{res.score}%</p>
          {res.passed ? (
            <p>{final ? t("You are a {title}.", { title: COURSE.certificate_title }) + " " : t("Your best for this lesson is {n}%.", { n: res.best }) + (res.first_try ? " " + t("First try: +20 points.") : "") + " "}
              {!final && t("{a} of {b} lessons passed.", { a: res.lessons_passed, b: res.lessons }) + (res.exercises_left ? " " + t("Now do this lesson's FM-1 exercises (above the quiz): {n} left, then this lesson counts.", { n: res.exercises_left }) : "")}</p>
          ) : (
            <p>{t("You need {n}%.", { n: passMark })} {res.late ? t("The answers came in after the time limit, so they don't count.") + " " : ""}
              {t("Wrong answers: {list}.", { list: res.results.map((x, i) => (x.correct ? null : i + 1)).filter(Boolean).join(", ") })}
              {" "}{final ? t("Review those lessons before your next try.") : t("Reread the lesson: the explanations open once you pass.")}</p>
          )}
        </div>
      )}
      {!att || res ? (
        <>
          <p className="status">
            {t("{n} questions in a new order every time. Pass with {p}%.", { n: count, p: passMark })}
            {" "}{final ? t("{m} minutes; {a} of {b} tries left in the last 24 hours.", { m: FX.minutes, a: me ? me.final.attempts_left : FX.attempts_per_day, b: FX.attempts_per_day }) : t("Your best score counts.")}
          </p>
          {waiting ? (
            <p className="sc-wait" role="timer" aria-live="off">
              {final ? t("Your next final exam try opens in") : t("You can try again in")} <b>{mmss(retryAt - now)}</b>.
            </p>
          ) : (
            <div className="row">
              <button type="button" onClick={start} disabled={state === "starting"}>
                {state === "starting" ? t("Loading…") : res ? t("Try again") : final ? t("Start the final exam") : t("Start the quiz")}
              </button>
              {res && res.passed && nextL && <Link className="btn" to={`/shrub-course/${nextL.id}`}>{t("Next lesson:")} {nextL.title}</Link>}
              {res && res.passed && (final || !nextL) && <Link className="btn" to={final ? "/shrub-course/certificate" : "/shrub-course"}>{final ? t("Claim your certificate") : t("Back to the course")}</Link>}
            </div>
          )}
        </>
      ) : null}
      {att && (
        <form onSubmit={send}>
          {left !== null && !res && (
            <p className={`sc-timer${left < 120 ? " low" : ""}`} role="timer" aria-live="off">{t("Time left:")} <b>{mmss(left)}</b></p>
          )}
          {left !== null && !res && (left === 300 || left === 60) && <p className="sr-only" role="status">{left / 60} minute{left === 60 ? "" : "s"} left.</p>}
          {att.questions.map((q, i) => {
            const r = res && res.results[i];
            return (
              <fieldset key={i} className={`sc-q${r ? (r.correct ? " right" : " wrong") : ""}`}>
                <legend>{i + 1}. {q.q}</legend>
                {q.a.map((a, j) => (
                  <label key={j} className="sc-a">
                    <input type="radio" name={`q${i}`} value={j} checked={answers[i] === j} disabled={!!res}
                           onChange={() => setAnswers(answers.map((x, k) => (k === i ? j : x)))} />
                    <span>{a}</span>
                  </label>
                ))}
                {r && <p className="sc-why"><b>{r.correct ? "✓ " + t("Right.") : "✗ " + t("Wrong.")}</b> {r.why || ""}</p>}
              </fieldset>
            );
          })}
          {!res && (
            <div className="row">
              <button type="submit" disabled={state === "sending"}>{state === "sending" ? t("Checking…") : final ? t("Hand in my exam") : t("Check my answers")}</button>
            </div>
          )}
        </form>
      )}
      {state && !["sending", "starting"].includes(state) && <p className="sc-error" role="alert">{state}</p>}
    </section>
  );
}

// SHRUB is in beta and changes often: every lesson says which version it was checked on, and how to see yours (the
// FM-1 doesn't say its version over USB, so the page can't read it). `full`: also the list of versions and changes.
function VersionNote({ full = false }) {
  if (!COURSE.shrub_version) return null;
  const when = COURSE.shrub_checked ? new Date(COURSE.shrub_checked + "T12:00:00").toLocaleDateString(LANG, { year: "numeric", month: "long", day: "numeric" }) : "";
  return (
    <div className="sc-version" role="note">
      <p><b>{t("Updated for SHRUB {v} (beta)", { v: COURSE.shrub_version })}{when ? `, ${when}` : ""}.</b> {t("SHRUB changes often. To see your version: press GLO three times (VOICING, MAIN OUT, then GLOBAL) and turn SELECT to INFO. If yours is newer, some steps may differ: these pages are updated when a new SHRUB comes out.")}</p>
      {full && COURSE.shrub_changes.length > 0 && <ul>{COURSE.shrub_changes.map((c) => <li key={c.version}>SHRUB {c.version} ({c.date}): {c.note}</li>)}</ul>}
    </div>
  );
}

function Lesson({ lesson, learner }) {
  const { me, token } = learner;
  const fm1 = useFm1();   // hands-on: the quiz, exercises and Mark Complete wait for the FM-1
  const [body, setBody] = useState(lesson.free ? lesson : null);   // {learn, steps, tips}
  const [err, setErr] = useState("");
  const open = lesson.free || !PRICE || (me && me.paid);
  useEffect(() => {
    if (lesson.free) { setBody(lesson); return; }
    setBody(null); setErr("");
    if (!token || !open) return;
    coursePost("/course/lesson", { token, course: COURSE.id, lesson: lesson.id, lang: LANG })
      .then((r) => (r.ok ? setBody(r) : setErr(r.error || NET))).catch(() => setErr(NET));
  }, [lesson, token, open]);
  const idx = COURSE.lessons.indexOf(lesson);
  const prev = COURSE.lessons[idx - 1], next = COURSE.lessons[idx + 1];
  const vid = videoOf(lesson);
  const s = learner.me && learner.me.scores[lesson.id];
  const cat = COURSE.categories.find((c) => c.name === lesson.category);
  useEffect(() => { window.scrollTo(0, 0); }, [lesson]);
  const local = useLocalProgress(COURSE.id);
  const hasEx = !!(EXERCISES && body && (body.exercises || []).some((e) => e.checks && e.checks.length));
  return (
    <div className="detail sc">
      <p className="kicker"><Link to="/academy">{COURSE.academy}</Link> · <Link to="/shrub-course">{COURSE.track}</Link>{cat ? <> · <span className="sc-swatch" style={{ background: cat.color }} aria-hidden="true" />{cat.name}</> : ""}</p>
      <LangPicker />
      <h1>{lesson.title}</h1>
      {(open || !token) && <LessonSteps lesson={lesson} next={next} me={me} token={token} fm1={fm1} local={local} hasExercises={hasEx} passMark={COURSE.pass_mark} />}
      {s && <p className={`sc-badge ${s.passed ? "pass" : ""}`}>{s.passed ? "✓ " + t("Passed (best {n}%)", { n: s.best })
        : s.quiz_passed ? t("Quiz passed ({n}%). FM-1 exercises: {a} of {b} done.", { n: s.best, a: s.exercises_done, b: s.exercises_needed }) : t("Best so far: {n}%", { n: s.best })}</p>}
      <p className="lead"><b>{t("Goal:")}</b> {lesson.goal}</p>
      <VersionNote />
      {open && <div id="sc-connect" className="sc-anchor"><Fm1Gate conn={fm1} /></div>}
      {vid ? <Video id={vid} title={lesson.title} /> : <div className="sc-video-soon" role="note">{t("Video coming soon")}</div>}
      {body ? <>
        <div id="sc-read" className="sc-anchor" />
        {body.simple && body.simple.length > 0 && (
          <section aria-labelledby="sc-simple" className="sc-simple">
            <h2 id="sc-simple">{t("In plain words")}</h2>
            {body.simple.map((t, i) => <p key={i}>{t}</p>)}
          </section>
        )}
        {body.learn.length > 0 && (
          <section aria-labelledby="sc-learn">
            <h2 id="sc-learn">{t("Why it works")}</h2>
            {body.learn.map((t, i) => <p key={i} className="sc-learn">{t}</p>)}
          </section>
        )}
        <section aria-labelledby="sc-steps">
          <h2 id="sc-steps">{t("How to do it")}</h2>
          <ol className="sc-steps">{body.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
          <div id="sc-read-end" aria-hidden="true" />
        </section>
        {body.tips.length > 0 && (
          <section aria-labelledby="sc-tips">
            <h2 id="sc-tips">{t("Tips")}</h2>
            <ul className="sc-tips">{body.tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </section>
        )}
        {lesson.id === "presets" && <ShrubStory />}
        {(SHOW_ME || EXERCISES) && <div id="sc-ex" className="sc-anchor" />}
        {(SHOW_ME || EXERCISES) && <Fm1Panel lessonId={lesson.id} title={lesson.title} demo={SHOW_ME ? body.demo || [] : []}
          challenge={body.challenge || null} exercises={EXERCISES ? body.exercises : null} learner={learner} />}
      </> : open && token ? (err ? <p className="sc-error" role="alert">{err}</p> : <p className="status">{t("Loading the lesson…")}</p>) : null}
      {!token ? <>
          <section className="contest"><JoinBox learner={learner} compact /></section>
          {!open && <BuyTrack learner={learner} compact />}
        </>
        : open ? (fm1 ? <><div id="sc-quiz" className="sc-anchor" /><QuizRunner learner={learner} kind="lesson" lesson={lesson} />{body && <MarkComplete lesson={lesson} body={body} learner={learner} />}</>
          : <p className="sc-closed">🔒 {t("The quiz and Mark Complete open when your FM-1 is connected (see the top of the page).")}</p>)
          : me ? <BuyTrack learner={learner} compact /> : <p className="status">Loading…</p>}
      <nav className="sc-pager" aria-label="Lessons">
        {prev ? <Link to={`/shrub-course/${prev.id}`}>← {prev.title}</Link> : <Link to="/shrub-course">← {t("The course")}</Link>}
        {next ? <Link to={`/shrub-course/${next.id}`}>{next.title} →</Link> : <Link to="/shrub-course">{t("The course")} →</Link>}
      </nav>
      <CreditLine />
    </div>
  );
}

function Final({ learner }) {
  const { me, token } = learner;
  const fm1 = useFm1();
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <div className="detail sc">
      <p className="kicker"><Link to="/academy">{COURSE.academy}</Link> · <Link to="/shrub-course">{COURSE.track}</Link> · final exam</p>
      <h1>The final exam</h1>
      <p className="lead">{FX.questions} questions drawn at random from all {Q} in the course, {FX.minutes} minutes, pass with {FX.pass_mark}%.
        At most {FX.attempts_per_day} tries in 24 hours. When the time runs out, your answers are handed in for you.</p>
      {!token ? <p>Please <Link to="/shrub-course">enroll</Link> first.</p>
        : !me ? <p className="status">Loading…</p>
          : PRICE && !me.paid ? <BuyTrack learner={learner} />
          : !me.final.open ? <p>The final exam opens when you have passed all {N} lessons. You have passed {me.lessons_passed}. <Link to="/shrub-course">Back to the syllabus</Link>.</p>
            : <>
                {me.final.passed && <p className="fyf-sent">You passed already (best {me.final.best}%). You can take it again to raise your points. <Link to="/shrub-course/certificate">Your certificate</Link></p>}
                <Fm1Gate conn={fm1} />
                {fm1 ? <QuizRunner learner={learner} kind="final" /> : <p className="sc-closed">🔒 {t("The final exam opens when your FM-1 is connected.")}</p>}
              </>}
    </div>
  );
}

function Certificate({ learner }) {
  const { me, token } = learner;
  const nav = useNavigate();
  const [certName, setCertName] = useState("");
  const [state, setState] = useState(null);
  const [said, setSaid] = useState("");
  if (!token) return <div className="detail sc"><h1>Your certificate</h1><p>Please <Link to="/shrub-course">enroll in the course</Link> first.</p></div>;
  if (!me) return <div className="detail sc"><p className="status">Loading…</p></div>;
  if (!me.certificate && !me.final.passed)
    return (
      <div className="detail sc">
        <h1>Your certificate</h1>
        <p>You have passed {me.lessons_passed} of {N} lessons{me.final.best !== null ? ` and scored ${me.final.best}% at best in the final exam (${FX.pass_mark}% to pass)` : ""}.
          {" "}The certificate opens when you pass the final exam. <Link to="/shrub-course">Back to the course</Link>.</p>
      </div>
    );
  if (!me.certificate) {
    const claim = async (e) => {
      e.preventDefault();
      setState("sending");
      try {
        const r = await coursePost("/course/certificate", { token, name: certName.trim() });
        if (r.ok) { await learner.refresh(); setState(null); nav("/shrub-course/certificate"); } else setState(r.error || "That didn't go through. Please try again.");
      } catch { setState(NET); }
    };
    return (
      <div className="detail sc">
        <h1>Claim your certificate</h1>
        <p className="fyf-sent"><b>You passed the final exam with {me.final.best}%!</b> You are a {COURSE.certificate_title}.</p>
        <form className="fyf-form" onSubmit={claim}>
          <label>Name on your certificate (leave empty to use "{me.name}")
            <input value={certName} onChange={(e) => setCertName(e.target.value)} maxLength={30} autoComplete="name" />
          </label>
          <p className="status">You get one certificate, and its name can't be changed afterwards.</p>
          <div className="row"><button type="submit" disabled={state === "sending"}>Get my certificate</button></div>
          {state && state !== "sending" && <p className="sc-error" role="alert">{state}</p>}
        </form>
      </div>
    );
  }
  const c = me.certificate;
  const d = new Date(c.date + "T12:00:00");
  const li = "https://www.linkedin.com/profile/add?" + new URLSearchParams({
    startTask: "CERTIFICATION_NAME", name: COURSE.certificate_title, organizationName: COURSE.academy,
    issueYear: String(d.getFullYear()), issueMonth: String(d.getMonth() + 1), certUrl: c.verify, certId: c.id,
  }).toString();
  const text = `I'm now a ${COURSE.certificate_title}: I passed all ${N} lessons and the timed final exam of the ${LABEL} by ${COURSE.author}. Check my certificate:`;
  return (
    <div className="detail sc sc-certpage">
      <div className="no-print">
        <p className="kicker"><Link to="/academy">{COURSE.academy}</Link> · <Link to="/shrub-course">{COURSE.track}</Link> · Certificate ID &amp; QR Verifier</p>
        <h1>Your certificate</h1>
        <p>Congratulations, {c.name}! Print it, or choose "Save as PDF" in the print window. Its QR code opens its verify page.</p>
        <div className="row">
          <button type="button" onClick={() => window.print()}>Print or save as PDF</button>
          <a className="btn" href={li} target="_blank" rel="noopener noreferrer">Add to LinkedIn</a>
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(c.verify); setSaid("Link copied."); } catch { setSaid(c.verify); } }}>Copy link</button>
          <button type="button" onClick={async () => setSaid(await share(text, c.verify))}>Share</button>
          <Link className="btn ghost" to={`/verify-certificate?id=${c.id}`}>See its verify page</Link>
        </div>
        {said && <p className="status" role="status">{said}</p>}
        <details className="sc-key"><summary>Share text</summary><p className="mycode sc-sharetext">{text} {c.verify}</p></details>
      </div>
      <CertificateCard c={c} title={COURSE.certificate_title} lessons={N} note={COURSE.certificate_note} kicker={LABEL} />
      <section className="no-print" aria-labelledby="sc-tr2">
        <h2 id="sc-tr2">Transcript</h2>
        <Transcript course={COURSE} scores={bestScores(me)} final={me.final.best} caption="Your scores" />
      </section>
      <p className="sc-verifier-credit no-print">Certificate ID &amp; QR Verifier. <b>The original.</b> Patrick Kellogg created the first certificate tracker and verifier for LearnDash.</p>
    </div>
  );
}

export default function ShrubCourse() {
  const { lesson: id } = useParams();
  const learner = useLearner();
  useEffect(() => {
    document.body.classList.add("shrub-theme");
    return () => document.body.classList.remove("shrub-theme");
  }, []);
  useEffect(() => {
    document.title = `${COURSE.title} · AIKellogg`;
    const m = document.querySelector('meta[name="description"]');
    const old = m && m.getAttribute("content");
    if (m) m.setAttribute("content", `${HEADLINE} ${COURSE.subtitle}`);
    return () => { document.title = "AIKellogg"; if (m && old) m.setAttribute("content", old); };
  }, []);
  if (id === "certificate") return <Certificate learner={learner} />;
  if (id === "final") return <Final learner={learner} />;
  if (id) {
    const l = COURSE.lessons.find((x) => x.id === id);
    if (l) return <Lesson lesson={l} learner={learner} />;
  }
  return <Overview learner={learner} />;
}

