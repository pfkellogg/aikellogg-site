// KidsGroups.jsx: the page of the premium WordPress plugin Kids Groups for LearnDash ($129 a year, every purchase goes
// to the Foundation): parents add their kids to LearnDash groups, and each child gets My world, a 3D world that grows.
import BuyCard from "../components/BuyCard.jsx";
import Video from "../components/Video.jsx";

const VIDEO = "W-7zHnub9Eg"; // "My World!" (1:54)

const NAME = "Kids Groups for LearnDash";

export default function KidsGroups() {
  return (
    <div className="detail sa">
      <p className="kicker">WordPress plugin · for LearnDash</p>
      <h1>
        Kids Groups <span className="sa-green">for LearnDash</span>
      </h1>
      <p className="lead">
        Parents add their own kids to your LearnDash groups: a first name and a password, no email needed. And every child
        gets <b>My world</b>, a 3D world they choose that grows as they learn.
      </p>

      <Video
        id={VIDEO}
        title="My World! Kids Watch Their Own 3D World Grow as They Learn"
        caption="Leo picks Dino Island, finishes his lessons and watches the eggs hatch. Then the grown-ups' page (1:54)."
      />

      <BuyCard name={NAME} />

      <h2>For kids: My world</h2>
      <p>Each child picks a world. They can change it any time, and everything they've earned comes along.</p>
      <img className="sa-shot cl-narrow" src="img/kg-pick.jpg" alt="Pick your world! Dino Island, Space Base or Magic Garden." />
      <div className="sa-steps">
        <div>
          <b>1</b>
          <h3>Lessons hatch</h3>
          <p>Every finished lesson hatches a dinosaur, launches a rocket or blooms a flower with a butterfly.</p>
        </div>
        <div>
          <b>2</b>
          <h3>Quizzes add stars</h3>
          <p>Every passed quiz drops a gold star into the sky.</p>
        </div>
        <div>
          <b>3</b>
          <h3>Courses add a prize</h3>
          <p>A finished course brings a treasure chest, a flag planet or a castle.</p>
        </div>
      </div>
      <img className="sa-shot" src="img/kg-dino.jpg" alt="Dino Island: dinosaurs hatched from lessons, eggs still waiting, gold stars and a treasure chest." />

      <h2>What's new? Tap and see</h2>
      <p>
        When a child comes back after learning, a big button says <b>Tap to see what's new!</b> The new eggs hatch one by one
        with confetti, then the stars fall in, then the prize. Tap a dinosaur and it jumps, roars and shows the name of the
        lesson it came from. Drag to spin the world around.
      </p>
      <img className="sa-shot" src="img/kg-tap.jpg" alt="Tapping a dinosaur: it shows its lesson, High and Low." />
      <div className="kg-two">
        <img className="sa-shot" src="img/kg-space.jpg" alt="Space Base: rockets circle the moon." />
        <img className="sa-shot" src="img/kg-garden.jpg" alt="Magic Garden: flowers, a rainbow and a castle." />
      </div>
      <ul>
        <li><b>Sounds made in the page:</b> pops, roars and chimes, with a Sound button to turn them off.</li>
        <li><b>Gentle:</b> no ads, no chat, nothing to buy, nothing to lose. A world only grows.</li>
        <li><b>Calm when asked:</b> with "reduce motion" on, nothing moves by itself. A short text under the world always says what's in it.</li>
        <li><b>Works on tablets and phones:</b> tap and drag.</li>
      </ul>

      <h2>For grown-ups: My kids</h2>
      <p>
        Put the <code>[kids_groups]</code> shortcode on a page. A parent signs in and adds a child with a first name and a
        password. The plugin makes the username and shows it. Then the parent can:
      </p>
      <ul>
        <li>choose the child's groups, and change them later;</li>
        <li>see the child's progress in each course;</li>
        <li>peek at the child's world;</li>
        <li>set a new password when one is forgotten, or remove the child.</li>
      </ul>
      <img className="sa-shot cl-narrow" src="img/kg-parent.jpg" alt="My kids: Leo, Music Fun 100%, his groups, and See Leo's world." />
      <p>A parent sees only their own kids. A child who opens the page sees their world, and kids never see the WordPress admin area.</p>

      <h2>For you, the site owner</h2>
      <ul>
        <li>Choose which LearnDash groups parents may use.</li>
        <li>Choose how many kids each parent may add, and who counts as a parent (everyone, or one role).</li>
        <li>Put <code>[kids_world]</code> on any page to give children their world on its own page.</li>
        <li>Children are ordinary WordPress users in your LearnDash groups: lessons, quizzes, certificates and reports work as usual.</li>
      </ul>

      <BuyCard name={NAME} compact />

      <p className="fine">
        LearnDash is a trademark of its owner. This plugin is independent: it is not made or endorsed by LearnDash. Made by
        Patrick Kellogg, founder of eLearning Complete (no longer affiliated with it).
      </p>
    </div>
  );
}
