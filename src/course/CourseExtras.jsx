// CourseExtras.jsx: what every FM-1 Academy course page shares: the language picker, and the course as a PDF book.
import { useState } from "react";
import { Link } from "react-router-dom";
import BeforeAfter from "./BeforeAfter.jsx";
import { COURSE_API } from "./api.js";
import { LANG, LANGS, rich, setLang, t, tx } from "./i18n.js";

// The page in another of the app's 8 languages (i18n.js: reloads the page in it)
export function LangPicker() {
  return (
    <p className="sc-lang no-print">
      <label>🌐 <span className="sr-only">Language</span>
        <select value={LANG} onChange={(e) => setLang(e.target.value)} aria-label="Language">
          {LANGS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
      </label>
    </p>
  );
}

// The course book (PDF), for joined learners (and buyers, on a paid track). The Worker checks (/course/pdf) and sends the
// file; it is never a public link. SHRUB's book also comes in Korean and Chinese.
const MORE = { shrub: [["ko", "한국어"], ["zh", "中文"]] };
export function BookDownload({ course, learner, gift }) {
  const { me, token } = learner;
  const langs = [...LANGS, ...(MORE[course.id] || [])];
  const price = course.price_usd;
  const [lang, setBookLang] = useState(LANG);
  const [say, setSay] = useState("");
  const NET = tx("We couldn't reach the course server. Your progress is safe; please try again in a minute.");
  if (!(me && (me.paid || !price))) {
    return <p className="sc-note">📄 {tx("The whole course as a PDF book, in {0} languages:", [langs.length])} {price && !gift ? t("it comes with the track.") : t("join the course (free, just your email) and it's yours to download.")}</p>;
  }
  async function get() {
    setSay(tx("Getting your book…"));
    try {
      const r = await fetch(`${COURSE_API}/course/pdf`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, course: course.id, lang }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); setSay(tx(j.error) || NET); return; }
      const blob = await r.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = (r.headers.get("Content-Disposition") || "").match(/filename="([^"]+)"/)?.[1] || `${course.id}-course.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      setSay(tx("Your book is downloading."));
    } catch { setSay(NET); }
  }
  return (
    <div className="sc-book">
      <label>{rich("📄 The whole course as a PDF book, in <0/>", [], [<select value={lang} onChange={(e) => setBookLang(e.target.value)}>{langs.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>])}</label>{" "}
      <button type="button" className="btn" onClick={get}>{tx("Download the book")}</button>
      <p className="status" role="status" aria-live="polite">{say}</p>
    </div>
  );
}

// The way onto the FM-1: the author's own browser installer (each checked on 2026-12-28), never one of ours. `press` = the
// installer's own button names, in order, so they stay in English.
const INSTALL = {
  shrub: { name: "SHRUB", url: "https://shrub.audio/editor/install", press: "Use the SHRUB on this site → Install" },
  sloop: { name: "SLOOP", url: "https://isod89.github.io/sloop-fm1/", press: "INSTALL" },
  s1vave: { name: "S1Vave", url: "https://andrewgg.one/s1vave/", press: "CONNECT HARDWARE DEVICE → FLASH S1VAVE TO DEVICE" },
  infekt: { name: "InfeKt-FM1", url: "https://j0kerpack.github.io/InfeKt-FM1/install.html", press: "Connect → Install → Infect it" },
};
export function InstallFirmware({ course }) {
  const f = INSTALL[course.id];
  if (!f) return null;
  return (
    <section className="sc-install no-print" aria-labelledby="sc-inst">
      <h2 id="sc-inst">{tx("Install {0} on your FM-1", [f.name])}</h2>
      <ol>
        <li>{rich("Back up your FM-1 first with <0>M-Flasher</0> (free). A new firmware can replace the sounds and songs you have now.", [], [<a href="https://github.com/jvitkauskas/m-flasher/releases/latest" target="_blank" rel="noopener noreferrer" />])}</li>
        <li>{tx("Close M-Flasher, your music software and every other page that uses the FM-1.")}</li>
        <li>{tx("Plug the FM-1 straight into your computer with a USB data cable and turn it on.")}</li>
        <li>{tx("In Chrome or Edge, press this button. The installer opens in a new tab. It is made by the firmware's author, not by us.")}
          <p><a className="btn" href={f.url} target="_blank" rel="noopener noreferrer">{tx("Open the {0} installer", [f.name])}</a></p></li>
        <li>{rich("On the installer page, press: <0>{0}</0>. If the browser asks about MIDI, press Allow.", [f.press], [<b lang="en" />])}</li>
        <li>{tx("Don't unplug the FM-1 until the installer says it is done. Then come back here.")}</li>
      </ol>
    </section>
  );
}

// Where the course's firmware is on the Big Screen Firmwares page (its id in public/bigscreen/builds.json). SHRUB has
// Big Screen built in by its author; the other courses open the whole list.
const BIG = { sloop: ["sloop", "SLOOP"] };
export function BigScreenLink({ course }) {
  const built = course.id === "infekt";                  // (InfeKt-FM1 has Big Screen built in since 1.19.38: nothing to download but the app)
  const [id, name] = BIG[course.id] || [];
  return (
    <section className="sc-bigscreen no-print" aria-labelledby="sc-big">
      <h2 id="sc-big">{tx("See your FM-1 big on your computer")}</h2>
      <BeforeAfter course={course} />
      <p>{course.id === "shrub"
        ? rich("SHRUB has Big Screen built in: you don't need a special version. Plug in your FM-1 with SHRUB on it and open the free FM-1 Big Screen app. SHRUB also has its own full screen, in its editor at <0>shrub.audio</0>.", [], [<a href="https://shrub.audio" target="_blank" rel="noopener noreferrer" />])
        : built ? tx("InfeKt-FM1 has Big Screen built in. Plug in your FM-1, open the free FM-1 Big Screen app, and you see its small screen large on your computer.")
        : tx("A Big Screen firmware shows the FM-1's small screen large on your computer, in the free FM-1 Big Screen app.")}</p>
      {built ? <p><Link className="btn" to="/fm1-big-screen">{tx("Get the free FM-1 Big Screen app")}</Link></p> : <><p><Link className="btn" to={id ? `/make-big-screen?fw=${id}` : "/make-big-screen"}>{name ? tx("Download {0} with Big Screen", [name]) : tx("Download Big Screen firmwares")}</Link>{" "}
        <Link to="/fm1-big-screen">{tx("Get the free FM-1 Big Screen app")}</Link></p>
      <p className="sc-note">{tx("These are unofficial builds. Back up your FM-1 before you install one.")}</p></>}
    </section>
  );
}

// The message at the top of every course. Checked against other FM-1 courses on 2026-12-28: THEORY-1 and FM-1 Keyboard Academy
// (firmwares) and LearnFM1 (a web page that sees the keys) follow a real FM-1 too, so never "the only" or "the first" without
// the whole sentence. It names SHRUB, SLOOP, S1Vave and InfeKt because Serum 2 is checked in FL Studio and The Firmware Files has no live checks.
export function FirstNote() {
  return (
    <aside className="sc-first no-print" aria-labelledby="sc-first-h">
      <p id="sc-first-h"><b>{tx("🏆 As far as we know, a first for the FM-1")}</b></p>
      <p>{tx("Our SHRUB, SLOOP, S1Vave and InfeKt courses are, as far as we know, the first M-VAVE FM-1 courses that check your work live on your own FM-1, right from a web page, and end with a graded final exam and a certificate anyone can verify.")}</p>
    </aside>
  );
}
