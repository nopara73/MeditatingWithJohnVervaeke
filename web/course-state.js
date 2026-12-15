import { settings, steps, decide, clamp, describe } from './protocol.js';

export const key = 'mw-jv:course:2';
const oldKey = 'mw-jv:v1:';
const validTime = (n) => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
const validStep = (s) => Number.isInteger(s) && s >= 0 && s <= steps;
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
  const state = { level, log, prefs: settings(data?.prefs), active: null, pending: null };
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
    // Preserve a paused position from the free timer without awarding extra practice time.
    const minutes = describe(active.step).minutes;
    const elapsed = active.elapsed * Math.min(1, minutes / active.minutes);
    state.active = { step: active.step, minutes, elapsed };
  }
  return state;
}

export function readState() {
  try {
    const data = localStorage.getItem(key);
    if (data) return restore(JSON.parse(data));
    // Earlier sessions count toward time spent. The course starts at the first lesson.
    const previous = JSON.parse(localStorage.getItem(oldKey + 'history') || '[]');
    const prefs = JSON.parse(localStorage.getItem(oldKey + 'settings') || '{}');
    const log = Array.isArray(previous)
      ? previous.map((s) => ({ step: null, date: s?.when, seconds: s?.seconds }))
      : [];
    return restore({
      prefs: {
        voice: prefs?.voice,
        guide: prefs?.guide,
        bells: prefs?.bells,
        clock: prefs?.clock,
        volume: prefs?.volume,
      },
      log,
    });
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
    localStorage.removeItem(oldKey + 'history');
  } catch {}
}

export function complete(state) {
  const a = state.active;
  if (!a) return;
  state.log.unshift({ step: a.step, seconds: describe(a.step).minutes * 60, date: Date.now() });
  state.pending = a.step;
  state.active = null;
}
export function respond(state, decision) {
  if (state.pending === null) return null;
  const guided =
    decision === 'support' && state.pending === state.level && state.pending % 2 === 1
      ? state.pending - 1
      : null;
  state.level = decide(state.level, state.pending, decision);
  state.pending = null;
  return guided;
}
export function totals(log) {
  const seconds = log.reduce((sum, s) => sum + s.seconds, 0);
  return { minutes: Math.round(seconds / 60), sessions: log.length };
}
export function titleFor(item) {
  return item.step === null ? 'Earlier practice' : describe(item.step).title;
}
