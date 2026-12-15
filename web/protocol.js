import { cues } from './cues.js';

// This is a teaching adaptation. A lesson introduces one action. A second pass
// fades the reminders. Changing the timer can only change spacing.
const lessons = [
  [
    'breath',
    'Follow one breath',
    'Feel the air move in and out. When your mind wanders, gently come back.',
    'Could you follow a breath from start to finish?',
    'Finding your way back is part of the practice. One return counts.',
    1,
    953,
    null,
  ],
  [
    'name',
    'Name the distraction',
    'Give a distraction one word, like “thinking”. Then return to the breath.',
    'Could you name a distraction and let it pass?',
    'A simple label is enough. If nothing pulled you away, staying with your breath counts too.',
    1,
    991,
    'breath',
  ],
  [
    'seat',
    'Find your balance',
    'Feel where your weight rests. Make small adjustments until sitting feels steady.',
    'Could you find a comfortable point of balance?',
    'The movement can be almost imperceptible. Keep the support you need.',
    1,
    645,
    'breath',
  ],
  [
    'scan',
    'Follow a path',
    'Trace a slow path through your body, from the top of your head down to the seat.',
    'Could you move your attention down to the seat?',
    'One path is enough. You can pick up where you left off if you drift.',
    3,
    864,
    'seat',
  ],
  [
    'field',
    'Widen your attention',
    'Keep feeling the breath in your belly as you include more of your upper body.',
    'Could you feel your belly and the space around it?',
    'Let the breath stay in focus while the rest stays in the background.',
    6,
    869,
    'scan',
  ],
  [
    'tally',
    'Count each breath',
    'Count once at the end of each full breath. If you lose count, begin at one.',
    'Could you find the rhythm of counting breaths?',
    'Returning to one is a useful repetition. The number you reach is unimportant.',
    9,
    611,
    'field',
  ],
  [
    'fresh',
    'Notice a difference',
    'Leave counting aside. Find one small difference between this breath and the last.',
    'Could a small change hold your interest?',
    'Let the breath stay natural. Even a change in pressure can be interesting.',
    9,
    418,
    'tally',
  ],
  [
    'self',
    'Wish yourself well',
    'Try a few kind words toward yourself and notice how they feel.',
    'Could you offer yourself a kind wish?',
    'Any response is welcome, including feeling very little.',
    11,
    1343,
    'breath',
  ],
  [
    'close',
    'Bring a friend to mind',
    'Offer a kind wish to someone close. Notice the role you fall into around them.',
    'Could you see something beyond your usual roles?',
    'Being curious about a familiar person is plenty.',
    11,
    1459,
    'self',
  ],
  [
    'stranger',
    'Notice a familiar face',
    'Bring the same warmth to someone you often see but barely know.',
    'Could you picture someone beyond their usual role?',
    'A face from a shop or a commute is a good place to start.',
    11,
    1537,
    'close',
  ],
  [
    'friction',
    'Loosen a judgement',
    'Try the same wish during a small disagreement. Choose an easy example.',
    'Did you find a little room around your first impression?',
    'You can keep your boundaries. Return to someone easier whenever you want.',
    11,
    1577,
    'close',
  ],
  [
    'everyone',
    'Include everyone',
    'Let the wish reach beyond particular people. Include yourself in it, too.',
    'Could you widen your concern beyond a single person?',
    'You can keep the image of a crowd very simple.',
    11,
    1617,
    'stranger',
  ],
  [
    'ask',
    'Stay with a question',
    'Ask “Who am I?” Welcome each answer, then ask again with curiosity.',
    'Could you let one answer lead to another question?',
    'Being unsure is a perfectly good place to pause.',
    16,
    756,
    'fresh',
  ],
  [
    'change',
    'Watch a thought change',
    'When a thought draws you away, follow its tone or shape for a moment.',
    'Could you notice a thought changing?',
    'If a thought disappeared as soon as you noticed it, you witnessed a change.',
    21,
    341,
    'name',
  ],
  [
    'response',
    'Notice your reaction',
    'See if you can tell a thought apart from the way your body responds to it.',
    'Could you distinguish a thought from a reaction?',
    'Tightness, a feeling, or the urge to do something can all be clues.',
    21,
    510,
    'change',
  ],
  [
    'life',
    'Pause before replying',
    'Rehearse a moment of listening before you answer someone today.',
    'Can you picture a time to try this today?',
    'One ordinary conversation is enough to bring the skill into your day.',
    26,
    1470,
    'response',
  ],
  [
    'pass',
    'Count passing thoughts',
    'Keep breathing in the background. Count thoughts as they come and go.',
    'Could you notice one thought passing into another?',
    'Even catching the end of a thought is useful. Start again whenever you need.',
    31,
    585,
    'change',
  ],
  [
    'space',
    'Notice the gap',
    'Listen for the brief quiet between one thought and the next.',
    'Did you notice even a moment of quiet?',
    'Let the thoughts come naturally. There is no need to hold the quiet in place.',
    31,
    607,
    'pass',
  ],
  [
    'switch',
    'Shift your attention',
    'Open to others as you breathe in. Turn to the quiet between thoughts as you breathe out.',
    'Could you shift in both directions without forcing your breath?',
    'A glimpse in either direction is enough. Keep breathing at your own pace.',
    36,
    592,
    'everyone',
  ],
  [
    'together',
    'Hold both in view',
    'Notice whether some inner quiet remains as you open your attention to others.',
    'Did you get a feel for holding both at once?',
    'This can take a long time. Moving easily between the two is already progress.',
    36,
    886,
    'switch',
  ],
];

const videos = {
  1: 'AdL9Yd0lB_k',
  3: 'qsE_XxfFQ0w',
  6: 'quJgxBZoNfc',
  9: 'SkQW3e0SOu8',
  11: 'IXWB60QaAVA',
  16: 'TIXdtrSk5RQ',
  21: 'A_3p0cMsSn0',
  26: '0SnhiF4fYTY',
  31: 'oszQ5QL11W8',
  36: 'O8rZNE0hVyA',
};
export const course = lessons.map(([key, title, aim, question, hint, day, time, review], index) => ({
  key,
  title,
  aim,
  question,
  hint,
  day,
  review,
  index,
  number: String(index + 1).padStart(2, '0'),
  source: 'https://www.youtube.com/watch?v=' + videos[day] + '&t=' + time + 's',
}));
export const durations = [1, 2, 3, 5, 7, 10, 15, 20, 30, 45, 60];
export const defaults = {
  minutes: 3,
  voice: 'willow',
  guide: 'voice',
  bells: true,
  clock: true,
  volume: 80,
};
export const voiceNames = { willow: 'Willow', cedar: 'Cedar' };
export const modes = { voice: 'Guided', bells: 'Bells only', silent: 'Silent' };
export const fmt = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
export const steps = course.length * 2;
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
export function settings(s) {
  const option = (k, values) => (values.includes(s?.[k]) ? s[k] : defaults[k]);
  return {
    ...defaults,
    minutes: option('minutes', durations),
    voice: option('voice', Object.keys(voiceNames)),
    guide: option('guide', Object.keys(modes)),
    bells: option('bells', [true, false]),
    clock: option('clock', [true, false]),
    volume: Number.isInteger(s?.volume) ? clamp(s.volume, 0, 100) : defaults.volume,
  };
}
export function describe(step) {
  if (step === steps)
    return {
      step,
      daily: true,
      title: 'Daily practice',
      aim: 'Start with one breath. Bring your attention to others and to the quiet between thoughts.',
      hint: 'If holding both feels difficult, alternate between the two or return to your breath.',
      source: 'https://www.youtube.com/watch?v=' + videos[36] + '&t=1022s',
    };
  if (!Number.isInteger(step) || step < 0 || step >= steps) throw new RangeError('No such lesson');
  const lesson = course[Math.floor(step / 2)];
  return { ...lesson, stage: step % 2 === 0 ? 'Learn' : 'Practice', light: step % 2 === 1, step };
}

export function makePlan(step, minutes) {
  if (!durations.includes(minutes)) throw new RangeError('Unsupported duration');
  const { key, light, review } = describe(step);
  const total = minutes * 60,
    track = [];
  const add = (k, at) => track.push({ key: k, text: cues[k], at: Math.round(at) });
  add('arrive', 0);
  if (step === steps) {
    // The ongoing practice only becomes available after the last light pass.
    // All its cues are familiar. A one-minute sit uses a shorter reminder.
    const reminders =
      minutes === 1
        ? ['breathA', 'switchB', 'togetherA']
        : ['breathA', 'selfA', 'everyoneA', 'passA', 'spaceA', 'switchB', 'togetherA'];
    reminders.forEach((k, i) => add(k, 12 + ((total - 21) * i) / reminders.length));
    add('leave', total - 9);
    return { total, track, phases: [{ start: 0 }] };
  }
  // A single familiar prompt bridges to today's exercise. Even long sessions
  // draw only on the chosen lesson and its one previously introduced anchor.
  const bridge = review && minutes > 1;
  const lead = bridge ? Math.min(36, Math.round(total * 0.22)) : 12;
  if (bridge) add(review + 'A', 12);
  if (light) {
    // These two actions need the movement itself, beyond the first orientation cue.
    add(key + (['seat', 'switch'].includes(key) ? 'B' : 'A'), lead);
  } else {
    add(key + 'A', lead);
    add(key + 'B', Math.min(lead + 75, lead + (total - lead - 9) * 0.34));
    add(key + 'C', lead + (total - lead - 9) * 0.7);
  }
  add('leave', total - 9);
  return { total, track, phases: [{ start: 0 }] };
}
export function cueAt(plan, t) {
  return plan.track.findLastIndex((c) => c.at <= t);
}

// 'level' is the next step on the learning path. A review cannot move it.
// No click on a length, restart, skipped cue or incomplete sit earns a new step.
export function decide(level, step, decision) {
  if (step !== level || step >= steps) return level;
  if (decision === 'ready') return level + 1;
  if (decision === 'support' && step % 2 === 1) return level - 1;
  return level;
}
export function startStep(level, review) {
  if (Number.isInteger(review) && review >= 0 && review < level) return review;
  return Math.min(level, steps);
}
