# Audit: fm1_open + the user's forks (fm1-classical, fm1-sfx, fm1-kids)

Read-only audit, 2026-12-25. Same yardstick for every repo. Tools: `wc -l`, `npx jscpd --min-lines 10`, a script that hashes normalized 10-line windows (`scripts/audit.py`), a script that finds defined-but-never-called functions with prototypes removed (`scripts/dead.py`), `nm` on the SDK archives, and grep.

## 1. fm1_open (M-VAVE's official open release, ~/claude-apps/repos/fm1_open)

**What it contains**
- Project-authored C: `app/` (29 files, 7,081 lines; .c/.inc about 6,270) and `web/engine` (the browser simulator).
- Vendored or adapted code: `third_party/synth` (Open303, DaisySP, emu2149), `web/synth` (a DX7 port of MSFA/Dexed, 29 files), and `sdk/include/libc` (Newlib 2.2.0 headers, 41 files).
- Binary only: `sdk/lib/libfm1_engine.a` (1.4 MB, closed engine), `libc.a`, `libcompiler_rt.a`.
- Total tracked text is 43k lines, but the C the project actually wrote is about 9k lines.

**Git history.** 9 commits. The first is "Initial FM1 Open V12 release" (3be7fbd, 2026-10-16), a squashed import. Authors: cream100 ×5, wangjing ×2, markus.wagner ×1, Patrick ×1 (f54aa1f, the screen-mirror commit, which has a `Co-Authored-By: Claude` trailer). Because the import was squashed, the real authoring history is hidden. The code was published in 2026, when AI coding tools were already common. So whether it was written before AI: **CAN'T TELL**.

**Is it Chinese-commented SDK code?** No. 25 lines in the whole tree contain CJK characters: 2 are copyright lines, and 23 are DX7 comments in `web/synth` (e.g. `web/synth/dx7note.c:163  // ---- GLIDE(滑音) ----`). The app comments are terse English.

| Claim | Evidence | Verdict |
|---|---|---|
| Very big files (2–3k lines) | Two project files are 2,000 lines or more: `app/screen.c` 3,036 and `web/engine/sound.c` 2,104. The next biggest is `app/project.c` at 860. The 4,743-line `libfm1_engine.a` is a binary. | **PARTLY**: one god-file (screen.c) plus the simulator. Not "each file". |
| Duplication | jscpd on app+web+third_party: 0.17% (25 lines, 2 clones, both inside the vendored `web/synth/dx7core.c:98/149`). Hashed 10-line windows: 0.0%. | **NOT SUPPORTED** |
| Dead code | No `#if 0` blocks. 5 functions are defined and never called: `app/track_session.inc:48 static void session_init` (static, so certainly dead), `app/fm_library.c:61 groove_fm_pack`, `app/midi_router.c:300 groove_midi_fader`, and `third_party/synth/bass303.c:20,84` (`bass303_nparams`, `bass303_all_off`). Others that look unused are called by the engine blob as weak hooks (`fm1_app_sysex`, `fm1_io_trs_midi_enabled` are `W` symbols in `libfm1_engine.a`) or by the web simulator. | **PARTLY** (a little) |
| Wrong leftover AI comments | AI-phrase grep (Claude, "Here's", placeholder, "for brevity", "in a real implementation"…): 0 hits. I sampled about 15 comments (screen.c:137, 333, 742, 1653, 2016, 2583; project.c:41, 305, 471; samples.c:9; midi_router.c:17, 286; presets.c:97; transfer.c:78) and found none clearly wrong. Example: `/* A new session replaces the old one; equal sizes need no new block. */` matches the code. Comment density is low: 93 comments in 3,036 lines of screen.c. | **NOT SUPPORTED** (no wrong comments found; the sample is small) |
| Arbitrary limits patched badly | Magic numbers in the validation: `transfer.c:71` (`size != 156`, `size != 4096`), `screen.c:1498` (`parameter == 136 \|\| parameter == 141`). There is a legacy-SDK compatibility branch at `project.c:41`. 8 slots share about 19.55 s of sample storage (README). The user's own mirror commit had to remove boot-logo bars "to fit the flash limit". Offsetting this, there are good guards: `_Static_assert(sizeof record == 4096, …)` at project.c:31, plus samples.c:21 and project.c:166. | **PARTLY** |
| Style | Dense code: several statements per line (e.g. `track_session.inc:51`), 9 lines over 150 characters, longest 212. Hard to read, but consistent. | n/a |
| malloc one byte at a time | The app allocates whole objects: `project.c:206 malloc(sizeof *data)` (a 4 KB tuning sector), `fm_library.c:165` (one bank), `track_session.inc:99`, and `transfer.c:81 calloc(1, size)` (the whole transfer at once, reused when the size is the same). `malloc` itself is a weak symbol in the closed `libfm1_engine.a` (`engine_startup.S.o: W malloc`, `RAM_MALLOC_SIZE`). The heap is set up in `sdk/config/linker.ld.in:363-367` (HEAP_BEGIN..HEAP_END). The allocator's source is closed. | **NOT SUPPORTED** for the app code. **CAN'T TELL** for the allocator internals. |
| No docs on basics (is there a libc?) | README.md (66 lines, EN + ZH) names the toolchain (JieLi 2.5.3, PI32v2 clang 4.0.1, r3), the build commands, and a pinned SHA-256. `THIRD_PARTY.md:14` says "`sdk/lib/libc.a`, Newlib-derived routines", and `newlib.h:14` defines `_NEWLIB_VERSION "2.2.0"`. There is no `docs/` folder and no API guide beyond the headers. Windows-only build. | **NOT SUPPORTED** for the libc question. **PARTLY** for docs in general (thin). |

**Good practices:** the toolchain is pinned by hash (`sdk/manifest.json`, 22 files), layouts are checked with `_Static_assert`, Flash writes use CRC plus a commit word (samples.c:9), unchanged Flash is never erased (project.c:471), third-party licences are documented in detail, and the same C builds both the firmware and the web simulator.

## 2. The user's forks (same yardstick, lighter)

All of them fork **fm1-base**: `base/` is a git submodule pointing at `github.com/charlesvestal/fm1-base`, at 0a31f39.

| | fm1-classical | fm1-sfx | fm1-kids |
|---|---|---|---|
| Commits / Claude trailers | 22 / **22** (2026-12-03 to 12-14) | 3 / **3** | no git, `PLAN.md` only (no C yet) |
| Biggest hand-written file | `app/app.c` 1,047, `app/engine.c` 985 | `app/app.c` 1,096, `app/sfx.c` 880 | n/a |
| Files of 2,000 lines or more | `app/samples.c` 17,827, **generated** ("Generated by tools/build_samples.py: do not edit") | `app/icons.c` 7,304, **generated** (build_icons.py, Noto Emoji) | n/a |
| Duplication (C, without the generated file) | 0.0% (jscpd and the hash script) | 0.0% (jscpd's 27% figure was all test `.txt` scripts) | n/a |
| Dead functions / `#if 0` | 0 / 0 (checked against base/ as the caller) | 0 / 0 | n/a |
| AI-phrase leftovers | 0 | 0 (1 false positive: "Nothing here is a recording") | n/a |
| Tests / docs | `app/tests/*.txt` scripted host-simulator runs (keys, waits, wav/png captures), README, `docs/guide` (HTML + PDF), generator tools | `app/tests/*.txt` (4 scripts), README | plan only |

**One real AI-era bug, for honesty:** fm1-classical commit 97873bf ("the timer's reset sat inside a comment"). A multi-line trailing comment swallowed a statement, so `named_t = now;` sat inside `/* … */` at `app/app.c` (old lines 79–80, which the diff removed). It was found and fixed in the next release. This matches the "wrong comments" kind of problem, made in an assisted commit.

## 3. "Is the slop coming from the AI or from posts like this?"

- **AI trailers:** 100% of the forks' commits (25/25) carry `Co-Authored-By: Claude`, and so does the user's one fm1_open commit. Yet the forks have the *best* numbers on this yardstick: no hand-written file over about 1.1k lines, 0% duplication, no dead functions, and scripted tests. In fm1-base, 26 of 309 commits carry trailers (Charles 11, w0ts 8, Julius 5, 2 others). A missing trailer does **not** prove no AI was used.
- **Problems that do not need AI to explain them:** fm1_open's 3,036-line `screen.c`, its magic numbers, and its dead `session_init` are M-VAVE code, and their history is hidden by the squashed import. fm1-base's largest files are vendored FatFs (15.6k and 7.3k lines) and uECC; its biggest original files are `host/plat_host.c` 4,327 and `device/main_fm1.c` 2,012 ("adapted from Felucca"). Big vendored files are normal in embedded work.
- **Verdict:** within these repos, AI assistance shows **no correlation** with big files, duplication or dead code. The one AI-linked defect found was a comment-formatting bug that was fixed quickly. The general post overstates things: the "2–3k-line files" point is **PARTLY** true (one or two files per repo), and the "malloc byte at a time" and "no libc docs" points are **NOT SUPPORTED** for fm1_open. Whether they hold for fm1-base is left to the fm1-base audit. Whether fm1_open was "vibecoded": **CAN'T TELL** (squashed history).
