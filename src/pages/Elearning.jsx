// Elearning.jsx: eLearning Solutions: the WordPress (LearnDash) and Moodle plugins, and Hire me.
import { Link } from "react-router-dom";
import HireMe from "../components/HireMe.jsx";
import Video from "../components/Video.jsx";

// [page here, name, what it does, free or paid]
const WORDPRESS = [
  ["/certificate-verifier", "Certificate ID & QR Verifier", "A QR code and an ID on every LearnDash certificate. Scan it: verified, expired or forged. A photo snapshot stops students piggybacking on one profile. CEUs from Advanced Custom Fields.", "Free"],
  ["/viewer-for-h5p", "Viewer for H5P", "Every question and answer in your H5P content on one page, the right ones marked.", "Free"],
  ["/mark-complete-gate", "Mark Complete Gate", "Mark Complete stays locked until the learner has done the H5P.", "Free"],
  ["/secure-answers-for-h5p", "Secure Answers for H5P", "Keeps H5P's correct answers on the server, so a score can't be faked and H5P can be used for real tests.", "$129 a year"],
  ["/h5p-gating-scoring", "H5P Gating & Scoring", "Every way forward stays locked until the H5P is done, and H5P scores count.", "$129 a year"],
  ["/adaptive-spaced-repetition", "Adaptive Spaced Repetition", "One quiz that keeps asking until each question is learned, with reviews days later.", "$129 a year"],
  ["/enhanced-surveys", "Enhanced Surveys", "A quiz becomes a real survey: a category tree, charts in your colours, show-if questions, next steps.", "$129 a year"],
  ["/enhanced-dashboard", "Enhanced Dashboard", "Everything about your learners on one screen, for managers, group leaders and learners.", "$129 a year"],
  ["/video-notes", "Video Notes", "Learners ask the coach about the exact moment of a lesson video.", "$129 a year"],
  ["/summit-gamification", "Summit Gamification", "Points, badges, streaks and a 3D mountain each learner climbs.", "$129 a year"],
  ["/kids-groups", "Kids Groups", "Parents add their kids to your groups, and each child gets a 3D world that grows as they learn.", "$129 a year"],
];
const MOODLE = [
  ["/viewer-for-h5p", "Viewer for H5P", "Every question and answer in your H5P content on one page. On the Moodle Marketplace.", "Free"],
  ["/mark-complete-gate", "Mark Complete Gate", "Completion stays locked until the learner has done the H5P. On the Moodle Marketplace.", "Free"],
  ["/secure-answers-for-h5p", "Secure Answers for H5P", "Grades come from the server; forged H5P results are refused.", "$129 a year"],
];

function Cards({ list }) {
  return (
    <div className="cards">
      {list.map(([to, name, what, price]) => (
        <Link key={to + name} to={to} className="card">
          <h2>{name}</h2>
          <p>{what}</p>
          <p className={"price" + (price === "Free" ? " free" : "")}>{price}</p>
        </Link>
      ))}
    </div>
  );
}

export default function Elearning() {
  return (
    <div className="home">
      <p className="kicker">WordPress · LearnDash · Moodle™ · H5P</p>
      <h1>eLearning Solutions</h1>
      <p className="lead">Plugins for course builders, from Patrick Kellogg, who wrote the first certificate tracker for LearnDash twelve years ago. Every purchase supports the Patrick Kellogg Foundation for the Performing Arts.</p>

      <HireMe big />

      <h2 className="section">New: the free Certificate Verifier, every feature</h2>
      <Video id="oKOLbVaC-Ps" title="Every Feature of the Free LearnDash Certificate Verifier: QR Codes, CEUs, Photo Snapshots & More" caption="QR codes, CEUs from Advanced Custom Fields, photo snapshots against masquerading, and compatibility with what you already have (5:43)." />

      <h2 className="section">WordPress (LearnDash)</h2>
      <Cards list={WORDPRESS} />

      <h2 className="section">Moodle</h2>
      <Cards list={MOODLE} />

      <HireMe />

      <p><Link to="/lms-plugins">All direct download and buy links</Link></p>
    </div>
  );
}
