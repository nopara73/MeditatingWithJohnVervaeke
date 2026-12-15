import { cues } from './cues.js';
import { course } from './curriculum.js';
import { dailyLesson } from './routine.js';
export { course };

export const defaults = { voice: 'willow', guide: 'voice', bells: true, clock: true, volume: 80 };
export const voiceNames = { willow: 'Willow', cedar: 'Cedar' };
export const modes = { voice: 'Voice', bells: 'Bells only', silent: 'Silent' };
export const fmt = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
export const steps = course.length * 2;
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
export function settings(s) {
  const option = (k, values) => (values.includes(s?.[k]) ? s[k] : defaults[k]);
  return {
    voice: option('voice', Object.keys(voiceNames)),
    guide: option('guide', Object.keys(modes)),
    bells: option('bells', [true, false]),
    clock: option('clock', [true, false]),
    volume: Number.isInteger(s?.volume) ? clamp(s.volume, 0, 100) : defaults.volume,
  };
}
export function describe(step, routine) {
  if (step === steps) return { ...dailyLesson(routine), step, stage: 'Daily practice' };
  if (!Number.isInteger(step) || step < 0 || step >= steps) throw new RangeError('No such lesson');
  const l = course[Math.floor(step / 2)],
    light = step % 2 === 1;
  return { ...l, step, light, stage: light ? 'Practice' : 'Learn', aim: light ? l.practice : l.aim };
}

export function makePlan(step, routine) {
  return planFor(describe(step, routine));
}
export function planFor(lesson) {
  const total = lesson.minutes * 60;
  const schedule = [...lesson.sequence];
  if (schedule[0][0] !== 0) schedule.unshift([0, 'arrive']);
  if (!lesson.reading) schedule.push([total - 10, 'leave']);
  const track = schedule
    .filter(([, , mode]) => !lesson.light || mode !== 'learn')
    .map(([at, key]) => ({ at, key, text: cues[key] }))
    .sort((a, b) => a.at - b.at);
  const sections =
    lesson.sections ??
    (lesson.focusAt >= 150
      ? [
          { start: 0, title: 'Settling in' },
          { start: lesson.focusAt, title: lesson.title },
        ]
      : [{ start: 0, title: lesson.title }]);
  return { total, track, sections, reading: lesson.reading, phases: [{ start: 0 }] };
}
export function cueAt(plan, t) {
  return plan.track.findLastIndex((c) => c.at <= t);
}
export function cueText(cue, prefs) {
  if (prefs.guide !== 'voice' || prefs.volume === 0) {
    if (cue.key === 'arrive')
      return 'Sit comfortably and rest your hands. Keep the screen in easy view for the next prompt.';
    if (cue.key === 'leave') return 'Feel the seat beneath you. Take a moment to look around the room.';
    if (cue.key === 'readStart')
      return 'Read the short passage aloud, slowly. Notice which words catch your attention.';
  }
  return cue.text;
}
export function decide(level, step, decision) {
  return step === level && step < steps && decision === 'ready' ? level + 1 : level;
}
export function startStep(level, review) {
  if (Number.isInteger(review) && review >= 0 && review < level) return review;
  return Math.min(level, steps);
}
