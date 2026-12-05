// Contest.jsx: the FMMY Awards (FM-1 + Grammy, said "Fammy") on Simply The Best: "Best FM-1 Piano 2026" first. Every entry is a real recording from an FM-1 (the
// same phrase on each, all at the same loudness: the contest video's sound). One vote per visitor (dl.aikellogg.com
// /vote, a salted hash of the address; voting again moves it). The list ranks itself by votes (most at the top; ties keep
// the entries' order), refreshed every 30 s and after a vote; each entry keeps its own number (the video's).
import { useEffect, useRef, useState } from "react";

const API = "https://dl.aikellogg.com";
const BASE = "simply-the-best/contest/";

export default function Contest({ id = "pianos" }) {
  const [c, setC] = useState(null);
  const [counts, setCounts] = useState(null);
  const [mine, setMine] = useState(() => localStorage.getItem("vote:" + id) || "");
  const [playing, setPlaying] = useState(null);
  const [msg, setMsg] = useState("");
  const audio = useRef(null);

  useEffect(() => { setC(null); setCounts(null); setMine(localStorage.getItem("vote:" + id) || ""); setMsg("");
    fetch(BASE + id + ".json").then((r) => r.json()).then(setC).catch(() => {}); }, [id]);
  const load = () => fetch(`${API}/votes?contest=${id}`).then((r) => r.json()).then(setCounts).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const listRef = useRef(null), lastTops = useRef({});
  const [shown, setShown] = useState(false);          // the meters fill up once the list is on screen
  useEffect(() => {
    const ul = listRef.current; if (!ul || shown) return;
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { setShown(true); io.disconnect(); } }, { threshold: 0, rootMargin: "0px 0px -15% 0px" });
    io.observe(ul); return () => io.disconnect();
  });
  useEffect(() => () => { if (audio.current) audio.current.pause(); }, []);

  const hear = (e) => {
    if (audio.current) audio.current.pause();
    if (playing === e.id) { setPlaying(null); return; }
    const a = new Audio(BASE + e.id + ".mp3");
    a.onended = () => setPlaying(null);
    a.play().catch(() => setPlaying(null));
    audio.current = a; setPlaying(e.id);
  };
  const vote = async (e) => {
    setMsg("");
    try {
      const r = await fetch(`${API}/vote`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contest: id, choice: e.id }) });
      if (!r.ok) throw new Error();
      localStorage.setItem("vote:" + id, e.id); setMine(e.id);
      setMsg(`Thank you! Your vote: ${e.name}. You can change it any time.`);
      load();
    } catch { setMsg("Your vote didn't go through: please try again."); }
  };

  // a smooth move when the order changes (each row slides from where it was)
  useEffect(() => {
    const ul = listRef.current; if (!ul) return;
    const now = {};
    ul.querySelectorAll("li[data-id]").forEach((li) => {
      const id2 = li.dataset.id, top = li.offsetTop; now[id2] = top;
      const was = lastTops.current[id2];
      if (was !== undefined && was !== top && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        li.animate([{ transform: `translateY(${was - top}px)` }, { transform: "translateY(0)" }], { duration: 600, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
    lastTops.current = now;
  });

  if (!c) return null;
  const total = counts ? counts.total : 0;
  const votes = (e) => (counts && counts.counts[e.id]) || 0;
  const ranked = c.entries.map((e, k) => ({ e, k })).sort((a, b) => votes(b.e) - votes(a.e) || a.k - b.k);
  const maxKb = Math.max(1, ...c.entries.filter((e) => !e.offboard).map((e) => e.kb || 0));
  const word = c.word || (c.category || "sound").toLowerCase();   // (a contest may name its own word: "Taj Mahal flute")
  const kbText = (e) => e.offboard ? `${(e.kb / 1024).toFixed(1)} MB on the computer, 0 KB in the FM-1` : e.kb === 0 ? "0 KB of samples" : `${e.kb} KB of samples`;
  return (
    <section className="stb-contest">
      <p className="kicker">Announcing the FMMY Awards · the best FM-1 sound in every category</p>
      <h2>🏆 {c.title}</h2>
      {c.motto && <p className="fmmy-motto">{c.motto}</p>}
      {c.video && <p className="fmmy-video">▶ <a href={"https://youtu.be/" + c.video}>Watch the video of this category</a> (all of them, played and explained)</p>}
      <p>{c.intro || "Each one plays the same phrase on a real FM-1, all at the same loudness."} Hear them all, then vote for your favorite
        {total ? " (the list keeps itself in order: most votes at the top)" : ""}. Have a better {word}? <a href="#/simply-the-best" onClick={(e) => { e.preventDefault(); document.getElementById("fmmy-enter").scrollIntoView({ behavior: "smooth" }); }}>Enter it below.</a></p>
      <ol className="stb-entries" ref={listRef}>
        {ranked.map(({ e, k }, place) => {
          const n = votes(e);
          return (
            <li key={e.id} data-id={e.id} className={mine === e.id ? "mine" : ""} aria-label={`${place + 1}. place: number ${k + 1}, ${e.name}, ${n} ${n === 1 ? "vote" : "votes"}`}>
              <span className="stb-num">{k + 1}</span>
              <div className="stb-entry">
                <b>{e.name}</b><small>{e.fw}</small>
                {e.kb !== undefined && (
                  <div className="fmmy-mem" title={e.how}>
                    <span style={{ width: (e.offboard ? 100 : Math.max(2, (100 * e.kb) / maxKb)) + "%", background: e.offboard ? "#7aa7ff" : e.kb === 0 ? "#6edc96" : e.kb <= 80 ? "#ffd21f" : "#f08b5a" }} />
                    <em>{kbText(e)} · {e.how}</em>
                  </div>
                )}
                {(e.cpu !== undefined || e.offboard) && <Cpu e={e} shown={shown} live={playing === e.id} />}
                {counts && total > 0 && (
                  <div className="stb-result" aria-label={`${n} votes`}>
                    <span style={{ width: (total ? (100 * n) / total : 0) + "%" }} /><em>{n} {n === 1 ? "vote" : "votes"}</em>
                  </div>
                )}
              </div>
              <button className="btn" onClick={() => hear(e)}>{playing === e.id ? "■ Stop" : "▶ Hear"}</button>
              <button className={mine === e.id ? "btn" : "btn ghost"} onClick={() => vote(e)} aria-pressed={mine === e.id}>
                {mine === e.id ? "✓ Your vote" : "Vote"}</button>
            </li>
          );
        })}
      </ol>
      <p className="status" role="status" aria-live="polite">{msg}{counts && total ? ` ${total} ${total === 1 ? "vote" : "votes"} so far.` : ""}</p>
      <Enter contest={id} word={word} phrase={c.phrase || "fmmy-phrase.mid"} about={c.phrase_about} />
    </section>
  );
}

/** The processor meter: how much of the FM-1's processor the sound takes to hold a 6-note chord (measured in the FM-1
 *  emulator at the chip's real instruction timings). It fills up when the list comes on screen, and while the sound
 *  plays it runs like a live load meter. A sound the computer plays (offboard) takes none of the FM-1's processor. */
function Cpu({ e, shown, live }) {
  const pct = e.offboard ? 0 : e.cpu;
  const col = pct <= 25 ? "#6edc96" : pct <= 60 ? "#ffd21f" : "#f08b5a";
  const text = e.offboard ? "0% of the FM-1's processor: the computer plays it"
    : `${pct}% of the FM-1's processor while a 6-note chord holds`;
  return (
    <div className={"fmmy-cpu" + (live ? " live" : "")} title="Measured in the FM-1 emulator: the lowest clock at which the firmware holds a 6-note chord without breaking up, out of the FM-1's 240 MHz">
      <span style={{ width: (shown ? Math.max(1.5, pct) : 0) + "%", background: col }} />
      <em>⚙ {text}</em>
    </div>
  );
}

/** "Enter the FMMYs": anyone sends a recording of the contest phrase played with their own sound on their FM-1. It waits
 *  for the site's owner, who listens and adds it to the vote. */
function Enter({ contest, word, phrase, about }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const send = async (ev) => {
    ev.preventDefault(); setBusy(true); setMsg("");
    const fd = new FormData(ev.target); fd.set("contest", contest); fd.set("agree", ev.target.agree.checked ? "yes" : "");
    if (fd.get("memory")) fd.set("notes", `Memory: ${fd.get("memory")}. ${fd.get("notes") || ""}`.trim());
    try {
      const r = await fetch(`${API}/enter`, { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "It didn't go through: please try again.");
      ev.target.reset();
      setMsg("Thank you! Your sound is in. We listen to every entry and add it to the vote, usually within a few days.");
    } catch (err) { setMsg(err.message); }
    setBusy(false);
  };
  return (
    <div className="fmmy-enter" id="fmmy-enter">
      <h3>Enter the FMMYs</h3>
      <p>Made a great {word} on your FM-1, in any firmware? Enter it. The FMMYs reward sounding great <b>and</b> staying
        lean: tell us how much memory it takes.</p>
      <ol>
        <li>Download the contest phrase: <a href={BASE + phrase} download>{phrase}</a>{about ? ` (${about}).` : "."}</li>
        <li>Play it on your FM-1 with your sound (from a DAW or any MIDI player, into the FM-1 over USB) and record what the FM-1 plays: MP3 or WAV, up to 2 MB.</li>
        <li>Send it here. Every entry is played at the same loudness as the others.</li>
      </ol>
      {!open ? <button className="btn" onClick={() => setOpen(true)}>Enter my sound</button> : (
        <form onSubmit={send} className="fmmy-form">
          <label>The sound's name <input name="sound" required maxLength={60} placeholder={"MY " + word.toUpperCase()} /></label>
          <label>Firmware (and preset) <input name="firmware" maxLength={100} placeholder="SLOOP 2.8.5, user preset U05" /></label>
          <label>Your name <input name="name" required maxLength={100} /></label>
          <label>Your email (only to tell you about your entry) <input name="email" type="email" required maxLength={200} /></label>
          <label>How much memory does it use? (KB of samples, or "none: synthesis") <input name="memory" maxLength={60} placeholder="80 KB (one SLOOP slot)" /></label>
          <label>Anything we should know <textarea name="notes" maxLength={900} rows={2} /></label>
          <label>The recording (MP3 or WAV) <input name="file" type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" required /></label>
          <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
          <label className="stb-agree"><input type="checkbox" name="agree" required />{" "}
            It's my own sound (or I may share it), and aikellogg.com may play it on this page and in videos about the FMMYs.</label>
          <button className="btn" disabled={busy}>{busy ? "Sending…" : "Send my entry"}</button>
        </form>
      )}
      <p className="status" role="status" aria-live="polite">{msg}</p>
    </div>
  );
}
