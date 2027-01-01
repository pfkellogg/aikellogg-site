// Fm1BigScreen.jsx: everything for the M-VAVE FM-1 in one place (the home page's "FM-1 Big Screen" door).
import Fm1Cards from "../components/Fm1Cards.jsx";
import { NewestVersions } from "../components/AppVersion.jsx";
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
      <NewestVersions />
      <h2 className="section">New: Bandleader, a band beside your FM-1</h2>
      <Video id="ccCb-p3IYkI" title="Chimba Bimba Bo Bimba Meets the FM-1 (Electric Reggaeton)" caption="A new song, built one player at a time in Bandleader. Then a guitar from the computer goes into an FM-1 slot, and the FM-1 plays it (5:31)." />
      <p>Also in <a href="https://youtu.be/WSZjbCKFC6w">Español</a>, <a href="https://youtu.be/V8w0VJbA5W0">Deutsch</a> and <a href="https://youtu.be/1lWJNWuJVgY">Français</a>. In <a href="https://github.com/pfkellogg/fm1-big-screen/releases/latest">FM-1 Big Screen 1.4.33</a> (Mac, Windows, Linux): press <b>H</b> for Chords, then the yellow <b>Bandleader</b> button. Drums, bass, chords and melody, each with its own sounds and effects, on the computer or on the FM-1. Under the film strip, <b>Put in an FM-1 slot</b> makes a sound small enough for SLOOP's slots. <b>Master sync</b> lets the computer keep the time for every FM-1 that listens. At the bottom of the main screen: <b>Sampler</b> has moved there, and <b>Dim FM-1</b> is new. Tested on a Mac with one real FM-1 and SLOOP 2.8.5; Windows, Linux and several FM-1s at once need testers. Every function is in <a href="/manual/">the free manual</a> (8 languages).</p>
      <h2 className="section">New: Wi-Fi is here (Mac, Windows, Linux and Android)</h2>
      <p>No more cable: the FM-1's screen comes over Wi-Fi, from the FM-1's own little network. Hold PLAY on the FM-1 for 2 seconds to see its network and password, join it, and hold PLAY again to let your computer in. A light under the bug button always says <b>USB</b> or <b>Wi-Fi</b>. In <a href="https://github.com/pfkellogg/fm1-big-screen/releases/latest">FM-1 Big Screen 1.4.19</a> and <a href="https://github.com/pfkellogg/fm1-big-screen-android/releases/latest">Android 1.7.13</a>, with the firmware <a href="https://github.com/pfkellogg/fm1-base-wifi/releases/tag/classical-wifi-1.2">Big Screen Classical Wi-Fi 1.2</a>. A team effort with Charles Vestal and Henri David. <a href="#/wifi">How to connect</a></p>
      <h2 className="section">New: the Juno Chorus</h2>
      <Video id="0T5dvIeBDwM" title="The Juno Chorus for Your FM-1" caption="The Juno-60's famous stereo chorus, free in FM-1 Big Screen: hear it on an electric piano and a synth pad, then where to find it (2:06). Best with headphones." />
      <p>The famous stereo chorus of the Roland Juno-60 synthesizer (1982), on your FM-1's own sound, with any firmware. The Juno-60's three buttons: <b>I</b> (slow and wide), <b>II</b> (faster and deeper) and <b>I+II</b> (a quick shimmer). On the computer, in <a href="https://github.com/pfkellogg/fm1-big-screen/releases/latest">FM-1 Big Screen 1.4.4</a> (Mac, Windows, Linux): <b>Studio Effects › Juno Chorus</b>, or press <b>J</b>; Mix and Dry set the blend. On an Android tablet, a Fire Stick or an onn TV stick, in <a href="https://github.com/pfkellogg/fm1-big-screen-android/releases/latest">1.7.6</a>: <b>Sound › Juno Chorus</b>, with an Amount slider. It hears the FM-1's sound over its USB cable; for the cleanest sound, turn the FM-1's own volume down. Free. Roland and Juno-60 are Roland's trademarks; this chorus is our own code.</p>
      <h2 className="section">New in 1.4: Big Screen got a new look</h2>
      <p>FM-1 Big Screen 1.4 looks like the big screen in our wooden case: four labelled groups of buttons, real-looking faders and knobs, and a button that shows just the FM-1's screen, big. <a href="#/new-look">See the new look</a> (1.3.75 is still there if you want the old look back).</p>
      <h2 className="section">New: Studio Effects + 14 Guitars (first pass)</h2>
      <Video id="0iIhTzOu04s" title="FM-1 Big Screen: Studio Effects + 14 Guitars (first pass)" caption="Every Studio Effect (Double, Shimmer, Leslie, Floyd, Sieve and Studio), then 14 guitar styles one by one, and two at once. This is the first pass: improvements and refinements to come. This gets us into the arena (3:27)." />
      <p>Also in <a href="https://youtu.be/fWfVJzHVLgE">Español</a>. In <a href="https://github.com/pfkellogg/fm1-big-screen/releases/latest">FM-1 Big Screen 1.3.75</a> (free): Studio Effects &gt; Guitars, Mute FM-1, Sieve, and effects that stop when you switch them off. The guitar styles are our own code, inspired by each player; no recordings of the artists are used.</p>
      <h2 className="section">Earlier: Big Screen over Wi-Fi (test release, Dec 21)</h2>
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
