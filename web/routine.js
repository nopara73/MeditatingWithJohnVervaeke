import { source } from './curriculum.js';

// These are short, optional versions of the later exercises. Their time is
// additional to the sit. A change of posture always gets its own transition.
export const additions = [
  {
    id: 'walk',
    title: 'Slow walking',
    minutes: 5,
    intro:
      'Clear a short path near a chair. Keep your eyes open. Feel your weight settle onto one foot before taking a small step with the other. Ordinary turns are fine.',
    demos: [
      [82, 86, 'First steps'],
      [84, 128, 'Turning'],
      [85, 88, 'Footwork'],
      [91, 83, 'Adding the arms'],
    ],
    cues: [
      [0, 'walkStart'],
      [26, 'walkWeight'],
      [56, 'walkStep'],
      [95, 'walkMove'],
      [135, 'walkTurn'],
      [183, 'walkBreath'],
      [225, 'walkFlow'],
      [273, 'walkStop'],
    ],
  },
  {
    id: 'stand',
    title: 'Standing movement',
    minutes: 4,
    intro:
      'Begin with soft knees and rounded arms. Let a small turn of your hips carry your hands. John demonstrates the longer sequence and the circular arm movements.',
    demos: [
      [55, 166, 'Standing posture'],
      [55, 430, 'Opening and closing'],
      [55, 790, 'Turning from the hips'],
    ],
    cues: [
      [0, 'standStart'],
      [26, 'standBall'],
      [53, 'standOpen'],
      [86, 'position'],
      [118, 'standTurn'],
      [161, 'standFlow'],
      [192, 'standEnd'],
      [209, 'standClose'],
    ],
  },
  {
    id: 'seated',
    title: 'Seated movement',
    minutes: 3,
    intro:
      'Move your hands apart and back. Let that same movement continue in your attention as your hands settle. This version keeps the breathing natural throughout.',
    demos: [
      [65, 356, 'Hand movements'],
      [65, 761, 'Full demonstration'],
    ],
    cues: [
      [0, 'sitMove'],
      [31, 'sitOpen'],
      [72, 'sitSweep'],
      [103, 'sitStill'],
      [143, 'sitSink'],
    ],
  },
  {
    id: 'voice',
    title: 'Two notes',
    minutes: 2,
    intro:
      'John alternates a low “Om” with a slightly higher “One”. Feel the first sound in your body and hear the second reach into the room. You can also imagine the sounds.',
    demos: [[74, 352, 'Hear John chant']],
    cues: [
      [0, 'toneStart'],
      [22, 'toneLow'],
      [49, 'toneHigh'],
      [74, 'tonePair'],
      [105, 'toneEnd'],
    ],
  },
  {
    id: 'read',
    title: 'Reflective reading',
    minutes: 4,
    intro:
      'After sitting, read two short passages aloud. Notice which words hold your attention, then picture an ordinary moment seen through those words. You can use your own book.',
    demos: [
      [45, 1036, 'How to read this way'],
      [45, 1923, 'A second reading'],
    ],
    cues: [
      [0, 'readStart'],
      [36, 'readFeel'],
      [75, 'readAgain'],
      [109, 'readNext'],
      [152, 'readView'],
      [195, 'readAct'],
      [230, 'readEnd'],
    ],
  },
];

// Original pairs of verse and prose. People can also bring their own text.
const readings = [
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

export const durations = [15, 20, 25, 30];
export function routineSettings(raw) {
  return {
    count: Number.isSafeInteger(raw?.count) && raw.count >= 0 ? raw.count : 0,
    minutes: durations.includes(raw?.minutes) ? raw.minutes : 15,
    additions: additions
      .filter((a) => Array.isArray(raw?.additions) && raw.additions.includes(a.id))
      .map((a) => a.id),
    short: raw?.short === true,
    overlap: raw?.overlap === true,
    sparse: raw?.sparse === true,
  };
}

// Keep the opening familiar. Counting breaths has served its purpose by now.
const settle = [
  [16, 'centre'],
  [38, 'welcome', true],
  [60, 'scanA'],
  [86, 'scanB'],
  [112, 'scanC'],
  [140, 'release', true],
  [165, 'ground'],
  [192, 'rhythm'],
  [235, 'alert'],
  [290, 'reset', true],
];
const observe = [
  [340, 'investigate'],
  [402, 'process', true],
  [460, 'passA'],
  [512, 'passB', true],
  [569, 'spaceA'],
  [644, 'allow', true],
  [715, 'before'],
  [794, 'fallback', true],
];
const care = [
  [335, 'selfA'],
  [376, 'selfRole', true],
  [416, 'closeA'],
  [455, 'closeC', true],
  [500, 'strangerA'],
  [548, 'roles'],
  [596, 'frictionA', true],
  [632, 'frictionC', true],
  [670, 'everyoneA'],
  [721, 'wider'],
  [780, 'everyoneC'],
];
const alternate = [
  [330, 'selfA'],
  [362, 'closeA', true],
  [399, 'everyoneA'],
  [432, 'everyoneC', true],
  [470, 'passA'],
  [516, 'spaceA'],
  [563, 'switchB'],
  [605, 'switchC'],
  [662, 'switchSlow', true],
  [730, 'switchRest', true],
  [793, 'switchLong'],
];
const inquiry = [
  [342, 'askA'],
  [398, 'askB'],
  [466, 'askC', true],
  [530, 'askD'],
  [601, 'askA'],
  [685, 'askE'],
  [756, 'alert', true],
  [810, 'steady', true],
];
export const cycle = [
  {
    key: 'observe',
    title: 'Watch thoughts pass',
    source: [31, 578],
    end: 'use',
    aim: 'Let thoughts come and go. Notice where one ends and the next begins.',
    why: 'Step back by counting a few thoughts. Drop the count when you can sense the intervals between them.',
    hint: 'Next time you pick up an everyday object, notice how you handle it.',
    cues: observe,
  },
  {
    key: 'care',
    title: 'Widen your concern',
    source: [11, 1437],
    end: 'help',
    aim: 'Start with yourself and a friend. Let the same wish reach people you barely know.',
    why: 'When a familiar role comes to mind, leave room for something you have yet to learn about that person.',
    hint: 'Choose one small thing you can do for someone today.',
    cues: care,
  },
  {
    key: 'combine',
    title: 'Change direction',
    source: [36, 1072],
    end: 'bridge',
    aim: 'Move between care for others and the pause between thoughts. Keep your breathing easy.',
    why: 'Practise changing direction with the breath. Take several breaths each way or reverse the order if that feels easier.',
    hint: 'Leave a little space before you reply in your next conversation.',
    cues: alternate,
  },
  {
    key: 'observe',
    title: 'Notice the first hint',
    source: [31, 655],
    end: 'intention',
    aim: 'Follow a sensation as it changes. Then look for the moment a thought starts to form.',
    why: 'It’s enough to notice a transition. If you find yourself trying to stop a thought, return to the breath and start again.',
    hint: 'Notice one impulse just before you act on it today.',
    cues: [
      [339, 'senseA'],
      [387, 'senseB', true],
      [442, 'senseC'],
      [499, 'passA'],
      [566, 'spaceA'],
      [621, 'spaceB', true],
      [688, 'before'],
      [754, 'allow'],
      [810, 'fallback', true],
    ],
  },
  {
    key: 'care',
    title: 'Beyond familiar faces',
    source: [11, 1552],
    end: 'listen',
    aim: 'Picture a familiar stranger. Stay interested in their life as you widen the circle.',
    why: 'When the wider circle starts to feel distant, try going back to just one person.',
    hint: 'Give someone you see often a chance to surprise you.',
    cues: [
      [336, 'selfA'],
      [395, 'closeA'],
      [443, 'closeB', true],
      [501, 'strangerA'],
      [553, 'strangerB', true],
      [606, 'strangerC'],
      [664, 'everyoneA'],
      [713, 'room', true],
      [763, 'wider'],
      [813, 'careReturn', true],
    ],
  },
  {
    key: 'combine',
    title: 'Find an easy rhythm',
    source: [36, 559],
    end: 'action',
    aim: 'Let attention move out and back with the breath. Give each direction the time it needs.',
    why: 'An easy shift can take a long time to learn. A brief sense of the other direction is enough.',
    hint: 'Take one natural breath before switching tasks today.',
    cues: [
      ...alternate.filter(([at]) => at < 660),
      [663, 'switchFree'],
      [730, 'switchRest', true],
      [795, 'switchLong'],
    ],
  },
  {
    key: 'inquire',
    title: 'Stay with a question',
    source: [16, 756],
    end: 'intention',
    aim: 'Ask “Who am I?” Notice the answers that appear, then gently ask again.',
    why: 'Stay with the curiosity behind the question, even after the familiar answers run out.',
    hint: 'Notice one role you step into today. What else could you bring to it?',
    cues: inquiry,
  },
];

export function dailyLesson(raw) {
  const r = routineSettings(raw);
  const day = r.count % cycle.length;
  const item = cycle[day];
  if (r.short)
    return {
      daily: true,
      short: true,
      key: 'short',
      day,
      title: 'A short return',
      minutes: 5,
      aim: 'Settle, feel a few breaths and begin again. Your next session stays in place.',
      why: 'A short sit keeps the habit going on a busy day. Your usual length and optional exercises will return next time.',
      hint: 'Your place in the rotation is saved.',
      source: source([1, 2214]),
      sequence: [...settle.filter(([at]) => at < 220), [222, 'alert'], [260, 'bridge']],
      sections: [{ start: 0, title: 'A short return' }],
    };
  const enabled = additions.filter((a) => r.additions.includes(a.id));
  const sections = [],
    sequence = [];
  let offset = 0;
  const section = (start, title) => sections.push({ start, title });
  const append = (a) => {
    section(offset, a.title);
    for (const [at, key] of a.cues) sequence.push([offset + at, key]);
    offset += a.minutes * 60;
  };
  for (const a of enabled.filter((a) => a.id !== 'read')) append(a);
  // Use the last 30 seconds of the standing block to move to the chair.
  const standing = enabled.filter((a) => a.id === 'walk' || a.id === 'stand').at(-1);
  if (standing) {
    const start = sections.find((s) => s.title === standing.title).start;
    const transition = start + standing.minutes * 60 - 30;
    for (const cue of sequence) {
      if (cue[0] >= start && cue[0] < transition + 30)
        cue[0] = start + Math.round((cue[0] - start) * 0.85);
    }
    sequence.push([transition, 'sitDown']);
  }
  section(offset, 'Settle into your seat');
  sequence.push([offset, 'arrive']);
  for (const [at, key, extra] of settle) if (!extra || !r.sparse) sequence.push([offset + at, key]);
  // Extra minutes go to the main practice, never to the instructions for getting seated.
  const stamp = (t) => offset + t + Math.round((Math.max(0, t - 330) / 530) * (r.minutes - 15) * 60);
  const overlap = item.key === 'combine' && r.overlap;
  const focus = overlap
    ? [
        ...item.cues.filter(([at]) => at < 660),
        [700, 'togetherA'],
        [756, 'togetherB', true],
        [809, 'togetherC'],
      ]
    : item.cues;
  section(stamp(focus[0][0]), item.key === 'combine' ? 'Widen your concern' : item.title);
  if (item.key === 'combine') {
    section(stamp(470), 'Notice the gap');
    section(stamp(563), 'Change direction');
    if (overlap) section(stamp(700), 'Hold both in view');
  }
  for (const [at, key, extra] of focus) if (!extra || !r.sparse) sequence.push([stamp(at), key]);
  offset += r.minutes * 60;
  sequence.push([offset - 40, item.end]);
  const reading = enabled.find((a) => a.id === 'read');
  if (reading) append(reading);
  return {
    ...item,
    daily: true,
    day,
    overlap,
    source: source(item.source),
    minutes: offset / 60,
    sit: r.minutes,
    enabled,
    sequence,
    sections,
    sparse: r.sparse,
    ...(overlap
      ? {
          title: 'Hold both in view',
          source: source([36, 881]),
          aim: 'As you shift attention, see whether a trace of one direction stays with the other.',
          why: 'Only explore this when switching feels easy. You can return to simple alternation at any time.',
        }
      : {}),
    reading: reading ? { start: offset - reading.minutes * 60, pair: readings[day] } : null,
  };
}
