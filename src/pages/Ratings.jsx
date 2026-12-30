// Ratings.jsx: ratings and comments for what's on aikellogg.com: the FM-1 Big Screen apps, every Big Screen firmware
// build, the tools and plugins. 1 to 5 stars, an optional name and comment; no email, nothing about the visitor kept but
// a salted hash (one review per visitor and thing: rating again replaces it). Stored by the site's own Cloudflare
// Worker (dl.aikellogg.com/review, /reviews). A comment with a link waits for the owner before it shows.
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

export const API = "https://dl.aikellogg.com";

const FIXED = [
  { group: "The site", items: [["site", "aikellogg.com (the whole site)"]] },
  {
    group: "FM-1 apps",
    items: [
      ["app:fm1-big-screen", "FM-1 Big Screen (Mac, Windows, Linux)"],
      ["app:fm1-big-screen-android", "FM-1 Big Screen + Spyglass (Android, Fire TV)"],
    ],
  },
  {
    group: "FM-1 sounds and pages",
    items: [
      ["fw:shrub-smk37", "SHRUB on the SMK-37 (no longer supported)"],
      ["fw:sloop-smk37", "SLOOP + Big Screen for the SMK-37 (test build)"],
      ["tool:aik-grand", "AIK GRAND piano"],
      ["tool:gobble", "GOBBLE (Thanksgiving firmware)"],
      ["tool:play", "Play"],
      ["tool:flute-lab", "Mellotron Flute Lab"],
      ["tool:dashboard", "FM-1 Big Screen Dashboard"],
      ["tool:guide", "FM-1 Guide"],
      ["tool:disassembler", "FM-1 Disassembler"],
      ["tool:fm1-v16-guide", "FM-1 V16 guide"],
      ["tool:fix-your-firmware", "Fix your firmware"],
    ],
  },
  {
    group: "WordPress and Moodle plugins",
    items: [
      ["tool:viewer-for-h5p", "Viewer for H5P"],
      ["tool:mark-complete-gate", "Mark Complete Gate"],
      ["tool:certificate-verifier", "Certificate ID & QR Verifier"],
      ["tool:secure-answers", "Secure Answers for H5P"],
    ],
  },
];

export function Stars({ value, size = "1em" }) {
  const full = Math.round(value);
  return (
    <span className="rt-stars" style={{ fontSize: size }} aria-label={`${value} out of 5 stars`}>
      {"★".repeat(full)}<span className="rt-off">{"★".repeat(5 - full)}</span>
    </span>
  );
}

// "★★★★☆ 4.2 · 5 ratings", for one thing (used on the Big Screen FWs page too)
export function RatingLine({ item, label }) {
  const [s, setS] = useState(null);
  useEffect(() => {
    fetch(`${API}/reviews?item=${encodeURIComponent(item)}`).then((r) => r.json()).then((d) => setS(d.summary[item] || { n: 0 })).catch(() => {});
  }, [item]);
  return (
    <p className="rt-line">
      {s && s.n > 0 ? <><Stars value={s.avg} /> <b>{s.avg}</b> · {s.n} rating{s.n === 1 ? "" : "s"} · </> : null}
      <Link to={`/ratings?item=${encodeURIComponent(item)}`}>{s && s.n > 0 ? "Read and rate" : `Be the first to rate ${label}`}</Link>
    </p>
  );
}

export function Picker({ value, onChange }) {
  const words = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
  return (
    <div className="rt-pick" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}: ${words[n]}`}
                className={n <= value ? "on" : ""} onClick={() => onChange(n)}>★</button>
      ))}
      <span className="rt-word">{value ? words[value] : "Choose 1 to 5 stars"}</span>
    </div>
  );
}

export default function Ratings() {
  const [params, setParams] = useSearchParams();
  const [fws, setFws] = useState([]);
  const [data, setData] = useState({ summary: {}, reviews: [] });
  const [f, setF] = useState({ item: params.get("item") || "", stars: 0, name: "", text: "", website: "" });
  const [state, setState] = useState(null); // null | "sending" | {ok, pending} | error text
  const filter = params.get("item") || "";

  useEffect(() => {
    fetch("bigscreen/builds.json", { cache: "no-cache" }).then((r) => r.json())
      .then((d) => setFws(d.firmwares.filter((x) => x.state !== "unavailable").sort((a, b) => a.name.localeCompare(b.name)))).catch(() => {});
  }, []);
  const load = () => fetch(`${API}/reviews`).then((r) => r.json()).then(setData).catch(() => {});
  useEffect(() => { load(); }, []);
  useEffect(() => { if (params.get("item")) setF((x) => ({ ...x, item: params.get("item") })); }, [params]);

  const names = useMemo(() => {
    const m = {};
    FIXED.forEach((g) => g.items.forEach(([k, v]) => (m[k] = v)));
    fws.forEach((x) => (m[`fw:${x.id}`] = `${x.name} on FM-1 Big Screen (by ${x.author})`));
    return m;
  }, [fws]);
  const nameOf = (k) => names[k] || k;

  async function send(e) {
    e.preventDefault();
    if (!f.item || !f.stars) { setState("Please choose what you're rating and give it 1 to 5 stars."); return; }
    setState("sending");
    try {
      const r = await fetch(`${API}/review`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { setState({ ok: true, pending: j.pending }); load(); } else setState(j.error || "That didn't go through. Please try again.");
    } catch {
      setState("That didn't go through. Please try again.");
    }
  }

  const rated = Object.entries(data.summary).sort((a, b) => b[1].n - a[1].n || b[1].avg - a[1].avg);
  const shown = data.reviews.filter((r) => !filter || r.item === filter);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="detail rt">
      <p className="kicker">aikellogg.com · ratings and comments</p>
      <h1>Ratings &amp; comments</h1>
      <p className="lead">
        Tried one of our FM-1 Big Screen builds, an app, a sound or a plugin? Tell everyone how it went. A star rating is
        enough; a few words help even more. No email, no sign-up.
      </p>

      <section className="contest">
        <h2>Rate something</h2>
        {state && state.ok ? (
          <div role="status">
            <p className="fyf-sent"><b>Thank you!</b> Your rating for {nameOf(f.item)} is in.</p>
            {state.pending && <p className="status">Your comment has a link in it, so it will show once we've checked it. Your stars count already.</p>}
            <button type="button" onClick={() => { setState(null); setF({ ...f, stars: 0, text: "" }); }}>Rate something else</button>
          </div>
        ) : (
          <form className="fyf-form" onSubmit={send}>
            <label>What are you rating?
              <select value={f.item} onChange={set("item")} required>
                <option value="">Choose…</option>
                {FIXED.map((g) => (
                  <optgroup key={g.group} label={g.group}>
                    {g.items.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </optgroup>
                ))}
                {fws.length > 0 && (
                  <optgroup label="Big Screen firmware builds">
                    {fws.map((x) => <option key={x.id} value={`fw:${x.id}`}>{x.name} (by {x.author})</option>)}
                  </optgroup>
                )}
              </select>
            </label>
            <Picker value={f.stars} onChange={(n) => setF({ ...f, stars: n })} />
            <label>Your name (optional, shown with your comment)<input value={f.name} onChange={set("name")} maxLength={40} autoComplete="nickname" /></label>
            <label>Your comment (optional)<textarea value={f.text} onChange={set("text")} maxLength={1000} rows={4} placeholder="What worked, what didn't, which FM-1 you have…" /></label>
            <input className="fyf-hp" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} aria-hidden="true" />
            <div className="row">
              <button type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send my rating"}</button>
            </div>
            {state && state !== "sending" && <p className="status" role="alert">{state}</p>}
            <p className="status">
              One rating per visitor for each thing: rate it again and your new rating replaces the old one. Found a
              problem with a firmware build? Tell us here, not its author: these builds are ours.
            </p>
          </form>
        )}
      </section>

      <section>
        <h2>What people think</h2>
        {rated.length === 0 ? <p className="status">No ratings yet: yours can be the first.</p> : (
          <ul className="rt-sum">
            {rated.map(([k, s]) => (
              <li key={k}>
                <button type="button" className={`rt-chip${filter === k ? " on" : ""}`} onClick={() => setParams(filter === k ? {} : { item: k })}>
                  <Stars value={s.avg} /> <b>{s.avg}</b> <span>{nameOf(k)}</span> <span className="rt-n">{s.n} rating{s.n === 1 ? "" : "s"}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2>{filter ? <>Comments on {nameOf(filter)}</> : "Latest comments"}</h2>
        {filter && <p><button type="button" className="rt-all" onClick={() => setParams({})}>Show all comments</button></p>}
        {shown.length === 0 ? <p className="status">No comments yet.</p> : shown.map((r) => (
          <article key={r.id} className="rt-c">
            <p className="rt-head"><Stars value={r.stars} /> <b>{r.name || "Someone"}</b> on {nameOf(r.item)} · {new Date(r.at * 1000).toLocaleDateString()}</p>
            <p className="rt-text">{r.text}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
