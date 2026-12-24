// shrubDemos.js: "Show me" for the SHRUB track: the FM-1 actions behind each lesson video's demo lines, ported from
// aikellogg_videos/shrub-course/tools/demos.py (one function per demo line; d = the Fm1Driver, D = the line's length
// in seconds). The lines themselves (text + action name) come with the lesson (course data, demos.json).
// Changed from the video on purpose: nothing here saves or marks favorites (pre_save and pre_fav only tell), and every
// demo starts from a known place (preset chosen, HOME) and ends with all notes off (Fm1Driver.finish).
// Pages: SHRUB's section buttons open the page used LAST, so the videos' "press EDIT four times" lands anywhere on
// someone else's FM-1. The EDIT parts go from the fixed anchor (d.editPart: hold SEQ + EDIT, then EDIT presses);
// ENV, LFO, FX, GLO, SEL, ARP, SEQ and DRUMS are found on the screen (d.goto / d.confirm, fingerprints from
// #/academy/calibrate), and when the page can't be confirmed the learner is asked to go there by hand.

export const PAD = [48, 55, 60, 63];
/** The preset each lesson's demo starts on (as in the videos). Lessons not here keep the learner's preset. */
export const SLOTS = { history: 42, tour: 24, presets: 1, osc: 84, subbass: 10, filter: 84, env: 59, lfo: 42, fx: 41, global: 84, scalearp: 59, seq: 71, drums: 84, bigger: 24 };
export const SEQSLOT = 71;
/** Lines Show me only tells about, because doing them would change what the learner has saved. */
export const TELL_ONLY = new Set(["pre_save", "pre_fav"]);

const redraw = (d) => d.t(5.0);

export const ACTIONS = {
  // shared
  home_hold: (d, D) => d.holdFor(PAD, Math.max(2.0, D)),
  home_quick: async (d, D) => { d.turn("PRESETS", 1); await d.wait(1.0); d.turn("PRESETS", -1); await d.t(Math.max(1.0, D - 2.0)); },

  // history
  hist_sweep: async (d, D) => { await d.editPart("OSC A"); await redraw(d); d.on(PAD); await d.sweep("K1", 40, D / 2); await d.sweep("K1", -40, D / 2); d.off(PAD); },
  hist_tables: async (d, D) => {
    d.on(PAD);
    for (let i = 0; i < 4; i++) { d.turn("ALGORITHM", 1); await d.t(D / 4); }
    d.off(PAD); d.turn("ALGORITHM", -4);
  },

  // tour
  tour_edit: async (d, D) => {   // SUB/NOISE (from the anchor), then EDIT: FILTER, OSC A, OSC B
    await d.combo("SEQ", "EDIT"); await d.t(D / 4);
    for (let i = 0; i < 3; i++) { await d.press("EDIT"); await d.t(D / 4); }
  },
  tour_select: async (d, D) => {
    await d.editPart("OSC A"); await d.t(1.0);
    for (let i = 0; i < 3; i++) { d.turn("SELECT", 1); await d.t(D / 3); }
    d.turn("SELECT", -3);
  },
  tour_sections: async (d, D) => { for (const b of ["ENV", "LFO", "FX"]) { await d.press(b); await d.t(D / 3); } },
  tour_glo: async (d, D) => { await d.press("GLO"); await d.t(D); },
  tour_latch: async (d, D) => {
    await d.home(); d.on([60]); await d.t(0.3); await d.press("OCT-", 0.05, 0.0); d.off([60]); await d.t(0.1);
    await d.bothOct();
    await d.holdFor([64, 67], 1.0); await d.t(Math.max(1.5, D - 3.0)); await d.bothOct(); d.panic();
  },

  // presets
  pre_browse: async (d, D) => {
    await d.home();
    for (let i = 0; i < 5; i++) { d.turn("PRESETS", 1); await d.wait(0.35); }
    await d.t(1.5); await d.phrase([[PAD, 1.6, 0.2]]); await d.t(Math.max(0.5, D - 6.0));
  },
  pre_cats: async (d, D) => { for (let i = 0; i < 4; i++) { d.turn("ALGORITHM", 1); await d.t(0.6); await d.phrase([[[60, 64, 67], Math.max(0.8, D / 4 - 1.0), 0.1]]); } },
  pre_knobs: async (d, D) => { d.on(PAD); await d.sweep("K1", -25, D / 2); await d.sweep("K1", 25, D / 2); d.off(PAD); },
  pre_macros: async (d, D) => { await d.press("HOME"); await d.t(Math.max(2.0, D - 2.0)); await d.press("HOME"); },
  pre_fav: (d, D) => d.t(D),            // (tell only: holding HOME would mark a favorite)
  pre_save: (d, D) => d.t(D),           // (tell only: never SAVE)

  // oscillators
  osc_tables: async (d, D) => {
    await d.editPart("OSC A"); await redraw(d); d.on(PAD);
    for (let i = 0; i < 4; i++) { d.turn("ALGORITHM", 1); await d.t(Math.max(1.0, (D - 5) / 4)); }
    d.off(PAD); d.turn("ALGORITHM", -4);
  },
  osc_pos: async (d, D) => { d.on(PAD); await d.sweep("K1", 50, D / 2); await d.sweep("K1", -50, D / 2); d.off(PAD); },
  osc_warp: async (d, D) => {
    d.on(PAD); d.turn("K2", 1); await d.t(1.0); await d.sweep("K3", 40, (D - 1) / 2); await d.sweep("K3", -40, (D - 1) / 2); d.off(PAD); d.turn("K2", -1);
  },
  osc_unison: async (d, D) => {
    d.turn("SELECT", 1); await d.t(2.0); d.on(PAD); await d.sweep("K2", 20, (D - 2) / 2); await d.sweep("K2", -20, (D - 2) / 2); d.off(PAD); d.turn("SELECT", -1);
  },
  osc_b: async (d, D) => { await d.press("EDIT"); await d.confirm("OSC B", "EDIT"); await d.t(1.0); await d.holdFor(PAD, Math.max(1.5, D - 1.5)); },

  // sub / noise / bass
  sub_page: async (d, D) => {
    await d.home(); await d.editPart("SUB/NOISE"); await redraw(d); d.on([36, 48]);
    for (let i = 0; i < 3; i++) { d.turn("ALGORITHM", 1); await d.t(Math.max(0.8, (D - 7) / 3)); }
    d.off([36, 48]); d.turn("ALGORITHM", -3);
  },
  sub_noise: async (d, D) => {
    d.turn("SELECT", 1); await d.t(1.5); d.on([60]);
    for (let i = 0; i < 4; i++) { d.turn("ALGORITHM", 1); await d.t(Math.max(0.8, (D - 2) / 4)); }
    d.off([60]); d.turn("ALGORITHM", -4); d.turn("SELECT", -1);
  },
  sub_bass: async (d, D) => { await d.combo("SEQ", "EDIT"); await d.t(Math.max(2.0, D - 1.0)); },
  sub_bass_play: (d, D) => d.t(D),

  // filter
  flt_types: async (d, D) => {
    await d.home(); await d.editPart("FILTER"); await redraw(d); d.on(PAD);
    for (let i = 0; i < 5; i++) { d.turn("ALGORITHM", 3); await d.t(Math.max(0.8, (D - 7) / 5)); }
    d.off(PAD); d.turn("ALGORITHM", -15);
  },
  flt_cut: async (d, D) => { d.on(PAD); await d.sweep("K1", -40, D / 3); await d.sweep("K2", 30, D / 3); await d.sweep("K1", 40, D / 3); d.turn("K2", -30); d.off(PAD); },
  flt_p2: async (d, D) => { d.turn("SELECT", 1); await d.t(Math.max(2.0, D)); },
  flt_p3: async (d, D) => { d.turn("SELECT", 1); await d.t(Math.max(2.0, D)); d.turn("SELECT", -2); },

  // envelopes
  env_one: async (d, D) => { await d.goto("ENV", "ENV 1"); await redraw(d); await d.phrase([[PAD, 1.0, 0.4], [PAD, 1.0, 0.2]]); await d.t(Math.max(0.5, D - 8.0)); },
  env_attack: async (d, D) => { await d.sweep("K1", 35, 1.5); await d.phrase([[PAD, Math.max(1.5, D - 2.5), 0.5]]); d.turn("K1", -35); },
  env_release: async (d, D) => { await d.sweep("K4", 35, 1.5); await d.phrase([[PAD, 0.8, Math.max(1.0, D - 3.0)]]); d.turn("K4", -35); },
  env_more: async (d, D) => { for (let i = 0; i < 3; i++) { await d.press("ENV"); await d.t(D / 3); } },

  // lfo
  lfo_one: async (d, D) => { await d.goto("LFO", "LFO 1"); await redraw(d); await d.t(Math.max(0.5, D - 5)); },
  lfo_rate: async (d, D) => { await d.sweep("K1", 20, D / 2); await d.sweep("K1", -20, D / 2); },
  lfo_draw: async (d, D) => {
    for (let i = 0; i < 4; i++) { d.turn("SELECT", 1); await d.t(0.6); }
    await d.t(Math.max(1.0, D - 3.0)); d.turn("SELECT", -4);
  },
  lfo_matrix: async (d, D) => { for (let i = 0; i < 4; i++) await d.press("LFO"); await d.t(D / 2); await d.press("LFO"); await d.t(D / 2); },

  // fx
  fx_rack: async (d, D) => { await d.goto("FX", "FX RACK"); await redraw(d); await d.phrase([[PAD, 1.2, 0.3]]); await d.t(Math.max(0.5, D - 7)); },
  fx_step: async (d, D) => { for (let i = 0; i < 3; i++) { await d.press("FX"); await d.phrase([[PAD, Math.max(0.8, D / 3 - 0.8), 0.1]]); } },
  fx_mode: (d, D) => d.t(D),

  // global
  glo_voicing: async (d, D) => { await d.home(); await d.goto("GLO", "VOICING"); await redraw(d); await d.phrase([[PAD, 1.5, 0.3]]); await d.t(Math.max(0.5, D - 8)); },
  glo_list: async (d, D) => { await d.press("GLO"); await d.press("GLO"); await d.confirm("GLOBAL", "GLO"); await d.t(D); },   // (from VOICING: MAIN OUT, then GLOBAL)
  glo_pages: async (d, D) => { for (let i = 0; i < 5; i++) { d.turn("SELECT", 1); await d.t(D / 5); } d.turn("SELECT", -5); },
  glo_shrub: async (d, D) => { await d.press("GLO", 1.4, 0.5); await redraw(d); await d.t(Math.max(0.5, D - 6)); },
  glo_shrub_play: async (d, D) => {
    await d.phrase([[PAD, 2.0, 0.3]]); d.turn("SELECT", -1); await d.t(2.5); await d.phrase([[PAD, 2.0, 0.3]]); await d.t(Math.max(0.5, D - 7.5)); await d.press("HOME");
  },

  // scale / arp
  sc_scale: async (d, D) => { await d.home(); await d.goto("SEL", "SCALE", { once: true }); await redraw(d); d.turn("K1", 1); await d.t(1.0); d.turn("K2", 1); await d.t(Math.max(1.0, D - 8)); },
  sc_chord: async (d, D) => { d.turn("K3", 3); await d.t(1.0); await d.phrase([[[60], 1.0, 0.2], [[65], 1.0, 0.2], [[67], 1.2, 0.2]]); d.turn("K3", -3); await d.t(Math.max(0.5, D - 5)); },
  arp_on: async (d, D) => {
    // ARP's first press opens its page, the second switches the arp: open it (checked), then switch it on once
    d.turn("K2", -1); d.turn("K1", -1); await d.goto("ARP", "ARP", { once: true }); await d.t(1.0); await d.press("ARP"); d.arpOn = true; await d.t(0.5);
    d.on([48, 55, 60, 63]); await d.t(Math.max(2.0, D - 2.0));
  },
  arp_change: async (d, D) => {
    d.turn("ALGORITHM", 2); await d.t(D / 3); d.turn("K3", 1); await d.t(D / 3); d.turn("K1", 2); await d.t(D / 3);
    d.off([48, 55, 60, 63]); d.turn("ALGORITHM", -2); d.turn("K3", -1); d.turn("K1", -2);
    if (d.arpOn) { await d.press("ARP"); d.arpOn = false; }
    d.panic();
  },

  // seq
  seq_play: async (d, D) => { await d.home(SEQSLOT); await d.press("PLAY"); await d.t(Math.max(2.0, D)); },
  seq_lanes: async (d, D) => {
    await d.press("SEQ"); await d.confirm("SEQ", "SEQ"); await redraw(d);
    for (let i = 0; i < 2; i++) { d.turn("SELECT", 1); await d.t(1.2); }
    await d.t(Math.max(0.5, D - 7.5));
  },
  seq_rec: (d, D) => d.t(D),
  seq_switch: async (d, D) => { await d.t(D); if (d.playing) await d.press("PLAY"); d.panic(); },

  // drums
  dr_open: async (d, D) => { await d.home(); await d.combo("SEQ", "HOME"); await d.confirm("DRUMS", "SEQ + HOME (hold SEQ, press HOME)"); await redraw(d); await d.t(Math.max(0.5, D - 6)); },
  dr_beat: async (d, D) => { d.down("SEL"); await d.wait(0.3); d.turn("ALGORITHM", 1); await d.wait(0.4); d.up("SEL"); await d.t(Math.max(2.0, D - 1.0)); },
  dr_play: async (d, D) => { await d.press("PLAY"); await d.t(Math.max(3.0, D + 3.0)); },
  dr_kits: async (d, D) => {
    for (let i = 0; i < 3; i++) { d.down("SEL"); await d.wait(0.2); d.turn("PRESETS", 1); await d.wait(0.3); d.up("SEL"); await d.t(Math.max(1.5, D / 3)); }
    await d.t(2.0); if (d.playing) await d.press("PLAY"); d.panic(); await d.press("HOME");
  },
};

/** How long a line takes, as the narration would (about 2.4 words a second). */
export const lineSecs = (text) => Math.max(2.5, text.split(/\s+/).filter(Boolean).length / 2.4);
/** Lines that do something on the FM-1 (a lesson with none has no Show me). */
export const playable = (lines) => (lines || []).some((l) => l.act && ACTIONS[l.act]);

/**
 * Run a lesson's demo. `upto` null: the whole demo; a number: only that line, after replaying the ones before it
 * quietly (no notes, short waits) so the FM-1 is on the right page. onLine(i, line) is told as each line starts.
 * Always ends with Fm1Driver.finish() (all notes off, latch / transport / arp back off), stopped or not.
 */
export async function runDemo(d, lesson, lines, { upto = null, onLine = () => {} } = {}) {
  try {
    await d.home(SLOTS[lesson]);
    for (let i = 0; i < lines.length; i++) {
      if (upto !== null && i > upto) break;
      const line = lines[i];
      d.quiet = upto !== null && i < upto;
      if (!d.quiet) onLine(i, line);
      const fn = line.act && ACTIONS[line.act];
      const D = lineSecs(line.text);
      if (fn) await fn(d, D); else await d.t(d.quiet ? 0 : D);
    }
    return true;
  } finally {
    d.quiet = false;
    await d.finish();
  }
}
