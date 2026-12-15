import { settings, steps, durations, decide, clamp, describe } from './protocol.js';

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
    durations.includes(active.minutes) &&
    Number.isFinite(active.elapsed) &&
    active.elapsed >= 0 &&
    active.elapsed < active.minutes * 60
  ) {
    state.active = { step: active.step, minutes: active.minutes, elapsed: active.elapsed };
  }
  return state;
}

export function readState() {
  try {
    const data = localStorage.getItem(key);
    if (data) return restore(JSON.parse(data));
    // A past sit still counts as time spent. It does not demonstrate any particular skill.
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
  state.log.unshift({ step: a.step, seconds: a.minutes * 60, date: Date.now() });
  state.pending = a.step;
  state.active = null;
}
export function respond(state, decision) {
  if (state.pending === null) return;
  state.level = decide(state.level, state.pending, decision);
  state.pending = null;
}
export function totals(log) {
  const seconds = log.reduce((sum, s) => sum + s.seconds, 0);
  return { minutes: Math.round(seconds / 60), sessions: log.length };
}
export function titleFor(item) {
  return item.step === null ? 'Earlier practice' : describe(item.step).title;
}
