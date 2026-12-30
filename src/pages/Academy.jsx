// Academy.jsx: FM-1 Academy (#/academy), the eLearning hub: the open courses first, with their language links, then the
// tracks that are coming (src/course/catalog.json). Certified graduates (GET /course/stats) show once there is one.
import { SHOW_ME } from "../course/showme.js";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CATALOG from "../course/catalog.json";
import { courseGet } from "../course/api.js";
import OpensBanner from "../course/OpensBanner.jsx";
import TEASER from "../course/teaser.json";
import OpenCourses, { OPEN } from "../course/OpenCourses.jsx";

export default function Academy() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    courseGet("/course/stats").then((r) => { if (r.ok) setStats(r); }).catch(() => {});
    document.title = `${CATALOG.academy} · AIKellogg`;
    return () => { document.title = "AIKellogg"; };
  }, []);
  const coming = CATALOG.tracks.filter((t) => !OPEN.includes(t) && t.status !== "hidden")   // "hidden": not offered for now, its pages still open;
  return (
    <div className="detail acad">
      <p className="kicker">aikellogg.com · eLearning</p>
      <h1>{CATALOG.academy}</h1>
      <OpensBanner noLink />
      <p className="lead">{CATALOG.tagline}</p>
      <OpenCourses id="acad-open" title={`Open now: ${OPEN.length} free courses, in 8 languages`} details />
      <p className="status">Every course: lessons with a "why it works" part, step-by-step how-to, a graded quiz after each
        lesson (questions shuffled every time), a timed final exam and a certificate anyone can verify by its QR code.
        {stats && stats.total > 0 ? ` ${stats.total} certified graduate${stats.total === 1 ? "" : "s"} so far.` : ""}</p>
      <section aria-labelledby="acad-test">
        <h2 id="acad-test">Test yourself</h2>
        <p><Link className="btn acad-test-btn" to="/academy/test">⏱ {TEASER.title}</Link></p>
        <p>{TEASER.questions} questions, {Math.round(TEASER.time_limit_s / 60)} minutes, free. No sign-up to play.</p>
        {SHOW_ME && OPEN.some((t) => t.id === "shrub") && <p><Link className="btn fm1p-try" to="/academy/try">🎹 Try a free lesson with your FM-1</Link> <span className="status">No account needed.</span></p>}
      </section>
      <section aria-labelledby="acad-coming">
        <h2 id="acad-coming">Coming later</h2>
        <div className="acad-grid">
          {coming.map((t) => <div key={t.id} className="acad-card"><h3>{t.title}</h3><p>{t.one_line}</p></div>)}
        </div>
      </section>
      <p className="sc-verifier-credit">Certificates use the Certificate ID &amp; QR Verifier. <b>The original.</b> Patrick
        Kellogg created the first certificate tracker and verifier for LearnDash. <Link to="/verify-certificate">Verify a certificate</Link></p>
    </div>
  );
}
