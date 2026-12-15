# aikellogg.com

The AIKellogg website: a single-page React site (Vite). First page: the **Mellotron Flute Lab**, the Mellotron flute
from FM-1 Big Screen made from scratch, its whole recipe as sliders, for the flute contest.

- `npm run dev`: work on it locally; `npm run build`: the site in `dist/`.
- Every push to `main` publishes it on GitHub Pages at https://aikellogg.com (`.github/workflows/deploy.yml`).
- The flute's engine: `src/lab/flute.js` (the v7 recipe of pfkellogg/fm1-mirror-spyglass-android's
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
- `/ratings` (`?item=` for one thing): ratings and comments, stored by the Worker at dl.aikellogg.com
  (private repo pfkellogg/bigscreen-dl-counter).

When a plugin's address changes (WordPress.org approval, a new release name), update its page and the `LINKS` list in
`src/pages/LmsPlugins.jsx`.
