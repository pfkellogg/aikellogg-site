// EnhancedDashboard.jsx: the page of the premium WordPress plugin Enhanced Dashboard for LearnDash ($129 a year, every
// purchase goes to the Foundation): everything about LearnDash learners on one screen, a dashboard for each role.
import { Link } from "react-router-dom";
import BuyCard from "../components/BuyCard.jsx";
import Video from "../components/Video.jsx";

const VIDEO = "5qqfzVo-K6Q"; // the music-school demo (2:29)

const NAME = "Enhanced Dashboard for LearnDash";

export default function EnhancedDashboard() {
  return (
    <div className="detail sa">
      <p className="kicker">WordPress plugin · for LearnDash</p>
      <h1>
        Enhanced Dashboard <span className="sa-green">for LearnDash</span>
      </h1>
      <p className="lead">
        Everything that matters about your learners, on one screen, and the right dashboard for each person who opens it: the
        site manager, a group leader, or the learner.
      </p>

      <Video
        id={VIDEO}
        title="Enhanced Dashboard for LearnDash: Everything About Your Learners on One Screen"
        caption="A music school with 141 learners: the overview, the charts, people, groups, to-dos, sessions, the schedule, a group leader and a learner (2:29)."
      />

      <BuyCard name={NAME} />

      <h2>What needs attention, in plain words</h2>
      <p>
        Five numbers first: completion rate, active learners, courses completed, average quiz score and who needs a nudge. Then
        a list of what to look at: who stopped, where each course loses people, and a question whose answer key may be wrong.
      </p>
      <img className="sa-shot" src="img/ed-overview.jpg" alt="The overview: 21.5% completion, 101 active learners, and What needs attention." />

      <h2>The charts</h2>
      <p>
        Learners active each day, courses completed each week, where learners are in each course, how far they get step by
        step (the biggest drop in a darker bar), when they like to study, quizzes and their score spread.
      </p>
      <img className="sa-shot" src="img/ed-charts.jpg" alt="Where learners are in each course, step by step, and when learners study." />

      <h2>Questions: what trips learners up</h2>
      <p>
        Every quiz question, hardest first. Open one to see what learners chose. When stronger learners miss a question more
        often than weaker ones, it says so: check the answer key or the wording.
      </p>
      <img className="sa-shot" src="img/ed-questions.jpg" alt="A question opened: Pads 60%, Strings 26.7%, and Check the key or wording." />

      <h2>A list, and the details beside it</h2>
      <p>
        People, Groups and Courses are each a list with the chosen one's details beside it. Filter people by inactive,
        struggling, not started, on track or completed. A learner's page shows their progress next to their class, each course
        and where to continue, quiz scores, to-dos and study days.
      </p>
      <div className="kg-two">
        <img className="sa-shot" src="img/ed-people.jpg" alt="People: Isabella Tanaka, 55%, compared with her class." />
        <img className="sa-shot" src="img/ed-groups.jpg" alt="Groups: Medellín Evening Class, 40 people, 41 open to-dos." />
      </div>

      <h2>To-dos, sessions and a schedule</h2>
      <p>
        With <Link to="/video-notes">Video Notes for LearnDash</Link>, every to-do is on a timeline: made, due, time taken, a
        ring for each step done, and overdue, at risk or stuck flagged. Next steps from{" "}
        <Link to="/enhanced-surveys">Enhanced Surveys</Link> are there too. Sessions with a coach stay confidential: site
        managers see counts by group, never names they shouldn't. And a schedule for everyone, by month, week or agenda, with
        Add to my calendar.
      </p>
      <img className="sa-shot" src="img/ed-todos.jpg" alt="The to-do timeline, with a to-do's steps in a tooltip." />
      <div className="kg-two">
        <img className="sa-shot" src="img/ed-sessions.jpg" alt="Sessions: counts by group, and one booked session." />
        <img className="sa-shot" src="img/ed-schedule.jpg" alt="The schedule's week view, with a session's details." />
      </div>

      <h2>A dashboard for each role</h2>
      <ul>
        <li><b>Site managers:</b> Overview, People, Groups, Courses, To-dos, Sessions and Schedule, for everyone.</li>
        <li><b>Group leaders:</b> the same tabs, for their own groups only.</li>
        <li>
          <b>Learners:</b> put <code>[aiked_dashboard]</code> on a page and they get My progress, My courses, My to-dos, My
          sessions and My schedule.
        </li>
      </ul>
      <div className="kg-two">
        <img className="sa-shot" src="img/ed-leader.jpg" alt="A group leader's overview: Your groups, 40 learners." />
        <img className="sa-shot" src="img/ed-learner.jpg" alt="A learner's My to-dos on My progress." />
      </div>

      <h2>Download CSV</h2>
      <p>
        Following the filters on screen: learners and progress, quiz attempts, every question and answer (each learner's answer
        decoded into words, next to the right one, for every question type), question analysis, the activity log, to-dos, to-do
        steps and, with <Link to="/h5p-gating-scoring">H5P Gating & Scoring</Link>, H5P activities.
      </p>
      <img className="sa-shot cl-narrow" src="img/ed-csv.jpg" alt="The Download CSV menu: nine files." />

      <BuyCard name={NAME} compact />

      <p className="fine">
        LearnDash is a trademark of its owner. This plugin is independent: it is not made or endorsed by LearnDash. Made by
        Patrick Kellogg, founder of eLearning Complete (no longer affiliated with it).
      </p>
    </div>
  );
}
