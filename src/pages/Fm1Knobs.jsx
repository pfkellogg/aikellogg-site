// Fm1Knobs.jsx: the page of FM-1 Knobs for Live, a paid Max for Live device ($15 once) that turns the M-VAVE FM-1's own knobs
// from Ableton Live. Every purchase goes to the Foundation (through its Ko-fi page).
import { Link } from "react-router-dom";
import BuyCard from "../components/BuyCard.jsx";

const NAME = "FM-1 Knobs for Live";
const WHAT = "The device and its updates come to your email. Use it on all your own computers.";

export default function Fm1Knobs() {
  return (
    <div className="detail sa">
      <p className="kicker">Max for Live device · for the M-VAVE FM-1</p>
      <h1>
        FM-1 Knobs <span className="sa-green">for Ableton Live</span>
      </h1>
      <p className="lead">
        Big dials in Live turn the FM-1's own tiny knobs. Record your knob moves as automation, and the FM-1 plays them back
        by itself, the same every time.
      </p>

      <BuyCard name={NAME} price="$15" per="once" what={WHAT} />

      <h2>What it does</h2>
      <div className="sa-steps">
        <div>
          <b>1</b>
          <h3>Drop it on a track</h3>
          <p>Put FM-1 Knobs for Live on the MIDI track that plays your FM-1. Notes pass straight through.</p>
        </div>
        <div>
          <b>2</b>
          <h3>Turn a dial</h3>
          <p>
            Seven big dials (SELECT, ALGORITHM, KNOB 1 to 4, PRESETS) and MASTER turn the FM-1's real knobs, as if your hand
            did it.
          </p>
        </div>
        <div>
          <b>3</b>
          <h3>Record it</h3>
          <p>Arm automation and move a dial. Live plays the moves back: a filter that opens at the chorus, every time.</p>
        </div>
      </div>

      <h2>What you need</h2>
      <ul>
        <li>An M-VAVE FM-1 connected by USB.</li>
        <li>Ableton Live 12.2 or newer: Live Suite, or Live Standard with Max for Live. Tested on a Mac; Windows should work but is not tested yet.</li>
        <li>
          A <Link to="/make-big-screen">Big Screen firmware</Link> on the FM-1: SLOOP, the fm1-base firmwares, SHRUB and the
          others on the Big Screen FWs page (free). The device speaks both Big Screen languages and picks the right one.
        </li>
        <li>
          Watch the FM-1's screen at full size with the free <Link to="/fm1-big-screen">FM-1 Big Screen</Link> app while you
          turn the dials.
        </li>
      </ul>

      <h2>Setting up</h2>
      <ol>
        <li>In Live's Settings, under Link, Tempo &amp; MIDI, turn on Track for your FM-1 under Output Ports. Each firmware names its port (SLOOP's is "Felucca", ANTHEM's is "ANTHEM FM-1").</li>
        <li>On a MIDI track, set MIDI To to the FM-1, and drop FM-1 Knobs for Live on the track.</li>
        <li>Leave Protocol on Both: it works with every Big Screen firmware.</li>
      </ol>

      <BuyCard name={NAME} price="$15" per="once" what={WHAT} compact />

      <p className="fine">
        Copyright © 2026 Patrick Kellogg. FM-1 Knobs for Live is not RemoteFM1, the free project that runs FM-1 firmware on a computer. M-VAVE and FM-1 are trademarks of their owner; Ableton, Live and Max for Live are
        trademarks of Ableton AG. FM-1 Knobs for Live is independent: it is not made or endorsed by either.
      </p>
    </div>
  );
}
