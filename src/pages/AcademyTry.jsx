// AcademyTry.jsx: #/academy/try, the FM-1 Academy teaser: anyone (no account, no email) connects their FM-1 and does a
// free lesson: Show me plays the lesson's demo on their own FM-1, then Your turn and Check my FM-1. Then the offer.
// Made for people arriving from a YouTube link: one screen, plain words. The lesson is the track's free lesson that
// catalog.json names (try_lesson: the filter lesson), and every count and price comes from the course data and catalog.
import { useEffect } from "react";
import { Link } from "react-router-dom";
import COURSE from "../course/shrub.json";
import Fm1Panel, { NEED } from "../course/Fm1Panel.jsx";
import { playable } from "../course/shrubDemos.js";
import { priceText } from "../course/sales.js";
import { BuyTrack, JoinBox, useLearner, FREE_N, GIFT } from "./ShrubCourse.jsx";

// the catalog's try_lesson (a free lesson), else the first free lesson with a Show me
const LESSON = COURSE.lessons.find((l) => l.id === COURSE.try_lesson && l.free) || COURSE.lessons.find((l) => l.free && playable(l.demo)) || COURSE.lessons.find((l) => l.free);

export default function AcademyTry() {
  const learner = useLearner();
  useEffect(() => {
    document.title = `Try ${COURSE.academy} with your FM-1 · AIKellogg`;
    return () => { document.title = "AIKellogg"; };
  }, []);
  const N = COURSE.lessons.length;
  return (
    <div className="detail sc fm1-try">
      <p className="kicker"><Link to="/academy">{COURSE.academy}</Link> · free lesson · no account needed</p>
      <h1>Try {COURSE.academy} with your own FM-1</h1>
      <p className="lead">Plug in your FM-1, and this page plays the lesson on it: it picks the sound, presses the buttons
        and turns the knobs while you watch and listen. Then it's your turn, and the page checks what you did.</p>
      <div className="fm1-need">
        <h2>What you need</h2>
        <p>{NEED}</p>
        <p>Before you start, close the SHRUB editor and FM-1 Big Screen: only one program at a time can use the FM-1.</p>
      </div>

      <h2>{LESSON.title}</h2>
      <p className="lead"><b>Goal:</b> {LESSON.goal}</p>
      {LESSON.steps && <ol className="sc-steps">{LESSON.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>}
      <Fm1Panel lessonId={LESSON.id} title={LESSON.title} demo={LESSON.demo || []} challenge={LESSON.challenge || null} headingLevel={2} />
      <p><Link to={`/shrub-course/${LESSON.id}`}>Open the full lesson page</Link> (with "Why it works", tips and the quiz).</p>

      <section className="fm1-offer" aria-labelledby="try-offer">
        <h2 id="try-offer">Liked it? The whole {COURSE.track} is {GIFT ? "free until January 1: a Christmas gift" : COURSE.price_usd ? priceText(COURSE.price_usd) : "free"}</h2>
        <p>All {N} lessons, each with a challenge (most with Show me on your FM-1), {COURSE.questions} quiz questions, a timed final
          exam and a certificate anyone can verify. {COURSE.price_usd ? `${FREE_N[0].toUpperCase() + FREE_N.slice(1)} ${FREE_N.startsWith("one ") ? "is" : "are"} free, this one included.` : "All free: just join with your email."}</p>
        <BuyTrack learner={learner} />
        {!learner.token && <section className="contest"><JoinBox learner={learner} /></section>}
        <p><Link className="btn ghost" to="/shrub-course">See the whole {COURSE.track}</Link> <Link className="btn ghost" to="/academy">All {COURSE.academy} tracks</Link></p>
      </section>
    </div>
  );
}
