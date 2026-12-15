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
  return { ...l, step, light, stage: light ? 'Practice' : 'Learn' };
}

export function makePlan(step, routine) {
  return planFor(describe(step, routine));
}

// Build the guide and the player's current instruction from the same cues.
// The reduced pass keeps the same landmarks even when a reminder is omitted.
function lessonSections(lesson, track) {
  if (lesson.sections) return lesson.sections;
  if (lesson.previous) return [{ start: 0, title: lesson.title }];
  const headings = {
    breathA: 'Feel your belly move',
    scanA: 'Scan down three lines',
    rhythm: 'Widen your attention',
    tallyA: 'Count full breaths',
    soft: 'Compare two breaths',
    selfA: 'Wish yourself well',
    closeA: 'Picture a friend',
    strangerA: 'Picture a passerby',
    frictionA: 'After a disagreement',
    everyoneA: 'Wish everyone well',
    changeA: 'Listen to a thought',
    investigate: 'Listen to a thought',
    passA: 'Count new thoughts',
    spaceA: 'Notice the pause',
  };
  const sections = [{ start: 0, title: lesson.index < 3 ? 'Sit upright' : 'Find your balance' }];
  for (const { at, key } of track) {
    if (at > lesson.focusAt) break;
    const title = at === lesson.focusAt ? lesson.title : headings[key];
    if (title && sections.at(-1).title !== title) sections.push({ start: at, title });
  }
  return sections;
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
  const sections = lessonSections(lesson, track);
  return { total, track, sections, reading: lesson.reading, phases: [{ start: 0 }] };
}
export function instructionAt(plan, t) {
  const cue = plan.track[cueAt(plan, t)];
  const section = plan.sections.findLast((s) => s.start <= t);
  return { title: section.title, text: cue.text };
}
export function cueAt(plan, t) {
  return plan.track.findLastIndex((c) => c.at <= t);
}
export function decide(level, step, decision) {
  return step === level && step < steps && decision === 'ready' ? level + 1 : level;
}
export function startStep(level, review) {
  if (Number.isInteger(review) && review >= 0 && review < level) return review;
  return Math.min(level, steps);
}
