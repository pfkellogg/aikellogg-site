// GatingScoring.jsx: the page of the premium WordPress plugin H5P Gating & Scoring for LearnDash ($129 a year, every
// purchase goes to the Foundation).
import { Link } from "react-router-dom";
import BuyCard from "../components/BuyCard.jsx";

const NAME = "H5P Gating & Scoring for LearnDash";

export default function GatingScoring() {
  return (
    <div className="detail sa">
      <p className="kicker">WordPress plugin · for LearnDash + H5P</p>
      <h1>
        H5P Gating & Scoring <span className="sa-green">for LearnDash</span>
      </h1>
      <p className="lead">
        Learners can't move on until the H5P on the page is done, and H5P scores count in LearnDash. Every way forward is
        locked, not just one button.
      </p>

      <BuyCard name={NAME} />

      <h2>The problem</h2>
      <p>
        LearnDash doesn't know whether a learner did the H5P on a lesson. Mark Complete, Start Quiz, the quiz link and Next
        Lesson all work whether the activity was done or skipped, and an H5P score never reaches the grade.
      </p>

      <h2>Every way forward, locked</h2>
      <div className="sa-steps">
        <div>
          <b>1</b>
          <h3>Mark Complete</h3>
          <p>Stays locked until the H5P on the page is done (and passed, if you ask for a minimum score).</p>
        </div>
        <div>
          <b>2</b>
          <h3>Quizzes</h3>
          <p>The Start Quiz button and the links to a quiz step wait too, and so does Next on each quiz question that holds an H5P.</p>
        </div>
        <div>
          <b>3</b>
          <h3>Next Lesson</h3>
          <p>The forward Next Lesson / Next Topic link is locked; Previous and Back to Course never are.</p>
        </div>
      </div>

      <h2>Scores that count</h2>
      <p>H5P inside LearnDash quizzes is scored, so interactive content becomes part of the grade instead of decoration.</p>
      <p>
        <strong>A word on best practice.</strong> Putting standard H5P scores into LearnDash grades is not considered best
        practice for anything that counts. H5P sends every correct answer to the learner's browser (Viewer for H5P shows
        them in one click), and the score is worked out in the browser and sent as a message that can be faked from the
        developer tools. So the quiz score, pass mark, course completion and certificate would rest on something the
        learner controls. Use it for practice and low-stakes quizzes; for grades, pair it with{' '}
        <a href="#/secure-answers-for-h5p">Secure Answers for H5P</a>, which keeps the answers on the server and checks them there.
      </p>

      <h2>No whitelist</h2>
      <p>
        Many H5P gating plugins keep a list of "interactive" content types and skip the rest, so a type not on the list (a new
        one, say) lets learners through. This one finds out at run time what each H5P on the page reports. Display-only
        content (Accordion, Image, Timeline, Dialog Cards) reports nothing, so by default the learner's work is watched on
        the page: every Accordion panel opened, every Dialog Card turned, the Audio or Video played to the end. Or set it to
        "Doesn't count", and it never locks anything and the progress count leaves it out: "0 of 2", not "0 of 3".
      </p>

      <h2>Easy to set up</h2>
      <ul>
        <li><b>Site-wide defaults</b> under Settings: require passing, the minimum score, show progress.</li>
        <li>A <b>block</b> on any lesson or topic that uses those defaults, or its own.</li>
        <li><b>Quizzes need nothing:</b> per-question gating and scoring load on quiz pages by themselves.</li>
        <li>Locked controls share one clear, neutral look, whatever your theme's colors.</li>
        <li>Moving from the elc-h5p-learndash plugin? Completions carry over.</li>
      </ul>

      <div className="fix">
        <p className="kicker">Free and simpler</p>
        <h3>Only need Mark Complete locked?</h3>
        <p>
          <Link to="/mark-complete-gate">Mark Complete Gate</Link> is free on WordPress.org and Moodle: it locks Mark
          Complete until the H5P is done. H5P Gating & Scoring locks every way forward and brings the scores into LearnDash.
        </p>
      </div>

      <BuyCard name={NAME} compact />

      <p className="fine">
        H5P is a registered trademark of H5P Group and LearnDash is a trademark of its owner. This plugin is independent: it is
        not made or endorsed by either. Made by Patrick Kellogg, founder of eLearning Complete (no longer affiliated with it).
      </p>
    </div>
  );
}
