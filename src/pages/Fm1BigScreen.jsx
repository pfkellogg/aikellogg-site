// Fm1BigScreen.jsx: everything for the M-VAVE FM-1 in one place (the home page's "FM-1 Big Screen" door).
import Fm1Cards from "../components/Fm1Cards.jsx";
import Video from "../components/Video.jsx";
import { ROADEE_VIDEO } from "../components/Fm1Cards.jsx";
import { useEffect, useState } from "react";

// How many firmwares work with Big Screen today (built + squeezed + already), from the nightly list.
function useWorking() {
  const [n, setN] = useState(311);
  useEffect(() => {
    fetch("bigscreen/builds.json", { cache: "no-cache" }).then((r) => r.json())
      .then((d) => { const c = d.counts || {}; const t = (c.built || 0) + (c.squeeze || 0) + (c.already || 0); if (t) setN(t); })
      .catch(() => {});
  }, []);
  return n;
}

export default function Fm1BigScreen() {
  const working = useWorking();
  return (
    <div className="home">
      <p className="kicker">M-VAVE FM-1</p>
      <h1>FM-1 Big Screen</h1>
      <p className="lead">FM-1 Big Screen shows the M-VAVE FM-1's tiny screen big, live, on your computer, tablet or TV. Every menu, setting and note is easy to read from across the room. Big Knobs shows the FM-1's eight knobs, and you can turn them right from the screen. Key Lights shows the FM-1's lit keys and buttons, big, where your fingers don't hide them. It's free, for Mac, Windows, Linux, Android, iPad and iPhone, and {working} FM-1 firmwares work with it.</p>
      <h2 className="section">New: Big Screen over Wi-Fi (test release)</h2>
      <Video id="R1bAme6J7SI" title="FM-1 Big Screen over Wi-Fi Is Released (Test): No Cable, Password on the FM-1" caption="Hark! Breaking News! Wi-Fi for the FM-1 is here: the FM-1's screen on your tablet with no cable. This is the test firmware; in a few days, Wi-Fi comes to every firmware that uses my Big Screen Protocol (1:26)." />
      <p>Six steps: <a href="https://youtube.com/shorts/StJhXzjcPKk">watch the one-minute Short</a>. Get the test firmware <a href="https://github.com/pfkellogg/fm1-base-wifi/releases/tag/classical-wifi-1.0">Big Screen Classical Wi-Fi 1.0</a> and <a href="https://github.com/pfkellogg/fm1-big-screen-android/releases/tag/v1.6.42">FM-1 Big Screen for Android 1.6.42</a> (free). Built on fm1-base by Charles Vestal, with the Wi-Fi of Henri David.</p>
      <h2 className="section">Coming soon: the FM-1 Roadee</h2>
      <Video id={ROADEE_VIDEO} title="FM-1 Roadee: One Box Sets Up Your M-VAVE FM-1 (Easy Session, USB Host, Wi-Fi Printing)" caption="Like the roadies who set up the gear before a concert: one little Pico 2 W box with Big Screen, four FM-1s on a TV, Easy Session (save and recall your whole studio), a USB host for keyboards like the Keystation 49, 5-pin MIDI, double tracking on the ShuttleXpress Wi-Fi printing of every note you play, the FM-1 Groupee button for romantic love music, and a Snap, Crackle and Pop button (5:24)." />
      <h2 className="section">New: FM-1 Big Screen for iPad and iPhone</h2>
      <Video id="y_KPwWSdyMo" title="FM-1 Big Screen for iPad and iPhone: Free on GitHub (Crew Wanted)" caption="One free app for iPad and iPhone, open source on GitHub (build it yourself with Xcode). Not on the App Store or Google Play: have a developer license and want to join forces? Leave a comment (1:53)." />
      <p>Get it: <a href="https://github.com/pfkellogg/fm1-mirror-ios/releases/latest">FM-1 Big Screen for iPad and iPhone on GitHub</a> (free, with step-by-step install).</p>
      <h2 className="section">{working} firmwares on a Big Screen</h2>
      <Video id="D2QvIkfW0oM" title="245 FM-1 Firmwares on a Big Screen" caption="I wrote FM-1 Big Screen: here's every FM-1 firmware that works with it, how they get there, and how to get them, free (2:21)." />
      <div className="cards">
        <Fm1Cards />
      </div>
      <p className="support">
        Support the Patrick Kellogg Foundation for the Performing Arts: <a href="https://ko-fi.com/aikellogg">ko-fi.com/aikellogg</a>
      </p>
    </div>
  );
}
