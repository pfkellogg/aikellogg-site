// EnhancedSurveys.jsx: the page of the premium WordPress plugin Enhanced Surveys for LearnDash ($129 a year, every
// purchase goes to the Foundation): a LearnDash quiz with Likert questions becomes a real survey.
import BuyCard from "../components/BuyCard.jsx";
import Video from "../components/Video.jsx";

const VIDEO = "K_TFtYlm1p0"; // the Home Barista demo (2:34)

const NAME = "Enhanced Surveys for LearnDash";

export default function EnhancedSurveys() {
  return (
    <div className="detail sa">
      <p className="kicker">WordPress plugin · for LearnDash</p>
      <h1>
        Enhanced Surveys <span className="sa-green">for LearnDash</span>
      </h1>
      <p className="lead">
        Turn a LearnDash quiz with Likert questions into a real survey: categories as a tree, charts in your colours, score
        bands, questions that show only when they should, and next steps for each learner from their own results.
      </p>

      <Video
        id={VIDEO}
        title="Enhanced Surveys for LearnDash: Turn a Quiz Into a Real Survey"
        caption="A Home Barista Skills Check in a course called Coffee at Home: the editor, Maya's results and next steps, and Survey Results (2:34)."
      />

      <BuyCard name={NAME} />

      <h2>Categories as a tree</h2>
      <p>
        Beans, Brewing, Milk… and under Brewing: Pour-over, French press, Espresso, and under Espresso: Dialing in. As deep as
        you need. Drag a category to move it, or add one with <b>+ sub</b>. A category's score includes everything under it.
      </p>
      <img className="sa-shot" src="img/es-tree.jpg" alt="The survey editor: Beans, Brewing and Milk with their sub-categories." />

      <h2>Your colours</h2>
      <p>
        Pick a colour set for the charts: Bright, Ocean, Forest, Sunset, Rainbow, soft colours, high contrast, or your own
        eight, with a live preview. Apply one to a single survey from its editor, or to every survey at once.
      </p>
      <div className="kg-two">
        <img className="sa-shot" src="img/es-colourset.jpg" alt="Colour set: Sunset, applied to the survey's categories." />
        <img className="sa-shot" src="img/es-colours.jpg" alt="Survey colours: eight colour sets and a preview chart." />
      </div>

      <h2>Smarter questions</h2>
      <ul>
        <li><b>One question, several categories</b>, each with its own weight.</li>
        <li><b>Reverse scoring</b> for questions where agreeing means less.</li>
        <li><b>Show only if</b>: "I make espresso at home" is at least Neutral, then ask about the shots.</li>
        <li><b>Score bands</b> with your own names: Just starting, Getting there, Café level.</li>
      </ul>
      <img className="sa-shot" src="img/es-questions.jpg" alt="Questions with categories, weights and a Show only if rule." />

      <h2>Next steps from the results</h2>
      <p>
        Rules like "when Brewing › Espresso is Just starting": do something, meet with the learner's group leader, watch part
        of a lesson, or take another survey, each with a due date. With Video Notes for LearnDash on the site they become to-dos
        on the learner's My Notes page.
      </p>
      <img className="sa-shot" src="img/es-steps.jpg" alt="Next steps in the editor: do something, meet with someone, take another survey." />

      <h2>For the learner</h2>
      <p>Right after the quiz: a radial chart of every category, a bar for each with its band, and their next steps.</p>
      <div className="kg-two">
        <img className="sa-shot" src="img/es-results.jpg" alt="Maya's results: Beans 25%, Just starting, with a bar for each category." />
        <img className="sa-shot" src="img/es-nextsteps.jpg" alt="Your next steps: buy fresh beans, taste two roasts, meet your coach, take the milk survey." />
      </div>

      <h2>For you: Survey Results</h2>
      <p>
        The whole class on one chart, category averages and bands, a Likert grid for every question, the latest responses (click
        one for that learner's card), date filters and CSV export.
      </p>
      <img className="sa-shot" src="img/es-report.jpg" alt="Survey Results: 35 responses, the class chart and category averages." />
      <img className="sa-shot" src="img/es-learner.jpg" alt="One learner's card opened from the latest responses." />

      <BuyCard name={NAME} compact />

      <p className="fine">
        LearnDash is a trademark of its owner. This plugin is independent: it is not made or endorsed by LearnDash. Made by
        Patrick Kellogg, founder of eLearning Complete (no longer affiliated with it).
      </p>
    </div>
  );
}
