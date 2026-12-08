// VideoNotes.jsx: the page of the premium WordPress plugin Video Notes for LearnDash ($129 a year, every purchase goes
// to the Foundation): notes and questions on the exact moment of a lesson video, to-dos with steps, and sessions.
import { Link } from "react-router-dom";
import BuyCard from "../components/BuyCard.jsx";
import Video from "../components/Video.jsx";

const VIDEO = "5FJKMyPu1oA"; // the Coffee at Home demo (2:32)

const NAME = "Video Notes for LearnDash";

export default function VideoNotes() {
  return (
    <div className="detail sa">
      <p className="kicker">WordPress plugin · for LearnDash</p>
      <h1>
        Video Notes <span className="sa-green">for LearnDash</span>
      </h1>
      <p className="lead">
        Notes on the exact moment of a lesson video. A learner asks the coach about just that part, the coach plays it on a
        loop and answers, and every note and to-do waits on one page, ready to open at that moment.
      </p>

      <Video
        id={VIDEO}
        title="Video Notes for LearnDash: Ask About the Exact Moment of a Lesson Video"
        caption="Maya asks Coach Theo about 7 seconds of an espresso lesson, then her to-dos, a survey, a session, and how it works with Enhanced Surveys, Summit Gamification and Enhanced Dashboard (2:32)."
      />

      <BuyCard name={NAME} />

      <h2>It opens by itself: IN and OUT</h2>
      <p>
        Press play in a lesson video and Video Notes opens beside it. Where the video starts is IN; where you pause is OUT. Fine
        tune either one, loop the part, or mark it with the keyboard.
      </p>
      <img className="sa-shot" src="img/vn-inout.jpg" alt="Lesson 3: Espresso playing, and Video Notes beside it with IN 0:21.90." />

      <h2>Ask the coach about exactly that part</h2>
      <p>
        Give it a title and a question, and send it to the group leader, or keep it as a note to yourself. The coach finds it in
        their inbox, plays just the clip on a loop, and answers in words or with a clip of their own.
      </p>
      <div className="kg-two">
        <img className="sa-shot" src="img/vn-ask.jpg" alt="Maya's clip: My shots take 18 seconds, sent to Coach Theo." />
        <img className="sa-shot" src="img/vn-answer.jpg" alt="Coach Theo's answer to the clip." />
      </div>

      <h2>My Notes: everything in one place</h2>
      <p>
        Every note, clip and to-do from every course on one page. <b>Open at this moment</b> takes the learner back to the
        lesson with the part already looping.
      </p>
      <div className="kg-two">
        <img className="sa-shot" src="img/vn-todos.jpg" alt="My Notes: to-dos with their steps." />
        <img className="sa-shot" src="img/vn-moment.jpg" alt="The lesson opened looping 0:30.50 to 0:37.80." />
      </div>

      <h2>To-dos that tick themselves</h2>
      <ul>
        <li><b>Steps:</b> each to-do has steps, like Watch the clip, Try it yourself, Write what you noticed.</li>
        <li><b>Watch this part:</b> ticks itself when the learner has really watched it.</li>
        <li><b>Take the survey:</b> ticks itself when the survey is finished.</li>
        <li><b>Do something:</b> the learner ticks it, and the coach sees it.</li>
      </ul>
      <div className="kg-two">
        <img className="sa-shot" src="img/vn-ticked.jpg" alt="Watched: 1 of 3 steps done, then 2 of 3." />
        <img className="sa-shot" src="img/vn-survey.jpg" alt="The Milk & Latte Art Check finished, and its to-do done by itself." />
      </div>

      <h2>Sessions with the coach</h2>
      <p>
        In person or by WhatsApp video, booked by the learner or the coach, with an email, a calendar file and reminders.
      </p>
      <img className="sa-shot cl-narrow" src="img/vn-session.jpg" alt="A session with Coach Theo: Saturday at 10:00, in person, at the café counter." />

      <h2>Better together</h2>
      <ul>
        <li>
          <Link to="/enhanced-surveys">Enhanced Surveys for LearnDash</Link>: survey results become next steps, as to-dos on My
          Notes.
        </li>
        <li>
          <Link to="/summit-gamification">Summit Gamification</Link>: every to-do step and session is on the learner's trail up
          the mountain, with points and badges.
        </li>
        <li>
          <b>Enhanced Dashboard:</b> group leaders see every to-do with its steps, and the sessions coming up.
        </li>
      </ul>
      <div className="kg-two">
        <img className="sa-shot" src="img/vn-summit.jpg" alt="Summit Gamification: Maya's trail up the mountain." />
        <img className="sa-shot" src="img/vn-dashboard.jpg" alt="Enhanced Dashboard: To-dos, with one opened and its steps." />
      </div>

      <BuyCard name={NAME} compact />

      <p className="fine">
        LearnDash is a trademark of its owner. This plugin is independent: it is not made or endorsed by LearnDash. Made by
        Patrick Kellogg, founder of eLearning Complete (no longer affiliated with it).
      </p>
    </div>
  );
}
