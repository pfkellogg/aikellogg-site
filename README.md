# aikellogg.com

The AIKellogg website: a single-page React site (Vite). First page: the **Mellotron Flute Lab**, the Mellotron flute
from FM-1 Big Screen made from scratch, its whole recipe as sliders, for the flute contest.

- `npm run dev`: work on it locally; `npm run build`: the site in `dist/`.
- Every push to `main` publishes it on GitHub Pages at https://aikellogg.com (`.github/workflows/deploy.yml`).
- The flute's engine: `src/lab/flute.js` (the v7 recipe of pfkellogg/fm1-big-screen-android's
  `tools/make_mellotron_flute.py`).

## Pages (each has a direct link, aikellogg.com/#/<path>)

- FM-1: `/bigscreen-fws` (= `/make-big-screen`; `?fw=<id>` opens one build), `/fix-your-firmware`, `/play`,
  `/dashboard`, `/guide`, `/disassembler`, `/flute-lab`, `/grand-piano`, `/gobble`, `/birds` (BIG SCREEN Birds of the World: a preview, no download; static page from fm1-birds' tools/make_page.py in `public/birds/`), `/classical` (BIG SCREEN CLASSICAL:
  video, printable PDF guide, Basic vs Rich, one-click install pages `classical/basic/install/` and
  `classical/rich/install/` made by fm1-classical's tools/make_editions.sh; static page in `public/classical/`), `/fm1-v16-guide`.
- eLearning: `/elearning` (= `/elearning-solutions`: WordPress and Moodle plugins, Free or $129 a year, the all-features
  Verifier video) and `/hire` (= `/hire-me`: free first meeting; the visitor describes the project and **Book me** opens
  WhatsApp, wa.me/573234786251, with it written). `src/components/HireMe.jsx` is the Hire me box (home, `/elearning`,
  `/lms-plugins`); the top bar has Hire me too. FM-1: `/fm1-big-screen` (= `/fm1`: the FM-1 cards, `src/components/Fm1Cards.jsx`,
  shared with the home page, which opens with two doors: FM-1 Big Screen and eLearning Solutions).
- Plugins: `/lms-plugins` (all of them, with a Direct links list: page + WordPress.org / zip / Ko-fi),
  `/viewer-for-h5p`, `/mark-complete-gate`, `/certificate-verifier`, `/secure-answers-for-h5p`,
  `/adaptive-spaced-repetition` (= `/spaced-repetition`), `/h5p-gating-scoring`, `/kids-groups` (= `/kids-groups-for-learndash`), `/enhanced-surveys` (= `/enhanced-surveys-for-learndash`), `/video-notes` (= `/video-notes-for-learndash`), `/enhanced-dashboard` (= `/enhanced-dashboard-for-learndash`). Premium pages share `src/components/BuyCard.jsx` ($129 a year per site).
  Paid plugins ($129/yr) are bought on Ko-fi (ko-fi.com/aikellogg); every purchase supports the Foundation.
- `/fm1-knobs` (`src/pages/Fm1Knobs.jsx`): FM-1 Knobs for Live, a paid Max for Live device ($15 once, Ko-fi, the device is emailed;
  private repo pfkellogg/fm1-knobs-live). `BuyCard` takes `price`, `per` and `what` for it.
- `/manual/` (static, `public/manual/`): the FM-1 Big Screen user manual, 8 PDFs (130 numbered functions; source in pfkellogg/fm1-big-screen docs/manual) + the video N-atPcl6vN0.
- `/ratings` (`?item=` for one thing): ratings and comments, stored by the Worker at dl.aikellogg.com
  (private repo pfkellogg/bigscreen-dl-counter).
- `/academy` (= `/fm1-academy`): FM-1 Academy, every track in `src/course/catalog.json` (title, one-liner, price, status,
  Ko-fi URL and codes, free lessons), live tracks' counts from their course files, certified graduates from
  `GET /course/stats`. Its SEO page `public/academy/index.html` is written by `node tools/gen_course.mjs`.
- `/academy/try` (= `/try`): the teaser, no account: connect an FM-1 and do the catalog's `try_lesson` (the filter).
  Every unlocked lesson has "Try it on your FM-1" (`src/course/Fm1Panel.jsx`): Connect (Web MIDI), Show me (the lesson
  video's demo played on the learner's FM-1: `src/course/shrubDemos.js`, ported from the video tools' demos.py; never
  SAVE), Stop, the FM-1's screen live, and Your turn (course.json `challenge`, checked from SHRUB's MIDI OUT CCs and
  program changes, else self-check). Lines: `python3 tools/gen_demos.py` (from the video script) writes
  `shrub-course/demos.json`. Tests: `node tools/test_fm1.mjs` (fake MIDI out, fake clock).
- `/shrub-course` (= `/shrub`; `/shrub-course/<lesson id>`, `/shrub-course/final`, `/shrub-course/certificate`):
  SHRUB Certified, a free certification course (`src/pages/ShrubCourse.jsx`). Enrol by email; graded, shuffled quizzes,
  a timed final exam, a leaderboard and a certificate, all through the Worker's `/course/...` routes. Lesson text:
  `src/course/shrub.json`, made WITHOUT the quizzes by `node tools/gen_course.mjs` from `~/claude-apps/shrub-course/course.json`
  (that script also writes the SEO landing page `public/shrub-course/index.html`: meta, Open Graph, Course JSON-LD).
  A paid track ships only its free lessons' text; buyers get the rest from the Worker (`/course/lesson`).
  A Christmas gift: everyone who joins before New Year's Day (2027-01-01) keeps it free for good; then US $25.
  Hands-on: each lesson watches for the FM-1 (src/course/fm1.js lookForFm1 + Fm1Gate.jsx). Until one is connected it says
  "Connect your FM-1 to take this course" and the quiz and Mark Complete stay closed; unplug it and they close again.
  Each lesson passes with its quiz AND its FM-1 exercises, checked live from the learner's FM-1 (`src/course/checks.js`).
  It says which SHRUB version it was checked on (course.json `shrub_version`, now V2.73; `VersionNote`), and that FM-1
  Academy is not affiliated with SHRUB, Xfer Records or M-VAVE. The PDF book comes in 10 languages (`/course/pdf`).
  The page comes in the FM-1 Big Screen app's 8 languages (en es pt fr de it ja ru; the globe picker, kept in localStorage):
  `src/course/i18n.js` translates the course object in place before the first render (main.jsx) and gives `t()` for
  the page's words; `src/course/i18n/shrub.<lang>.json` is made by gen_course.mjs from `~/claude-apps/shrub-course/site-i18n`
  (merged by `shrub-course/tools/merge_site_i18n.py`: the books' translations + site-only strings). The Worker answers
  lessons, quizzes and exercises in the same `lang`.
  Videos: `src/course/shrubVideos.js`. Transcript chart: the Enhanced Surveys radial chart + D3 v7 in `public/vendor/aikes/`.
  Test against a local Worker: `VITE_COURSE_API=http://localhost:8789 npx vite` (the default is https://dl.aikellogg.com).
- `/verify-certificate?id=` (also `?certificate_id=`, `?ctid=`): the Certificate ID & QR Verifier's verification page
  for course certificates (`src/pages/VerifyCertificate.jsx`). The QR code is drawn by `src/course/qrcode.js`, a port of
  the plugin's PHP encoder (byte-identical matrices).

When a plugin's address changes (WordPress.org approval, a new release name), update its page and the `LINKS` list in
`src/pages/LmsPlugins.jsx`.
