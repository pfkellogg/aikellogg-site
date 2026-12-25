// SerumGate.jsx: the Serum 2 course is hands-on, like the SHRUB course's Fm1Gate. Each lesson watches for FL Studio's
// "Serum Course Link" script (src/course/serumLink.js, over the IAC Driver / loopMIDI bus): until it answers with a
// Serum 2 in the project, the page says "Connect FL Studio to take this course", and the quiz, the exercises and Mark
// Complete stay closed (the lesson text stays readable). Once the browser has allowed MIDI for the site, the link is
// found by itself. The setup box explains the one-time setup. The link only reads Serum's knobs.
import { useState } from "react";
import { connectLink, flHeard, midiSupported, useSerumLink } from "./serumLink.js";

export const LINK_ZIP = import.meta.env.BASE_URL + "downloads/Serum-Course-Link.zip";

/** {plugin} once FL Studio answers with a Serum 2 in the project, else null. */
export function useSerum() {
  const l = useSerumLink();
  return l && /serum\s*2/i.test(l.plugin || "") ? l : null;
}

export function SerumSetup({ open = false }) {
  return (
    <details className="sc-setup" open={open}>
      <summary><b>Set up the Serum Course Link, once</b> (about 5 minutes)</summary>
      <p>The Serum Course Link is a small FL Studio script. It lets this page <b>read</b> the knobs of the Serum 2 in your
        project, so your exercises are checked while you work. It only reads: it never changes your sound or your project.</p>
      <ol>
        <li><a className="btn" href={LINK_ZIP} download>Download the Serum Course Link (zip)</a> and unzip it. You get a folder called <b>Serum Course Link</b>.</li>
        <li><b>Make a MIDI loopback port</b>, so the page and FL Studio can talk.
          <ul>
            <li><b>Mac:</b> open <b>Audio MIDI Setup</b> (Applications, Utilities). Choose Window, Show MIDI Studio. Double-click <b>IAC Driver</b>, tick
              <b> Device is online</b>, and press Apply. You now have <b>IAC Driver Bus 1</b>.</li>
            <li><b>Windows:</b> install the free <a href="https://www.tobias-erichsen.de/software/loopmidi.html" target="_blank" rel="noopener noreferrer">loopMIDI</a>,
              open it and press + to add a port. Use that port wherever these steps say IAC Driver Bus 1.</li>
          </ul>
        </li>
        <li>Copy the <b>Serum Course Link</b> folder into <b>Documents/Image-Line/FL Studio/Settings/Hardware/</b>.</li>
        <li>In FL Studio, open <b>Options, MIDI settings</b>.
          <ul>
            <li><b>Input:</b> click <b>IAC Driver Bus 1</b>. Set Controller type to <b>Serum Course Link</b>, press <b>Enable</b>, and set Port to <b>210</b>.</li>
            <li><b>Output:</b> click <b>IAC Driver Bus 1</b> and set its Port to the same number, <b>210</b>.</li>
          </ul>
        </li>
        <li>Load <b>Serum 2</b> on a channel (Add, then Serum 2 from the plugin list). If you have more than one, select the channel you want checked.</li>
        <li>Come back here and press <b>Connect FL Studio</b>. Use <b>Chrome or Edge</b>. When the browser asks to use MIDI devices, choose <b>Allow</b>.</li>
      </ol>
      <p className="sc-note">Notes and chords: the page hears a MIDI keyboard plugged into this computer, the same one you play Serum with.
        Keep FL Studio and this page open side by side.</p>
    </details>
  );
}

export function SerumGate({ conn }) {
  const [say, setSay] = useState("");
  async function go() {
    setSay("Looking for FL Studio…");
    const r = await connectLink();
    if (!r.ok) { setSay(r.error === "denied" ? "The browser didn't allow MIDI. Click the icon left of the web address, allow MIDI devices, and press Connect FL Studio again." : "This browser can't use MIDI. Please open this page in Chrome or Edge on a computer."); return; }
    setSay("Asking FL Studio…");
    setTimeout(() => setSay(flHeard() ? "" : "FL Studio hasn't answered yet. Is FL Studio open, with the Serum Course Link enabled on IAC Driver Bus 1 (input and output, the same Port)? See the setup steps below."), 3500);
  }
  if (conn) {
    return <p className="sc-gate ok" role="status">✓ FL Studio is connected: {conn.plugin} found. The quiz and the exercises are open.</p>;
  }
  const heard = flHeard();
  return (
    <section className="sc-gate wait" aria-labelledby="sc-gate-h" role="region">
      <h2 id="sc-gate-h"><span className="sc-gate-dot" aria-hidden="true" /> Connect FL Studio to take this course</h2>
      <p>This is a hands-on course: the quiz, the exercises and Mark Complete open when FL Studio is connected with Serum 2 on a channel.
        The page only reads Serum's knobs; it never changes your sound.</p>
      {heard && <p className="sc-error" role="status">FL Studio answered, but there's no Serum 2 in your project yet. Load Serum 2 on a channel.</p>}
      {!midiSupported() ? <p className="sc-error">This browser can't use MIDI. Please open this page in Chrome or Edge on a computer.</p>
        : <button type="button" className="fm1p-big" onClick={go}>Connect FL Studio</button>}
      {say && <p className="status" role="status">{say}</p>}
      <SerumSetup open />
    </section>
  );
}
