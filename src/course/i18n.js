// i18n.js: the FM-1 Academy courses in the FM-1 Big Screen app's 8 languages. The learner picks one (kept in localStorage
// "sc-lang"; first visit: the browser's language). main.jsx calls loadLang() before anything else is imported, so every
// page (and every module's constants) already gets its words in that language:
//   src/course/i18n/ui.<lang>.json         the pages' own words (keys: tools/ui_strings.mjs)
//   src/course/i18n/<course>.<lang>.json   a course's text, only what the public page shows (tools/gen_course.mjs)
// The course objects are translated in place. The course server gets the same language as `lang` and answers in it.
//   t("You need {n}%.", {n: 80})    tx("{0} of {1}", [3, 7])
//   rich("Press <0>Go</0>, {0}.", [name], [<b />])   text with elements in it, so a translation can reorder them
import { cloneElement, Fragment, createElement } from "react";
export const LANGS = [["en", "English"], ["es", "Español"], ["pt", "Português"], ["fr", "Français"], ["de", "Deutsch"],
  ["it", "Italiano"], ["ja", "日本語"], ["ru", "Русский"]];
export let LANG = "en";
let MAP = {};
const loaders = import.meta.glob("./i18n/*.json");
const SKIP = new Set(["id", "video", "act", "course", "lesson", "free_lessons", "try_lesson", "type", "names", "color", "date", "is",
  "host", "author", "academy", "kofi_url", "kofi_codes", "shrub_checked", "sloop_checked", "s1vave_checked", "infekt_checked", "serum_checked"]);

export function pickLang() {
  let s = "";
  try { s = localStorage.getItem("sc-lang") || ""; } catch { /* private mode */ }
  if (LANGS.some(([k]) => k === s)) return s;
  const n = (navigator.language || "en").slice(0, 2).toLowerCase();
  return LANGS.some(([k]) => k === n) ? n : "en";
}
/** One string: as it is, or (lesson titles) without its number. */
const look = (m, s) => {
  if (m[s]) return m[s];
  const x = /^(\d+\.\s+)(.+)$/s.exec(s);
  return x && m[x[2]] ? x[1] + m[x[2]] : s;
};
function deep(o, m) {
  if (Array.isArray(o)) { o.forEach((v, i) => { if (typeof v === "string") o[i] = look(m, v); else if (v && typeof v === "object") deep(v, m); }); return; }
  const check = "type" in o && "say" in o;   // an exercise's check: only its words, never the names it looks for
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (SKIP.has(k) || (check && k !== "say") || (k === "lessons" && typeof v[0] === "string")) continue;   // (a category's lessons are ids)
    if (typeof v === "string") o[k] = look(m, v); else if (v && typeof v === "object") deep(v, m);
  }
}
/** Load the chosen language and translate these courses in place, {shrub: COURSE, ...} (call once, before the app). */
export async function loadLang(courses) {
  LANG = pickLang();
  if (LANG === "en") return;
  // Not on a course page: the site itself is in English, so nothing is loaded. Opening a course from there reloads once.
  const onCourse = () => /-course|academy/.test(location.hash + location.pathname);
  if (!onCourse()) { window.addEventListener("hashchange", () => { if (onCourse()) location.reload(); }); LANG = "en"; return; }
  const get = async (n) => { const f = loaders[`./i18n/${n}.${LANG}.json`]; try { return f ? (await f()).default || {} : {}; } catch { return {}; } };
  const ids = Object.keys(courses);
  const [ui, ...maps] = await Promise.all(["ui", ...ids].map(get));
  if (!Object.keys(ui).length) { LANG = "en"; return; }
  MAP = Object.assign({}, ...maps, ui);
  ids.forEach((id, i) => deep(courses[id], maps[i]));
  document.documentElement.lang = LANG;
}
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? vars[k] : m));
/** Translate a string of text from the course server or a page (unknown text stays as it is). */
export const tr = (s) => (typeof s === "string" && MAP[s]) || s;
/** The page's own words: t("You need {n}%.", {n: 80}). */
export const t = (s, vars) => (vars ? fill(MAP[s] || s, vars) : MAP[s] || s);
/** The same with numbered blanks: tx("{0} of {1}", [3, 7]). Anything but text comes back as it is. */
export const tx = (s, vals) => (typeof s !== "string" ? s : vals ? fill(MAP[s] || s, vals) : MAP[s] || s);
/** Text with blanks and elements: rich("Press <0>Go</0>, {0}.<1/>", [name], [<b />, <input />]). */
export function rich(s, vals = [], els = []) {
  const parse = (str) => {
    const out = [], re = /\{(\d+)\}|<(\d+)\/>|<(\d+)>([\s\S]*?)<\/\3>/g;
    let p = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > p) out.push(str.slice(p, m.index));
      if (m[1] !== undefined) out.push(vals[m[1]]);
      else if (m[2] !== undefined) out.push(els[m[2]]);
      else out.push(els[m[3]] ? cloneElement(els[m[3]], {}, ...parse(m[4])) : m[4]);
      p = re.lastIndex;
    }
    if (p < str.length) out.push(str.slice(p));
    return out;
  };
  return createElement(Fragment, null, ...parse(MAP[s] || s));
}
export function setLang(l) {
  try { localStorage.setItem("sc-lang", l); } catch { /* private mode */ }
  location.reload();
}
