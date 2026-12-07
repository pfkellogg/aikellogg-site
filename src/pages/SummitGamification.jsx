// SummitGamification.jsx: the page of the premium WordPress plugin Summit Gamification for LearnDash ($129 a year,
// every purchase goes to the Foundation).
import { Link } from "react-router-dom";
import BuyCard from "../components/BuyCard.jsx";

const NAME = "Summit Gamification for LearnDash";

export default function SummitGamification() {
  return (
    <div className="detail sa">
      <p className="kicker">WordPress plugin · for LearnDash</p>
      <h1>
        Summit Gamification <span className="sa-green">for LearnDash</span>
      </h1>
      <p className="lead">
        Every course is a mountain. Each learner climbs it step by step: a little clay climber hops up the trail to where
        they are, and the summit flag waits at the top. Points, camps, streaks, badges and leaderboards come with it, and
        it stays fast: no jQuery.
      </p>

      <img
        className="sa-hero"
        src="img/summit-mountain.jpg"
        alt="A 3D clay mountain with a trail to a summit flag. A clay climber stands halfway up beside the next step; done steps are bright, the rest are pale."
      />

      <BuyCard name={NAME} />

      <h2>A trail made of the real course</h2>
      <div className="sa-steps">
        <div>
          <b>1</b>
          <h3>Course steps</h3>
          <p>Every lesson, topic and quiz, in the course's own order, is a step on the trail. The final quiz is the last climb before the summit.</p>
        </div>
        <div>
          <b>2</b>
          <h3>To-dos and sessions</h3>
          <p>With <Link to="/lms-plugins">ClipTalk</Link>, a learner's to-do steps and sessions join the trail, right after the lesson they were made on.</p>
        </div>
        <div>
          <b>3</b>
          <h3>Step by step</h3>
          <p>The climber hops up one step at a time to where the learner is. Done steps glow, the next one bounces. Click a step to go to it.</p>
        </div>
      </div>

      <h2>It looks hand-made</h2>
      <p>
        Clay with thumbprints, a snow cap, trees, rocks, a lake and drifting clouds, moving "on twos" like stop-motion
        animation. Learners can turn the mountain with a finger or the mouse. Anyone who asks their device for less motion
        gets a still mountain, and the trail is always there as a plain list too.
      </p>

      <h2>Points, camps, streaks, badges, leaderboards</h2>
      <ul>
        <li><b>Points</b> for lessons, topics, passed quizzes (a bonus for a great score), courses, to-do steps and sessions. Each thing pays once.</li>
        <li><b>Camps</b> instead of levels: Base Camp, Camp 1, Camp 2, Camp 3, High Camp, Summit. Rename them, change the points.</li>
        <li><b>Streaks:</b> days in a row of learning.</li>
        <li><b>Badges:</b> First Step, Sharp Eye, Summiteer, Week on the Trail, Mountain Habit, Packed and Ready, Rope Team, Top Camp. Rename them or use your own pictures.</li>
        <li><b>Leaderboards</b> for the site, a course or a group: all time, this month or this week. Learners can hide their name.</li>
        <li>A small note when points, a badge or a new camp come in.</li>
      </ul>

      <h2>Lean and fast</h2>
      <ul>
        <li><b>No jQuery.</b> One small script and stylesheet, only on the pages that use it.</li>
        <li>The 3D engine (three.js) comes with the plugin and loads only when the mountain scrolls into view. It draws only when something changes and stops when it is off screen.</li>
        <li>Points live in one small, indexed table, and totals are kept ready, so pages never add up a learner's history.</li>
        <li>Already have learners? One click gives them points for what they finished before.</li>
      </ul>

      <h2>Easy to set up</h2>
      <ul>
        <li>Put <code>[summit]</code> or the <b>Summit Dashboard</b> block on a page, and <code>[summit_leaderboard]</code> or the <b>Summit Leaderboard</b> block wherever you like.</li>
        <li>All settings on one screen: LearnDash LMS › Summit.</li>
      </ul>

      <BuyCard name={NAME} compact />

      <p className="fine">
        LearnDash is a trademark of its owner. This plugin is independent: it is not made or endorsed by LearnDash. three.js
        is MIT-licensed. Made by Patrick Kellogg, founder of eLearning Complete (no longer affiliated with it).
      </p>
    </div>
  );
}
