// ShrubStory.jsx: what a SHRUB slot is, so a child can follow it (SHRUB course, the lessons on presets and effects): 128
// places, 28 of them the learner's (pink, as in the SLOOP course's SlotStory.jsx); a slot keeps a recipe, not a
// recording; the way from a key to the speaker; what the app and the FM-1 say. Sizes measured in the author's own FM-1
// with SHRUB V2.73: 100 sounds, 73 to 895 bytes each, 44 KB together. In the course's 8 languages.
import { useEffect, useState } from "react";
import "./slot-story.css";
import { t, tx } from "./i18n.js";

const YOURS = 100;                                    // slots 101..128 start empty
const WAY = [[tx("Your key"), tx("You press it. It sends a little message, called a note.")], [tx("The recipe"), tx("SHRUB reads the sound you picked with PRESETS.")],
  [tx("SHRUB cooks"), tx("It makes the sound fresh, right now, from the recipe.")], [tx("7 effect boxes"), tx("The sound goes through them in order: echo, room, and more.")], [tx("Speaker"), tx("You hear it.")]];

export default function ShrubStory() {
  const [after, setAfter] = useState(false);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return undefined;
    const k = setTimeout(() => (step < 4 ? setStep(step + 1) : setRun(false)), 1800);
    return () => clearTimeout(k);
  }, [run, step]);
  return (
    <section className="ss" aria-labelledby="ss-h">
      <h2 id="ss-h">{t("128 places for sounds, and 28 are yours")}</h2>
      <p>{t("SHRUB has 128 places for sounds. A place is called a slot. Slots 1 to 100 are full: those sounds come with SHRUB. Slots 101 to 128 are empty. They are for you.")}</p>
      <div className="ss-ab" role="group" aria-label={t("Before or after you save")}>
        <button type="button" className="btn ghost" aria-pressed={!after} onClick={() => setAfter(false)}>{t("Before")}</button>
        <button type="button" className="btn ghost" aria-pressed={after} onClick={() => setAfter(true)}>{t("After")}</button>
        <span aria-live="polite">{after ? t("You saved a sound in slot 101. The other slots didn't change.") : t("Slot 101 is empty. Its name is INIT.")}</span>
      </div>
      <div className="ss-grid" role="img" aria-label={after ? t("You saved a sound in slot 101. The other slots didn't change.") : t("Slot 101 is empty. Its name is INIT.")}>
        {Array.from({ length: 128 }, (_, i) => <i key={i} className={i < YOURS ? "" : i === YOURS && after ? "mine full" : "mine"}>{i % 10 === 0 || i >= YOURS ? i + 1 : ""}</i>)}
      </div>
      <p>{t("Pink is yours. Dark is SHRUB's.")}</p>

      <h3>{t("A slot keeps a recipe, not a cake")}</h3>
      <p>{t("A SHRUB slot doesn't hold a recording. It holds a recipe: a list of where all the knobs are. SHRUB cooks the sound again each time you press a key. So you can still change everything after you save.")}</p>
      <p>{t("Recipes are tiny. All 100 of SHRUB's sounds together take about 44 KB. In another firmware, SLOOP, a slot holds a recording, like a finished cake. One of those slots takes 80 KB.")}</p>
      <div className="ss-size"><span style={{ width: "55%" }}>{t("100 SHRUB recipes: 44 KB")}</span><span className="cake" style={{ width: "100%" }}>{t("1 SLOOP recording: 80 KB")}</span></div>

      <h3>{t("How does a recipe become a sound?")}</h3>
      <ol className="ss-way">{WAY.map(([a, b], i) => (
        <li key={a} className={`${i === step ? "on" : ""}${i === 1 ? " box" : ""}`} aria-current={i === step ? "step" : undefined}><b>{t(a)}</b><span>{t(b)}</span></li>))}</ol>
      <div className="ss-go">
        <button type="button" className="btn" onClick={() => { setStep(0); setRun(true); }}>{t("Press the key")}</button>
        <button type="button" className="btn ghost" onClick={() => { setRun(false); setStep((step + 1) % 5); }}>{t("One step")}</button>
      </div>
      <p>{t("The word slot means two things in SHRUB. A preset slot keeps a whole recipe: there are 128. A rack slot holds one effect: every recipe has 7.")}</p>

      <h3>{t("What do the app and the FM-1 say?")}</h3>
      <dl className="ss-talk">
        <dt>{t("App")}</dt><dd>{t("Please open slot 41.")}<code>C0 28</code></dd>
        <dt className="fm">{tx("FM-1")}</dt><dd>{t("Done. Here is the name of the sound.")}<code>F0 7D 46 53 02 … F7</code></dd>
      </dl>
      <p>{t("Computers count from 0, so slot 41 is sent as 40, and 40 is written 28 in the computer's way of counting.")}</p>
    </section>
  );
}
