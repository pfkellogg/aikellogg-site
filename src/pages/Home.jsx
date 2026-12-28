// Home.jsx: aikellogg.com's front page: two doors (FM-1 Big Screen, eLearning Solutions), then everything.
import { Link } from "react-router-dom";
import Fm1Cards from "../components/Fm1Cards.jsx";
import HireMe from "../components/HireMe.jsx";
import { HEADLINE as SHRUB_HEADLINE } from "./ShrubCourse.jsx";
import CATALOG from "../course/catalog.json";
import OpensBanner from "../course/OpensBanner.jsx";
import { LANGS } from "../course/i18n.js";

// The open courses, each with its direct link per language (public/<course>-course/<lang>/, tools/gen_lang_links.mjs)
const OPEN_COURSES = [
  ["shrub", "SHRUB", "Steve Duda's free wavetable synth for the FM-1, every page of it."],
  ["sloop", "SLOOP", "Beats, chords, effects, songs and the four sample slots, on your own FM-1."],
  ["serum", "Serum 2", "Every page of Xfer Records' Serum 2, played in FL Studio."],
  ["firmware", "The Firmware Files", "How FM-1 firmwares are made: measure them, open them, then write your own."],
];

export default function Home() {
  return (
    <div className="home">
      <h1>AIKellogg</h1>
      <p className="lead">Free tools for the M-VAVE FM-1 and for musicians, especially those who find small screens hard to read, and for WordPress and Moodle™ course builders.</p>
      <div className="doors">
        <Link to="/fm1-big-screen" className="door">
          <span className="door-icon" aria-hidden="true">🎹</span>
          <span className="door-title">FM-1 Big Screen</span>
          <span className="door-sub">Apps, firmwares, sounds and guides for the M-VAVE FM-1</span>
        </Link>
        <Link to="/elearning" className="door">
          <span className="door-icon" aria-hidden="true">🎓</span>
          <span className="door-title">eLearning Solutions</span>
          <span className="door-sub">WordPress (LearnDash) and Moodle plugins, and custom work</span>
        </Link>
      </div>
      <OpensBanner />
      <Link to="/academy" className="sc-home">
        <span className="sc-home-kicker">New · {CATALOG.academy}</span>
        <span className="sc-home-title">{CATALOG.academy}: courses for the FM-1 and its custom firmwares</span>
        <span className="sc-home-sub">Open now: {SHRUB_HEADLINE} Coming: FM-1 Basics, and tracks for S1Vave, Erik37 and h1.</span>
      </Link>
      <section aria-labelledby="home-courses">
        <h2 id="home-courses">Our courses, in {LANGS.length} languages</h2>
        <div className="cards home-courses">
          {OPEN_COURSES.map(([id, name, line]) => (
            <div className="card" key={id}>
              <h3><Link to={`/${id}-course`}>{name} course →</Link></h3>
              <p>{line}</p>
              <ul aria-label={`${name} course by language`}>
                {LANGS.map(([l, n]) => <li key={l}><a href={`/${id}-course/${l}/`} hrefLang={l} lang={l}>{n}</a></li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <p className="sc-home-try"><Link className="btn fm1p-try" to="/academy/try">🎹 Try a free FM-1 Academy lesson with your FM-1</Link></p>
      <HireMe />
      <div className="cards">
        <Fm1Cards />
        <Link to="/lms-plugins" className="card">
          <h2>LMS plugins</h2>
          <p>For WordPress (LearnDash) and Moodle: Viewer for H5P, Secure Answers for H5P, Adaptive Spaced Repetition, Summit Gamification, Kids Groups, Enhanced Surveys, Video Notes, Enhanced Dashboard, H5P Gating & Scoring, Mark Complete Gate, Certificate Verifier and Certificate Designer.</p>
        </Link>
        <a className="card" href="https://www.youtube.com/@AIKellogg">
          <h2>YouTube</h2>
          <p>Videos about all of it.</p>
        </a>
      </div>
      <p className="support">
        Support the Patrick Kellogg Foundation for the Performing Arts: <a href="https://ko-fi.com/aikellogg">ko-fi.com/aikellogg</a>
      </p>
    </div>
  );
}
