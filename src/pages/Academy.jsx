// Academy.jsx: FM-1 Academy (#/academy), the eLearning hub: every track in src/course/catalog.json, grouped, with
// live tracks' counts computed from their course files, prices, and the certified graduates (GET /course/stats).
import { SHOW_ME } from "../course/showme.js";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CATALOG from "../course/catalog.json";
import COURSES from "../course/courses.js";
import { courseGet } from "../course/api.js";
import OpensBanner from "../course/OpensBanner.jsx";
import TEASER from "../course/teaser.json";
import { priceText } from "../course/sales.js";

const WORD = ["no", "one", "two", "three", "four", "five", "six"];
const freeText = (c) => {
  const n = c.lessons.filter((l) => l.free).length;
  if (c.gift && c.price_usd && Date.now() < Date.parse("2027-01-01T00:00:00-05:00")) return " · 🎁 free until January 1 (a Christmas gift)";
  return n === 0 ? "" : n === 1 ? " · one lesson free" : ` · ${WORD[n] || n} lessons free`;
};

export default function Academy() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    courseGet("/course/stats").then((r) => { if (r.ok) setStats(r); }).catch(() => {});
    document.title = `${CATALOG.academy} · AIKellogg`;
    return () => { document.title = "AIKellogg"; };
  }, []);
  const live = CATALOG.tracks.filter((t) => t.status === "live" && COURSES[t.course]);
  return (
    <div className="detail acad">
      <p className="kicker">aikellogg.com · eLearning</p>
      <h1>{CATALOG.academy}</h1>
      <OpensBanner />
      <p className="lead">{CATALOG.tagline}</p>
      <p><Link className="btn acad-test-btn" to="/academy/test">⏱ {TEASER.title}</Link> <span className="status">{TEASER.questions} questions, {Math.round(TEASER.time_limit_s / 60)} minutes, free. No sign-up to play.</span></p>
      {SHOW_ME && <p><Link className="btn fm1p-try" to="/academy/try">🎹 Try a free lesson with your FM-1</Link> <span className="status">No account needed.</span></p>}
      <div className="acad-stats" role="status">
        <div><b>{live.length}</b><span>track{live.length === 1 ? "" : "s"} open now</span></div>
        <div><b>{CATALOG.tracks.length - live.length}</b><span>coming soon</span></div>
        <div><b>{stats ? stats.total : "…"}</b><span>certified graduate{stats && stats.total === 1 ? "" : "s"}</span></div>
      </div>
      <p className="status">Every track: lessons with a "why it works" part, step-by-step how-to, a graded quiz after each
        lesson (questions shuffled every time), a timed final exam and a certificate anyone can verify by its QR code.</p>
      {CATALOG.groups.map((g) => {
        const tracks = CATALOG.tracks.filter((t) => t.group === g.id);
        if (!tracks.length) return null;
        return (
          <section key={g.id} aria-labelledby={`acad-${g.id}`}>
            <h2 id={`acad-${g.id}`}>{g.title}</h2>
            <div className="acad-grid">
              {tracks.map((t) => {
                const c = t.status === "live" ? COURSES[t.course] : null;
                const grads = stats && t.course ? stats.graduates[t.course] || 0 : null;
                const inner = (
                  <>
                    <p className={`acad-badge ${c ? "live" : ""}`}>{c ? "Open now" : "Coming soon"}</p>
                    <h3>{t.title}</h3>
                    <p>{t.one_line}</p>
                    {c && <p className="acad-meta">{c.lessons.length} lessons · {c.questions} quiz questions · final exam · certificate</p>}
                    <p className="acad-price">{t.price_usd ? priceText(t.price_usd) : t.price_usd === 0 ? "Free" : "Price to come"}
                      {c && t.price_usd ? freeText(c) : ""}
                      {c && grads !== null ? ` · ${grads} certified` : ""}</p>
                  </>
                );
                return c
                  ? <Link key={t.id} to={t.path} className="acad-card live">{inner}<span className="acad-go">Start the {t.title} →</span></Link>
                  : <div key={t.id} className="acad-card">{inner}</div>;
              })}
            </div>
          </section>
        );
      })}
      <p className="sc-verifier-credit">Certificates use the Certificate ID &amp; QR Verifier. <b>The original.</b> Patrick
        Kellogg created the first certificate tracker and verifier for LearnDash. <Link to="/verify-certificate">Verify a certificate</Link></p>
    </div>
  );
}
