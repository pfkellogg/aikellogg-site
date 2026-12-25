// CourseMap.jsx: the guided path through a course (the user's ask 2026-12-24: "be sure the UI experience is good and is
// guided; the next step should be a path on a map, make it easy to figure out").
//   <CourseMap>     on the course page: a winding road of stops (Join, every lesson, the final exam, the certificate),
//                   done ones ticked, "You are here" on the next one, and one big "Next step" button under it.
//   <LessonSteps>   on a lesson page, kept in view at the top: Connect your FM-1, Read, Exercises, Quiz, Mark complete,
//                   Next lesson; the step to do now is lit, with a "Go there" button that scrolls to it.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { t as tI18n } from "./i18n.js";
// Every course page passes its own `base` path (default the SHRUB course) and, for an English-only course, `tr` (a plain
// "{n}" formatter instead of the SHRUB course's translator).

const short = (s) => s.replace(/^\d+\.\s*/, "").replace(/:.*$/, "");

/** Every stop on the road, in order, each { key, n, title, to, color, done }. */
export function courseStops(course, me, token, local, base = "/shrub-course", t = tI18n) {
  const color = (l) => (course.categories.find((c) => c.name === l.category) || {}).color || "#8a93a0";
  const stops = [{ key: "join", n: "★", title: t("Join"), to: `${base}#join`, color: "#f5d76e", done: !!(token && me) }];
  course.lessons.forEach((l, i) => {
    const s = me && me.scores[l.id];
    stops.push({ key: l.id, n: String(i + 1), title: short(l.title), to: `${base}/${l.id}`, color: color(l),
      done: !!(local.done[l.id] || (s && s.passed)) });
  });
  stops.push({ key: "final", n: "✎", title: t("Final exam"), to: `${base}/final`, color: "#e0e6ee", done: !!(me && me.final.passed) });
  stops.push({ key: "certificate", n: "🏅", title: t("Certificate"), to: `${base}/certificate`, color: "#f5d76e", done: !!(me && me.certificate) });
  return stops;
}

const PER_ROW = 5, W = 1000, ROW_H = 170, PAD_X = 110, TOP = 70;

/** A stop's name on at most two short lines (and "…" if it's longer still). */
function lines(title, max = 15) {
  const out = [""];
  for (const w of title.replace(/,/g, "").split(/\s+/)) {
    const cur = out[out.length - 1];
    if (!cur || (cur + " " + w).length <= max) out[out.length - 1] = cur ? cur + " " + w : w;
    else if (out.length < 2) out.push(w);
    else { out[1] = (out[1] + " " + w).slice(0, max - 1) + "…"; break; }
  }
  return out.map((l) => (l.length > max + 1 ? l.slice(0, max) + "…" : l));
}

export function CourseMap({ course, me, token, local, base = "/shrub-course", tr: t = tI18n }) {
  const nav = useNavigate();
  const stops = courseStops(course, me, token, local, base, t);
  const here = stops.findIndex((s) => !s.done);
  const rows = Math.ceil(stops.length / PER_ROW);
  const step = (W - 2 * PAD_X) / (PER_ROW - 1);
  // a snake: left to right, then right to left, each row joined by a half circle at the end
  const at = (i) => {
    const r = Math.floor(i / PER_ROW), c = i % PER_ROW;
    return { x: PAD_X + step * (r % 2 ? PER_ROW - 1 - c : c), y: TOP + r * ROW_H };
  };
  let d = "";
  stops.forEach((_, i) => {
    const p = at(i);
    if (i === 0) d = `M ${p.x} ${p.y}`;
    else if (i % PER_ROW === 0) {
      const q = at(i - 1), rr = ROW_H / 2, side = Math.floor(i / PER_ROW) % 2 ? 1 : -1;
      d += ` C ${q.x - side * rr * 1.3} ${q.y} ${p.x - side * rr * 1.3} ${p.y} ${p.x} ${p.y}`;
    } else d += ` L ${p.x} ${p.y}`;
  });
  const doneTo = here < 0 ? stops.length - 1 : Math.max(0, here);
  const next = here < 0 ? null : stops[here];
  const go = (s) => { if (s.key === "join") { nav(base); setTimeout(() => document.getElementById("join")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); } else nav(s.to); };
  return (
    <section className="cmap" aria-labelledby="cmap-h">
      <h2 id="cmap-h">{t("Your path")}</h2>
      <p className="cmap-lead">{next ? t("Follow the road: one stop at a time. The glowing stop is your next step.") : t("You finished the whole road. Well done!")}</p>
      <svg className="cmap-svg" viewBox={`0 0 ${W} ${TOP + (rows - 1) * ROW_H + 90}`} role="img" aria-label={t("Course map: {a} of {b} stops done", { a: stops.filter((s) => s.done).length, b: stops.length })}>
        <path d={d} className="cmap-road" />
        <path d={d} className="cmap-road-dash" />
        {stops.map((s, i) => {
          const p = at(i), isHere = i === here;
          return (
            <g key={s.key} className={`cmap-stop${s.done ? " done" : ""}${isHere ? " here" : ""}${i > doneTo ? " ahead" : ""}`}
              transform={`translate(${p.x} ${p.y})`} onClick={() => go(s)} role="link" tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(s); } }}
              aria-label={`${s.title}${s.done ? ": " + t("done") : isHere ? ": " + t("your next step") : ""}`}>
              {isHere && <circle r="44" className="cmap-glow" />}
              <circle r="30" className="cmap-dot" style={{ stroke: s.color }} />
              <text className="cmap-n" dy="9">{s.done ? "✓" : s.n}</text>
              <text className="cmap-t" y="56">{lines(s.title).map((l, j) => <tspan key={j} x="0" dy={j ? 20 : 0}>{l}</tspan>)}</text>
              {isHere && <g className="cmap-pin" transform="translate(0 -50)"><rect x="-62" y="-24" width="124" height="28" rx="14" /><text dy="-4">{t("You are here")}</text></g>}
            </g>
          );
        })}
      </svg>
      {next && (
        <div className="cmap-next">
          <span className="cmap-next-k">{t("Next step")}</span>
          <b>{next.key === "join" ? t("Join with your name and email (free)") : next.key === "final" ? t("Take the final exam") : next.key === "certificate" ? t("Claim your certificate") : `${t("Lesson")} ${next.n}: ${next.title}`}</b>
          <button type="button" className="btn cmap-go" onClick={() => go(next)}>{next.key === "join" ? t("Join now") : t("Go")} →</button>
        </div>
      )}
    </section>
  );
}

/** The steps inside one lesson, kept at the top of the window; each scrolls to its section id on the page. */
// `gate` (optional) replaces the "Connect FM-1" step and the FM-1 words of the Read and Exercises hints:
// {label, hint, read, ex} (the Serum 2 course: Connect FL Studio).
export function LessonSteps({ lesson, next, me, token, fm1, local, hasExercises, passMark = 80, base = "/shrub-course", tr: t = tI18n, gate = null }) {
  const nav = useNavigate();
  const s = me && me.scores[lesson.id];
  const readKey = `aik-read-${base === "/shrub-course" ? "" : base.slice(1) + "-"}${lesson.id}`;
  const [read, setRead] = useState(() => sessionStorage.getItem(readKey) === "1");
  useEffect(() => {
    setRead(sessionStorage.getItem(readKey) === "1");
    // "Read" is done once the end of "How to do it" has been on screen (the lesson text may load after this runs, so
    // look on every scroll and twice a second rather than once)
    const look = () => {
      const el = document.getElementById("sc-read-end");
      if (el && el.getBoundingClientRect().top < window.innerHeight) { sessionStorage.setItem(readKey, "1"); setRead(true); }
    };
    window.addEventListener("scroll", look, { passive: true });
    const iv = setInterval(look, 500);
    return () => { window.removeEventListener("scroll", look); clearInterval(iv); };
  }, [readKey]);
  const [top, setTop] = useState(64);
  useEffect(() => {
    const bar = document.querySelector(".top");
    if (!bar) return;
    const f = () => setTop(bar.offsetHeight);
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  const exDone = !!(s && (s.exercises_needed || 0) <= (s.exercises_done || 0));
  const steps = [
    !token && { key: "join", label: t("Join"), hint: t("Join with your name and email (free)."), id: "join", done: false },
    { key: "fm1", label: gate ? gate.label : t("Connect FM-1"), hint: gate ? gate.hint : t("Plug in your FM-1 and press Connect my FM-1."), id: "sc-connect", done: !!fm1 },
    { key: "read", label: t("Read"), hint: gate ? gate.read : t("Read the lesson and try each step on your FM-1."), id: "sc-read", done: read },
    hasExercises && { key: "ex", label: t("Exercises"), hint: gate ? gate.ex : t("Press Start on each exercise and do it on your FM-1: the page checks it."), id: "sc-ex", done: exDone },
    { key: "quiz", label: t("Quiz"), hint: t("Answer the quiz ({n}% or more passes).", { n: passMark }), id: "sc-quiz", done: !!(s && s.quiz_passed) },
    { key: "mc", label: t("Mark complete"), hint: t("Press Mark Complete."), id: "sc-mc", done: !!local.done[lesson.id] },
  ].filter(Boolean);
  const cur = steps.findIndex((x) => !x.done);
  const now = cur < 0 ? null : steps[cur];
  const goTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <nav className="lsteps" style={{ top }} aria-label={t("Steps in this lesson")}>
      <ol>
        {steps.map((x, i) => (
          <li key={x.key} className={x.done ? "done" : i === cur ? "now" : ""}>
            <button type="button" onClick={() => goTo(x.id)} aria-current={i === cur ? "step" : undefined}>
              <span className="lsteps-n">{x.done ? "✓" : i + 1}</span>{x.label}
            </button>
          </li>
        ))}
        <li className={now ? "" : "now"}>
          <button type="button" disabled={!!now} onClick={() => nav(next ? `${base}/${next.id}` : base)}>
            <span className="lsteps-n">→</span>{next ? t("Next lesson") : t("The course")}
          </button>
        </li>
      </ol>
      <p className="lsteps-hint" role="status" aria-live="polite">
        {now ? <><b>{t("Now:")}</b> {now.hint} <button type="button" className="lsteps-go" onClick={() => goTo(now.id)}>{t("Go there")} ↓</button></>
          : <><b>✓ {t("Lesson done.")}</b> <Link className="lsteps-go" to={next ? `${base}/${next.id}` : base}>{next ? `${t("Next")}: ${short(next.title)}` : t("Back to your path")} →</Link></>}
      </p>
    </nav>
  );
}
