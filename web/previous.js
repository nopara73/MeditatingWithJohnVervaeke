// A saved session in the previous release must resume at the same cue, even
// where a lesson now runs longer. These schedules are only used on migration.
import { classicEnd, oldSkillIndex, oldSkillTitle } from './classic.js';

const prior = [
  [
    'breath',
    2,
    [
      [14, 'breathA'],
      [46, 'breathC'],
      [80, 'breathB', true],
    ],
  ],
  [
    'name',
    2,
    [
      [13, 'breathA'],
      [33, 'nameA'],
      [55, 'nameB'],
      [83, 'nameC', true],
    ],
  ],
  [
    'seat',
    3,
    [
      [15, 'seatA', true],
      [32, 'seatB'],
      [73, 'seatC'],
      [122, 'breathA'],
    ],
  ],
  [
    'scan',
    3,
    [
      [14, 'seatA', true],
      [30, 'scanA'],
      [74, 'scanB'],
      [116, 'scanC'],
    ],
  ],
  [
    'field',
    4,
    [
      [14, 'seatA', true],
      [30, 'scanA'],
      [74, 'fieldA'],
      [122, 'fieldB', true],
      [158, 'fieldC'],
    ],
  ],
  [
    'tally',
    4,
    [
      [15, 'breathA'],
      [43, 'fieldA', true],
      [78, 'tallyA'],
      [146, 'tallyB'],
      [185, 'tallyC', true],
    ],
  ],
  [
    'fresh',
    4,
    [
      [14, 'breathA', true],
      [31, 'tallyA'],
      [91, 'freshA'],
      [127, 'freshB', true],
      [177, 'freshC'],
    ],
  ],
  [
    'self',
    4,
    [
      [14, 'seatA', true],
      [30, 'breathA'],
      [79, 'selfA'],
      [147, 'selfB'],
      [191, 'selfC', true],
    ],
  ],
  [
    'close',
    5,
    [
      [14, 'breathA'],
      [46, 'selfA'],
      [82, 'selfB', true],
      [112, 'closeA'],
      [174, 'closeB'],
      [225, 'closeC'],
    ],
  ],
  [
    'stranger',
    5,
    [
      [14, 'breathA', true],
      [32, 'selfA'],
      [87, 'closeA'],
      [132, 'strangerA'],
      [180, 'strangerB', true],
      [229, 'strangerC'],
    ],
  ],
  [
    'friction',
    5,
    [
      [14, 'breathA', true],
      [32, 'selfA'],
      [82, 'closeA'],
      [137, 'frictionA'],
      [172, 'frictionB'],
      [213, 'frictionC'],
      [252, 'breathA'],
    ],
  ],
  [
    'everyone',
    6,
    [
      [15, 'breathA'],
      [45, 'selfA'],
      [86, 'closeA'],
      [135, 'strangerA'],
      [192, 'everyoneA'],
      [245, 'everyoneB', true],
      [294, 'everyoneC'],
    ],
  ],
  [
    'ask',
    5,
    [
      [14, 'seatA', true],
      [30, 'breathA'],
      [81, 'askA'],
      [139, 'askB'],
      [180, 'askC', true],
      [236, 'askA'],
    ],
  ],
  [
    'change',
    6,
    [
      [14, 'seatA', true],
      [30, 'breathA'],
      [86, 'nameA', true],
      [122, 'changeA'],
      [169, 'changeB'],
      [224, 'changeC'],
      [285, 'changeA'],
    ],
  ],
  [
    'response',
    6,
    [
      [14, 'breathA'],
      [55, 'fieldA', true],
      [97, 'changeA'],
      [148, 'responseA'],
      [206, 'responseB', true],
      [262, 'responseC'],
      [309, 'changeC', true],
    ],
  ],
  [
    'life',
    3,
    [
      [14, 'seatA', true],
      [30, 'breathA'],
      [62, 'lifeA'],
      [96, 'lifeB'],
      [136, 'lifeC'],
    ],
  ],
  [
    'pass',
    7,
    [
      [15, 'breathA'],
      [49, 'fieldA', true],
      [88, 'changeA'],
      [134, 'changeC'],
      [184, 'passA'],
      [232, 'passB', true],
      [286, 'passC'],
      [350, 'passA'],
    ],
  ],
  [
    'space',
    8,
    [
      [14, 'breathA'],
      [54, 'fieldA', true],
      [100, 'changeA'],
      [151, 'passA'],
      [201, 'passB', true],
      [247, 'spaceA'],
      [306, 'spaceB'],
      [363, 'spaceC'],
      [414, 'spaceB', true],
    ],
  ],
  [
    'switch',
    9,
    [
      [14, 'breathA'],
      [52, 'selfA'],
      [91, 'closeA', true],
      [130, 'everyoneA'],
      [172, 'everyoneC', true],
      [218, 'passA'],
      [266, 'spaceA'],
      [316, 'switchA', true],
      [353, 'switchB'],
      [412, 'switchC'],
      [472, 'switchB'],
    ],
  ],
  [
    'together',
    10,
    [
      [14, 'breathA'],
      [49, 'selfA'],
      [92, 'closeA', true],
      [133, 'everyoneA'],
      [188, 'passA'],
      [239, 'spaceA'],
      [286, 'spaceB', true],
      [332, 'switchB'],
      [380, 'switchC', true],
      [415, 'togetherA'],
      [479, 'togetherB'],
      [537, 'togetherC'],
    ],
  ],
  [
    'daily',
    10,
    [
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
  ],
];

export const validPrevious = (step) => Number.isInteger(step) && step >= 0 && step <= 40;
// Version 3 had two sessions per skill. Version 4 inserts one independent
// breath session before the first distraction exercise.
export const quietStep = 2;
export function fromPairStep(step) {
  return Number.isInteger(step) && step >= quietStep ? step + 1 : step;
}
export function mappedStep(step) {
  return fromPairStep(pairedStep(step));
}
export function pairedStep(step) {
  if (!validPrevious(step)) return 0;
  if (step === 40) return classicEnd - 1;
  const [key] = prior[Math.floor(step / 2)];
  return 2 * oldSkillIndex(key === 'together' ? 'switch' : key) + (step % 2);
}
export function previousLesson(step, current) {
  const [key, minutes, sequence] = prior[Math.floor(step / 2)];
  const title =
    key === 'daily'
      ? 'Daily practice'
      : key === 'together'
        ? 'Hold both in view'
        : oldSkillTitle(current.index);
  return {
    ...current,
    key,
    minutes,
    title,
    previous: true,
    focusAt: null,
    reading: null,
    sections: null,
    aim: 'Finish the session you saved in the previous course. Your next session will use the new timing.',
    why: 'Your remaining time is saved. Sit upright with your feet flat and your hands resting on your thighs.',
    // The first recorded cue follows in just 13 seconds. Restore the hand
    // position on the saved-session screen and use the first slot for the eyes.
    sequence: [[0, 'settle'], ...sequence.filter(([, , extra]) => !current.light || !extra)],
  };
}
