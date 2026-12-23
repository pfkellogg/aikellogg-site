// Hire.jsx: Hire me: a first hour of consulting, $50. The visitor describes the project; "Book me" opens WhatsApp with it
// already written (nothing is sent to a server; the visitor presses Send in WhatsApp).
import { useState } from "react";
import Contact from "../components/Contact.jsx";

const WA = "573234786251"; // Patrick's WhatsApp, +57 323 478 6251

export default function Hire() {
  const [f, setF] = useState({ name: "", org: "", platform: "LearnDash (WordPress)", what: "", when: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ready = f.what.trim().length >= 10;
  const message = [
    "Hi Patrick, I'd like to book a first hour of consulting ($50).",
    f.name && "Name: " + f.name,
    f.org && "Organization: " + f.org,
    "Platform: " + f.platform,
    "What I want to do: " + f.what.trim(),
    f.when && "Good times for me: " + f.when,
    "(from aikellogg.com)",
  ].filter(Boolean).join("\n");
  const book = "https://wa.me/" + WA + "?text=" + encodeURIComponent(message);

  return (
    <div className="home hire-page">
      <p className="kicker">Hire me · LearnDash · WordPress · Moodle™ · H5P · Synthesizer design · FM-1</p>
      <h1>Your first hour: $50</h1>
      <p className="lead">Tell me what you want to build or fix. We'll talk it through for an hour, on WhatsApp or a video call, and you'll leave with a plan and a price for the whole project. The first hour of consulting is $50 (USD), with no obligation after that.</p>

      <div className="hire-grid">
        <form className="hire-form" onSubmit={(e) => { e.preventDefault(); if (ready) window.open(book, "_blank", "noopener"); }}>
          <label>What do you want to do? <span className="req">required</span>
            <textarea rows="6" value={f.what} onChange={set("what")} placeholder="For example: certificates with CEUs and a QR code for our nursing courses; move our Moodle quizzes to LearnDash; secure our H5P tests; a synthesizer sound, firmware or app for the M-VAVE FM-1…" />
          </label>
          <div className="hire-row">
            <label>Your name<input value={f.name} onChange={set("name")} autoComplete="name" /></label>
            <label>Organization<input value={f.org} onChange={set("org")} autoComplete="organization" /></label>
          </div>
          <div className="hire-row">
            <label>Platform
              <select value={f.platform} onChange={set("platform")}>
                <option>LearnDash (WordPress)</option>
                <option>WordPress (other LMS)</option>
                <option>Moodle</option>
                <option>WordPress and Moodle</option>
                <option>Synthesizer design / FM-1</option>
                <option>Not sure yet</option>
              </select>
            </label>
            <label>Good days and times (and your time zone)<input value={f.when} onChange={set("when")} placeholder="Tue or Wed afternoon, EST" /></label>
          </div>
          <button type="submit" className="book-btn" disabled={!ready}>
            Book me: first hour, $50
          </button>
          <p className="hint">
            {ready ? "Opens WhatsApp with your message written. Press Send there." : "Describe what you want to do (a sentence or two), then Book me."}
          </p>
        </form>

        <aside className="hire-side">
          <a className="wa-btn" href={"https://wa.me/" + WA} target="_blank" rel="noopener noreferrer">
            <span aria-hidden="true">💬</span> WhatsApp me: +57 323 478 6251
          </a>
          <p className="hint">Prefer email? <Contact label="Email me" subject="First hour of consulting ($50): a project" /></p>
          <h2>Why me</h2>
          <ul className="hire-facts">
            <li>Wrote the <b>first certificate tracker for LearnDash</b>, twelve years ago</li>
            <li>Founder of <b>eLearning Complete</b> and builder of its certificate tracker (I've since moved on)</li>
            <li>Plugins live on <b>WordPress.org</b> and the <b>Moodle Marketplace</b></li>
            <li>Closed two big exploitation holes: students masquerading on one profile, and unsecured H5P answers</li>
            <li>Certificates, H5P, quizzes, surveys, dashboards, reports, gamification, integrations</li>
            <li><b>Synthesizer design</b> for the <b>M-VAVE FM-1</b>: FM-1 Big Screen (Mac, Windows, Linux, Android), more than 170 FM-1 firmwares made Big Screen, sounds, effects and a sampler</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
