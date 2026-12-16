import { settings, steps, clamp, describe, startStep, sessions } from './protocol.js';
import { routineSettings, cycle } from './routine.js';
import {
  fromPairStep,
  quietStep,
  pairedStep,
  mappedStep,
  previousLesson,
  validPrevious,
} from './previous.js';

export const key = 'mw-jv:course:4';
const pairedCourse = 'mw-jv:course:3';
const oldCourse = 'mw-jv:course:2';
const oldTimer = 'mw-jv:v1:';
const validTime = (n) => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
const validStep = (n) => Number.isInteger(n) && n >= 0 && n <= steps;

export function currentLesson(state, review = null) {
  const step = state.active?.step ?? startStep(state.level, review);
  const lesson = describe(step, state.routine);
  return validPrevious(state.previous) && mappedStep(state.previous) === step
    ? previousLesson(state.previous, lesson)
    : lesson;
}

export function restore(data) {
  const level = Number.isInteger(data?.level) ? clamp(data.level, 0, steps) : 0;
  const log = Array.isArray(data?.log)
    ? data.log.filter(
        (s) =>
          s &&
          validTime(s.date) &&
          Number.isInteger(s.seconds) &&
          s.seconds > 0 &&
          s.seconds <= 86400 &&
          (validStep(s.step) || s.step === null),
      )
    : [];
  const active = data?.active;
  const state = {
    level,
    log,
    prefs: settings(data?.prefs),
    active: null,
    routine: routineSettings(data?.routine),
    previous: null,
    // Older saves may identify the entire skill instead of one session.
    added: Array.isArray(data?.added)
      ? sessions
          .filter(
            ({ step, key }) => step < level && (data.added.includes(step) || data.added.includes(key)),
          )
          .map((l) => l.step)
      : [],
  };
  // Earlier releases logged a finished sit, then waited for confirmation.
  // Honor that existing entry exactly once, even if the tab closed at the bell.
  const finished = validStep(data?.pending) && data.pending <= level;
  if (finished) {
    if (log[0]?.step === data.pending) {
      const l = describe(data.pending, state.routine);
      advance(
        state,
        validPrevious(data.previous) && mappedStep(data.previous) === l.step
          ? previousLesson(data.previous, l)
          : l,
      );
    }
  } else if (
    active &&
    validStep(active.step) &&
    active.step <= level &&
    Number.isInteger(active.minutes) &&
    active.minutes >= 1 &&
    active.minutes <= 60 &&
    Number.isFinite(active.elapsed) &&
    active.elapsed >= 0 &&
    active.elapsed < active.minutes * 60
  ) {
    state.active = { step: active.step, minutes: active.minutes, elapsed: active.elapsed };
  }
  if (validPrevious(data?.previous) && mappedStep(data.previous) === state.active?.step)
    state.previous = data.previous;
  if (state.active) {
    const minutes = currentLesson(state).minutes;
    state.active.elapsed *= Math.min(1, minutes / active.minutes);
    state.active.minutes = minutes;
  }
  return state;
}

// Map saved session identities before interpreting the progress cursor. A
// learner ready for the old session 3 gets the quiet sit first. Anyone who
// already started the next skill keeps their place and can open it later.
export function migratePairs(data) {
  const added = Array.isArray(data?.added) ? data.added.map(fromPairStep) : [];
  const state = restore({
    ...data,
    level: fromPairStep(data?.level),
    pending: fromPairStep(data?.pending),
    active: data?.active ? { ...data.active, step: fromPairStep(data.active.step) } : null,
    log: Array.isArray(data?.log)
      ? data.log.map((item) => item && { ...item, step: fromPairStep(item.step) })
      : [],
    added: [...added, quietStep],
  });
  if (state.level === quietStep + 1 && state.active?.step !== state.level) {
    state.level = quietStep;
    state.added = state.added.filter((step) => step !== quietStep);
  }
  return state;
}

export function migrate(old) {
  const previous = validPrevious(old?.pending) ? old.pending : old?.active?.step;
  return migratePairs({
    level: pairedStep(old?.level),
    prefs: old?.prefs,
    previous,
    added: ['foundation', 'sense', 'mood', 'observe', 'care'],
    active: validPrevious(old?.active?.step)
      ? { ...old.active, step: pairedStep(old.active.step) }
      : null,
    pending: validPrevious(old?.pending) ? pairedStep(old.pending) : null,
    log: Array.isArray(old?.log)
      ? old.log
          .filter((s) => s && (s.step === null || validPrevious(s.step)))
          .map((s) => (s.step === null ? s : { ...s, previous: s.step, step: pairedStep(s.step) }))
      : [],
  });
}

export function readState() {
  try {
    const data = localStorage.getItem(key);
    if (data) return restore(JSON.parse(data));
    const pairs = localStorage.getItem(pairedCourse);
    if (pairs) return migratePairs(JSON.parse(pairs));
    const last = localStorage.getItem(oldCourse);
    if (last) return migrate(JSON.parse(last));
    const previous = JSON.parse(localStorage.getItem(oldTimer + 'history') || '[]');
    const prefs = JSON.parse(localStorage.getItem(oldTimer + 'settings') || '{}');
    const log = Array.isArray(previous)
      ? previous.map((s) => ({ step: null, date: s?.when, seconds: s?.seconds }))
      : [];
    return restore({ prefs, log });
  } catch {
    return restore();
  }
}
export function save(state) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
export function clearHistory(state) {
  state.log = [];
  try {
    localStorage.removeItem(oldTimer + 'history');
    localStorage.removeItem(pairedCourse);
    localStorage.removeItem(oldCourse);
  } catch {}
}

// The timer is the only way a new completion is earned. Reviews count as
// time practised without advancing the current session. A short sit leaves
// the next full daily practice in place.
function advance(state, l) {
  state.added = state.added.filter((step) => step !== l.step);
  if (l.step !== state.level) return;
  if (l.daily) {
    if (!l.short && !l.previous) state.routine.count += 1;
    state.routine.short = false;
  } else {
    state.level += 1;
  }
}

export function complete(state) {
  if (!state.active) return null;
  const lesson = currentLesson(state);
  const review = lesson.step < state.level && !state.added.includes(lesson.step);
  state.log.unshift({
    step: lesson.step,
    seconds: lesson.minutes * 60,
    date: Date.now(),
    ...(review ? { review } : {}),
    ...(lesson.previous ? { previous: state.previous } : {}),
    ...(lesson.daily && !lesson.previous
      ? { day: lesson.day, short: !!lesson.short, overlap: !!lesson.overlap }
      : {}),
  });
  advance(state, lesson);
  state.active = null;
  state.previous = null;
  return { lesson, review };
}

export function totals(log) {
  return { minutes: Math.round(log.reduce((s, l) => s + l.seconds, 0) / 60), sessions: log.length };
}
export function titleFor(item) {
  if (item.step === null) return 'Earlier practice';
  if (validPrevious(item.previous) && mappedStep(item.previous) === item.step)
    return previousLesson(item.previous, describe(item.step)).title;
  if (item.step !== steps) return describe(item.step).title;
  if (item.short) return 'A short return';
  if (item.overlap) return 'Hold both in view';
  return (Number.isInteger(item.day) && cycle[item.day]?.title) || 'Daily practice';
}
