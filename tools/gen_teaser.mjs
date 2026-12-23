// gen_teaser.mjs: the public part of the free test "Test your knowledge: FM-1 custom firmware" for the site
// (src/course/teaser.json: title, intro, time limit, pass mark, how many questions). The questions come from the
// Worker when a test starts, without answers; the answer key is only in the Worker (tools/gen_teaser_key.mjs there).
//   node tools/gen_teaser.mjs [path/to/teaser-quiz.json]       (default ../shrub-course/teaser-quiz.json)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const t = JSON.parse(readFileSync(process.argv[2] || resolve(here, "../../shrub-course/teaser-quiz.json"), "utf8"));
const pub = { id: t.id, title: t.title, intro: t.intro, time_limit_s: t.time_limit_s, pass: t.pass, questions: t.questions.length };
const out = JSON.stringify(pub, null, 1);
if (/"(c|why|a|q)":/.test(out)) throw new Error("question content leaked into the public copy");
writeFileSync(resolve(here, "../src/course/teaser.json"), out + "\n");
console.log(`wrote src/course/teaser.json: ${pub.questions} questions, ${pub.time_limit_s} s`);
