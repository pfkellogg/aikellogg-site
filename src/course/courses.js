// courses.js: the live FM-1 Academy courses' public data (each made by tools/gen_course.mjs), by course id.
// A new live track: generate its <id>.json, add it here, and set its catalog.json entry to "live".
import shrub from "./shrub.json";
import serum from "./serum.json";
import sloop from "./sloop.json";
import s1vave from "./s1vave.json";
import infekt from "./infekt.json";
import firmware from "./firmware.json";

export default { shrub, sloop, s1vave, infekt, serum, firmware };
