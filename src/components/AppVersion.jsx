// AppVersion.jsx: the newest version of the FM-1 Big Screen apps, asked of GitHub (where the download buttons go), so a
// page never shows an old number. Until GitHub answers, or if it does not, the numbers below are shown.
import { useEffect, useState } from "react";

const APPS = {
  desktop: { repo: "fm1-big-screen", n: "1.4.31", at: "2026-12-30T03:31:38Z" },
  android: { repo: "fm1-big-screen-android", n: "1.7.19", at: "2026-12-30T12:05:27Z" },
  ios: { repo: "fm1-mirror-ios", n: "1.4.0", at: "2026-12-27T19:33:40Z" },
};
export const latest = (app) => `https://github.com/pfkellogg/${APPS[app].repo}/releases/latest`;

const asked = {};   // one question per app and visit
function ask(app) {
  asked[app] ??= fetch(`https://api.github.com/repos/pfkellogg/${APPS[app].repo}/releases/latest`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => (d?.tag_name ? { n: d.tag_name.replace(/^v/, ""), at: d.published_at } : APPS[app]))
    .catch(() => APPS[app]);
  return asked[app];
}

export function useAppVersion(app) {
  const [v, setV] = useState(APPS[app]);
  useEffect(() => {
    let on = true;
    ask(app).then((x) => on && setV(x));
    return () => { on = false; };
  }, [app]);
  return { n: v.n, date: new Date(v.at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) };
}

/** Just the number: "1.7.19". */
export function Ver({ app }) {
  return <>{useAppVersion(app).n}</>;
}

function Row({ app, name }) {
  const v = useAppVersion(app);
  return <li><a href={latest(app)}>{name}</a>: <b>version {v.n}</b>, {v.date}</li>;
}

/** The newest version of every app, with its download link. */
export function NewestVersions() {
  return (
    <div style={{ margin: "18px 0", fontSize: "1.2rem" }}>
      <p style={{ margin: 0 }}><b>Newest versions (free):</b></p>
      <ul>
        <Row app="desktop" name="Mac, Windows and Linux" />
        <Row app="android" name="Android tablet or phone, Fire TV Stick, onn TV stick" />
        <Row app="ios" name="iPad and iPhone" />
      </ul>
    </div>
  );
}

/** Under an Android download button: its version, and how to see which one you have. */
export function AndroidVersion() {
  const v = useAppVersion("android");
  return (
    <span style={{ display: "block", margin: "10px 0", fontSize: "1.2rem" }}>
      <b>Version {v.n}</b>, {v.date}.
      <br />Which one do you have? In the app, press <b>More…</b>: the version is at the top. If it is not there, you have 1.7.18
      or older: look in Android's Settings, Apps, <b>FM-1 Big Screen + Spyglass</b>.
    </span>
  );
}
