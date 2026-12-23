// NewLook.jsx: FM-1 Big Screen 1.4 beta, the new look (#/new-look): the app now looks like the wooden FM-1 Big Screen.
import { Link } from "react-router-dom";

const BETA = "https://github.com/pfkellogg/fm1-big-screen/releases/tag/v1.4.0-beta";
const STABLE = "https://github.com/pfkellogg/fm1-big-screen/releases/latest";

export default function NewLook() {
  return (
    <div className="detail sa">
      <p className="kicker">FM-1 Big Screen 1.4 · beta</p>
      <h1>
        Big Screen got <span className="sa-green">a new look</span>
      </h1>
      <p className="lead">
        FM-1 Big Screen now looks like the big screen in our wooden case: every button sorted into four labelled groups,
        real-looking faders and knobs, and one button that shows just the FM-1's screen, big. It's a beta: try it and tell
        me what you think.
      </p>

      <p>
        <a className="btn" href={BETA}>Get the 1.4 beta (Mac, Windows, Linux)</a>
      </p>
      <p>
        <b>Android:</b> the Android app with the new look is coming tomorrow.
      </p>

      <img src="img/new-look-app.jpg" alt="FM-1 Big Screen 1.4 beta: faders and buttons at the sides of the FM-1's screen, the FM-1's keys and knobs, and four groups of buttons below" style={{ width: "100%", borderRadius: 12 }} />

      <h2>What's new</h2>
      <ul>
        <li>
          <b>Four groups:</b> the buttons at the bottom are sorted into Screen, Sound, FM-1, and Language and help, each
          with its name in gold.
        </li>
        <li>
          <b>Switches you can see:</b> a switch that's on is lit teal with a small green light. Switches never change size,
          so a button doesn't move away from your mouse when you click it.
        </li>
        <li>
          <b>Real-looking controls:</b> faders like a MiniLab's, dark knobs with gold pointers, and buttons that light up
          yellow.
        </li>
        <li>
          <b>The figure button</b> (top right): click it to see just the FM-1's screen, as big as it goes. Click it again for
          the whole app. It remembers your choice.
        </li>
        <li>
          <b>Opens wide.</b> In a narrow window the four groups sit in two rows.
        </li>
      </ul>

      <h2>Where the look comes from</h2>
      <p>
        I designed a folding hardwood case for the FM-1: the whole lid is the big screen, and the FM-1 sits in the tray
        below, with brass knobs. Big Screen now looks like that screen.
      </p>
      <a href="wood-case/"><img src="img/new-look-case.jpg" alt="A folding wooden case: the lid shows FM-1 Big Screen, and the FM-1 sits in the tray below. Click to open the 3D case." style={{ width: "100%", maxWidth: 685, borderRadius: 12 }} /></a>
      <p>
        <a className="btn" href="wood-case/">Open the 3D wooden case</a> Turn it, fold the lid, and click the big screen.
      </p>

      <h2>It's a beta</h2>
      <p>
        Everything works as in 1.3.75: only the look is new. Some things may still change, and on a small screen the faders
        get tight. Want the version you know? <a href={STABLE}>FM-1 Big Screen 1.3.75</a> stays the main download. Both use
        the same settings.
      </p>
      <p>
        More about the app: <Link to="/fm1-big-screen">FM-1 Big Screen</Link>.
      </p>

      <p className="fine">
        Copyright © 2026 Patrick Kellogg. M-VAVE and FM-1 are trademarks of their owner; MiniLab is a trademark of Arturia.
        FM-1 Big Screen is independent: it is not made or endorsed by them.
      </p>
    </div>
  );
}
