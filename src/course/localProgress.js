// localProgress.js: what a learner marks on this device, kept in the browser's local storage (it survives a reload):
//   - Mark Complete per lesson (LearnDash style: the button opens once the lesson's quiz and FM-1-checked exercises are
//     passed on the course server and every self-check exercise is ticked)
//   - the "I did it" ticks of self-check exercises (the FM-1 can't report those)
// Changes fire a window "aik-progress" event so every part of the page shows them at once.
import { useEffect, useState } from "react";
const K_DONE = (c) => `aik-course-${c}-complete`;   // {lessonId: unix ms}
const K_SELF = (c) => `aik-course-${c}-selfcheck`;  // {exerciseId: unix ms}

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: this visit only */ } window.dispatchEvent(new Event("aik-progress")); };

export const completed = (course) => read(K_DONE(course));
export const selfChecks = (course) => read(K_SELF(course));
export function markComplete(course, lessonId) { const d = completed(course); d[lessonId] = Date.now(); write(K_DONE(course), d); }
export function setSelfCheck(course, exerciseId, on) {
  const d = selfChecks(course);
  if (on) d[exerciseId] = Date.now(); else delete d[exerciseId];
  write(K_SELF(course), d);
}
/** Reset: every mark on this device, gone. */
export function clearLocal(course) {
  try { localStorage.removeItem(K_DONE(course)); localStorage.removeItem(K_SELF(course)); } catch { /* nothing to clear */ }
  window.dispatchEvent(new Event("aik-progress"));
}

/** Re-render on any change (this tab or another one). */
export function useLocalProgress(course) {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    window.addEventListener("aik-progress", f);
    window.addEventListener("storage", f);
    return () => { window.removeEventListener("aik-progress", f); window.removeEventListener("storage", f); };
  }, []);
  return { done: completed(course), self: selfChecks(course) };
}
