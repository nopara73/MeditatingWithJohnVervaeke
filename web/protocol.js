import { cues } from './cues.js';

// Times are seconds from the bell. Each exercise has its own schedule.
// Keep the same landmarks on the second pass, with extra prompts removed.
const extra = 'learn';
const lessons = [
  {
    key: 'breath',
    title: 'Return to the breath',
    minutes: 2,
    source: [1, 953],
    why: 'The skill is noticing that you drifted and finding your way back. A single return gives you practice.',
    aim: 'Choose one spot where you feel your breath, like your nose or belly. When you drift, come back to that spot.',
    practice:
      'Follow each breath at the same spot. See if you can find your way back between reminders.',
    question: 'Could you find your breath again?',
    hint: 'One return is enough. If you stayed with the breath, that counts too.',
    sequence: [
      [14, 'breathA'],
      [46, 'breathC'],
      [80, 'breathB', extra],
    ],
  },
  {
    key: 'name',
    title: 'Name a distraction',
    minutes: 2,
    source: [1, 991],
    why: 'A short label gives you a way to notice a thought without having to finish the story.',
    aim: 'When you drift, silently name what you’re doing in one word, like “planning”. Then return to your breath.',
    practice:
      'Try one quiet label each time you get distracted. Let the word go and feel the next breath.',
    question: 'Could you label a distraction and come back?',
    hint: 'If nothing took you away, keep following the breath. You can wait for a distraction to come naturally.',
    sequence: [
      [13, 'breathA'],
      [33, 'nameA'],
      [55, 'nameB'],
      [83, 'nameC', extra],
    ],
  },
  {
    key: 'seat',
    title: 'Find your balance',
    minutes: 3,
    source: [1, 645],
    why: 'Tiny movements help you find a position you can return to without holding yourself rigid.',
    aim: 'Feel the weight on your seat. Try a tiny rocking movement and let it get smaller until you feel steady.',
    practice:
      'Use a small movement to find a comfortable balance. Notice whether it stays as you breathe.',
    question: 'Could you settle into a steadier seat?',
    hint: 'Use the support you need. A shift so small that no one else could see it is enough.',
    sequence: [
      [15, 'seatA', extra],
      [32, 'seatB'],
      [73, 'seatC'],
      [122, 'breathA'],
    ],
  },
  {
    key: 'scan',
    title: 'Trace a path down the body',
    minutes: 3,
    source: [3, 864],
    why: 'Following a path lets you practice moving attention deliberately from one sensation to another.',
    aim: 'From your head, follow a line of sensations down to your seat. Try the front, back and middle in turn.',
    practice:
      'Trace the three paths at your own pace. If you lose your place, pick up at the next spot you can feel.',
    question: 'Could you follow one path down to your seat?',
    hint: 'Some areas may feel indistinct. Move on to the next sensation you can detect.',
    sequence: [
      [14, 'seatA', extra],
      [30, 'scanA'],
      [74, 'scanB'],
      [116, 'scanC'],
    ],
  },
  {
    key: 'field',
    title: 'Widen your attention',
    minutes: 4,
    source: [6, 869],
    why: 'This exercise keeps a detail in focus while you stay aware of what surrounds it.',
    aim: 'Feel your belly move with your breath. Keep feeling it as you include your chest and back.',
    practice:
      'Let your belly stay in focus while you feel the rest of your upper body in the background.',
    question: 'Could you feel your belly and chest together?',
    hint: 'If the wider view becomes vague, return to the movement of your belly and expand slowly.',
    sequence: [
      [14, 'seatA', extra],
      [30, 'scanA'],
      [74, 'fieldA'],
      [122, 'fieldB', extra],
      [158, 'fieldC'],
    ],
  },
  {
    key: 'tally',
    title: 'Count complete breaths',
    minutes: 4,
    source: [9, 611],
    why: 'The count gives you a simple way to catch the moment you lose track of the breath.',
    aim: 'Count once at the end of each outbreath. When you lose the count, start again at one.',
    practice: 'Let the number come at the very end of each breath. Begin again whenever you need to.',
    question: 'Could you count at the end of each breath?',
    hint: 'Restarting at one is good practice. You can let go of how high the count gets.',
    sequence: [
      [15, 'breathA'],
      [43, 'fieldA', extra],
      [78, 'tallyA'],
      [146, 'tallyB'],
      [185, 'tallyC', extra],
    ],
  },
  {
    key: 'fresh',
    title: 'Compare two breaths',
    minutes: 4,
    source: [9, 418],
    why: 'Two breaths are rarely identical. A small change gives you a reason to keep looking once you drop the count.',
    aim: 'Count a few breaths. Drop the numbers and look for one small difference between two breaths.',
    practice:
      'Let counting settle you. Then see if you can notice what changes from one breath to the next.',
    question: 'Did you notice a difference between breaths?',
    hint: 'A small change in pressure, length or movement is plenty. Let the differences come on their own.',
    sequence: [
      [14, 'breathA', extra],
      [31, 'tallyA'],
      [91, 'freshA'],
      [127, 'freshB', extra],
      [177, 'freshC'],
    ],
  },
  {
    key: 'self',
    title: 'Wish yourself well',
    minutes: 4,
    source: [11, 1343],
    why: 'You can practice speaking kindly to yourself even on a day when the words feel awkward.',
    aim: 'Silently say “May I be well.” Pause and notice how those words feel before repeating them.',
    practice: 'Offer yourself the same short wish. Leave room to feel your response each time.',
    question: 'Could you offer yourself a kind wish?',
    hint: 'Warmth, awkwardness or very little feeling are all possible. Practice offering the words.',
    sequence: [
      [14, 'seatA', extra],
      [30, 'breathA'],
      [79, 'selfA'],
      [147, 'selfB'],
      [191, 'selfC', extra],
    ],
  },
  {
    key: 'close',
    title: 'Bring a friend to mind',
    minutes: 5,
    source: [11, 1459],
    why: 'You know this person in a particular role. See if you can picture something about them beyond that role.',
    aim: 'Start with a kind wish for yourself. Picture someone close and offer them the same wish.',
    practice: 'Wish a friend well, then notice which part of yourself comes forward around them.',
    question: 'Could you extend that wish to a friend?',
    hint: 'A memory of their voice or a moment together works as well as a clear picture.',
    sequence: [
      [14, 'breathA'],
      [46, 'selfA'],
      [82, 'selfB', extra],
      [112, 'closeA'],
      [174, 'closeB'],
      [225, 'closeC'],
    ],
  },
  {
    key: 'stranger',
    title: 'Picture a familiar stranger',
    minutes: 5,
    source: [11, 1537],
    why: 'Someone you recognize in passing has a life you barely see. Try extending the same attention you gave your friend.',
    aim: 'After thinking of a friend, offer a kind wish to someone you often see but barely know.',
    practice:
      'Picture a familiar face. Can you imagine something about their life beyond the place you see them?',
    question: 'Could you wish a stranger well?',
    hint: 'Try a neighbour or someone you pass on the way to work. A brief thought of them is enough.',
    sequence: [
      [14, 'breathA', extra],
      [32, 'selfA'],
      [87, 'closeA'],
      [132, 'strangerA'],
      [180, 'strangerB', extra],
      [229, 'strangerC'],
    ],
  },
  {
    key: 'friction',
    title: 'Revisit a disagreement',
    minutes: 5,
    source: [11, 1577],
    why: 'Wishing someone well leaves you free to disagree. Use a minor incident and switch to someone easier if needed.',
    aim: 'Pick a minor disagreement. Try wishing the other person well. You can return to a friend at any point.',
    practice:
      'Keep the example easy. Notice what changes when you picture the person beyond that one incident.',
    question: 'Could you see more than the disagreement?',
    hint: 'You can keep your boundaries. If this felt too difficult, staying with a friend was a sound choice.',
    sequence: [
      [14, 'breathA', extra],
      [32, 'selfA'],
      [82, 'closeA'],
      [137, 'frictionA'],
      [172, 'frictionB'],
      [213, 'frictionC'],
      [252, 'breathA'],
    ],
  },
  {
    key: 'everyone',
    title: 'Include more people',
    minutes: 6,
    source: [11, 1617],
    why: 'You’ve been picturing people one at a time. Now try keeping the wish as the details of each face fade.',
    aim: 'Begin with one person. Widen the wish until it includes people you can’t picture, and yourself too.',
    practice:
      'Move from a friend to a stranger to everyone. Let the words fade and notice what is left.',
    question: 'Could you extend the wish beyond one person?',
    hint: 'You can start with everyone in the room or on your street. Let the circle widen at its own pace.',
    sequence: [
      [15, 'breathA'],
      [45, 'selfA'],
      [86, 'closeA'],
      [135, 'strangerA'],
      [192, 'everyoneA'],
      [245, 'everyoneB', extra],
      [294, 'everyoneC'],
    ],
  },
  {
    key: 'ask',
    title: 'Stay with a question',
    minutes: 5,
    source: [16, 756],
    why: 'The question gives you a chance to notice the roles and descriptions that come to mind automatically.',
    aim: 'Ask yourself “Who am I?” When an answer comes, acknowledge it and gently ask again.',
    practice:
      'Let each answer suggest another round of the question. See what comes up after your usual answers.',
    question: 'Could you ask again after an answer came?',
    hint: 'A name, a role or a memory can start the process. It’s fine to stay with the question if nothing comes.',
    sequence: [
      [14, 'seatA', extra],
      [30, 'breathA'],
      [81, 'askA'],
      [139, 'askB'],
      [180, 'askC', extra],
      [236, 'askA'],
    ],
  },
  {
    key: 'change',
    title: 'Watch a thought change',
    minutes: 6,
    source: [21, 341],
    why: 'Naming a thought helped you leave it earlier. Here you stay a little longer to notice what happens next.',
    aim: 'When a thought draws you away, name it as before. This time, stay with it long enough to see what changes.',
    practice:
      'Notice a thought as it appears, shifts or fades. Then return to your breath and wait for another.',
    question: 'Did you notice a thought change or disappear?',
    hint: 'Catching just the end of a thought counts. The next one will give you another chance to look.',
    sequence: [
      [14, 'seatA', extra],
      [30, 'breathA'],
      [86, 'nameA', extra],
      [122, 'changeA'],
      [169, 'changeB'],
      [224, 'changeC'],
      [285, 'changeA'],
    ],
  },
  {
    key: 'response',
    title: 'Notice your reaction',
    minutes: 6,
    source: [21, 510],
    why: 'One moment might contain both a thought and a physical response, such as a tightening in your shoulders.',
    aim: 'Watch a thought, then feel what happens in your body. Look for a sensation or an urge to act.',
    practice: 'Try to distinguish the thought itself from the feeling or impulse that follows it.',
    question: 'Could you tell a thought from your reaction?',
    hint: 'A tight jaw, a shift in your seat or the urge to reply are all examples of a reaction.',
    sequence: [
      [14, 'breathA'],
      [55, 'fieldA', extra],
      [97, 'changeA'],
      [148, 'responseA'],
      [206, 'responseB', extra],
      [262, 'responseC'],
      [309, 'changeC', extra],
    ],
  },
  {
    key: 'life',
    title: 'Pause before replying',
    minutes: 3,
    source: [26, 1470],
    why: 'This shorter exercise brings the practice into a real exchange. A brief pause can give you time to hear the end of a sentence.',
    aim: 'Picture a conversation you might have today. Rehearse one brief pause to listen before answering.',
    practice:
      'Choose a real conversation. Feel your feet in the pause, then listen for something you might have missed.',
    question: 'When could you try that pause today?',
    hint: 'Pick one ordinary exchange. The next time you feel ready to interrupt, give the speaker another moment.',
    sequence: [
      [14, 'seatA', extra],
      [30, 'breathA'],
      [62, 'lifeA'],
      [96, 'lifeB'],
      [136, 'lifeC'],
    ],
  },
  {
    key: 'pass',
    title: 'Count passing thoughts',
    minutes: 7,
    source: [31, 585],
    why: 'Counting draws attention to the transition between thoughts. Even a rough boundary is worth noticing.',
    aim: 'Keep the breath in the background. Count each thought once and let its story pass.',
    practice:
      'Count thoughts as they appear. If you get drawn into a story, feel one breath and begin again.',
    question: 'Could you notice one thought giving way to another?',
    hint: 'When it’s difficult to tell where a thought ends, wait until a new one is clear and start there.',
    sequence: [
      [15, 'breathA'],
      [49, 'fieldA', extra],
      [88, 'changeA'],
      [134, 'changeC'],
      [184, 'passA'],
      [232, 'passB', extra],
      [286, 'passC'],
      [350, 'passA'],
    ],
  },
  {
    key: 'space',
    title: 'Notice the gap',
    minutes: 8,
    source: [31, 607],
    why: 'The count helped you find where one thought ends. Now give that moment your attention without trying to prolong it.',
    aim: 'Count a few thoughts. Let the counting fall away and notice the interval before the next thought begins.',
    practice:
      'Notice a thought ending. Stay curious about what happens just before the next one begins.',
    question: 'Did you notice even a brief gap?',
    hint: 'Thoughts can follow each other quickly. Just noticing a transition is a useful start.',
    sequence: [
      [14, 'breathA'],
      [54, 'fieldA', extra],
      [100, 'changeA'],
      [151, 'passA'],
      [201, 'passB', extra],
      [247, 'spaceA'],
      [306, 'spaceB'],
      [363, 'spaceC'],
      [414, 'spaceB', extra],
    ],
  },
  {
    key: 'switch',
    title: 'Shift your attention',
    minutes: 9,
    source: [36, 592],
    why: 'The inbreath and outbreath give you a familiar rhythm for moving between two skills you’ve already learned.',
    aim: 'Recall the wish for others and the quiet between thoughts. Turn outward on the inbreath and inward on the outbreath.',
    practice:
      'Let attention move between people and the quiet within, in time with your natural breathing.',
    question: 'Could you shift attention in both directions?',
    hint: 'Keep breathing naturally. A glimpse of each direction is enough, even if the timing is uneven.',
    sequence: [
      [14, 'breathA'],
      [52, 'selfA'],
      [91, 'closeA', extra],
      [130, 'everyoneA'],
      [172, 'everyoneC', extra],
      [218, 'passA'],
      [266, 'spaceA'],
      [316, 'switchA', extra],
      [353, 'switchB'],
      [412, 'switchC'],
      [472, 'switchB'],
    ],
  },
  {
    key: 'together',
    title: 'Hold both in view',
    minutes: 10,
    source: [36, 886],
    why: 'Once you can alternate, notice whether one experience can stay in the background as the other comes forward.',
    aim: 'Shift between concern for others and inner quiet. Notice whether a little of one remains as you turn to the other.',
    practice:
      'Keep a trace of quiet as you open to others, then a trace of connection as you turn inward.',
    question: 'Could you sense both at once, even briefly?',
    hint: 'Moving easily between the two is already progress. You can keep alternating wherever that feels more natural.',
    sequence: [
      [14, 'breathA'],
      [49, 'selfA'],
      [92, 'closeA', extra],
      [133, 'everyoneA'],
      [188, 'passA'],
      [239, 'spaceA'],
      [286, 'spaceB', extra],
      [332, 'switchB'],
      [380, 'switchC', extra],
      [415, 'togetherA'],
      [479, 'togetherB'],
      [537, 'togetherC'],
    ],
  },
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
const source = ([day, time]) => 'https://www.youtube.com/watch?v=' + videos[day] + '&t=' + time + 's';
export const course = lessons.map((l, index) => ({
  ...l,
  index,
  number: String(index + 1).padStart(2, '0'),
  source: source(l.source),
  chapter:
    index < 7
      ? 'Steady attention'
      : index < 12
        ? 'Caring for others'
        : index < 16
          ? 'Thoughts and reactions'
          : 'Bringing it together',
}));
const daily = {
  key: 'daily',
  daily: true,
  chapter: 'Course complete',
  title: 'Daily practice',
  minutes: 10,
  aim: 'Settle into your seat, widen your concern to others and return to the quiet between thoughts. Let the two overlap.',
  why: 'Revisit the same sequence each day. Return to the breath whenever you lose the thread.',
  hint: 'Try a single pause before replying in a conversation today. See if you can listen and stay aware of your own reaction.',
  sequence: [
    [15, 'seatB'],
    [51, 'scanA'],
    [93, 'fieldA'],
    [141, 'selfA'],
    [194, 'closeA'],
    [244, 'everyoneA'],
    [299, 'passA'],
    [364, 'spaceA'],
    [435, 'switchB'],
    [506, 'togetherA'],
    [552, 'togetherC'],
  ],
  source: source([36, 1022]),
};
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
export function describe(step) {
  if (step === steps) return { ...daily, step, stage: 'Daily practice' };
  if (!Number.isInteger(step) || step < 0 || step >= steps) throw new RangeError('No such lesson');
  const l = course[Math.floor(step / 2)],
    light = step % 2 === 1;
  return { ...l, step, light, stage: light ? 'Practice' : 'Learn', aim: light ? l.practice : l.aim };
}
export function makePlan(step) {
  const lesson = describe(step);
  const total = lesson.minutes * 60;
  const schedule = [[0, 'arrive'], ...lesson.sequence, [total - 10, 'leave']];
  const track = schedule
    .filter(([, , mode]) => !lesson.light || mode !== extra)
    .map(([at, key]) => ({ at, key, text: cues[key] }));
  return { total, track, phases: [{ start: 0 }] };
}
export function cueAt(plan, t) {
  return plan.track.findLastIndex((c) => c.at <= t);
}
export function cueText(cue, prefs) {
  if (prefs.guide !== 'voice' || prefs.volume === 0) {
    if (cue.key === 'arrive')
      return 'Sit comfortably and rest your hands. Keep the screen in easy view for the next prompt.';
    if (cue.key === 'leave') return 'Feel the seat beneath you. Take a moment to look around the room.';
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
