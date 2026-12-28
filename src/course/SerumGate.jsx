// SerumGate.jsx: the Serum 2 course is hands-on, like the SHRUB course's Fm1Gate. Each lesson watches for FL Studio's
// "Serum Course Link" script (src/course/serumLink.js, over the IAC Driver / loopMIDI bus): until it answers with a
// Serum 2 in the project, the page says "Connect FL Studio to take this course", and the quiz, the exercises and Mark
// Complete stay closed (the lesson text stays readable). Once the browser has allowed MIDI for the site, the link is
// found by itself. The setup box explains the one-time setup. The link only reads Serum's knobs.
import { useState } from "react";
import { connectLink, flHeard, midiSupported, useSerumLink } from "./serumLink.js";
import { rich, tx } from "./i18n.js";

export const LINK_ZIP = import.meta.env.BASE_URL + "downloads/Serum-Course-Link.zip";

/** {plugin} once FL Studio answers with a Serum 2 in the project, else null. */
export function useSerum() {
  const l = useSerumLink();
  return l && /serum\s*2/i.test(l.plugin || "") ? l : null;
}

export function SerumSetup({ open = false }) {
  return (
    <details className="sc-setup" open={open}>
      <summary>{rich("<0>Set up the Serum Course Link, once</0> (about 5 minutes)", [], [<b />])}</summary>
      <p>{rich("The Serum Course Link is a small FL Studio script. It lets this page <0>read</0> the knobs of the Serum 2 in your project, so your exercises are checked while you work. It only reads: it never changes your sound or your project.", [], [<b />])}</p>
      <ol>
        <li>{rich("<0>Download the Serum Course Link (zip)</0> and unzip it. You get a folder called <1>Serum Course Link</1>.", [], [<a className="btn" href={LINK_ZIP} download />, <b />])}</li>
        <li>{rich("<0>Make a MIDI loopback port</0>, so the page and FL Studio can talk.<1/>", [], [<b />, <ul>
            <li>{rich("<0>Mac:</0> open <1>Audio MIDI Setup</1> (Applications, Utilities). Choose Window, Show MIDI Studio. Double-click <2>IAC Driver</2>, tick<3> Device is online</3>, and press Apply. You now have <4>IAC Driver Bus 1</4>.", [], [<b />, <b />, <b />, <b />, <b />])}</li>
            <li>{rich("<0>Windows:</0> install the free <1>loopMIDI</1>, open it and press + to add a port. Use that port wherever these steps say IAC Driver Bus 1.", [], [<b />, <a href="https://www.tobias-erichsen.de/software/loopmidi.html" target="_blank" rel="noopener noreferrer" />])}</li>
          </ul>])}</li>
        <li>{rich("Copy the <0>Serum Course Link</0> folder into <1>Documents/Image-Line/FL Studio/Settings/Hardware/</1>.", [], [<b />, <b />])}</li>
        <li>{rich("In FL Studio, open <0>Options, MIDI settings</0>.<1/>", [], [<b />, <ul>
            <li>{rich("<0>Input:</0> click <1>IAC Driver Bus 1</1>. Set Controller type to <2>Serum Course Link</2>, press <3>Enable</3>, and set Port to <4>210</4>.", [], [<b />, <b />, <b />, <b />, <b />])}</li>
            <li>{rich("<0>Output:</0> click <1>IAC Driver Bus 1</1> and set its Port to the same number, <2>210</2>.", [], [<b />, <b />, <b />])}</li>
          </ul>])}</li>
        <li>{rich("Load <0>Serum 2</0> on a channel (Add, then Serum 2 from the plugin list). If you have more than one, select the channel you want checked.", [], [<b />])}</li>
        <li>{rich("Come back here and press <0>Connect FL Studio</0>. Use <1>Chrome or Edge</1>. When the browser asks to use MIDI devices, choose <2>Allow</2>.", [], [<b />, <b />, <b />])}</li>
      </ol>
      <p className="sc-note">{tx("Notes and chords: the page hears a MIDI keyboard plugged into this computer, the same one you play Serum with. Keep FL Studio and this page open side by side.")}</p>
    </details>
  );
}

export function SerumGate({ conn }) {
  const [say, setSay] = useState("");
  async function go() {
    setSay(tx("Looking for FL Studio…"));
    const r = await connectLink();
    if (!r.ok) { setSay(r.error === "denied" ? tx("The browser didn't allow MIDI. Click the icon left of the web address, allow MIDI devices, and press Connect FL Studio again.") : tx("This browser can't use MIDI. Please open this page in Chrome or Edge on a computer.")); return; }
    setSay(tx("Asking FL Studio…"));
    setTimeout(() => setSay(flHeard() ? "" : tx("FL Studio hasn't answered yet. Is FL Studio open, with the Serum Course Link enabled on IAC Driver Bus 1 (input and output, the same Port)? See the setup steps below.")), 3500);
  }
  if (conn) {
    return <p className="sc-gate ok" role="status">{rich("✓ FL Studio is connected: {0} found. The quiz and the exercises are open.", [conn.plugin])}</p>;
  }
  const heard = flHeard();
  return (
    <section className="sc-gate wait" aria-labelledby="sc-gate-h" role="region">
      <h2 id="sc-gate-h">{rich("<0/> Connect FL Studio to take this course", [], [<span className="sc-gate-dot" aria-hidden="true" />])}</h2>
      <p>{tx("This is a hands-on course: the quiz, the exercises and Mark Complete open when FL Studio is connected with Serum 2 on a channel. The page only reads Serum's knobs; it never changes your sound.")}</p>
      {heard && <p className="sc-error" role="status">{tx("FL Studio answered, but there's no Serum 2 in your project yet. Load Serum 2 on a channel.")}</p>}
      {!midiSupported() ? <p className="sc-error">{tx("This browser can't use MIDI. Please open this page in Chrome or Edge on a computer.")}</p>
        : <button type="button" className="fm1p-big" onClick={go}>{tx("Connect FL Studio")}</button>}
      {say && <p className="status" role="status">{say}</p>}
      <SerumSetup open />
    </section>
  );
}
