// SpacedRepetition.jsx: the page of the premium WordPress plugin Adaptive Spaced Repetition for LearnDash ($129 a year,
// every purchase goes to the Foundation).
import { Link } from "react-router-dom";
import BuyCard from "../components/BuyCard.jsx";
import Video from "../components/Video.jsx";

const VIDEO = "GdeWlswquf0"; // "LearnDash, Liberated" (4:26)

const NAME = "Adaptive Spaced Repetition for LearnDash";

export default function SpacedRepetition() {
  return (
    <div className="detail sa">
      <p className="kicker">WordPress plugin · for LearnDash</p>
      <h1>
        Adaptive Spaced Repetition <span className="sa-green">for LearnDash</span>
      </h1>
      <p className="lead">
        One quiz that keeps asking until each question is learned. A missed question comes right back, a little different;
        a known one comes back later and later. Made for learners who find it hard to stay focused, and good for everyone.
      </p>

      <Video
        id={VIDEO}
        title="LearnDash, Liberated: Quizzes That Adapt to Every Learner"
        caption="LearnDash quizzes were carved in stone. Watch Emily hear and say her Spanish flashcards, then take a quiz that adapts to her (4:26)."
      />

      <BuyCard name={NAME} />

      <div className="card">
        <h2>Try it free first</h2>
        <p>
          <b>AIKellogg Repeat Until Learned for LearnDash</b> is the free, simpler version: one LearnDash quiz that keeps
          asking until every question is answered right, the answers kept on the server. Version 1.0.0, for WordPress 6.2 and
          up with LearnDash. Copyright © 2026 Patrick Kellogg, free under the GNU GPL (version 2 or later).
        </p>
        <p>
          <a className="btn" href="downloads/aikellogg-repeat-until-learned-for-learndash.zip" download>
            Download the free plugin (zip, 30 KB)
          </a>
        </p>
        <p className="fine">In WordPress: Plugins, Add New, Upload Plugin, choose the zip, Install Now, then Activate.</p>
      </div>

      <img className="sa-hero" src="img/asr-done.jpg" alt="The end of a quiz: You know all 5! 13 questions asked, 3 of 5 right the first time, next review tomorrow." />

      <h2>Why a normal quiz isn't enough</h2>
      <p>
        A LearnDash quiz asks each question once and gives a score. A learner who misses a question sees the answer once and
        moves on, and a learner who struggles to stay focused gets a long page of questions all at once. A score of 60%
        means 40% of it was never learned.
      </p>

      <h2>How it works</h2>
      <p>
        It follows Paul Pimsleur's <b>graduated interval recall</b> ("A Memory Schedule", 1967): remember something just as
        you are about to forget it, and the gap before you forget it grows each time.
      </p>
      <div className="sa-steps">
        <div>
          <b>1</b>
          <h3>A few at a time</h3>
          <p>Three questions are in play at once. As one is learned, the next comes in, the most important first.</p>
        </div>
        <div>
          <b>2</b>
          <h3>Until it's learned</h3>
          <p>Right: it comes back after 2 questions, then 4, 8, 16. Missed: it comes back after one other question, and its count starts again.</p>
        </div>
        <div>
          <b>3</b>
          <h3>Then for good</h3>
          <p>When every question is learned, LearnDash records a pass. Reviews come back after 1 day, 5 days, 25 days, 4 months and 2 years.</p>
        </div>
      </div>

      <img className="sa-shot cl-narrow" src="img/asr-missed.jpg" alt="Not quite. The answer, in order: Sine, Triangle, Square, Sawtooth. It comes back in a moment, a little different." />

      <h2>A little different every time</h2>
      <ul>
        <li><b>Easier after a miss:</b> fewer choices, how many are right, the first letters, the first item already in place, or one pair given.</li>
        <li><b>Harder once known:</b> a choice question that has been right asks to type the answer: recall, not just recognize. Stuck? "Show me the choices".</li>
        <li><b>Other wordings</b> of each question take turns, so learners learn the idea, not the sentence.</li>
        <li><b>Choices shuffled</b> every time.</li>
      </ul>
      <img className="sa-shot cl-narrow" src="img/asr-type.jpg" alt="Type the answer, with a Show me the choices link." />
      <img className="sa-shot cl-narrow" src="img/asr-fewer.jpg" alt="Fewer choices this time, after a miss." />

      <h2>Weighted questions</h2>
      <p>
        Give each question a weight on the quiz edit screen. <b>Normal</b>: right 2 times in a row. <b>Important</b>: 3.{" "}
        <b>Key</b>: 4. <b>Must know</b>: 5. The heaviest come first, and a Normal question right the first time counts as
        learned, so no one repeats what they already know.
      </p>

      <h2>Easy to stay with</h2>
      <ul>
        <li>One question at a time, big targets, number keys for the choices.</li>
        <li><b>Read aloud</b>, <b>Focus</b> (full screen) and a gentle <b>break</b> suggestion every 10 minutes (you choose).</li>
        <li>The place is saved after every answer, on any device: <b>Stop for now</b> any time.</li>
        <li>A <b>My progress</b> page (shortcode or block): each quiz, each question's place on the ladder, and <b>Review now</b> when reviews are due.</li>
      </ul>

      <h2>For everyone, or only for those who need it</h2>
      <p>
        Turn it on for a quiz for everyone, or only for learners marked "needs spaced repetition" (on their profile, or by a
        group leader in the report). Everyone else gets the normal LearnDash quiz.
      </p>

      <h2>A report for you and your group leaders</h2>
      <p>Each learner and quiz: where they are, questions asked, right the first time, time, the hardest questions, and when reviews come back. Group leaders see their own groups.</p>
      <img className="sa-shot" src="img/asr-report.jpg" alt="The Spaced Repetition report: Sam Rivera, Oscillators check, learned, 13 questions asked, 3 of 5 right the first time, the hardest questions, next review." />

      <h2>What it works with</h2>
      <ul>
        <li><b>Questions:</b> single choice, multiple choice, free answer, sorting, matching and fill in the blanks (Assessment and essay questions have no right answer and are left out).</li>
        <li><b>Counts in LearnDash:</b> lessons, topics, courses and certificates complete as usual.</li>
        <li><b>Answers stay on the server:</b> the browser never gets the answer key (as with <Link to="/secure-answers-for-h5p">Secure Answers for H5P</Link>).</li>
      </ul>

      <BuyCard name={NAME} compact />

      <p className="fine">
        LearnDash is a trademark of its owner. This plugin is independent: it is not made or endorsed by LearnDash. Pimsleur
        is a trademark of its owner; the method is from Paul Pimsleur's 1967 paper. Made by Patrick Kellogg, founder of
        eLearning Complete (no longer affiliated with it).
      </p>
    </div>
  );
}
