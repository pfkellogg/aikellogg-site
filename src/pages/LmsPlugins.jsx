// LmsPlugins.jsx: the WordPress (LearnDash) and Moodle plugins in one place; each has its own page.
import { Link } from "react-router-dom";
import HireMe from "../components/HireMe.jsx";

// [name, its page here, where to get it, what that link is]
const LINKS = [
  ["AIKellogg Viewer for H5P (WordPress)", "/viewer-for-h5p", "https://wordpress.org/plugins/aikellogg-viewer-for-h5p/", "WordPress.org"],
  ["Viewer for H5P (Moodle)", "/viewer-for-h5p", "https://marketplace.moodle.com/plugins/local_viewerforh5p", "Moodle Marketplace"],
  ["AIKellogg Mark Complete Gate (WordPress)", "/mark-complete-gate", "https://wordpress.org/plugins/aikellogg-mark-complete-gate/", "WordPress.org"],
  ["Mark Complete Gate (Moodle)", "/mark-complete-gate", "https://marketplace.moodle.com/plugins/local_markcompletegate", "Moodle Marketplace"],
  ["Certificate ID & QR Verifier (WordPress)", "/certificate-verifier", "https://github.com/pfkellogg/certificate-id-qr-verifier-for-learndash/releases/latest/download/certificate-id-qr-verifier-for-learndash.zip", "zip"],
  ["AIKellogg Certificate Designer for LearnDash (WordPress, free)", null, "https://wordpress.org/plugins/aikellogg-certificate-designer-for-learndash/", "WordPress.org"],
  ["Secure Answers for H5P (WordPress, Moodle)", "/secure-answers-for-h5p", "https://ko-fi.com/aikellogg", "buy"],
  ["AIKellogg Secure Multiple Choice for H5P (WordPress, free)", "/secure-answers-for-h5p", "https://aikellogg.com/downloads/aikellogg-secure-multiple-choice-for-h5p.zip", "zip"],
  ["Adaptive Spaced Repetition for LearnDash (WordPress)", "/adaptive-spaced-repetition", "https://ko-fi.com/aikellogg", "buy"],
  ["AIKellogg Repeat Until Learned for LearnDash (WordPress, free)", "/adaptive-spaced-repetition", "https://aikellogg.com/downloads/aikellogg-repeat-until-learned-for-learndash.zip", "zip"],
  ["Kids Groups for LearnDash (WordPress)", "/kids-groups", "https://ko-fi.com/aikellogg", "buy"],
  ["Enhanced Surveys for LearnDash (WordPress)", "/enhanced-surveys", "https://ko-fi.com/aikellogg", "buy"],
  ["Video Notes for LearnDash (WordPress)", "/video-notes", "https://ko-fi.com/aikellogg", "buy"],
  ["Enhanced Dashboard for LearnDash (WordPress)", "/enhanced-dashboard", "https://ko-fi.com/aikellogg", "buy"],
  ["H5P Gating & Scoring for LearnDash (WordPress)", "/h5p-gating-scoring", "https://ko-fi.com/aikellogg", "buy"],
  ["Summit Gamification for LearnDash (WordPress)", "/summit-gamification", "https://ko-fi.com/aikellogg", "buy"],
];

export default function LmsPlugins() {
  return (
    <div className="home">
      <p className="kicker">WordPress · LearnDash · Moodle™ · H5P</p>
      <h1>LMS plugins</h1>
      <p className="lead">Plugins for course builders on WordPress (LearnDash) and Moodle: H5P you can trust, quizzes that teach until it sticks, a mountain to climb, and certificates anyone can check.</p>
      <HireMe />
      <div className="cards">
        <Link to="/viewer-for-h5p" className="card">
          <h2>AIKellogg Viewer for H5P</h2>
          <p>Free, for WordPress and Moodle: see every question and answer in the H5P content on a page, the right ones marked.</p>
        </Link>
        <Link to="/secure-answers-for-h5p" className="card">
          <h2>Secure Answers for H5P</h2>
          <p>For WordPress and Moodle: keeps H5P's correct answers on the server, so H5P can be used for real tests. $129 a year; every purchase supports the Foundation.</p>
        </Link>
        <Link to="/adaptive-spaced-repetition" className="card">
          <h2>Adaptive Spaced Repetition</h2>
          <p>For WordPress + LearnDash: one quiz that keeps asking until each question is learned, a little different each time, with reviews days later. $129 a year; every purchase supports the Foundation.</p>
        </Link>
        <Link to="/summit-gamification" className="card">
          <h2>Summit Gamification</h2>
          <p>For WordPress + LearnDash: points, badges, streaks and leaderboards, and a 3D clay mountain each learner climbs step by step. No jQuery. $129 a year; every purchase supports the Foundation.</p>
        </Link>
        <Link to="/kids-groups" className="card">
          <h2>Kids Groups</h2>
          <p>For WordPress + LearnDash: parents add their kids to your groups (no email needed), and each child gets a 3D world that grows as they learn. $129 a year; every purchase supports the Foundation.</p>
        </Link>
        <Link to="/enhanced-surveys" className="card">
          <h2>Enhanced Surveys</h2>
          <p>For WordPress + LearnDash: a quiz becomes a real survey, with a category tree, charts in your colours, show-if questions and next steps for each learner. $129 a year; every purchase supports the Foundation.</p>
        </Link>
        <Link to="/video-notes" className="card">
          <h2>Video Notes</h2>
          <p>For WordPress + LearnDash: learners ask the coach about the exact moment of a lesson video, with to-dos that tick themselves and sessions. $129 a year; every purchase supports the Foundation.</p>
        </Link>
        <Link to="/enhanced-dashboard" className="card">
          <h2>Enhanced Dashboard</h2>
          <p>For WordPress + LearnDash: everything about your learners on one screen, with what needs attention in plain words, and a dashboard for managers, group leaders and learners. $129 a year; every purchase supports the Foundation.</p>
        </Link>
        <Link to="/h5p-gating-scoring" className="card">
          <h2>H5P Gating & Scoring</h2>
          <p>For WordPress + LearnDash: every way forward stays locked until the H5P is done, and H5P scores count. $129 a year; every purchase supports the Foundation.</p>
        </Link>
        <Link to="/mark-complete-gate" className="card">
          <h2>Mark Complete Gate</h2>
          <p>Free, for WordPress + LearnDash: Mark Complete stays locked until the learner has done the H5P.</p>
        </Link>
        <Link to="/certificate-verifier" className="card">
          <h2>Certificate Verifier</h2>
          <p>Free, for WordPress + LearnDash: a QR code on every certificate. Scan it: verified, expired or forged.</p>
        </Link>
        <a href="https://wordpress.org/plugins/aikellogg-certificate-designer-for-learndash/" className="card" target="_blank" rel="noopener noreferrer">
          <h2>Certificate Designer</h2>
          <p>Free, on WordPress.org, for WordPress + LearnDash: drag every line of a certificate where you want it, pick one of 30 printer-friendly designs, print in any language.</p>
        </a>
      </div>

      <h2>Direct links</h2>
      <ul className="plugin-links">
        {LINKS.map(([name, page, get, kind]) => (
          <li key={name}>
            <b>{name}</b>: {page ? <><Link to={page}>aikellogg.com/#{page}</Link> · </> : null}<a href={get} target="_blank" rel="noopener noreferrer">{kind === "buy" ? "Buy (Ko-fi)" : kind === "zip" ? "Download the zip" : "Get it on WordPress.org"}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
