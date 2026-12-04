// LmsPlugins.jsx: the WordPress (LearnDash) and Moodle plugins in one place; each has its own page.
import { Link } from "react-router-dom";

// [name, its page here, where to get it, what that link is]
const LINKS = [
  ["AIKellogg Viewer for H5P (WordPress)", "/viewer-for-h5p", "https://wordpress.org/plugins/aikellogg-viewer-for-h5p/", "WordPress.org"],
  ["Viewer for H5P (Moodle)", "/viewer-for-h5p", "https://github.com/pfkellogg/moodle-local_viewerforh5p/releases/latest/download/moodle-local_viewerforh5p.zip", "zip"],
  ["AIKellogg Mark Complete Gate (WordPress)", "/mark-complete-gate", "https://wordpress.org/plugins/aikellogg-mark-complete-gate/", "WordPress.org"],
  ["Mark Complete Gate (Moodle)", "/mark-complete-gate", "https://github.com/pfkellogg/moodle-local_markcompletegate/releases/latest/download/moodle-local_markcompletegate.zip", "zip"],
  ["Certificate ID & QR Verifier (WordPress)", "/certificate-verifier", "https://github.com/pfkellogg/certificate-id-qr-verifier-for-learndash/releases/latest/download/certificate-id-qr-verifier-for-learndash.zip", "zip"],
  ["Secure Answers for H5P (WordPress, Moodle)", "/secure-answers-for-h5p", "https://ko-fi.com/aikellogg", "buy"],
  ["Certificate Library for LearnDash (WordPress)", "/certificate-library", "https://ko-fi.com/aikellogg", "buy"],
];

export default function LmsPlugins() {
  return (
    <div className="home">
      <p className="kicker">WordPress · LearnDash · Moodle™ · H5P</p>
      <h1>LMS plugins</h1>
      <p className="lead">Plugins for course builders on WordPress (LearnDash) and Moodle: H5P you can trust, and certificates anyone can check.</p>
      <div className="cards">
        <Link to="/viewer-for-h5p" className="card">
          <h2>AIKellogg Viewer for H5P</h2>
          <p>Free, for WordPress and Moodle: see every question and answer in the H5P content on a page, the right ones marked.</p>
        </Link>
        <Link to="/secure-answers-for-h5p" className="card">
          <h2>Secure Answers for H5P</h2>
          <p>For WordPress and Moodle: keeps H5P's correct answers on the server, so H5P can be used for real tests. Every purchase supports the Foundation.</p>
        </Link>
        <Link to="/mark-complete-gate" className="card">
          <h2>Mark Complete Gate</h2>
          <p>Free, for WordPress + LearnDash: Mark Complete stays locked until the learner has done the H5P.</p>
        </Link>
        <Link to="/certificate-library" className="card">
          <h2>Certificate Library</h2>
          <p>For WordPress + LearnDash: every certificate saved the moment it's earned, emailed to the learner and copies, and verifiable. Every purchase supports the Foundation.</p>
        </Link>
        <Link to="/certificate-verifier" className="card">
          <h2>Certificate Verifier</h2>
          <p>Free, for WordPress + LearnDash: a QR code on every certificate. Scan it: verified, expired or forged.</p>
        </Link>
      </div>

      <h2>Direct links</h2>
      <ul className="plugin-links">
        {LINKS.map(([name, page, get, kind]) => (
          <li key={name}>
            <b>{name}</b>: <Link to={page}>aikellogg.com/#{page}</Link> · <a href={get} target="_blank" rel="noopener noreferrer">{kind === "buy" ? "Buy (Ko-fi)" : kind === "zip" ? "Download the zip" : "Get it on WordPress.org"}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
