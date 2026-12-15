import { cues } from './cues.js';
import { source, root } from './curriculum.js';

// These are short, optional versions of the later exercises. Their time is
// additional to the sit. A change of posture always gets its own transition.
export const additions = [
  {
    id: 'walk',
    title: 'Slow walking',
    minutes: 5,
    intro:
      'Clear a short, level path beside your chair. Keep your eyes open and your arms loose. Shift your weight side to side, then walk back and forth, right foot first. Stop before turning.',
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
      'Stand near a chair with your eyes open, feet hip width apart and knees soft. Move your palms together and apart. Rest them on your belly before turning gently from the hips.',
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
      'Sit upright on a chair with both feet flat and eyes open. Move your palms apart to shoulder width, then bring them back together. Lower your hands to your thighs.',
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
      'Sit with your eyes open. Sing one short, low “Om” and wait. At the cue, sing “One” a little higher. When asked to alternate, leave one quiet breath between sounds.',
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
      'Read the three lines on the screen aloud. At the next passage, listen for the word you stress most in its last sentence.',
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

// Each reading starts with three lines of verse, followed by one prose passage.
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
const settle = [...root, [186, 'rhythm'], [235, 'alert'], [290, 'reset', true]];
const observe = [
  [340, 'investigate'],
  [402, 'witness', true],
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
  [584, 'frictionA'],
  [609, 'frictionB'],
  [642, 'frictionC'],
  [670, 'everyoneA'],
  [721, 'wider'],
  [780, 'everyoneC'],
];
const alternate = [
  [330, 'selfA'],
  [362, 'closeA'],
  [399, 'everyoneA'],
  [432, 'everyoneC', true],
  [470, 'passA'],
  [516, 'spaceA'],
  [563, 'switchB'],
  [605, 'switchC'],
  [662, 'switchSlow', true],
  [730, 'switchRest'],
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
    aim: 'Count each new thought once. At the cue, stop counting and notice the pause after each thought.',
    why: 'If a story carries you away, follow one breath at your belly. Return to the end of the next thought.',

    cues: observe,
  },
  {
    key: 'care',
    title: 'Widen your concern',
    source: [11, 1437],
    end: 'help',
    aim: 'Picture the last friend you spoke to. Widen the wish from that friend to everyone in the world.',
    why: 'Picture the last friend you spoke to, then the last person you passed on the street. At each cue, extend the wish to the next person.',
    cues: care,
  },
  {
    key: 'combine',
    title: 'Change direction',
    source: [36, 1072],
    end: 'bridge',
    aim: 'As you breathe in, wish everyone well. As you breathe out, notice the pause between thoughts.',
    why: 'Let your breathing stay natural. If you lose the rhythm, feel one full breath under your right hand. Return to the wish on the next breath in.',
    cues: alternate,
  },
  {
    key: 'observe',
    title: 'Catch the first hint',
    source: [31, 655],
    end: 'intention',
    aim: 'During the sit, feel the pressure of your left hand on your thigh. Later, notice the first hint of a new thought.',
    why: 'When the thought count stops, listen for the moment before words form. If you drift, feel one breath at your belly.',
    cues: [
      [339, 'senseA'],
      [387, 'senseB'],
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
    title: 'Picture a passerby',
    source: [11, 1552],
    end: 'listen',
    aim: 'Picture the last person you passed on the street. Wish them well, then include everyone on your street.',
    why: 'Picture the person arriving home. Silently say “May you be well.” For the whole street, use “May we all be well.”',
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
    title: 'Follow the rhythm',
    source: [36, 559],
    end: 'action',
    aim: 'Feel your hand move out as you wish everyone well. As it moves back, notice the pause between thoughts.',
    why: 'Keep the same direction on every breath. If you lose track, follow one breath at your belly and resume the wish on the next breath in.',
    cues: [
      ...alternate.filter(([at]) => at < 660),
      [663, 'switchFree'],
      [730, 'switchRest'],
      [795, 'switchLong'],
    ],
  },
  {
    key: 'inquire',
    title: 'Stay with one question',
    source: [16, 756],
    end: 'intention',
    aim: 'Ask “Who am I?” Hear the first answer once. Feel one full breath at your belly, then ask again.',
    why: 'Wait for the answer as you follow the movement of your right palm. If you start explaining, finish the current word and return to your belly.',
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
      aim: 'Rest your right palm over your belly button. Compare how far your hand moves on two breaths.',
      why: 'A short sit keeps the habit going on a busy day. Your usual length and optional exercises will return next time.',
      hint: cues.bridge,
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
  section(offset, 'Find your balance');
  section(offset + root.find(([, key]) => key === 'scanA')[0], 'Scan down three lines');
  section(offset + settle.find(([, key]) => key === 'rhythm')[0], 'Follow your belly');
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
    section(stamp(470), 'Count new thoughts');
    section(stamp(516), 'Notice the pause');
    section(stamp(563), 'Change direction');
    if (overlap) section(stamp(700), 'Hold both in view');
  }
  for (const [at, key, extra] of focus) if (!extra || !r.sparse) sequence.push([stamp(at), key]);
  offset += r.minutes * 60;
  const reading = enabled.find((a) => a.id === 'read');
  sequence.push([offset - 40, reading ? 'steady' : item.end]);
  if (reading) append(reading);
  return {
    ...item,
    hint: reading ? cues.readAct : cues[item.end],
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
          aim: 'Wish everyone well as you breathe in. As you breathe out, notice how much of that wish remains in the pause.',
          why: 'Keep the direction fixed. At the last cue, return to the wish on the inbreath and the pause on the outbreath.',
        }
      : {}),
    reading: reading ? { start: offset - reading.minutes * 60, pair: readings[day] } : null,
  };
}
