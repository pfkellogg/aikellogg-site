// BenchPanel.jsx: The Firmware Files course's "Your turn" under a lesson: the lesson's challenge (a bench task done on
// your own FM-1 or in the source) with its self-checks. Ticks are kept on this device only (localProgress.js); the quiz
// is what the course Worker grades.
import { setSelfCheck, useLocalProgress } from "./localProgress.js";
import { tx } from "./i18n.js";

const COURSE = "firmware";

export default function BenchPanel({ lessonId, challenge }) {
  const local = useLocalProgress(COURSE);
  if (!challenge) return null;
  const checks = challenge.self_check || [];
  return (
    <section aria-labelledby="sc-turn" className="sc-turn">
      <h2 id="sc-turn">{tx("Your turn")}</h2>
      <p><b>{challenge.task}</b></p>
      {checks.length > 0 && (
        <ul className="sc-self">
          {checks.map((c, i) => {
            const id = `${lessonId}-${i}`;
            const on = !!local.self[id];
            return (
              <li key={id}>
                <button type="button" className="ghost" aria-pressed={on} onClick={() => setSelfCheck(COURSE, id, !on)}>
                  {on ? "✓ " : "○ "}{c}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="sc-note">{tx("These ticks are for you, kept on this device. Anything that flashes or writes to your FM-1: back it up first.")}</p>
    </section>
  );
}
