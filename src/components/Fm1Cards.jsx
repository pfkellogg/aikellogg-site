// Fm1Cards.jsx: the FM-1 cards, on the home page and on the FM-1 Big Screen page.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export const ROADEE_VIDEO = "ULBpDBQJ5kU";   // the FM-1 Roadee concept video
export const SAMPLER_VIDEO = "qZkq1Sz6Jxg"; // "A Sampler Inside FM-1 Big Screen" (2026-12-20)
export const FEATURES_VIDEO = "xZdgauVCSk4"; // "FM-1 Big Screen - Features" (2026-12-18)

export default function Fm1Cards() {
  const [n, setN] = useState(null);   // Big Screen builds ready, from the live list (never a stale number)
  useEffect(() => {
    fetch("bigscreen/builds.json", { cache: "no-cache" }).then((r) => r.json())
      .then((d) => setN((d.counts.built || 0) + (d.counts.squeeze || 0))).catch(() => {});
  }, []);
  return (
    <>
        <Link to="/fm1-rescue" className="card card-new">
          <h2>🧱 NEW: FM-1 Rescue</h2>
          <p>Is your FM-1 bricked: black screen, no sound? Somebody who knows how can help you bring it back from far away. Free, for Mac and Windows. Beta: only for a bricked FM-1.</p>
        </Link>
        <Link to="/smk37" className="card card-new">
          <h2>🎹 NEW: Big Screen for the SMK-37</h2>
          <p>See your SMK-37's screen large. Two ways: Steve Duda's SHRUB, which has Big Screen built in, or our SLOOP test build. Not tested on a real SMK-37 yet: try it and tell us if it worked.</p>
        </Link>
        <Link to="/academy" className="card card-new">
          <h2>🎓 NEW: FM-1 Academy</h2>
          <p>Graded courses for the FM-1 and its custom firmwares. Open now: the SHRUB track (every page of SHRUB, wavetable history, Serum), with quizzes, a timed final exam, a leaderboard and a certificate anyone can verify. More tracks coming.</p>
        </Link>
        <a className="card card-new" href={`https://youtu.be/${SAMPLER_VIDEO}`}>
          <h2>🥁 NEW VIDEO: a Sampler inside FM-1 Big Screen</h2>
          <p>16 pads beside your FM-1: a built-in kit, 16 steps and 4 patterns, loops in time with the tempo, a mixer with echo and room. Record the FM-1 into a pad, or let Auto-sample play it note by note so a pad plays its sound up and down your keyboard. Free, in FM-1 Big Screen 1.3.69 (Mac, Windows, Linux). Watch it.</p>
        </a>
        <a className="card" href={`https://youtu.be/${FEATURES_VIDEO}`}>
          <h2>🎹 NEW VIDEO: FM-1 Big Screen - Features</h2>
          <p>Each keyboard plays its own FM-1 track. Sounds from the app, like the sitar. And Ableton Live, FL Studio and GarageBand playing the FM-1 track by track, with FM-1 Knobs. Watch it (also in Español, Deutsch and 日本語 on the channel).</p>
        </a>
        <a className="card" href={`https://youtu.be/${ROADEE_VIDEO}`}>
          <h2>🎸 NEW: the FM-1 Roadee</h2>
          <p>One little box that sets up your FM-1, like a roadie at a concert. Easy Session saves your whole studio (firmware, sounds, settings) and brings it back with one press. Plus Big Screen, four FM-1s on a TV, a USB host for keyboards like the Keystation 49, 5-pin MIDI, knobs, a sustain button, Wi-Fi printing of every note you play, and the FM-1 Groupee: one press for romantic love music. Watch the plan.</p>
        </a>
        <Link to="/simply-the-best" className="card">
          <h2>🏆 The FMMY Awards · Simply The Best</h2>
          <p>Announcing the FMMY Awards: vote for the best FM-1 piano, or enter your own sound. Then hear the best sounds by category, drag your favorites into SLOOP's four slots while the FM-1's memory fills, then put them on your FM-1 with one click. Pianos (AIK GRAND, Erik37, GRAIN PIANO, Clair Piano, Melodee's CZ piano), electric pianos, Mellotron tapes, winds and brass, and more.</p>
        </Link>
        <Link to="/fm1-knobs" className="card">
          <h2>🎛️ NEW: FM-1 Knobs for Live</h2>
          <p>Big dials in Live turn the FM-1's real knobs, and your moves record as automation. Free with FM-1 Big Screen (was $15).</p>
        </Link>
        <Link to="/fm1-knobs-fl" className="card">
          <h2>🎛️ NEW: FM-1 Knobs for FL Studio</h2>
          <p>Eight dials in FL Studio turn the FM-1's real knobs, and your moves record as automation. Free with FM-1 Big Screen (was $15).</p>
        </Link>
        <Link to="/sample-maker" className="card">
          <h2>🎙️ NEW: Sample Maker</h2>
          <p>Make your own FM-1 sound: record it, drop in a file, or start from our Mellotron flute. Short sounds go right into the FM-1 (SLOOP); long ones play at full quality on FM-1 Big Screen. Free.</p>
        </Link>
        <Link to="/fm1-knobs-gb" className="card">
          <h2>🎛️ NEW: FM-1 Knobs for GarageBand</h2>
          <p>A Mac plug-in: eight dials in GarageBand turn the FM-1's real knobs, and its automation plays them back. Free with FM-1 Big Screen (was $15).</p>
        </Link>
        <Link to="/play" className="card">
          <h2>Play with your FM-1</h2>
          <p>Plug in your FM-1 and play 45 sounds right in your browser, nothing to install, one at a time or layered: a grand piano, 31 Mellotron-style sounds, from flute, strings and choir to shakuhachi, flugelhorn, brass, sitar, vibraphone, Tibetan bells, five FM sounds and six woodwinds (alto, bass and contrabass flutes, low flutes, cor anglais and bassoon), 8 analog-style synth basses, the FM fretless Berlin Bass and four physically modelled bowed strings (violin, viola, cello, double bass).</p>
        </Link>
        <a className="card card-new" href="/manual/">
          <h2>📘 THE FM-1 BIG SCREEN MANUAL</h2>
          <p>New and free: all 130 functions of FM-1 Big Screen, numbered, in a large-type PDF in 8 languages (English, Spanish, Portuguese, French, German, Italian, Japanese, Russian), with a 12-minute video that walks through it live.</p>
        </a>
        <a className="card" href="/deep-light/">
          <h2>🦑 BIG SCREEN DEEP LIGHT</h2>
          <p>New and free: 19 real deep-sea light displays on the FM-1, from Edith Widder's research and others. Each key is a creature: its lights glow on a ring timed to the real animal, the screen pulses, and it plays its song. Squids, jellies, glowing plankton and the sea firefly's courtship code, with a quiz and spoken info pages.</p>
        </a>
        <a className="card" href="/birds/">
          <h2>🐦 BIG SCREEN Birds of the World</h2>
          <p>A preview: 27 of the world's most beautiful bird songs on the FM-1, ranked from the most exotic, each traced from a real recording. Hear the real song and the FM-1's side by side, with what a birdwatcher wants to know.</p>
        </a>
        <a className="card" href="/classical/">
          <h2>🎻 BIG SCREEN CLASSICAL</h2>
          <p>New and free: a classical FM-1 firmware with a real grand piano, harpsichord, organ, strings, harp and choir, Bach's tunings, concert halls, and eight classics to hear or learn. Video and a printable guide.</p>
        </a>
        <a className="card" href="/grand-piano/">
          <h2>🎹 AIK GRAND</h2>
          <p>A real grand piano for your FM-1 running SLOOP, free: a Yamaha C5 (the Salamander Grand Piano) in one of its sample slots. One click installs it from Chrome or Edge, into an empty slot.</p>
        </a>
        <a className="card" href="/gobble/">
          <h2>🦃 GOBBLE</h2>
          <p>Happy Thanksgiving! A free, just-for-fun FM-1 firmware: up to eight turkeys gobble two songs in twelve styles, from fiddle to heavy metal and K-pop. Shows big in FM-1 Big Screen.</p>
        </a>
        <Link to="/make-big-screen" className="card">
          <h2>Big Screen Firmwares</h2>
          <p>{n || "Over 180"} FM-1 firmwares, mostly from The Firmware Hub, already built Big Screen, with Big Knobs and Key Lights: pick one, see it big, download it.</p>
        </Link>
        <Link to="/ratings" className="card">
          <h2>Ratings &amp; comments</h2>
          <p>Tried a Big Screen build, an app, a sound or a plugin? Rate it and tell everyone how it went.</p>
        </Link>
        <Link to="/fix-your-firmware" className="card">
          <h2>Fix your firmware</h2>
          <p>For FM-1 firmware authors: the best-practice guide for FM-1 Big Screen, and a free fix for yours.</p>
        </Link>
        <a className="card" href="/fm1-v16-guide/">
          <h2>FM-1 V16 Guide</h2>
          <p>M-VAVE's official V16 firmware, page by page, with the real screens: effects, envelopes, the six operators (the black keys pick them), voices, arpeggiator, sequencer and SAVE. Free PDF to download.</p>
        </a>
        <Link to="/flute-lab" className="card">
          <h2>Mellotron Flute Lab</h2>
          <p>Shape your own Mellotron flute with sliders, play it, and enter the contest.</p>
        </Link>
        <a className="card" href="https://github.com/pfkellogg/fm1-big-screen">
          <h2>FM-1 Big Screen</h2>
          <p>The FM-1's screen, big, on Mac, Windows and Linux: Big Knobs, Key Lights, the spyglass and the Mellotron.</p>
        </a>
        <a className="card" href="https://github.com/pfkellogg/fm1-big-screen-android">
          <h2>FM-1 Big Screen for Android</h2>
          <p>Tablets, phones and Fire TV: the big screen, Big Knobs, Key Lights, the spyglass, the piano and the Mellotron.</p>
        </a>
        <div className="card">
          <h2>FM-1 Live (iPhone, iPad, Mac, Android)</h2>
          <p>Steve Nilsen's free app, built on the Big Screen protocol: the FM-1's screen big on an iPhone or iPad, too. <a href="https://apps.apple.com/app/fm-1-live/id6836087409">App Store</a> · <a href="https://play.google.com/store/apps/details?id=no.polarpatch.polarsignal">Google Play</a></p>
        </div>
    </>
  );
}
