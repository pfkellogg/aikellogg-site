// ui_strings.mjs: every phrase the course pages say (t(), tx(), rich() in src/pages/*Course.jsx and src/course), the
// course server's messages and the SLOOP course's own names -> JSON list on stdout. Translations: src/course/i18n/ui.<lang>.json
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { parseAst } from "rolldown/parseAst";
const files = [...readdirSync("src/pages").filter((f) => /Course\.jsx$/.test(f)).map((f) => `src/pages/${f}`), ...readdirSync("src/course").filter((f) => /\.jsx?$/.test(f)).map((f) => `src/course/${f}`)];
const out = new Set();
const lit = (n) => { if (!n) return; if (n.type === "Literal" && typeof n.value === "string") out.add(n.value); else if (n.type === "ConditionalExpression") { lit(n.consequent); lit(n.alternate); } else if (n.type === "LogicalExpression") { lit(n.left); lit(n.right); } };
const walk = (n) => {
  if (!n || typeof n !== "object") return;
  if (n.type === "CallExpression" && n.callee.type === "Identifier" && ["t", "tx", "rich", "tI18n"].includes(n.callee.name)) lit(n.arguments[0]);
  for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && v.type) walk(v); }
};
for (const f of files) parseAst(readFileSync(f, "utf8"), { lang: "jsx" }).body.forEach(walk);
const W = process.argv[2] || "../bigscreen-dl-counter/src/course.js", X = process.argv[3] || "../sloop-course/exercises.json";
if (existsSync(W)) for (const m of readFileSync(W, "utf8").matchAll(/error: "((?:[^"\\]|\\.)+)"/g)) out.add(JSON.parse(`"${m[1]}"`));
if (existsSync(X)) for (const l of Object.values(JSON.parse(readFileSync(X, "utf8")).lessons)) for (const e of l.exercises) for (const c of e.checks || []) for (const n of [c.name, ...(c.names || [])]) if (n) out.add(n);
for (const s of ["Piano", "Birds", "Drums", "Bells", "The whole band", "Echo", "Cathedral", "Taj Mahal", "Tube", "Old radio", "Under water", "Arena", "Backwards", "Reggae", "Waltz", "Salsa", "Disco", "Heavy metal", "7 effect boxes", "Test your knowledge: FM-1 custom firmware", "easy", "medium", "hard", "you judge", "challenge"]) out.add(s);
console.log(JSON.stringify([...out].filter((s) => /[A-Za-z]{2}/.test(s)), null, 0));
