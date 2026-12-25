// VerifyCertificate.jsx: #/verify-certificate?id=<certificate ID> (also ?certificate_id= and ?ctid=, like the plugin):
// the public page a certificate's QR code opens. A port of the verification page of Patrick Kellogg's "Certificate ID &
// QR Verifier for LearnDash" (templates/verify.php): Certificate Verified with the learner, the course and the date, or
// "Certificate could not be verified". Asks the site's Worker (GET dl.aikellogg.com/course/verify).
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import SHRUB from "../course/shrub.json";
import SERUM from "../course/serum.json";
// The certificate's own course (its title from the Worker, else its ID prefix: SHRUB-..., SERUM-...); SHRUB by default.
const COURSES = [SHRUB, SERUM];
const courseFor = (r, id) => COURSES.find((c) => r && c.title === r.course) || COURSES.find((c) => id && id.toUpperCase().startsWith(String(c.id).toUpperCase() + "-")) || SHRUB;
import { courseGet } from "../course/api.js";
import Transcript from "../course/Transcript.jsx";
import { fmtDate } from "../course/CertificateCard.jsx";

export default function VerifyCertificate() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const id = (params.get("id") || params.get("certificate_id") || params.get("ctid") || "").trim();
  const [typed, setTyped] = useState(id);
  const [r, setR] = useState(null);         // null | "loading" | {valid, ...} | {error}
  useEffect(() => {
    setTyped(id);
    if (!id) { setR(null); return; }
    setR("loading");
    courseGet(`/course/verify?id=${encodeURIComponent(id)}`)
      .then((x) => setR(x.status === 200 || x.status === 404 ? x : { error: "net" }))
      .catch(() => setR({ error: "net" }));
  }, [id]);
  useEffect(() => {
    document.title = r && r.valid ? `Certificate Verification — ${r.name}` : "Certificate Verification";
    return () => { document.title = "AIKellogg"; };
  }, [r]);
  const valid = r && r.valid;
  const COURSE = courseFor(r, id);
  const checked = new Date();

  return (
    <div className="detail vcp">
      <div className="vc">
        <div className="vc-header">
          <div className="vc-header__logo" aria-hidden="true">🎓</div>
          <div>
            <div className="vc-header__site">{COURSE.academy}</div>
            <h1 className="vc-header__title">Certificate Verification</h1>
          </div>
        </div>
        <div className="vc-body">
          <form className="vc-search" onSubmit={(e) => { e.preventDefault(); nav(`/verify-certificate?id=${encodeURIComponent(typed.trim())}`); }}>
            <label htmlFor="vc-id">Certificate ID</label>
            <div className="row">
              <input id="vc-id" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="SHRUB-1766500000-XXXXXXXX" autoComplete="off" spellCheck={false} />
              <button type="submit">Verify</button>
            </div>
          </form>
          {r === "loading" && <p className="vc-pad status" role="status">Checking…</p>}
          {r && r.error === "net" && <p className="vc-pad" role="alert">We couldn't reach the verification server. Please try again in a minute.</p>}
          {valid && (
            <div role="status">
              <div className="vc-identity">
                <div className="vc-no-photo" aria-hidden="true">👤</div>
                <div>
                  <div className="vc-identity__name">{r.name}</div>
                  <div className="vc-identity__since">Member since {fmtDate(r.member_since)}</div>
                </div>
              </div>
              <div className="vc-code">{r.id}</div>
              <div className="vc-status vc-status--valid"><span className="vc-status__icon" aria-hidden="true">✅</span> Certificate Verified</div>
              <div className="vc-section">
                <h2 className="vc-section__heading">Course Details</h2>
                {r.course === COURSE.title && <div className="vc-row"><span className="vc-row__label">Track</span><span className="vc-row__value">{COURSE.academy} · {COURSE.track}</span></div>}
                <div className="vc-row"><span className="vc-row__label">Course</span><span className="vc-row__value">{r.course}</span></div>
                <div className="vc-row"><span className="vc-row__label">Certification</span><span className="vc-row__value">{COURSE.certificate_title}</span></div>
                <div className="vc-row"><span className="vc-row__label">Course author</span><span className="vc-row__value">{r.author}</span></div>
                <div className="vc-row"><span className="vc-row__label">Issued by</span><span className="vc-row__value">{COURSE.academy} (aikellogg.com/academy)</span></div>
              </div>
              <div className="vc-section">
                <h2 className="vc-section__heading">Completion Details</h2>
                <div className="vc-row"><span className="vc-row__label">Completed</span><span className="vc-row__value">{fmtDate(r.date)}</span></div>
                <div className="vc-row"><span className="vc-row__label">Lessons</span><span className="vc-row__value">{Object.values(r.scores).filter((v) => v >= COURSE.pass_mark).length} / {r.lessons} passed</span></div>
                {r.final !== null && r.final !== undefined && (
                  <div className="vc-row vc-row--bar">
                    <div className="vc-row__top"><span className="vc-row__label">Final exam</span><span className="vc-row__value">{r.final}% <span className="vc-pill vc-pill--pass">PASSED</span></span></div>
                    <div className="vc-score-bar"><div className="vc-score-bar__fill" style={{ width: `${r.final}%` }} /></div>
                  </div>
                )}
              </div>
              {r.course === COURSE.title && (
                <div className="vc-section">
                  <h2 className="vc-section__heading">Transcript</h2>
                  <Transcript course={COURSE} scores={r.scores} final={r.final} caption={`${r.name}'s scores`} />
                </div>
              )}
              <p className="vc-pad vc-small">{COURSE.certificate_note}</p>
            </div>
          )}
          {r && r !== "loading" && !r.error && !valid && (
            <div role="alert">
              <div className="vc-identity vc-identity--center"><div className="vc-no-photo" aria-hidden="true">❌</div></div>
              <div className="vc-status vc-status--invalid"><span className="vc-status__icon" aria-hidden="true">⚠️</span> Certificate could not be verified. This certificate does not exist or this QR code may be invalid.</div>
            </div>
          )}
          {!id && <p className="vc-pad">Type the ID printed on the certificate, or scan its QR code with a phone camera.</p>}
        </div>
        <div className="vc-footer">
          <Link to="/">AIKellogg</Link> · Verified on {checked.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })} {checked.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
        </div>
      </div>
      <p className="sc-verifier-credit">
        <b>Certificate ID &amp; QR Verifier.</b> The original. Patrick Kellogg created the first certificate tracker and
        verifier for LearnDash. <Link to="/certificate-verifier">The WordPress plugin</Link> · <Link to="/academy">{COURSE.academy}</Link>
      </p>
    </div>
  );
}
