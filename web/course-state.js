import { settings, steps, clamp, describe, startStep, sessions } from './protocol.js';
import { classicEnd, classicLesson } from './classic.js';
import { compactRoutines } from './applied.js';
import { additionalMinutes } from './exercises.js';
import { dailyLesson, durations, routineSettings, cycle } from './routine.js';
import {
  fromPairStep,
  quietStep,
  pairedStep,
  mappedStep,
  previousLesson,
  validPrevious,
} from './previous.js';

export const key = 'mw-jv:course:6';
const edition4 = 'mw-jv:course:5';
const classicKey = 'mw-jv:course:4';
const pairedCourse = 'mw-jv:course:3';
const oldCourse = 'mw-jv:course:2';
const oldTimer = 'mw-jv:v1:';
const validTime = (n) => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
const validStep = (n) => Number.isInteger(n) && n >= 0 && n <= steps;

const isClassic = (n) => Number.isInteger(n) && n >= 3 && n <= classicEnd;
// While still in the course, teach missing prerequisites in order. People
// already using the daily rotation keep it, with missing lessons in Progress.
export function nextStep(state) {
  return state.level < steps && state.added.length ? state.added[0] : state.level;
}
export function currentLesson(state, review = null) {
  const step = state.active?.step ?? (review == null ? nextStep(state) : startStep(state.level, review));
  if (isClassic(state.active?.classic)) {
    const classic = state.active.classic;
    const l = classicLesson(classic, state.routine);
    const resume =
      validPrevious(state.previous) && mappedStep(state.previous) === classic
        ? previousLesson(state.previous, l)
        : l;
    return { ...resume, classic, step };
  }
  const lesson = describe(step, state.routine);
  if (state.active?.compact) {
    if (step === steps) return { ...dailyLesson(state.routine, false, true), step, stage: lesson.stage };
    const old = compactRoutines.find((l) => l.key === lesson.key);
    if (old) return { ...lesson, ...old, source: lesson.source, title: lesson.title };
  }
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
    active.minutes <= Math.max(...durations) + additionalMinutes &&
    Number.isFinite(active.elapsed) &&
    active.elapsed >= 0 &&
    active.elapsed < active.minutes * 60
  ) {
    state.active = { step: active.step, minutes: active.minutes, elapsed: active.elapsed };
    if (isClassic(active.classic)) state.active.classic = active.classic;
    if (active.compact === true) state.active.compact = true;
  }
  if (
    validPrevious(data?.previous) &&
    mappedStep(data.previous) === (state.active?.classic ?? state.active?.step)
  )
    state.previous = data.previous;
  if (state.active) {
    const minutes = currentLesson(state).minutes;
    state.active.elapsed *= Math.min(1, minutes / active.minutes);
    state.active.minutes = minutes;
  }
  return state;
}

// The first three sessions are unchanged. Preserve their credit, the old
// history, and any in-flight recording. Never award a newly taught skill
// for an unrelated sit in the same numbered slot. Daily access stays open.
export function migrateClassic(data) {
  const routine = routineSettings(data?.routine);
  const log = Array.isArray(data?.log)
    ? data.log.filter(
        (x) =>
          x &&
          (x.step === null || (validStep(x.step) && x.step <= classicEnd)) &&
          validTime(x.date) &&
          Number.isInteger(x.seconds) &&
          x.seconds > 0 &&
          x.seconds <= 86400,
      )
    : [];
  let oldLevel = Number.isInteger(data?.level) ? clamp(data.level, 0, classicEnd) : 0;
  const pending = validStep(data?.pending) && data.pending <= oldLevel;
  if (pending && log[0]?.step === data.pending && oldLevel === data.pending) {
    if (oldLevel < classicEnd) oldLevel++;
    else {
      if (!routine.short && data.previous !== 40) routine.count++;
      routine.short = false;
    }
  }
  const enteredDaily = oldLevel === classicEnd;
  const missingQuiet = Array.isArray(data?.added) && data.added.includes(quietStep);
  const level = enteredDaily ? steps : Math.min(oldLevel, missingQuiet ? quietStep : 3);
  const map = (step) => (step === classicEnd ? steps : step < 3 ? step : null);
  const a = data?.active;
  const active =
    !pending && validStep(a?.step) && a.step <= oldLevel
      ? { ...a, step: map(a.step) ?? level, ...(isClassic(a.step) ? { classic: a.step } : {}) }
      : null;
  return restore({
    level,
    routine,
    active,
    prefs: data?.prefs,
    previous: data?.previous,
    log: log.map((x) => (isClassic(x.step) ? { ...x, classic: x.step, step: map(x.step) } : x)),
    added: enteredDaily
      ? sessions.filter((l) => l.step >= (missingQuiet ? 2 : 3)).map((l) => l.step)
      : [],
  });
}
export function migratePairs(data) {
  const added = Array.isArray(data?.added) ? data.added.map(fromPairStep) : [];
  return migrateClassic({
    ...data,
    level: fromPairStep(data?.level),
    pending: fromPairStep(data?.pending),
    active: data?.active ? { ...data.active, step: fromPairStep(data.active.step) } : null,
    log: Array.isArray(data?.log)
      ? data.log.map((item) => item && { ...item, step: fromPairStep(item.step) })
      : [],
    added: data?.level >= quietStep ? [...added, quietStep] : added,
  });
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

// Stable order of the 183-session release. Resolve by skill and pass, even
// when lessons have moved. The last three skills used shorter movement blocks.
const previousKeys =
  'breath balance head memory name label notice rootMethod front back inside join paths texture expand flow interest count recover free foundation self selfRole close friendRole stranger friction roles everyone care ask askThrough askImage sense process parts react explore mood urge thought response image inquiry life return help want contact escape carry pass space foreground gap observe widen sequence switch sustain verse resonate perspective reading stand round open arc turn standingFlow hands levels sphere seatedFlow low high chant weight step pivot turning pace movingRoot brush arcStep walk bridgeMove bookends whole'.split(
    ' ',
  );
const oldOrder = previousKeys.flatMap((key) => sessions.filter((l) => l.key === key).map((l) => l.step));
export function migrateFour(raw) {
  const count = oldOrder.length;
  const map = (n) => (n === count ? steps : Number.isInteger(n) ? oldOrder[n] : undefined);
  const level = clamp(Number.isInteger(raw?.level) ? raw.level : 0, 0, count);
  const credits = new Set(
    oldOrder
      .slice(0, level)
      .filter(
        (n, i) =>
          !Array.isArray(raw.added) || !(raw.added.includes(i) || raw.added.includes(sessions[n].key)),
      ),
  );
  // Cap the unlocked range at the furthest actual prior session. Do not
  // count an insertion just because its new number used to be complete.
  const current = Math.max(map(level), ...oldOrder.slice(0, level).map((n) => n + 1));
  const added = sessions.filter((l) => l.step < current && !credits.has(l.step)).map((l) => l.step);
  const log = Array.isArray(raw?.log)
    ? raw.log.map((item) => (item?.step == null ? item : { ...item, step: map(item.step) }))
    : [];
  const a = raw?.active;
  const active =
    a && Number.isInteger(a.step) && a.step <= level
      ? { ...a, step: map(a.step), compact: a.step >= 177 }
      : null;
  return restore({ ...raw, level: current, added, log, active, pending: map(raw?.pending) });
}

export function readState() {
  try {
    const data = localStorage.getItem(key);
    if (data) return restore(JSON.parse(data));
    const fourth = localStorage.getItem(edition4);
    if (fourth) return migrateFour(JSON.parse(fourth));
    const classic = localStorage.getItem(classicKey);
    if (classic) return migrateClassic(JSON.parse(classic));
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
    localStorage.removeItem(edition4);
    localStorage.removeItem(oldTimer + 'history');
    localStorage.removeItem(classicKey);
    localStorage.removeItem(pairedCourse);
    localStorage.removeItem(oldCourse);
  } catch {}
}

// The timer is the only way a new completion is earned. Reviews count as
// time practised without advancing the current session. A short sit leaves
// the next full daily practice in place.
function advance(state, l) {
  if (l.classic != null && !l.daily) return;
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
    step: lesson.classic != null && !lesson.daily ? null : lesson.step,
    ...(lesson.classic != null ? { classic: lesson.classic } : {}),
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
  if (isClassic(item.classic)) {
    const l = classicLesson(item.classic);
    if (validPrevious(item.previous) && mappedStep(item.previous) === item.classic)
      return previousLesson(item.previous, l).title;
    if (!l.daily) return l.title;
  }
  if (item.step === null) return 'Earlier practice';
  if (validPrevious(item.previous) && mappedStep(item.previous) === item.step)
    return previousLesson(item.previous, describe(item.step)).title;
  if (item.step !== steps) return describe(item.step).title;
  if (item.short) return 'A short return';
  if (item.overlap) return 'Hold both in view';
  return (Number.isInteger(item.day) && cycle[item.day]?.title) || 'Daily practice';
}
