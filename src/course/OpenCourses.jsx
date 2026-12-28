// OpenCourses.jsx: the FM-1 Academy courses that are open, each with a link per language (public/<course>-course/<lang>/,
// tools/gen_lang_links.mjs). On the home page and at the top of #/academy. The list comes from catalog.json (status live).
import { Link } from "react-router-dom";
import CATALOG from "./catalog.json";
import COURSES from "./courses.js";
import { LANGS } from "./i18n.js";

export const OPEN = CATALOG.tracks.filter((t) => t.status === "live" && COURSES[t.course]);
const nameOf = (t) => t.title.replace(/ track$/, "");

export default function OpenCourses({ id, title, details = false }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <div className="cards home-courses">
        {OPEN.map((t) => {
          const c = COURSES[t.course], name = nameOf(t);
          return (
            <div className="card" key={t.id}>
              <h3><Link to={t.path}>{name} course →</Link></h3>
              <p>{t.short || t.one_line}</p>
              {details && <p className="acad-meta">{c.lessons.length} lessons · {c.questions} quiz questions · final exam · certificate</p>}
              <ul aria-label={`${name} course by language`}>
                {LANGS.map(([l, n]) => <li key={l}><a href={`${t.path}/${l}/`} hrefLang={l} lang={l}>{n}</a></li>)}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
