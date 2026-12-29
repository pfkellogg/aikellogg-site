// gen_course.mjs: make the PUBLIC copy of an FM-1 Academy course for the site (src/course/<id>.json) from its full
// course.json, plus the static landing pages public/<id>-course/index.html and public/academy/index.html.
//   - No quizzes: only how many questions each lesson has. The questions, right answers and "why" texts stay in the
//     Worker (bigscreen-dl-counter: tools/gen_key.mjs makes src/course_key.js), which grades every quiz.
//   - A paid track (price_usd in src/course/catalog.json) ships only its free lessons' text (learn, steps, tips, the Your turn challenge and the Show me lines); the
//     other lessons keep their title and goal, and the Worker serves their text to buyers.
//
//   node tools/gen_course.mjs [course.json]      (default: ../shrub-course/course.json)
//   node tools/gen_course.mjs ../serum-course/course.json      (the Serum 2 track: src/course/serum.json)
//
// Run both scripts whenever course.json or catalog.json changes. YouTube ids: a "video" field per lesson in
// course.json, or src/course/shrubVideos.js (that file wins).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = process.argv[2] || resolve(here, "../../shrub-course/course.json");
const c = JSON.parse(readFileSync(src, "utf8"));
const demoFile = resolve(dirname(src), "demos.json");   // "Show me" lines, made by tools/gen_demos.py
const demos = existsSync(demoFile) ? JSON.parse(readFileSync(demoFile, "utf8")) : {};
const exFile = resolve(dirname(src), "exercises.json");   // the FM-1 drills + "In plain words" per lesson
const exs = existsSync(exFile) ? JSON.parse(readFileSync(exFile, "utf8")).lessons || {} : {};
const catalog = JSON.parse(readFileSync(resolve(here, "../src/course/catalog.json"), "utf8"));
const track = catalog.tracks.find((t) => t.course === c.id && (t.status === "live" || t.status === "hidden")) || {};
const price = track.price_usd || 0;
const free = price ? (track.free_lessons || [c.lessons[0].id]) : c.lessons.map((l) => l.id);

const pub = {
  id: c.id, title: c.title, subtitle: c.subtitle, version: c.version, author: c.author, credit: c.credit, pass_mark: c.pass_mark,
  // SHRUB is in beta: which version every lesson was checked on, and what changed in each (course.json)
  shrub_version: c.shrub_version || "", shrub_checked: c.shrub_checked || "", shrub_changes: c.shrub_changes || [],
  // the Serum 2 course: the Serum 2 version and host (FL Studio) every lesson was checked on
  ...(c.serum_version ? { serum_version: c.serum_version, host: c.host || "", serum_checked: c.serum_checked || "", serum_changes: c.serum_changes || [] } : {}),
  ...(c.sloop_version ? { sloop_version: c.sloop_version, sloop_checked: c.sloop_checked || "" } : {}),
  ...(c.infekt_version ? { infekt_version: c.infekt_version, infekt_checked: c.infekt_checked || "" } : {}),
  ...(c.s1vave_version ? { s1vave_version: c.s1vave_version, s1vave_checked: c.s1vave_checked || "" } : {}),
  academy: catalog.academy, track: track.title || "", price_usd: price, gift: !!track.gift,
  exercises_total: Object.values(exs).reduce((a, x) => a + ((x && x.exercises) || []).length, 0),
  exercises_checked: Object.values(exs).reduce((a, x) => a + ((x && x.exercises) || []).filter((e) => e.checks && e.checks.length).length, 0), try_lesson: track.try_lesson || "", kofi_url: track.kofi_url || catalog.kofi_default,
  certificate_title: c.certificate_title || c.title, certificate_note: c.certificate_note || "",
  final_exam: c.final_exam || null, categories: c.categories || [],
  questions: c.lessons.reduce((a, l) => a + l.quiz.length, 0),
  lessons: c.lessons.map((l) => {
    const open = free.includes(l.id);
    return {
      id: l.id, title: l.title, category: l.category || "", goal: l.goal, video: l.video || "", free: open,
      ...(open ? { learn: l.learn || [], steps: l.steps || [], tips: l.tips || [], challenge: l.challenge || null, demo: demos[l.id] || [],
        simple: (exs[l.id] && exs[l.id].simple) || [], exercises: (exs[l.id] && exs[l.id].exercises) || [] } : {}),
      questions: l.quiz.length,   // (the questions themselves come from the server, shuffled)
    };
  }),
};
const out = JSON.stringify(pub, null, 1);
if (/"(c|why|quiz)":/.test(out)) throw new Error("answers leaked into the public copy");
const dest = resolve(here, `../src/course/${c.id}.json`);
writeFileSync(dest, out + "\n");
console.log(`wrote ${dest}: ${pub.lessons.length} lessons (${free.length} free), no answers`);

// The page in the FM-1 Big Screen app's 8 languages (src/course/i18n.js): for each language, the translations of only the
// strings this public copy shows, from <course folder>/site-i18n/<lang>.json (made by course-i18n/tools/merge.py; SHRUB's by
// shrub-course/tools/merge_site_i18n.py). Paid lessons' text is translated by the Worker, never shipped here. The pages'
// own words: src/course/i18n/ui.<lang>.json (tools/ui_strings.mjs lists them, merge.py writes them).
const i18nDir = resolve(dirname(src), "site-i18n");
if (existsSync(i18nDir)) {
  const shown = new Set();
  const walk = (o) => { if (typeof o === "string") { shown.add(o); shown.add(o.replace(/^\d+\.\s+/, "")); } else if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === "object") Object.values(o).forEach(walk); };
  walk(pub);
  mkdirSync(resolve(here, "../src/course/i18n"), { recursive: true });
  for (const lang of ["es", "pt", "fr", "de", "it", "ja", "ru"]) {
    const f = resolve(i18nDir, `${lang}.json`);
    if (!existsSync(f)) continue;
    const all = JSON.parse(readFileSync(f, "utf8"));
    const m = {};
    for (const k of shown) if (all[k] && all[k] !== k) m[k] = all[k];
    writeFileSync(resolve(here, `../src/course/i18n/${c.id}.${lang}.json`), JSON.stringify(m) + "\n");
    console.log(`wrote src/course/i18n/${c.id}.${lang}.json: ${Object.keys(m).length} strings`);
  }
}

// ---- static landing pages (the site is one page with "#" links, which search engines and link previews don't read):
// title, description, Open Graph / Twitter tags and schema.org markup, then straight on to the page. Counts come from
// the course files, never typed by hand.
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const ACAD = catalog.academy;
function page({ dir, title, desc, url, appUrl, image, ld, body }) {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<!-- GENERATED by tools/gen_course.mjs from course.json and src/course/catalog.json: do not edit by hand -->
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${url}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${esc(ACAD)}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${image}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(desc)}" />
<meta name="twitter:image" content="${image}" />
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
<meta http-equiv="refresh" content="0; url=${appUrl}" />
<script>location.replace(${JSON.stringify(appUrl)});</script>
<style>body{background:#0b0b10;color:#f5f5f5;font:20px/1.45 -apple-system,"Segoe UI",Roboto,Arial,sans-serif;max-width:760px;margin:40px auto;padding:0 20px}a{color:#ffd21f}</style>
</head>
<body>
${body}
<p><a href="${appUrl}">Open it</a></p>
</body>
</html>
`;
  const d = resolve(here, `../public/${dir}`);
  mkdirSync(d, { recursive: true });
  writeFileSync(resolve(d, "index.html"), html);
  console.log(`wrote public/${dir}/index.html`);
}
const N = pub.lessons.length, Q = pub.questions;
const slug = `${c.id}-course`;
const label = `${ACAD} · ${pub.track}`;
const nFree = pub.lessons.filter((l) => l.free).length;
const WORD = ["no", "one", "two", "three", "four", "five", "six"];
// Nothing is sold while catalog.sales_open is null: the pages say "free until further notice". With a date there they say
// the price (run this again on that date).
const opens = catalog.sales_open ? Date.parse(catalog.sales_open) : Infinity;
const gifting = price && track.gift && Date.now() < opens;
const SERUM = c.id === "serum";
const priceText = gifting ? "free until further notice" : price ? `US $${price}, with ${nFree === 1 ? (SERUM ? "one lesson (Filters)" : "one lesson (Filter, with a live filter you play on your FM-1)") : `${WORD[nFree] || nFree} lessons`} free to try`   : "free until further notice";
const OWN = ["sloop", "s1vave", "infekt", "firmware"].includes(c.id);
const headline = OWN
  ? `${c.id === "infekt" ? "The InfeKt track, hands on with your own FM-1 on the page" : c.id === "s1vave" ? "The S1Vave track, hands on with your own FM-1 on the page" : c.id === "sloop" ? "The SLOOP track, hands on with your own FM-1 on the page" : "The Firmware Files: how FM-1 custom firmwares are really made"}. ${N} lessons, ${pub.exercises_total ? `${pub.exercises_total} exercises, ` : ""}${Q} quiz questions, a final exam and a verifiable certificate.`
  : SERUM
  ? `The ${pub.track}: a Serum 2 course that checks your knobs live in FL Studio while you work. ${N} lessons, ${pub.exercises_total} exercises, ${Q} quiz questions, a final exam and a verifiable certificate.`
  : `The ${pub.track}: the first SHRUB course that checks your playing live on your FM-1, and the most complete. ${N} lessons, ${pub.exercises_total} FM-1 exercises, ${Q} quiz questions, a final exam and a verifiable certificate.`;
const cImage = "https://aikellogg.com/shrub-course/certificate-background.jpg";   // (every track shares the certificate background)
const courseLd = (t, u, d) => ({
  "@type": "Course", name: t, description: d, url: u,
  provider: { "@type": "EducationalOrganization", name: ACAD, url: "https://aikellogg.com/academy/", founder: { "@type": "Person", name: pub.author } },
  isAccessibleForFree: !price || !!gifting, inLanguage: "en", educationalCredentialAwarded: pub.certificate_title,
  offers: { "@type": "Offer", price: gifting ? 0 : price, priceCurrency: "USD", category: price && !gifting ? "Paid" : "Free", url: u },
  hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: `PT${Math.max(2, Math.round(N * 0.5))}H` },
});
const cDesc = OWN
  ? `${headline} ${priceText[0].toUpperCase() + priceText.slice(1)}. Become a${/^[FI]/.test(pub.certificate_title) ? "n" : ""} ${pub.certificate_title}. By ${pub.author}.`
  : SERUM
  ? `${headline} ${priceText[0].toUpperCase() + priceText.slice(1)}. Learn wavetable synthesis and Xfer Records' Serum 2 in FL Studio, page by page, and become a ${pub.certificate_title}. By ${pub.author}.`
  : `${headline} ${priceText[0].toUpperCase() + priceText.slice(1)}. Learn wavetable synthesis, Steve Duda's Serum and SHRUB on the M-VAVE FM-1, page by page, and become a ${pub.certificate_title}. By ${pub.author}.`;
page({
  dir: slug, title: `${pub.title} · ${label}`, desc: cDesc, url: `https://aikellogg.com/${slug}/`, appUrl: `/#/${slug}`, image: cImage,
  ld: { "@context": "https://schema.org", ...courseLd(pub.title, `https://aikellogg.com/${slug}/`, cDesc),
        teaches: SERUM ? ["Wavetable synthesis", "Serum 2 synthesizer", "Sound design in FL Studio"] : c.id === "infekt" ? ["InfeKt-FM1 firmware", "Virtual analog synthesis on the M-VAVE FM-1"] : c.id === "s1vave" ? ["S1Vave firmware", "Subtractive synthesis on the M-VAVE FM-1"] : c.id === "sloop" ? ["SLOOP firmware", "Beat making and sampling on the M-VAVE FM-1"] : c.id === "firmware" ? ["M-VAVE FM-1 custom firmware", "Firmware development"] : ["Wavetable synthesis", "SHRUB synthesizer", "Sound design on the M-VAVE FM-1"] },
  body: `<p>${esc(label)}</p><h1>${esc(pub.title)}</h1><p>${esc(headline)} ${esc(priceText)}.</p><p>${esc(pub.subtitle)}</p><p>${esc(pub.certificate_note)}</p>`,
});

// The Academy: every track in the catalog (live ones with their counts from src/course/<id>.json).
const items = catalog.tracks.filter((t) => t.status !== "hidden").map((t) => {
  const f = t.course && resolve(here, `../src/course/${t.course}.json`);
  const cj = t.status === "live" && f && existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null;
  return { t, cj };
});
const aDesc = `${ACAD}: ${catalog.tagline} Live now: ${items.filter((x) => x.cj).map((x) => `${x.t.title} (${x.cj.lessons.length} lessons, ${x.cj.questions} questions)`).join(", ")}. Coming: ${items.filter((x) => !x.cj).map((x) => x.t.title).join(", ")}.`;
page({
  dir: "academy", title: `${ACAD}: courses for the M-VAVE FM-1 and its custom firmwares`, desc: aDesc,
  url: "https://aikellogg.com/academy/", appUrl: "/#/academy", image: cImage,
  ld: {
    "@context": "https://schema.org", "@graph": [
      { "@type": "EducationalOrganization", "@id": "https://aikellogg.com/academy/#org", name: ACAD, url: "https://aikellogg.com/academy/",
        description: catalog.tagline, founder: { "@type": "Person", name: pub.author } },
      { "@type": "ItemList", name: `${ACAD} tracks`, itemListElement: items.map((x, i) => ({
        "@type": "ListItem", position: i + 1,
        item: x.cj ? courseLd(x.cj.title, `https://aikellogg.com/${x.t.course}-course/`, x.t.one_line)
                   : { "@type": "Course", name: x.t.title, description: `${x.t.one_line} (coming soon)`, provider: { "@id": "https://aikellogg.com/academy/#org" } },
      })) },
    ],
  },
  body: `<h1>${esc(ACAD)}</h1><p>${esc(catalog.tagline)}</p><ul>${items.map((x) => `<li><b>${esc(x.t.title)}</b>: ${esc(x.t.one_line)} ${x.cj ? `(${x.cj.lessons.length} lessons, ${x.cj.questions} questions, free until further notice)` : "(coming soon)"}</li>`).join("")}</ul>`,
});
