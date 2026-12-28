// ButtonGame.jsx: "Which button?", the SLOOP course's quick game: ten jobs, press the control that does it. Wrong answers
// say what that control really does. From SLOOP 2.8.5's guide (sections 2, 5 and 9).
import { useState } from "react";
import { rich, tx } from "./i18n.js";
const JOB = { PLAY: tx("starts and stops all four tracks"), REC: tx("records; held for 2 seconds it clears the track"), SAVE: tx("holds the song: sections A to D"), HOME: tx("shows the four tracks; held it opens the menu"), ENV: tx("opens the envelope pages"), LFO: tx("opens the LFO pages"), FX: tx("held, it's the punch-in effects"), SEL: tx("held, it's the key and chord layer"), EDIT: tx("held, it erases; with OCT- it's undo"), ARP: tx("held, it repeats notes"), SEQ: tx("held, the white keys are the steps"), GLO: tx("held, it's the mixer: mute, solo, levels"), ALGORITHM: tx("picks the track, 1 to 4"), PRESETS: tx("picks the sound, or the drum kit"), SELECT: tx("sets the tempo, or turns the pages") };
const Q = [[tx("Pick the drum track"), "ALGORITHM"], [tx("Try another sound on this track"), "PRESETS"], [tx("Make the song faster"), "SELECT"], [tx("Start all four tracks"), "PLAY"], [tx("Record what you play"), "REC"], [tx("Hold it, and a white key becomes a step"), "SEQ"], [tx("Hold it, and one finger can play whole chords (turn KNOB 1)"), "SEL"], [tx("Hold it, then press a key for a stutter or a tape stop"), "FX"], [tx("Hold it, then press OCT- to undo"), "EDIT"], [tx("Hold it, then hold the hat key for a fast roll"), "ARP"], [tx("Hold it, then press key 1 to mute track 1"), "GLO"], [tx("Hold it, then press key 5 to keep this loop as section A"), "SAVE"], [tx("Go back to the screen with the four tracks"), "HOME"], [tx("Make a sound start slowly"), "ENV"], [tx("Make a sound wobble"), "LFO"], [tx("Clear a whole track (hold it for 2 seconds)"), "REC"], [tx("Pick a drum kit"), "PRESETS"]];
const mix = () => { const a = [...Q]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, 10); };
export default function ButtonGame() {
  const [list, setList] = useState(null), [i, setI] = useState(0), [ok, setOk] = useState(0), [miss, setMiss] = useState(false), [say, setSay] = useState("");
  const start = () => { setList(mix()); setI(0); setOk(0); setMiss(false); setSay(""); };
  if (!list || i >= list.length) return (
    <section className="lab"><h2>{tx("Game: which button?")}</h2>
      <p role="status">{list ? tx("{0} of {1} right the first time. {2}", [ok, list.length, ok >= 9 ? tx("You know this panel.") : tx("Play again: it sticks quickly.")]) : tx("Ten jobs. Press the control that does each one.")}</p>
      <button type="button" className="btn" onClick={start}>{list ? tx("Play again") : tx("Start the game")}</button></section>);
  const [job, want] = list[i];
  const press = (b) => { if (b === want) { if (!miss) setOk(ok + 1); setSay(tx("Yes: {0} {1}.", [b, JOB[b]])); setMiss(false); setI(i + 1); } else { setMiss(true); setSay(tx("Not {0}: it {1}. Try again.", [b, JOB[b]])); } };
  return (
    <section className="lab"><h2>{tx("Game: which button?")}</h2>
      <p className="lab-job"><small>{rich("{0} of {1}", [i + 1, list.length])}</small> {job}</p>
      <p className="lab-l">{tx("Buttons")}</p><div className="lab-row">{Object.keys(JOB).slice(0, 12).map((b) => <button key={b} type="button" className="lab-key" onClick={() => press(b)}>{b}</button>)}</div>
      <p className="lab-l">{tx("Knobs")}</p><div className="lab-row">{Object.keys(JOB).slice(12).map((b) => <button key={b} type="button" className="lab-key round" onClick={() => press(b)}>{b}</button>)}</div>
      <p className="lab-say" role="status" aria-live="assertive">{say}</p></section>);
}
