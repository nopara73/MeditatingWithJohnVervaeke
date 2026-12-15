import { settings, steps, decide, clamp, describe, startStep, course } from './protocol.js';
import { routineSettings, cycle } from './routine.js';
import { mappedStep, previousLesson, validPrevious } from './previous.js';

export const key = 'mw-jv:course:3';
const oldCourse = 'mw-jv:course:2';
const oldTimer = 'mw-jv:v1:';
const validTime = (n) => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
const validStep = (n) => Number.isInteger(n) && n >= 0 && n <= steps;

export function currentLesson(state, review = null) {
  const step = state.active?.step ?? state.pending ?? startStep(state.level, review);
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
    pending: null,
    routine: routineSettings(data?.routine),
    previous: null,
    added: course
      .filter((l) => l.index * 2 < level && Array.isArray(data?.added) && data.added.includes(l.key))
      .map((l) => l.key),
  };
  if (validStep(data?.pending) && data.pending <= level) state.pending = data.pending;
  else if (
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
  if (
    validPrevious(data?.previous) &&
    mappedStep(data.previous) === (state.active?.step ?? state.pending)
  )
    state.previous = data.previous;
  if (state.active) {
    const minutes = currentLesson(state).minutes;
    state.active.elapsed *= Math.min(1, minutes / active.minutes);
    state.active.minutes = minutes;
  }
  return state;
}

export function migrate(old) {
  const previous = validPrevious(old?.pending) ? old.pending : old?.active?.step;
  return restore({
    level: mappedStep(old?.level),
    prefs: old?.prefs,
    previous,
    added: ['foundation', 'sense', 'mood', 'observe', 'care'],
    active: validPrevious(old?.active?.step)
      ? { ...old.active, step: mappedStep(old.active.step) }
      : null,
    pending: validPrevious(old?.pending) ? mappedStep(old.pending) : null,
    log: Array.isArray(old?.log)
      ? old.log
          .filter((s) => s && (s.step === null || validPrevious(s.step)))
          .map((s) => (s.step === null ? s : { ...s, previous: s.step, step: mappedStep(s.step) }))
      : [],
  });
}

export function readState() {
  try {
    const data = localStorage.getItem(key);
    if (data) return restore(JSON.parse(data));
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
    localStorage.removeItem(oldCourse);
  } catch {}
}

export function complete(state) {
  const a = state.active;
  if (!a) return;
  const l = currentLesson(state);
  state.log.unshift({
    step: a.step,
    seconds: l.minutes * 60,
    date: Date.now(),
    ...(l.previous ? { previous: state.previous } : {}),
    ...(l.daily && !l.previous ? { day: l.day, short: !!l.short, overlap: !!l.overlap } : {}),
  });
  state.added = state.added.filter((k) => k !== l.key);
  state.pending = a.step;
  state.active = null;
}

// Keep the finished plan intact through the reflection screen and reloads.
// Only accepting a full sitting consumes its place in the seven-session cycle.
export function respond(state, decision) {
  if (state.pending === null) return null;
  const l = currentLesson(state);
  const guided = decision === 'support' && l.step === state.level && l.light ? l.step - 1 : null;
  if (l.daily && (decision === 'ready' || decision === 'longer')) {
    if (decision === 'longer' && l.sit === 15 && !l.previous) state.routine.minutes = 20;
    if (!l.short && !l.previous) state.routine.count += 1;
    state.routine.short = false;
  }
  state.level = decide(state.level, state.pending, decision);
  state.pending = null;
  state.previous = null;
  return guided;
}
export function totals(log) {
  return { minutes: Math.round(log.reduce((s, l) => s + l.seconds, 0) / 60), sessions: log.length };
}
export function titleFor(item) {
  if (item.step === null) return 'Earlier practice';
  if (validPrevious(item.previous)) return previousLesson(item.previous, describe(item.step)).title;
  if (item.step !== steps) return describe(item.step).title;
  if (item.short) return 'A short return';
  if (item.overlap) return 'Hold both in view';
  return (Number.isInteger(item.day) && cycle[item.day]?.title) || 'Daily practice';
}
