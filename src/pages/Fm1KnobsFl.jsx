// Fm1KnobsFl.jsx: the page of FM-1 Knobs for FL Studio, a paid FL Studio MIDI script ($15 once) that turns the M-VAVE FM-1's
// own knobs from FL Studio's MIDI Out dials. Every purchase goes to the Foundation (through its Ko-fi page).
import { Link } from "react-router-dom";
import BuyCard from "../components/BuyCard.jsx";

const NAME = "FM-1 Knobs for FL Studio";
const WHAT = "The script, the ready-made dials and their updates come to your email. Use them on all your own computers.";

export default function Fm1KnobsFl() {
  return (
    <div className="detail sa">
      <p className="kicker">FL Studio MIDI script · for the M-VAVE FM-1</p>
      <h1>
        FM-1 Knobs <span className="sa-green">for FL Studio</span>
      </h1>
      <p className="lead">
        Eight dials in FL Studio turn the FM-1's own tiny knobs. Record your knob moves as automation, and the FM-1 plays them
        back by itself.
      </p>

      <BuyCard name={NAME} price="$15" per="once" what={WHAT} />

      <h2>What it does</h2>
      <div className="sa-steps">
        <div>
          <b>1</b>
          <h3>Add the dials</h3>
          <p>
            One MIDI Out channel in FL Studio holds the dials: SELECT, ALGORITHM, KNOB 1 to 4, PRESETS and MASTER. Its notes
            play the FM-1 too.
          </p>
        </div>
        <div>
          <b>2</b>
          <h3>Turn a dial</h3>
          <p>The FM-1's real knob turns, as if your hand did it. Watch it happen on the FM-1's screen.</p>
        </div>
        <div>
          <b>3</b>
          <h3>Record it</h3>
          <p>Record notes and automation, move a dial, and FL plays your moves back. The FM-1 follows.</p>
        </div>
      </div>

      <h2>What you need</h2>
      <ul>
        <li>An M-VAVE FM-1 connected by USB.</li>
        <li>
          FL Studio 2024 or newer (tested on FL Studio 2026, Producer Edition, on a Mac). On a Mac, the IAC Driver that comes
          with macOS; on Windows, the free loopMIDI. Windows is not tested yet.
        </li>
        <li>
          A <Link to="/make-big-screen">Big Screen firmware</Link> on the FM-1: SLOOP, the fm1-base firmwares and the others
          on the Big Screen FWs page (free). The script speaks both Big Screen languages.
        </li>
        <li>
          Watch the FM-1's screen at full size with the free <Link to="/fm1-big-screen">FM-1 Big Screen</Link> app while you
          turn the dials.
        </li>
      </ul>

      <h2>Setting up</h2>
      <ol>
        <li>Put the script in Documents, Image-Line, FL Studio, Settings, Hardware, in its own folder "FM-1 Knobs for FL Studio".</li>
        <li>
          In Options, MIDI settings: give the IAC Driver's output Port 0, and give your FM-1's output Port 1 (each firmware
          names its port: SLOOP's is "Felucca"). Then pick the IAC Driver's input, set Controller type to "FM-1 Knobs for
          FL Studio", turn on Enable, and give it Port 1.
        </li>
        <li>Load the FM-1 Knobs dials (a ready-made MIDI Out channel) and turn a dial.</li>
      </ol>
      <p>
        One thing to know: the dials turn the FM-1's knob by the amount you move them; they don't set an exact position. If
        you turn a dial very fast, the FM-1 speeds up a little, so it can end up a few steps from where the dial says.
      </p>

      <p>
        Using Ableton Live? There is <Link to="/fm1-knobs">FM-1 Knobs for Live</Link>.
      </p>

      <BuyCard name={NAME} price="$15" per="once" what={WHAT} compact />

      <p className="fine">
        Copyright © 2026 Patrick Kellogg. M-VAVE and FM-1 are trademarks of their owner; FL Studio is a trademark of
        Image-Line. FM-1 Knobs for FL Studio is independent: it is not made or endorsed by either.
      </p>
    </div>
  );
}
