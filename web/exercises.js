import { fullWalk, continuousStand, fullSeat } from './forms.js';
// The introductory drills also serve saved timers from earlier releases.
// New daily routines use the complete sequences below.
const descriptions = [
  {
    id: 'walk',
    title: 'Slow walking',
    minutes: 5,
    intro:
      'Clear a level path for three small steps. Look along the path. Stop and turn in small steps at each end. Finish beside the chair, facing the path, before reading.',
    demos: [
      [82, 191, 'First steps'],
      [84, 128, 'Turning'],
      [85, 88, 'Footwork'],
      [91, 83, 'Adding the arms'],
    ],
  },
  {
    id: 'stand',
    title: 'Standing movement',
    minutes: 4,
    intro:
      'Stand beside the chair with your eyes open and feet shoulder width apart. Each time you lift your hands, lower them to your sides in the same movement. Rest between movements. Let your arms swing loosely as you turn.',
    demos: [
      [55, 267, 'Standing posture'],
      [55, 430, 'Opening and closing'],
      [55, 790, 'Turning from the hips'],
    ],
  },
  {
    id: 'seated',
    title: 'Seated movement',
    minutes: 3,
    intro:
      'Sit upright with eyes open. Circle your hands at each level, resting them on your thighs between movements. Then make the same journey with attention alone. Breathe normally throughout.',
    demos: [
      [65, 356, 'Hand movements'],
      [65, 761, 'Full demonstration'],
    ],
  },
  {
    id: 'voice',
    title: 'Two notes',
    minutes: 2,
    intro:
      'After the seated opening, sing a low “Om.” Close your lips into a hum. Let that draw your attention inward. Sing “One” higher at the cue and open your attention to the room.',
    demos: [[74, 352, 'Hear John chant']],
  },
  {
    id: 'read',
    title: 'Reflective reading',
    minutes: 4,
    intro:
      'Read the three lines on the screen aloud. Notice the word that catches your attention. Let the next passage change how you see the first.',
    demos: [
      [45, 1036, 'How to read this way'],
      [45, 1923, 'A second reading'],
    ],
  },
];

// Each reading starts with three lines of verse, followed by one prose passage.
export const readings = [
  [
    'The kettle falls silent.\nA sparrow on the sill\nwas singing all along.',
    'When the loudest thing in the room stops, what else can you hear?',
  ],
  [
    'Two bowls on the table.\nI turn the chipped edge\ntowards my own chair.',
    'A small kindness can pass between two people without either of them finding words for it.',
  ],
  [
    'A stone in the shallows.\nI can see the water\nby the way it moves around it.',
    'Sometimes the first thing I notice about a habit is the little effort it takes to go against it.',
  ],
  [
    'Halfway down the stairs\nthe smell of toast\nbrings me back to the house.',
    'What brings you back to the place where you are, in the middle of a busy day?',
  ],
  [
    'The bus pulls away.\nIn every lit window\na different evening begins.',
    'Someone I know only by sight is the person somebody else has been waiting for all day.',
  ],
  [
    'In the dark window\na face and a streetlight\ncome into focus by turns.',
    'How much of the room can you still see while you look closely at a single thing?',
  ],
  [
    'The path through the grass\nends at a bench\nfacing the long way home.',
    'If you let an old question stay open for another day, what might you notice on the way?',
  ],
];

// Reuse the complete lessons in the combined practice. These are
// natural-breath adaptations. Every physical gesture finishes at rest.
export const seatedSequence = [
  [0, 'sitMove'],
  [15, 'sitOpen'],
  [30, 'sitFace'],
  [45, 'sitThroat'],
  [60, 'sitHeart'],
  [75, 'sitRibs'],
  [90, 'sitCircle'],
  [105, 'sitBase'],
  [120, 'sphereRoute'],
  [148, 'sphereLower'],
];
export const readingSequence = [
  [0, 'readStart'],
  [22, 'readCatch'],
  [42, 'readBody'],
  [62, 'readLive'],
  [82, 'readChange'],
  [102, 'proseCatch'],
  [121, 'proseBody'],
  [140, 'proseLive'],
  [160, 'proseChange'],
  [182, 'readTogether'],
  [207, 'readChoose'],
  [230, 'readEnd'],
];
// The same movement blocks appear first as lessons and later in the routine.
// A learner may be following the text. Every walking cue ends by the chair.
const blocks = {
  walk: [
    [0, 'walkStart'],
    [23, 'walkWeight'],
    [47, 'tripRule'],
    [72, 'walkStep'],
    [120, 'walkAlign'],
    [144, 'walkLink'],
    [165, 'walkTime'],
    [185, 'walkRoot'],
    [231, 'walkTogether'],
    [279, 'walkBack'],
  ],
  stand: [
    [0, 'standStart'],
    [20, 'standReady'],
    [39, 'standRound'],
    [58, 'standLow'],
    [78, 'standHeart'],
    [97, 'standBelly'],
    [128, 'standSpine'],
    [150, 'standTurn'],
    [169, 'standFlow'],
    [188, 'standClose'],
    [206, 'standBack'],
    [223, 'standCore'],
  ],
  seated: seatedSequence,
  voice: [
    [0, 'toneBegin'],
    [24, 'toneGround'],
    [49, 'toneHigh'],
    [71, 'tonePair'],
    [101, 'toneQuiet'],
  ],
  read: readingSequence,
};
// The earlier blocks remain available for introductory drills and old timers.
export const compactAdditions = descriptions.map((a) => ({ ...a, cues: blocks[a.id] }));
export const continuousVoice = {
  minutes: 5,
  cues: [
    [0, 'toneBegin'],
    [22, 'toneLimit'],
    [44, 'toneShape'],
    [69, 'toneShapeHigh'],
    [91, 'toneCheck'],
    [114, 'toneStream'],
    [192, 'toneEndless'],
    [267, 'toneSense'],
  ],
};
export const fullReading = {
  minutes: 7,
  cues: [
    [0, 'readStart'],
    [22, 'readIntent'],
    [50, 'readCatch'],
    [77, 'readBody'],
    [105, 'readLive'],
    [133, 'readChange'],
    [161, 'proseCatch'],
    [188, 'proseBody'],
    [215, 'proseLive'],
    [242, 'proseChange'],
    [269, 'readAgainBoth'],
    [296, 'readSecond'],
    [321, 'bookBody'],
    [346, 'readTogether'],
    [368, 'readChoose'],
    [390, 'readThanks'],
    [410, 'readEnd'],
  ],
};
const advanced = {
  walk: {
    ...fullWalk,
    intro:
      'Clear a level path for four small steps with room to turn at each end. Practise the inward turn, then add the alternating brushes. Return to the chair before reading.',
    demos: [
      [82, 312, 'Weight transfer'],
      [85, 161, 'Turn across the path'],
      [91, 243, 'Coordinate the arms'],
      [91, 445, 'Change hands'],
      [91, 645, 'Turn with the arms'],
    ],
  },
  stand: {
    ...continuousStand,
    intro:
      'Begin in the springy stance. Link the rounded arms, warmth, rising arc, openings, eight breaths of reeling and four closing sweeps. End with your arms at rest.',
    demos: [
      [55, 267, 'Stance'],
      [55, 431, 'Contact and the rising arc'],
      [55, 605, 'Opening with sound'],
      [55, 810, 'Turn and exchange hands'],
      [59, 611, 'The four pairs'],
      [55, 916, 'Closing sweeps'],
    ],
  },
  seated: {
    ...fullSeat,
    intro:
      'Begin with four rounds of opening and gathering. Move down through five levels with the hands and seven with attention. Release the breath whenever you need to. Stop and breathe normally if lightheaded.',
  },
  voice: {
    ...continuousVoice,
    intro:
      'Sing the low and high notes on consecutive breaths. Keep a comfortable pitch. Stop the sound and breathe normally if lightheaded.',
  },
  read: {
    ...fullReading,
    intro:
      'Read both passages aloud. Revisit the poem in light of the prose, then the prose in light of the poem. Bring one insight into your day.',
  },
};
export const additions = descriptions.map((a) => ({ ...a, ...advanced[a.id] }));
export const additionalMinutes = additions.reduce((sum, a) => sum + a.minutes, 0);
export const quietSit = [
  [14, 'settle'],
  [30, 'balanceRecall'],
  [54, 'centerFeel', 'learn'],
  [75, 'ownOpen'],
  [112, 'pauseRoot', 'learn'],
  [163, 'rootShort'],
  [208, 'ownFlow'],
  [262, 'freshDetail', 'learn'],
  [298, 'ownWatch'],
];
export const seatedPractice = [
  ...quietSit,
  [365, 'arise'],
  [405, 'curiosity'],
  [455, 'ownFlow'],
  [517, 'inquire'],
  [572, 'enough'],
  [624, 'freeReturn'],
  [674, 'quiet', 'learn'],
];

export function exercises(sit, ids, overrides = {}, readingIndex = 0, compact = false) {
  const enabled = compactAdditions
    .filter((a) => ids.includes(a.id))
    .map((a) => {
      const script = overrides[a.id];
      if (Array.isArray(script) || compact) return { ...a, cues: script ?? a.cues, compact: true };
      if (script) return { ...a, ...script };
      return additions.find((item) => item.id === a.id);
    });
  const sequence = [],
    sections = [];
  let offset = 0;
  function append(a, lastStanding = false) {
    sections.push({ start: offset, title: a.title });
    for (const [at, key, mode] of a.cues)
      sequence.push([offset + (lastStanding && a.compact ? Math.round(at * 0.85) : at), key, mode]);
    offset += a.minutes * 60;
    if (lastStanding) sequence.push([offset - 30, 'sitDown']);
  }
  const standing = enabled.filter((a) => ['walk', 'stand'].includes(a.id));
  for (const a of enabled.filter((a) => ['walk', 'stand', 'seated'].includes(a.id)))
    append(a, a === standing.at(-1));
  const start = offset;
  const sound = enabled.find((a) => a.id === 'voice');
  const read = enabled.find((a) => a.id === 'read');
  sections.push({ start, title: 'Settle into the chair' });
  sequence.push([start, 'upright']);
  const shift = (at) => at + start + (sound && at >= 296 ? sound.minutes * 60 : 0);
  // After the four foundations, sounds lead back into unhurried observation.
  if (sound) {
    offset = start + 296;
    append(sound);
  }
  for (const [at, key, mode] of sit.sequence) sequence.push([shift(at), key, mode]);
  for (const s of sit.sections ?? []) if (s.start > 0) sections.push({ ...s, start: shift(s.start) });
  sections.sort((a, b) => a.start - b.start);
  offset = start + sit.minutes * 60 + (sound ? sound.minutes * 60 : 0);
  const reading = read ? { start: offset, pair: readings[readingIndex % readings.length] } : null;
  if (read) append(read);
  sequence.sort(([a], [b]) => a - b);
  return { enabled, sit: sit.minutes, minutes: offset / 60, sequence, sections, reading };
}
