// LiveDesk.jsx: "Your FM-1 right now", in every lesson of the SLOOP course: the four tracks in SLOOP's own colours with
// their sound, level and steps, the four sections, and the four slots with what's in them, read from the FM-1 while the
// learner works (sloopLink.js, read only). The keys at the bottom play the FM-1 over USB and show the MIDI note that
// travels, because that is how a slot is heard: a slot is silent until a note plays it.
import { useEffect, useRef, useState } from "react";
import { COLORS, isPaused, playNote, setPaused } from "./sloopLink.js";
import { connected, HELLO, HELLO_ALL, SIZE, sharedScreen } from "./fm1.js";

const NOTE = (n) => ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][n % 12] + (Math.floor(n / 12) - 1);
const WHITE = [], BLACK = [];
for (let n = 53; n <= 79; n++) ([1, 3, 6, 8, 10].includes(n % 12) ? BLACK : WHITE).push(n);   // F3 to G5: the FM-1's own keys

function Screen() {
  const canvas = useRef(null);
  useEffect(() => {
    const out = connected() && connected().output;
    if (!out) return undefined;
    const say = (m) => { try { out.send(m); } catch { /* unplugged */ } };
    say(HELLO_ALL);
    const hello = setInterval(() => say(HELLO), 900);
    const draw = setInterval(() => { if (canvas.current) canvas.current.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(sharedScreen.pixels), SIZE, SIZE), 0, 0); }, 80);
    return () => { clearInterval(hello); clearInterval(draw); };
  }, []);
  return <canvas ref={canvas} className="ld-screen" width={SIZE} height={SIZE} role="img" aria-label="Your FM-1's screen, live" />;
}

export function Keys({ track, onNote }) {
  const off = useRef({});
  const down = (n) => { if (off.current[n]) return; off.current[n] = playNote(track, n); onNote({ track, n, at: Date.now() }); };
  const up = (n) => { if (off.current[n]) { off.current[n](); delete off.current[n]; } };
  useEffect(() => { const held = off.current; return () => Object.values(held).forEach((f) => f()); }, [track]);
  const btn = (n, black) => (
    <button key={n} type="button" className={black ? "ld-black" : "ld-white"} aria-label={`Play ${NOTE(n)}`}
      style={black ? { left: `calc(${(WHITE.filter((w) => w < n).length / WHITE.length) * 100}% - 1.9%)` } : undefined}
      onPointerDown={(e) => { e.preventDefault(); down(n); }} onPointerUp={() => up(n)} onPointerLeave={() => up(n)} onPointerCancel={() => up(n)}
      onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); down(n); } }} onKeyUp={() => up(n)} onBlur={() => up(n)}>
      {n % 12 === 0 ? NOTE(n) : ""}</button>
  );
  return <div className="ld-keys" role="group" aria-label="Keys that play your FM-1">{WHITE.map((n) => btn(n, false))}{BLACK.map((n) => btn(n, true))}</div>;
}

export default function LiveDesk({ sloop, focus = "" }) {
  const desk = sloop && sloop.desk;
  const [note, setNote] = useState(null);
  const [scr, setScr] = useState(false);
  const [track, setTrack] = useState(null);       // the track the on-page keys play (null: the FM-1's own choice)
  if (!sloop) return null;
  if (!desk) return <section className="ld"><h2>Your FM-1 right now</h2><p>{isPaused() ? "Paused." : "Reading your FM-1…"}</p></section>;
  const tr = track === null ? desk.selected : track;
  const T = desk.tracks[tr];
  const slotUsers = (k) => desk.tracks.map((t, i) => (t.slot === k + 1 ? i + 1 : 0)).filter(Boolean);
  return (
    <section className={`ld${focus === "slots" ? " ld-slots-first" : ""}`} aria-labelledby="ld-h">
      <div className="ld-top">
        <h2 id="ld-h">Your FM-1 right now</h2>
        <span className="ld-live"><i aria-hidden="true" /> {isPaused() ? "Paused" : "Live"} · {sloop.version} · {desk.tempo} BPM</span>
        <button type="button" className="btn ghost" aria-pressed={scr} onClick={() => setScr(!scr)}>{scr ? "Hide its screen" : "Show its screen"}</button>
        <button type="button" className="btn ghost" aria-pressed={isPaused()} onClick={() => setPaused(!isPaused())}>{isPaused() ? "Go on" : "Pause"}</button>
      </div>
      <div className="ld-body">
        {scr && <figure><Screen /><figcaption>Black? This needs SLOOP with Big Screen.</figcaption></figure>}
        <div className="ld-main">
          <ol className="ld-tracks">
            {desk.tracks.map((t, i) => {
              const n = Math.min(32, Math.max(16, t.length));
              return (
                <li key={i} style={{ "--c": COLORS[i] }} className={`${desk.selected === i ? "sel" : ""}${t.mute ? " mute" : ""}`}>
                  <b className="ld-n">{i + 1}</b>
                  <span className="ld-name">{t.sound || "?"}{t.slot ? <em> slot {t.slot}: {desk.slots[t.slot - 1] && desk.slots[t.slot - 1].name || "empty"}</em> : null}
                    {t.rec && <strong className="ld-rec"> ● REC</strong>}{t.mute && <strong> muted</strong>}{t.solo && <strong> solo</strong>}</span>
                  <span className="ld-steps" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }} role="img" aria-label={`Steps with a sound: ${t.steps.map((s, k) => (s === 2 ? k + 1 : 0)).filter(Boolean).join(", ") || "none"}`}>
                    {Array.from({ length: n }, (_, s) => <i key={s} className={`${t.steps[s] === 2 ? "on" : t.steps[s] === 1 ? "tie" : ""}${s % 4 === 0 ? " beat" : ""}${s >= t.length ? " off" : ""}`} />)}
                  </span>
                </li>
              );
            })}
          </ol>
          <ol className="ld-slots" aria-label="The four slots">
            {desk.slots.map((s, k) => (
              <li key={k} className={s.zones ? "full" : ""}>
                <b>USR{k + 1}</b><span>{s.zones ? s.name || "a sound" : "empty"}</span>
                <small>{s.zones ? `${s.zones} key${s.zones === 1 ? "" : "s"} recorded` : "ready for a sound"}{slotUsers(k).length ? ` · track ${slotUsers(k).join(", ")} plays it` : ""}</small>
              </li>
            ))}
          </ol>
          <p className="ld-sec">Sections: {"ABCD".split("").map((x, k) => <span key={x} className={desk.sections[k] ? "on" : ""}>{x}{desk.sections[k] ? " saved" : ""}</span>)}</p>
        </div>
      </div>
      <details className="ld-play" open={focus === "slots"}>
        <summary>Play it from this page</summary>
        <p className="row" role="group" aria-label="Which track the keys play">{[0, 1, 2, 3].map((i) => <button key={i} type="button" className="btn ghost" aria-pressed={tr === i} style={{ borderColor: COLORS[i] }} onClick={() => setTrack(i)}>Track {i + 1}</button>)}</p>
        <Keys track={tr} onNote={setNote} />
        <p className="ld-note" role="status">{note
          ? <>MIDI note sent: <b>track {note.track + 1}</b> · <b>key {NOTE(note.n)}</b> · <b>how hard 100</b> → {desk.tracks[note.track].slot ? <>the FM-1 plays the sound in <b>slot {desk.tracks[note.track].slot}</b></> : <>the FM-1 plays <b>{desk.tracks[note.track].sound}</b></>}</>
          : <>Press a key: a MIDI note goes to your FM-1, and track {tr + 1} plays {T.slot ? `the sound in slot ${T.slot}` : T.sound}.</>}</p>
      </details>
    </section>
  );
}
