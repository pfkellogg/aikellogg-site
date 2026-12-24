// i18n.js: the SHRUB course in the FM-1 Big Screen app's 8 languages. The learner picks one (kept in localStorage
// "sc-lang"; first visit: the browser's language). Before the first render, main.jsx calls loadLang(), which loads
// src/course/i18n/shrub.<lang>.json (English -> language; made by tools/gen_course.mjs from
// ~/claude-apps/shrub-course/site-i18n, only the strings the public page shows) and translates the course object in
// place. t() translates the page's own words. The course server (/course/lesson, quizzes, exercises) gets the same
// language as `lang` and answers in it.
export const LANGS = [["en", "English"], ["es", "Español"], ["pt", "Português"], ["fr", "Français"], ["de", "Deutsch"],
  ["it", "Italiano"], ["ja", "日本語"], ["ru", "Русский"]];
export let LANG = "en";
let MAP = {};
const loaders = import.meta.glob("./i18n/shrub.*.json");
const SKIP = new Set(["id", "video", "act", "course", "lesson", "type", "names", "color", "date", "shrub_checked"]);

export function pickLang() {
  let s = "";
  try { s = localStorage.getItem("sc-lang") || ""; } catch { /* private mode */ }
  if (LANGS.some(([k]) => k === s)) return s;
  const n = (navigator.language || "en").slice(0, 2).toLowerCase();
  return LANGS.some(([k]) => k === n) ? n : "en";
}
function deep(o) {
  if (Array.isArray(o)) { o.forEach((v, i) => { if (typeof v === "string") { if (MAP[v]) o[i] = MAP[v]; } else if (v && typeof v === "object") deep(v); }); return; }
  for (const k of Object.keys(o)) {
    if (SKIP.has(k)) continue;
    const v = o[k];
    if (typeof v === "string") { if (MAP[v]) o[k] = MAP[v]; } else if (v && typeof v === "object") deep(v);
  }
}
/** Load the chosen language and translate these course objects in place (call once, before rendering). */
export async function loadLang(...objects) {
  LANG = pickLang();
  if (LANG === "en") return;
  const f = loaders[`./i18n/shrub.${LANG}.json`];
  if (!f) { LANG = "en"; return; }
  try { MAP = (await f()).default || {}; } catch { LANG = "en"; return; }
  objects.forEach((o) => o && deep(o));
}
/** Translate a string of text from the course server or a page (unknown text stays as it is). */
export const tr = (s) => (typeof s === "string" && MAP[s]) || s;
/** The page's own words: t("You need {n}%.", {n: 80}). */
export function t(s, vars) {
  let r = MAP[s] || s;
  if (vars) r = r.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  return r;
}
export function setLang(l) {
  try { localStorage.setItem("sc-lang", l); } catch { /* private mode */ }
  location.reload();
}
