// ButtonGame.jsx: "Which button?", the SLOOP course's quick game: ten jobs, press the control that does it. Wrong answers
// say what that control really does. From SLOOP 2.8.5's guide (sections 2, 5 and 9).
import { useState } from "react";
const JOB = { PLAY: "starts and stops all four tracks", REC: "records; held for 2 seconds it clears the track", SAVE: "holds the song: sections A to D", HOME: "shows the four tracks; held it opens the menu", ENV: "opens the envelope pages", LFO: "opens the LFO pages", FX: "held, it's the punch-in effects", SEL: "held, it's the key and chord layer", EDIT: "held, it erases; with OCT- it's undo", ARP: "held, it repeats notes", SEQ: "held, the white keys are the steps", GLO: "held, it's the mixer: mute, solo, levels", ALGORITHM: "picks the track, 1 to 4", PRESETS: "picks the sound, or the drum kit", SELECT: "sets the tempo, or turns the pages" };
const Q = [["Pick the drum track", "ALGORITHM"], ["Try another sound on this track", "PRESETS"], ["Make the song faster", "SELECT"], ["Start all four tracks", "PLAY"], ["Record what you play", "REC"], ["Hold it, and a white key becomes a step", "SEQ"], ["Hold it, and one finger can play whole chords (turn KNOB 1)", "SEL"], ["Hold it, then press a key for a stutter or a tape stop", "FX"], ["Hold it, then press OCT- to undo", "EDIT"], ["Hold it, then hold the hat key for a fast roll", "ARP"], ["Hold it, then press key 1 to mute track 1", "GLO"], ["Hold it, then press key 5 to keep this loop as section A", "SAVE"], ["Go back to the screen with the four tracks", "HOME"], ["Make a sound start slowly", "ENV"], ["Make a sound wobble", "LFO"], ["Clear a whole track (hold it for 2 seconds)", "REC"], ["Pick a drum kit", "PRESETS"]];
const mix = () => { const a = [...Q]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, 10); };
export default function ButtonGame() {
  const [list, setList] = useState(null), [i, setI] = useState(0), [ok, setOk] = useState(0), [miss, setMiss] = useState(false), [say, setSay] = useState("");
  const start = () => { setList(mix()); setI(0); setOk(0); setMiss(false); setSay(""); };
  if (!list || i >= list.length) return (
    <section className="lab"><h2>Game: which button?</h2>
      <p role="status">{list ? `${ok} of ${list.length} right the first time. ${ok >= 9 ? "You know this panel." : "Play again: it sticks quickly."}` : "Ten jobs. Press the control that does each one."}</p>
      <button type="button" className="btn" onClick={start}>{list ? "Play again" : "Start the game"}</button></section>);
  const [job, want] = list[i];
  const press = (b) => { if (b === want) { if (!miss) setOk(ok + 1); setSay(`Yes: ${b} ${JOB[b]}.`); setMiss(false); setI(i + 1); } else { setMiss(true); setSay(`Not ${b}: it ${JOB[b]}. Try again.`); } };
  return (
    <section className="lab"><h2>Game: which button?</h2>
      <p className="lab-job"><small>{i + 1} of {list.length}</small> {job}</p>
      <p className="lab-l">Buttons</p><div className="lab-row">{Object.keys(JOB).slice(0, 12).map((b) => <button key={b} type="button" className="lab-key" onClick={() => press(b)}>{b}</button>)}</div>
      <p className="lab-l">Knobs</p><div className="lab-row">{Object.keys(JOB).slice(12).map((b) => <button key={b} type="button" className="lab-key round" onClick={() => press(b)}>{b}</button>)}</div>
      <p className="lab-say" role="status" aria-live="assertive">{say}</p></section>);
}
