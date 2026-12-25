# Audit: Felucca and SLOOP (FM-1 firmware), measured on 2026-12-25

Read-only audit. Nothing was committed, pushed or changed in any repo.

## Sources and versions

| Project | Source | Revision |
|---|---|---|
| Felucca (app) | fresh clone of github.com/hugelton/Felucca | HEAD, last commit 2026-12-22 |
| felucca-bsp (hardware layer, a Felucca submodule) | ~/claude-apps/felucca-bsp-033f | 033f827, 2026-12-17 |
| Felucca-Engines (MIT submodule: ANALOG/LOFI/TRIO/WHEEL/NOISE/PHASE, dsp.c) | **not audited** (not cloned) | – |
| SLOOP | ~/claude-apps/sloop_src, `origin/main` (isod89/sloop-fm1), exported with `git archive` | bac9c05, 2026-11-03 (SLOOP 2.8.5) |

`examples/felucca` in felucca-bsp is a single file (ota_hw.c). It is not the app. The full Felucca app lives in hugelton/Felucca and pulls in `firmware/bsp` and `firmware/engines` as git submodules (`.gitmodules`). SLOOP was forked before that split, so it is self-contained: its own `firmware/hal` takes the place of the bsp.

## Size: project code vs vendored or generated code

| | Felucca app | felucca-bsp | SLOOP |
|---|---|---|---|
| firmware C/H/S lines (project) | 34,029 (src) + 314 loader + 81 hal | 25,163 (chip+boards+loader+tests) | 28,659 src + 1,948 hal + 321 loader |
| .c files in firmware/src | 76 | – | 66 |
| host tests | 73 C files, 47,273 lines | yes | 53 C files, 18,926 lines |
| vendored/ported code | phys_dsp.c (MIT, DaisySP/Rings ports), adpcm_dsp.c (LGPL), FM6 (Dexed/msfa port); engines in a submodule | usb host port (from Melodee) | same ports, copied in |
| generated | tables, icons, fonts made by tools/*.py at build time | | same, plus 2 Terminus .bdf fonts (31k lines each) and a .wasm |

Build style: a unity build. `firmware/src/felucca.c` `#include`s 34 .c files, in both projects.

## Claim checks

### (1) "about 6 files with 2-3k lines each"
Project firmware files of 2,000 lines or more:
- **Felucca:** 1, `firmware/src/ui_graph.c` (2,360). Next largest: ui_input.c 1,991, ui.c 1,860, ui_draw.c 1,701.
- **SLOOP:** 1, `firmware/src/seq.c` (3,577). Next: ui_input.c 1,385, usb.c 1,362.
- **felucca-bsp:** 1, `chip/usb.c` (4,391).
- Outside firmware: test files `tests/ui_test.c` 10,136 (Felucca), `tests/seq2_test.c` 2,170 and `tests/ui_pages_test.c` 2,129 (SLOOP). Single-page web editors `web/editor.html`: 5,063 (Felucca), 11,557 (SLOOP).
- Functions: Felucca has 1,263 functions with a median of 12 lines; 3 are over 200 lines (editor.c:427 `ed_handle` 481, ui_draw.c:979 `draw_columns` 375, ui_input.c:1548 `ui_input` 354). SLOOP has 928 functions, median 12, 6 over 200 (editor.c:673 `ed_handle` 511, seq.c:3274 `events_block` 304).

**Verdict: NOT SUPPORTED** for both. Each has many smallish files and one big one. The long functions are real: protocol and input dispatch switches.

### (2) "wrong leftover AI comments all over"
- **AI use is declared.** Felucca README.md:36: "Felucca is developed with the assistance of AI coding agents (code, tests, documentation, translation, maintenance)." CONTRIBUTING.md:25 accepts AI-assisted pull requests. A merged branch was named `keremimo/codex/white-key-scales`. Felucca's own history has 0 AI co-author trailers. SLOOP has 0 trailers and no AI statement. felucca-bsp has 10 `Co-Authored-By: Claude` trailers (Charles Vestal, Julius Vitkauskas, Denis Sablic).
- **Stale references (automated).** Comments name other files 899 times in Felucca and 595 times in SLOOP. Every name that did not resolve turned out to be legitimate: a generated header (felucca_tables.h, sloop_logo.h, ui_icons.h), the engines submodule, a JieLi SDK file (startup.S), or a credit to another project's file (keytouch.h:2 "fm1-base lib/sense.c"). `name()` references: 14 in Felucca and 53 in SLOOP, 0 missing.
- **Hand-checked comments (all accurate unless marked):**
  1. Felucca slice_store.c:8 "up to 77,312 bytes of ADPCM (about 7.0 s at the 22.05 kHz…; a slot holds 7.4 s)". 0x14000 − 0x1000 − 512 = 77,312, and ×2 ÷ 22,050 = 7.01 s. The slot: (0x14000 − 512) × 2 ÷ 22,050 = 7.4 s. ✓
  2. slice_store.c record layout: 152 bytes, enforced by `_Static_assert`. ✓ (67 static asserts across both projects.)
  3. voice.c:186 "0 = nothing to take (soft)". The code returns `!soft`. ✓
  4. bsp libc.c:7 "memset and memcpy move 32-bit words where they can… ends go byte by byte". Matches the code. ✓
  5. Felucca core.h:24 says FELUCCA_CPU2 lives in "src/felucca.c". felucca.c:44 has it. ✓ (The macro is defined in two places, each behind `#ifndef`. A small duplication.)
  6. app.ld:5-9 RAM map (RAMTEXT 0x01C00000/0x6000, RAM 72K). Matches the MEMORY block. ✓
  7. main.c:137-142: the second core starts at power-on and is off by default. Matches. ✓
  8. main.c:179-184: when core 1 gives up, the code turns the pref off. ✓
  9. SLOOP core.h:16 "HALF_FRAMES 256 … 5.8 ms at 44.1 kHz". ✓
  10. SLOOP core.h:11-13: NPART 3, NTRK 4, drum = 3. ✓
  11. SLOOP engines.c:46 arena per part, `eng_arena[NPART]`. ✓
  12. SLOOP engines.c:5 "GRAIN, FM6 and PHYS share one arena". **Slightly stale:** the union (engines.c:40-45) also holds DRAWBAR.
  13. SLOOP cpu1.c:7: core 1 idles in RAM (.c1_text). app.ld:27 places it in RAMTEXT. ✓
  14. SLOOP libc.c:3 "Freestanding: no other libc". There is no other libc. ✓
  15. Felucca lcd.c:137 "~1 ms per unit". This is an uncalibrated spin loop, so the timing is an estimate and can't be checked from the source. ?
- **Fair criticism:** the comments are dense, run-on prose and carry changelog history inline ("1.5.5 (#209): …", "(after Jangada, X0X)"). They are hard to read, but the sample shows them to be accurate.

**Verdict:** AI assistance: **SUPPORTED** for Felucca, which declares it. "Wrong comments all over": **NOT SUPPORTED**. In about 15 sampled comments plus 1,494 automated references, 1 was slightly stale and none was wrong.

### (3) "arbitrary limitations patched in the worst way"
- TODO / FIXME / HACK / workaround / "for now" / kludge markers in firmware: **0** in Felucca, **0** in SLOOP. The only `XXX` hits are drum-pattern art in slicer.c.
- "cannot happen" / guess / "by ear" comments: 5 in Felucca, all explained (for example, panel.c:5 "a best guess, overridable by HARDWARE CALIBRATION"), and 2 in SLOOP.
- Top limits and workarounds:
  1. NPART 4 in Felucca vs 3 synth parts + drums in SLOOP (core.h:12 vs :11). These are CPU/RAM budgets and are documented.
  2. NVOICE 8, one budget shared by all parts. voice.c:186-198 steals voices; the comment argues why the hard case can't happen.
  3. NLOCK 24 parameter locks per track (SLOOP core.h:224). A fixed table, no heap.
  4. A user sample slot is 7.4 s, and its slices are only saved for samples up to 7.0 s ("TOO LONG TO SAVE", slice_store.c:9). This is a workaround, but it is explained: the header has no room and every flash sector is taken.
  5. lcd.c:17-19, 134-137: a `for (volatile…)` spin loop as the LCD init delay. The one real "magic delay"; a timer would be better.
  6. Fixed `fm1_delay_ms` calls at boot and update: main.c:154/161 (30, 10), ota_hw.c:47 (1500, so the message can be read), SLOOP main.c:253 (900, the logo). Cosmetic or settle times; normal in embedded code.
  7. RAM: Felucca kept 0x01C06000-0x01C08000 free for RAM-run debug (app.ld:7). SLOOP measured that space and reclaimed it as `.lowram`, cutting its RAM region from 96,524 to 73,756 B (DUALCORE.md, app.ld:5-9). A measured fix, not a patch.
  8. Second core: beta, off by default in Felucca, with an automatic fall back to one core (main.c:179-184). Defensive.

**Verdict: NOT SUPPORTED.** Limits exist and are hard-coded, as they must be on a no-heap MCU, but each one comes with a stated reason. One spin delay is weak.

### (4) "duplication, dead code"
- jscpd (`--min-lines 10`, C):
  - Felucca firmware: **0.31%** (8 clones, 106 lines)
  - SLOOP firmware: **0.20%** (5 clones, 56 lines)
  - felucca-bsp: 1.36%
  - test code: 2.60% Felucca, 2.57% SLOOP
- Repo-level duplication in SLOOP: three copies of the web editor of about 11.5k lines each (`web/editor.html`, `docs/webapp/editor/index.html`, `sloop-editor.html`). They are GitHub Pages deploy copies, not identical (38 diff lines between two of them), so about 23k lines of HTML are duplicated.
- Dead functions. Method: a regex finds function definitions, and a function counts as dead when its name appears only once in all firmware sources (cross-checked against tests/web).
  - Felucca app: **3** (gfx.c:222 `cv_blit_from`, panel.c:107 `leds_step`, upreset.c:451 `up_rename`).
  - SLOOP: **6** in the app (panel.c:53 `panel_led`, ui.c:584 `seq_is_empty`; 4 more used only by tests: `div_samples`, `fm6_bank_has`, `mi_row`, `up_pat_empty`). The 19 `preview_*` functions in host/preview.c are WASM exports, not dead.
  - felucca-bsp: about 60 header API helpers (BLE, Wi-Fi, flash) that Felucca does not call. They are library surface for other firmwares (fm1-base), not dead code.
- `#if 0` blocks: **0** in both. Features turned off by flag stay in the tree on purpose: FELUCCA_FM4 0 and FELUCCA_ADPCM 0 (core.h:20, :30).

**Verdict: NOT SUPPORTED** for the firmware code. The one real duplication is SLOOP's deploy copies of the editor.

### (5) "malloc allocating a single byte at a time"
- `malloc`, `calloc`, `realloc`, `free` and `sbrk`: **0 uses** in Felucca, SLOOP or felucca-bsp. Everything is statically allocated: `.data/.bss`, a `.pool` section, and in SLOOP a per-part engine **union** arena (engines.c:40-47).
- A likely source of the claim: **SLOOP's libc.c:5-11 memset (and memcpy) copy one byte per loop.** That is the old Felucca code. felucca-bsp libc.c has since replaced it with word copies, and its comment explains the cost (7 to 10 cycles a byte).

**Verdict: NOT SUPPORTED** as stated (there is no malloc). PARTLY true for byte-loop memset/memcpy in SLOOP.

### (6) "no documentation of whether there's a libc"
- SLOOP libc.c:3-4 and bsp libc.c:3-4: "The few libc routines the compiler may call implicitly… Freestanding: no other libc."
- bsp README.md:51 says the same. BUILDING.md in both projects names the toolchain (JieLi clang 4.0.1 for pi32v2, `tools/get_toolchain.sh`).
- Docs: Felucca has README, BUILDING (161 lines, including test instructions), CONTRIBUTING, CREDITS, LICENSING and docs/*.md. SLOOP adds GUIDE, RAM.md, DUALCORE.md and a French quick start. felucca-bsp has docs/BOARD_IO, CPU, EXPERIMENTAL, FLASH and USB_HOST.

**Verdict: NOT SUPPORTED.**

### "vibecoded and never cleaned up"
Vibecoded: Felucca says openly that AI agents help write it, so that part is fair. Never cleaned up is contradicted by:
- host tests larger than the firmware itself (47k test lines vs 34k in Felucca), including a regression suite that hashes every engine/preset render against `tests/golden.txt` (BUILDING.md:133)
- 67 static asserts
- under 0.5% duplication
- no TODO or `#if 0`

**Verdict: PARTLY** (AI-assisted, yes; uncleaned, no evidence).

## Dual core and RAM execution
- **Felucca:** core 2 renders some *synth parts* (audio: fx.c `mix_block` hands parts to it). It does not run the display or UI. It is BETA and OFF by default (MENU > SYSTEM > 2ND CORE), and Felucca drops back to one core if core 2 misses a deadline.
- **SLOOP:** starts core 1 at boot (main.c:231 `cpu1_boot`) and splits `mix_block` so the result is bit-identical. The UI stays on core 0.
- **Code from RAM:** only the flash driver (`RAMFN`, section `.ram_text`) and core 1's idle loop (`.c1_text`) run from RAM (app.ld:25-27). Audio and UI code run in place from flash (XIP) through the cache.

## Git history and AI trailers

| | Commits | First – last | Authors | AI trailers |
|---|---|---|---|---|
| Felucca | 108 | 2026-10-02 – 2026-12-22 | Leo Kuroshita (kurogedelic) 94, plus 8 contributors | 0 (declared in README instead) |
| felucca-bsp | 89 | 2026-10-29 – 2026-12-17 | Charles Vestal 59, henri 12, w0ts 5, kurogedelic 4, others | 10 Claude |
| SLOOP (origin/main) | 28 | 2026-10-04 – 2026-11-03 | isod89/Sodwave 27, Mario Faúndez Vidal 1 | 0 |

The history is coarse. Felucca has 32 "Felucca x.y" release commits and averages about 1,500 inserted lines per commit. SLOOP's first commit is 66,070 lines over 221 files, and 17 of its commits are release commits. That makes the history hard to review line by line.

## How much of SLOOP is Felucca
Method: share of normalized firmware lines in SLOOP that also appear in Felucca's firmware (multiset match, lines over 3 characters). This is an approximation: trivial lines also match.
- SLOOP 2.0 (first commit) vs Felucca 0.9 (1e838e1, the day before): **70.6%** of 14,228 lines shared; 32 of 73 files identical. So SLOOP began as a fork of Felucca 0.9.
- SLOOP main (2.8.5) vs Felucca 1.0 (727f272): 43.7%; vs 1.1.5.1 (ac6bfcb): 44.8%; vs today's Felucca + bsp: 41.3%. 10 of 93 files are identical to Felucca 1.0.
- `git diff` from SLOOP's first commit to main in firmware/: 75 files changed, +15,457 / −1,551.
- So roughly **55% of SLOOP's current firmware is its own or rewritten**. Many later features were ported back from newer Felucca releases, and the README credits them ("From Felucca 1.4 / 1.5 (Leo Kuroshita)").

## Good practices seen
- No heap at all: static, budgeted memory with named sections and union arenas.
- Large host test suite with golden hashes, plus a WASM/host preview.
- `_Static_assert` on persisted layouts; CRCs on flash records; saves that survive a power cut.
- Second core is optional, falls back to one core, and its result is bit-identical.
- Licences tracked per file with SPDX headers, plus CREDITS/NOTICE for ported DSP code.

## Weak spots seen
- Long dispatch functions (300-500 lines).
- Changelog-style comments mixed into the code.
- One spin-loop LCD delay.
- SLOOP's byte-loop memset/memcpy.
- SLOOP's triplicated editor HTML.
- Coarse release-sized commits.
- One stale comment (engines.c:5).
- Not audited here: the Felucca-Engines submodule.
