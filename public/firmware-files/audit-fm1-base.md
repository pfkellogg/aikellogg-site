# fm1-base code audit: an objective check of six public claims

**Repo:** github.com/charlesvestal/fm1-base. **Measured at two commits:**
- **3a13209** (2026-12-19 12:29, the last commit on main on or before the day the claims were posted). Its submodule is felucca-bsp 033f827.
- **6701f09** (2026-12-23, current origin/main). Its submodule is felucca-bsp c29b169.

Both trees were exported with `git archive`. Nothing in the repo was changed.

**Method.** Line counts come from `wc -l`. Duplication was measured with jscpd 4 (`--min-lines 10 --min-tokens 50`). Dead code was found with a Python script: it finds function definitions in project files and counts each name as a whole word across fm1-base and felucca-bsp (C, headers, assembly, linker scripts, Python, JS, TOML and shell). Function length was measured by brace matching. Comments were checked by hand. The scripts are linked at the top of this page.

The two commits differ very little: about 760 more firmware lines in current main, and the same duplication and dead-code numbers. Unless a number is marked (old), it is from current main.

## Size and project facts

| | 3a13209 (Dec 19) | 6701f09 (now) |
|---|---|---|
| C/H/S/inc files in the repo | 375 | 378 |
| Lines of vendored third-party code (FatFs 23.8k; micro-ecc 35.4k, mostly asm `.inc`; AOSP SBC 3.0k; SBC decoder reference used by tests 6.8k) | 68,989 | 68,906 |
| Lines of tests (C) | 25,917 | 26,013 |
| Lines of host simulator (`host/`) | 5,699 | 5,731 |
| **Project-authored firmware C** (device, lib, include, ble, bt, wifi, link, template, examples) | **183 files / 52,781 lines** | **186 files / 53,540 lines** |
| felucca-bsp submodule, C total, tests included | 25,163 | 25,299 |

- **Commits on main:** 309, from 2026-10-29 to 2026-12-23.
- **Contributors** (`git shortlog -sn`): Charles Vestal 217, henri 54, w0ts 16, Julius Vitkauskas 6, agCepeda 5, Drew Robinson 2, dependabot 2, k8ie 2, Gabriel Gavilan 1, Simon Tokumine 1.
- **AI-assisted commits:** 22 commits (about 7%) carry `Co-Authored-By: Claude`. They are by Charles 11, w0ts 8 and Julius 5. The repo also ships a Claude skill (`skill/felucca-to-fm1-base/`). So AI tooling is used openly, in a minority of commits.
- **Tests:** 135 entries in `tests/`, made of 102 C test files and 61 Python/JS tests. CI (`.github/workflows/host-tests.yml`) builds the template with the pinned JieLi toolchain and runs `tests/run_tests.sh` on each push and PR. There is also a `supply-chain.yml` workflow (osv-scanner, pinned hashes). The last 10 `host tests` runs on main all passed. Of the last 88 recorded runs, 57 passed, 21 failed and 10 were cancelled.

## Verdicts

| # | Claim | Verdict |
|---|---|---|
| 1 | About 6 files of 2-3k lines each | **PARTLY**: true only if the host simulator, the build script and the BSP submodule are counted |
| 2 | Forgotten AI comments that are factually wrong all over the place | **NOT SUPPORTED** as stated. There is a real, smaller problem: about 20 stale comments carried over from ported code |
| 3 | Arbitrary limitations that patch issues in the worst way | **NOT SUPPORTED** in general. A few unexplained delays and "for now" limits exist |
| 4 | Duplication, dead code, context misuse | **PARTLY**: duplication is low, there is a small amount of dead code, and "context misuse" is undefined |
| 5a | Base firmwares vibecoded; malloc allocating a single byte at a time | **NOT SUPPORTED** for fm1-base |
| 5b | No documentation of basic toolchain facts such as whether there is a libc | **PARTLY** |
| 6 | Display on core 2 from RAM so audio stops waiting on flash reads | fm1-base's design is described below. **CAN'T TELL** whether the poster's version is better |

### 1. "About 6 files with 2-3k lines each": PARTLY

These are the files of 2,000 lines or more:

| File | Lines (old / now) | Kind |
|---|---|---|
| lib/fatfs/ffunicode.c | 15,593 | vendored (ChaN FatFs) |
| lib/fatfs/ff.c | 7,295 | vendored |
| host/plat_host.c | 4,295 / 4,327 | host simulator, not firmware |
| tools/build.py | 2,669 / 2,712 | Python build tool |
| **device/main_fm1.c** | **1,907 / 2,012** | **project firmware: the only one, and only now** |
| bsp: chip/usb.c | 4,391 | felucca-bsp (a separate repo: Leo Kuroshita's code plus contributors) |
| bsp: tests/usb_host_test.c | 2,236 | felucca-bsp test |

- **At 3a13209 (the day of the post), no project-authored firmware file reached 2,000 lines.** The largest were main_fm1.c 1,907, wifi_own.c 1,713, cstore.c 1,704 and sd.c 1,361.
- Counting everything non-vendored (simulator, build.py, BSP usb.c and its test) gives about 5-6 files of 2k lines or more. Read that way, "about 6" is a fair rough count. But two of those are over 4k, and only one is firmware in fm1-base itself.
- Big functions are the stronger form of this criticism:
  - `log_frame` in main_fm1.c:632 is 362 lines.
  - `fm1_main` in main_fm1.c:1600 is 326 lines.
  - In total, 25 functions run past 100 lines and 3 past 200, out of about 2,027.

### 2. "Forgotten AI comments that are factually wrong all over the place": NOT SUPPORTED as stated

**Sample of 20 comments with checkable numeric or behaviour claims** (main_fm1.c, misc.c, wifi_shim.c, plat.h, unity.c, cstream.c, sense.c, backup.c, lcd.c, docs/SECOND-CORE.md). All 20 are accurate. Examples:

- main_fm1.c:143 `/* over 90 % of its time */` sits on `us > budget * 9u / 10u`. Correct.
- main_fm1.c:144-147 says the CPU reading is smoothed over about 16 blocks, the +8 rounds, and it wraps above about 1 s. The code is an EMA of 15/16 with +8, and 2^32/4096 µs = 1.05 s. All three statements are correct.
- main_fm1.c:1915 `>= 16u` with "~60 frames/s at most". Correct.
- plat.h:27 says RAMTEXT is 32 KiB, 24 KiB with WiFi. app.ld gives 0x01C00000..0x01C08000 and app_wifi.ld gives `LENGTH = 0x6000`. Correct.
- misc.c:50 says "first-fit heap with a size word before each block and a free list". The code matches, including address-ordered merging. wifi_shim.c:231 "the heap's size word, header included" also matches.
- unity.c:138 `FLS_SLICES_MAX 1000u /* 200 ms of erasing at 200 us */`, cstream.c:243 `2205u (50 ms)` and sense.c:75 `48 samples ~105 ms at 2.2 ms` are all arithmetically right.
- lcd.c:20 `LCD_BAUD_NEWER 4u /* 12 MHz */` with lcd.c:11 `lsb/(BAUD+1): 0 = 60 MHz`: 60/5 = 12. Correct.
- SECOND-CORE.md says the default cpu2 stack is 2816. tools/build.py:246 says the same. Correct.
- backup.c:18 says "161 wire bytes, 54 packets". With BU_CHUNK = 128, 132 bytes encoded as 7-bit SysEx plus framing is about 161, and 161/3 = 54 USB-MIDI packets. Correct.

**A targeted search for wrong comments found a real but limited problem: stale references left from porting.** 1,217 file names appear in comments in project code, and 112 of them name files that exist in neither fm1-base nor felucca-bsp. Most of those 112 are legitimate provenance notes ("from Optimist's wifi_conn.c", JieLi SDK file names). About 20 lines in `bt/` (Henri David's stack from Optimist) describe Optimist's firmware rather than fm1-base:

- bt/ble/ble_hw_wl82.c:1211 says `/* once at boot ... (midi_ble.c) */`. There is no midi_ble.c in fm1-base, and the function `ble_hw_wl82_attach` below this comment is never called: fm1-base does the same work in device/bt_own.c:283.
- bt/ble/ble_hw_wl82.c:253 says "the firmware keeps it in its settings: midi_ble.c". That file does not exist here; the settings live in device/bt_own.c.
- bt/br/bta_mem.c:21 `(op_bt.c bt_poll ...)`, bt/br/bt_audio.c:6 `ui/optimist/op_bt.c`, and bt/br/bt_audio.h:2 `SYSTEM > Bluetooth, op_project.c ... felucca.c` all point at Optimist files.
- bt/ble/ble.h:2 points at `docs/BLE-STACK.md`. The real path is `docs/bt/BLE-STACK.md`.
- main_fm1.c:385 says `/* declared in main.c */`. That is Felucca's file name; in fm1-base it is main_fm1.c and bootguard.h.
- DESIGN.md says plat.h has "68 functions". plat.h now declares about 270 `plat_*` functions. The design doc is stale.

**AI-style markers** in project code: "As an AI", "language model", "Let's", "This function", "comprehensive/robust/seamless/leverage", emoji, and "TODO: implement" stubs all return 0. "Note:" appears once. "placeholder" appears 9 times, all describing data placeholders, not unfinished code. The comment style is unusual: dense, parenthetical, and with no articles at the start. Whether a model wrote any particular comment cannot be shown from the text.

**Conclusion.** The wrong comments are concentrated in the ported `bt/` stack, and they come from porting, not from wrong statements about behaviour. "All over the place" is not borne out by sampling.

### 3. "Arbitrary limitations that patch an issue in the worst way possible": NOT SUPPORTED as a pattern

In project code there are 0 occurrences each of `hack`, `workaround` and `temporary`. `TODO` appears 2 times, and "for now" 2 times. Most fixed caps carry their reason. The top 10 limits and delays:

1. **main_fm1.c:1755 `fm1_delay_ms(400)` on every boot, with no stated reason.** It is the one clearly unexplained magic delay. It is long-standing: it was already present at 1284206, 2026-11-16.
2. main_fm1.c:1716 `fm1_delay_ms(2500)` shows "RESTARTED AFTER A CRASH", with watchdog feeds around it. This is a deliberate UI pause. Justified.
3. unity.c:484 `fm1_delay_ms(1500)` after "DRY RUN OK/FAILED". A UI message hold. Fine.
4. panel.c:100 `fm1_delay_ms(300)` in the encoder-mapping setup mode, entered by holding OCT- and OCT+ at power-on. A debounce in an interactive setup. Acceptable, though no comment says so.
5. include/plat.h:487 `rate_slow /* everything at 1 Mb/s for now */` and bt/br/bt_lmp.c:116 "For now, they return NOT_ACCEPTED". These are declared feature gaps, not patches.
6. The second-core job must return within 8 ms or it counts as a failure (docs/SECOND-CORE.md). It is documented with its reason: some units misread memory on core 2, so fm1-base checks each job and has a fallback. Justified.
7. misc.c:60 `SHIM_BLE_HEAP_KB 24u`, sized from measurement ("one link with MIDI both ways took 7 KB") and configurable through `ble_heap_kb`. Justified.
8. mirror.c:54 `MR_PUMP_MS 150` waits up to 150 ms for room before a mirror frame is dropped. It is measured: "h1 at ~88 KB/s, ~350 waits a second". Justified. This is the h1 fix merged as fm1-base#93.
9. lcd.c:20 an optional 12 MHz LCD clock for newer panels that show noise. Hardware reason documented (h1 0.3.1, Dinghy docs). Justified.
10. README: "WiFi ... `wifi = true` (not with `ble`, yet)" on JieLi's libraries. A documented limitation, with a workaround: the own Wi-Fi stack runs beside the own BLE stack.

Smaller caps such as `ANN_MAX 240` (speech cut at a word), `BJ_MAX 120` (DAW clock look-ahead of about 100 ms), `CP_WRITE_MAX 512` (fits the 640-byte frame) and `CF_READ_MAX 120` (guarded by a compile-time check) all carry their reason.

**Patches that are genuine fixes, with a stated cause:** wifi.c:436 frees scan results because "kept, every scan leaked 2.3 KB ... ran the heap out overnight". app_wifi.ld:50 notes that shrinking pools "by even 4.6 KiB broke its reception". These are empirical and documented, not arbitrary.

### 4. Duplication, dead code, context misuse: PARTLY

**Duplication** (jscpd, at least 10 lines):

- **Firmware C** (device, lib, include, ble, bt, wifi, link, template, examples; vendored excluded): 887 duplicated lines of 35,819 scanned = **2.48%**, in 16 clones. The old commit gives 2.51%.
- **Everything including headers, tests and host**: **2.26%** (1,463 of 64,847 lines, 52 clones).
- Top duplicate pairs:
  - template/app.c:107-505 against examples/ble_own/app.c:104-503, 399 lines plus 100 more. This is intentional: an example is a copy of the template.
  - ble/shim/rf_const.c:39-172 against ble/wifi/rf_moderate.c:34-162, 134 lines plus 53, 34 and 18 more. Two radio calibration tables/routines (BLE shim and WiFi shim) that could share code. This is the one real duplication.
  - bt/ble/ble_aes.c:10-28 against wifi/wifi_crypto.c:206-221, 19 lines (two AES helpers in two stacks).
  - device/companion.c:80-97 against device/mirror.c:220-237, 18 lines.
  - device/backup.c:132-146 against companion.c:222-235, 15 lines.
- Hand-inlined string copies (`for (l = "heap "; *l;) *q++ = *l++;`) appear 13 times in main_fm1.c's `log_frame`. This is a small pattern-level duplicate that jscpd does not count.
- By common thresholds (below 3-5% is good), duplication is **low**.

**Dead code** (grep-based method; it does not see macro-generated names):

- Of 1,904 function definitions in project firmware, 56 names never appear anywhere else (56 of 1,881 at the old commit).
- About 34 of those 56 are **not dead**. They live in `ble/shim/misc.c` and `ble/wifi/wifi_shim.c` (lbuf_*, cbuf_*, low_power_*, sprintf, realloc, strncpy and others) and are called from JieLi's closed binary BT/WiFi libraries. The file header says so: "the rest of what the BT libraries call".
- **About 16 static functions are probably dead.** Examples:
  - bt/ble/ble_hw_wl82.c:1213 `ble_hw_wl82_attach`
  - bt/br/bt_inq_con.c:297-373 `con_btrx/btclk/btrun/bttrace`, Optimist console commands that nothing registers, inside `#if FELUCCA_BT_DIAG`
  - bt/br/bt_page.c:1054 `con_btpage`
  - device/gfx.c:106 `cv_blit_from`
  - lib/sense.c:280/310/319 `sense_cal_ceil_all/get/set`
  - device/sd_ahead.h:361/378
  - device/wifi_own_ap.c:394 `wa_nclients`
  - lib/cards/cdd.h:112
  - include/fastmath.h:252/287 (header helpers available to apps, so arguably API)
- Also probably dead: lib/cards/cstore.c:1735 `cse_chunks_dump`, which is non-static.
- There are **0 `#if 0` blocks**.
- Roughly 1% of functions are dead. That is small, and concentrated in the ported Bluetooth stack.

**"Context misuse"** is not defined by the poster, so it can't be measured. The closest structural concern: the firmware is a unity build. `device/unity.c` includes 34 `.c` files, and the project has 125 `#include "x.c"` lines in total (for example lib/touch.c:6 `#include "sense.c"`). Everything shares one translation unit, so the module boundaries are by convention, not enforced by the compiler. This is a deliberate choice for code size and inlining on a flash-limited chip, but it does weaken encapsulation.

### 5a. "Vibecoded, never cleaned up; malloc allocating one byte at a time": NOT SUPPORTED for fm1-base

- fm1-base has one general allocator, ble/shim/misc.c:114-170, used only for JieLi's BT/WiFi libraries and lwIP. It is a standard first-fit free list: the request is rounded to 8 bytes plus a 4-byte header (`need = (n + 4 + 7) & ~7`), a block is split when 16 bytes or more remain, and `free` coalesces neighbours in address order. Interrupts are masked during the walk, and use and peak are tracked (`shim_heap_peak`, which is logged). It does not allocate byte by byte.
- `calloc` (misc.c:178) does not check `a*b` for overflow. This is a minor robustness gap.
- wifi_shim.c:225 `realloc` is correct: it copies the old size from the header, then frees.
- lib/cards/cstore.c:370 `alloc()` is a sector allocator for flash, not a heap. It scans sector by sector, which is normal for a bitmap of at most 64 sectors.
- What does go one byte at a time: misc.c:30 `memmove` and the shim's strlen/strcmp are plain byte loops, and so are the hand string copies in `log_frame`. felucca-bsp's chip/libc.c `memset` and `memcpy` are word-wise, with a comment explaining the cycle cost. A reader could mistake the byte-loop `memmove` for an allocator problem, but it isn't one.
- The poster spoke of "base firmwares" generally. Other bases, such as Felucca or SLOOP, were not audited here.

### 5b. "No documentation of basic toolchain things like whether it has a libc": PARTLY

**What exists:**
- README.md (355 lines) covers the JieLi toolchain: `tools/get_toolchain.sh` or the pinned `tools/setup_toolchain.sh` with `tools/toolchain.lock` SHA-256, the macOS container, and a table of every optional part.
- DESIGN.md (100 lines) covers layers, licence and the plat.h groups.
- LICENSING.md and CREDITS.md give per-file provenance.
- docs/: SECOND-CORE, SD, COMPANION, MAPPS, CARD-SAMPLES, FIRMWARE-JSON (with a JSON schema), and docs/bt/ (6 files, including BLE-HW-FACTS at 594 lines and RF-CALIBRATION at 448 lines) plus docs/wifi/.
- plat.h is heavily commented (1,267 lines).
- `tools/build.py` documents every fm1.toml key.

**The libc gap:**
- fm1-base's own README and DESIGN never say whether there is a libc.
- The answer is in felucca-bsp's README ("`libc.c` (the few routines a freestanding build needs)") and in chip/libc.c:3 ("Freestanding: no other libc").
- fm1-base also provides its own libc pieces for the radio libraries in ble/shim/misc.c ("libc and a heap") and wifi_shim.c.
- The skill's PORTING.md maps Felucca's libc.c to felucca-bsp's chip/libc.c.

So the fact is documented, but one level down, in the submodule, and split across three places. A newcomer reading only fm1-base's README would not find it. The criticism is fair on discoverability, not on total absence.

### 6. Display on the second core, running from RAM, so audio does not wait on flash: what fm1-base does

- **Audio runs on core 1 (core 0 in code).** `app_render` runs in the audio interrupt (DESIGN.md: "called by the platform's audio interrupt"; main_fm1.c:120-150). The UI and display (`app_frame`, at most every 16 ms) run in the main loop on the **same first core** (main_fm1.c:1915-1922). The audio interrupt pre-empts the display.
- **The second core is off by default.** When it is on (`cpu2 = true`), it is a worker for part of the audio render, not for the display (docs/SECOND-CORE.md; LOOM-8 uses it this way).
- **Code runs from flash (XIP) by default.** The docs acknowledge cache-miss stalls and provide `PLAT_RAM_CODE`: "out of the way of the XIP cache's misses: an audio path" (plat.h:27-36). The RAM code region is 32 KiB, or 24 KiB with WiFi, and the build verifies that RAM code does not call into flash (`tools/ramcode.py`).
- SECOND-CORE.md:90 says "Both cores share one instruction cache", and offers `.c1_text` to put core-2 jobs in RAM.
- **Flash erases and writes silence the sound,** or with `FM1B_ERASE_SLICED` the erase is split into windows of about 1 ms with the render running in between (main_fm1.c:244-249). Flash reads from the main loop wait for a core-2 job first (SECOND-CORE.md).
- **So the poster has a point:** audio code left in flash can be stalled by I-cache misses that the display code in the main loop, also in flash, causes.
- **But fm1-base already gives apps the tool for this** (put the render in RAM with `PLAT_RAM_CODE` and `.c1_text`) and documents the trade-off. Moving the display to core 2 from RAM is a valid alternative design.
- Whether it is better can't be judged without the poster's code and measurements. RAM is limited (32 KiB of code RAM, shared), so the display code would compete with the audio code for it. And the shared I-cache means core-2 code in flash would still compete for the cache.

## Good practices found

- **Strict per-file licensing and provenance.** SPDX headers are on every file. LICENSING.md has a table of where each piece came from and the permission recorded for it.
- **CI on every push and PR.** It builds the firmware with a pinned toolchain whose hashes are checked, and runs about 160 host tests. A supply-chain scan runs too. The last 10 main runs are green.
- **A host simulator and a browser emulator** run the same app (DESIGN.md). Every app can be tested off-device.
- **The build enforces rules:** no `double`, no hardware access outside the BSP and device files, and a RAM-code call check across the disassembly.
- **Numeric comments were accurate** in 20 of 20 sampled. Hardware facts are documented with measurements: docs/bt/BLE-HW-FACTS.md and RF-CALIBRATION.md.
- **Clear layering:** the app sees only plat.h, and the device and host each implement it. Optional parts are compiled in only on request.
- **No `#if 0` blocks.** TODO and FIXME counts are near zero, and duplication is about 2.3-2.5%.

## Weak spots found (fair criticism)

- One firmware file passed 2k lines after the post (main_fm1.c, 2,012). Two functions run past 300 lines (`log_frame` and `fm1_main`).
- About 20 stale comment references to Optimist and Felucca files in `bt/`. The DESIGN.md function count is out of date.
- About 16 dead static functions, mostly ported Bluetooth console and diagnostic code.
- The rf_const.c and rf_moderate.c duplication, about 240 lines.
- The unity build: 125 `#include "*.c"` lines, so module boundaries are only conventions.
- The libc fact is not stated in fm1-base's own docs.
- The unexplained `fm1_delay_ms(400)` at boot.
- `calloc` does not check for overflow.
