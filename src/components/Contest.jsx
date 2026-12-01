// Contest.jsx: "Which FM-1 piano is the best?" on Simply The Best. Every entry is a real recording from an FM-1 (the
// same phrase on each, all at the same loudness: the contest video's sound). One vote per visitor (dl.aikellogg.com
// /vote, a salted hash of the address; voting again moves it); the results show after voting.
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

  useEffect(() => { fetch(BASE + id + ".json").then((r) => r.json()).then(setC).catch(() => {}); }, [id]);
  const load = () => fetch(`${API}/votes?contest=${id}`).then((r) => r.json()).then(setCounts).catch(() => {});
  useEffect(() => { if (mine) load(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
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

  if (!c) return null;
  const total = counts ? counts.total : 0;
  return (
    <section className="stb-contest">
      <h2>🏆 {c.title}</h2>
      <p>Each one plays the same phrase on a real FM-1, all at the same loudness. Hear them all, then vote for your favorite
        {mine ? "" : " (the results show after you vote)"}.</p>
      <ol className="stb-entries">
        {c.entries.map((e, k) => {
          const n = counts && counts.counts[e.id] ? counts.counts[e.id] : 0;
          return (
            <li key={e.id} className={mine === e.id ? "mine" : ""}>
              <span className="stb-num">{k + 1}</span>
              <div className="stb-entry">
                <b>{e.name}</b><small>{e.fw}</small>
                {mine && counts && (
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
      <p className="status" role="status" aria-live="polite">{msg}{mine && counts ? ` ${total} ${total === 1 ? "vote" : "votes"} so far.` : ""}</p>
    </section>
  );
}
