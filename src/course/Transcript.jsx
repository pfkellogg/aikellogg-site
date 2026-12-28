// Transcript.jsx: a learner's course transcript as Patrick Kellogg's radial chart (SurveyChart, from AIKellogg Enhanced
// Surveys for LearnDash, with D3 v7: both copied into public/vendor/aikes/): the categories in the outer coloured ring,
// the lessons as slices filled to their best score. A plain table with the same scores follows it (for screen readers
// and for anyone who prefers numbers).
import { useEffect, useRef, useState } from "react";
import { tx } from "./i18n.js";

const BASE = import.meta.env.BASE_URL + "vendor/aikes/";
let loading = null;
function loadChart() {
  if (window.AIKES && window.AIKES.SurveyChart) return Promise.resolve();
  if (loading) return loading;
  const css = document.createElement("link");
  css.rel = "stylesheet"; css.href = BASE + "aikes-survey-chart.css";
  document.head.appendChild(css);
  const script = (src) => new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = no;
    document.head.appendChild(s);
  });
  loading = (window.d3 ? Promise.resolve() : script(BASE + "d3.min.js")).then(() => script(BASE + "aikes-survey-chart.js"));
  loading.catch(() => { loading = null; });
  return loading;
}

const short = (t) => t.replace(/^\d+\.\s*/, "");

// course: the public course json; scores: {lessonId: best 0-100 | null}
export function chartData(course, scores) {
  return course.categories.map((cat) => ({
    name: cat.name, color: cat.color, value: null,
    children: cat.lessons.map((id) => {
      const l = course.lessons.find((x) => x.id === id);
      const v = scores[id];
      return l && { name: short(l.title), value: v === undefined ? null : v };
    }).filter(Boolean),
  }));
}

export default function Transcript({ course, scores, final, caption = tx("Transcript") }) {
  const el = useRef(null);
  const chart = useRef(null);
  const [failed, setFailed] = useState(false);
  const data = chartData(course, scores);
  const key = JSON.stringify(data);
  useEffect(() => {
    let gone = false;
    loadChart().then(() => {
      if (gone || !el.current) return;
      if (!chart.current) { el.current.innerHTML = ""; chart.current = new window.AIKES.SurveyChart({ el: el.current, labels: { noScore: tx("not taken yet") } }); }
      chart.current.updateData(JSON.parse(key));
    }).catch(() => setFailed(true));
    return () => { gone = true; };
  }, [key]);
  useEffect(() => () => {
    if (chart.current && chart.current.ro) chart.current.ro.disconnect();
    chart.current = null;
  }, []);
  return (
    <figure className="sc-transcript">
      <div className="sc-chart-card">
        {failed ? <p className="status">{tx("The chart couldn't load; the table below has the same scores.")}</p> : <div ref={el} className="sc-chart" aria-hidden="true" />}
      </div>
      <figcaption>{tx("Radial chart from AIKellogg Enhanced Surveys for LearnDash")}</figcaption>
      <table className="sc-lb sc-tx">
        <caption>{caption}{final !== undefined && final !== null ? tx(": final exam {0}%", [final]) : ""}</caption>
        <thead><tr><th scope="col">{tx("Category")}</th><th scope="col">{tx("Lesson")}</th><th scope="col">{tx("Best score")}</th></tr></thead>
        <tbody>
          {course.categories.flatMap((cat) => cat.lessons.map((id, i) => {
            const l = course.lessons.find((x) => x.id === id);
            if (!l) return null;
            const v = scores[id];
            return (
              <tr key={id}>
                <td>{i === 0 ? <><span className="sc-swatch" style={{ background: cat.color }} aria-hidden="true" />{cat.name}</> : ""}</td>
                <td>{short(l.title)}</td>
                <td>{v === undefined || v === null ? tx("not taken yet") : `${v}%${v >= course.pass_mark ? " ✓" : ""}`}</td>
              </tr>
            );
          }))}
        </tbody>
      </table>
    </figure>
  );
}
