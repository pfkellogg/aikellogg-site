// Fm1KnobsGb.jsx: the page of FM-1 Knobs for GarageBand, a paid Audio Unit plug-in ($15 once) whose eight dials turn the
// M-VAVE FM-1's own knobs from GarageBand. Every purchase goes to the Foundation (through its Ko-fi page).
import { Link } from "react-router-dom";
import BuyCard from "../components/BuyCard.jsx";

const NAME = "FM-1 Knobs for GarageBand";
const WHAT = "The installer and its updates come to your email. Use it on all your own Macs.";

export default function Fm1KnobsGb() {
  return (
    <div className="detail sa">
      <p className="kicker">Audio Unit plug-in for the Mac · for the M-VAVE FM-1</p>
      <h1>
        FM-1 Knobs <span className="sa-green">for GarageBand</span>
      </h1>
      <p className="lead">
        Eight dials in GarageBand turn the FM-1's own tiny knobs. Draw your knob moves on the automation line, press play, and
        the FM-1 follows by itself.
      </p>

      <BuyCard name={NAME} price="$15" per="once" what={WHAT} />

      <h2>What it does</h2>
      <div className="sa-steps">
        <div>
          <b>1</b>
          <h3>Add the plug-in</h3>
          <p>
            Put FM-1 Knobs on a software instrument track. It brings eight dials: SELECT, ALGORITHM, KNOB 1 to 4, PRESETS and
            MASTER. Four of them sit right on GarageBand's Smart Controls.
          </p>
        </div>
        <div>
          <b>2</b>
          <h3>Turn a dial</h3>
          <p>The FM-1's real knob turns, as if your hand did it. Watch it happen on the FM-1's screen.</p>
        </div>
        <div>
          <b>3</b>
          <h3>Automate it</h3>
          <p>Show the track's automation, pick a dial, and draw its moves. Press play: the FM-1 follows.</p>
        </div>
      </div>

      <h2>What you need</h2>
      <ul>
        <li>An M-VAVE FM-1 connected by USB.</li>
        <li>
          A Mac with GarageBand 10.4 or newer (tested on GarageBand 10.4.14, on an Apple Silicon Mac). The plug-in talks to
          the FM-1 by itself: no MIDI setup. It is a standard Audio Unit, so it should work in Logic Pro too, but Logic is not
          tested yet.
        </li>
        <li>
          A <Link to="/make-big-screen">Big Screen firmware</Link> on the FM-1: SLOOP, the fm1-base firmwares and the others
          on the Big Screen FWs page (free). The plug-in speaks both Big Screen languages.
        </li>
        <li>
          Watch the FM-1's screen at full size with the free <Link to="/fm1-big-screen">FM-1 Big Screen</Link> app while you
          turn the dials.
        </li>
      </ul>

      <h2>Setting up</h2>
      <ol>
        <li>
          Open "FM-1 Knobs Installer". The first time, your Mac says it can't check the developer: open System Settings,
          Privacy &amp; Security, and click Open Anyway. Then install.
        </li>
        <li>
          In GarageBand, on a software instrument track, open Smart Controls, then Plug-ins. Click the instrument slot and
          choose AU Instruments, AIKellogg, FM-1 Knobs.
        </li>
        <li>Turn a dial. To record moves, press A, pick a dial (KNOB 2, say) on the track, and click points on its line.</li>
      </ol>
      <p>
        One thing to know: the dials turn the FM-1's knob by the amount you move them; they don't set an exact position. If
        a dial moves very fast, the FM-1 speeds up a little, so it can end up a few steps from where the dial says.
      </p>

      <p>
        Using Ableton Live or FL Studio? There is <Link to="/fm1-knobs">FM-1 Knobs for Live</Link> and{" "}
        <Link to="/fm1-knobs-fl">FM-1 Knobs for FL Studio</Link>.
      </p>

      <BuyCard name={NAME} price="$15" per="once" what={WHAT} compact />

      <p className="fine">
        Copyright © 2026 Patrick Kellogg. M-VAVE and FM-1 are trademarks of their owner; GarageBand, Logic Pro and Mac are
        trademarks of Apple Inc. FM-1 Knobs for GarageBand is independent: it is not made or endorsed by either.
      </p>
    </div>
  );
}
