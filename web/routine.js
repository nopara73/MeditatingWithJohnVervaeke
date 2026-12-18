import { cues } from './cues.js';
import { source } from './curriculum.js';
import { additions, compactAdditions, readings, exercises } from './exercises.js';
export { additions };

// Preserve old in-flight daily timings, even if movement and reading were enabled.
const extra = 'learn';
const root = [
  [14, 'settle'],
  [30, 'centre'],
  [47, 'centerFeel', extra],
  [64, 'scanA'],
  [84, 'scanB'],
  [111, 'scanC'],
  [135, 'release', extra],
  [158, 'ground'],
];
const classicAdditions = compactAdditions.map((a, i) => ({
  ...a,
  cues: [
    [
      [0, 'walkStart'],
      [26, 'walkWeight'],
      [56, 'walkStep'],
      [95, 'walkMove'],
      [135, 'walkTurn'],
      [183, 'walkBreath'],
      [225, 'walkFlow'],
      [273, 'walkStop'],
    ],
    [
      [0, 'standStart'],
      [26, 'standBall'],
      [53, 'standOpen'],
      [77, 'standOpen'],
      [100, 'position'],
      [118, 'standTurn'],
      [161, 'standFlow'],
      [192, 'standEnd'],
      [209, 'standClose'],
    ],
    [
      [0, 'sitMove'],
      [24, 'sitOpen'],
      [48, 'sitOpen'],
      [72, 'sitSweep'],
      [103, 'sitStill'],
      [143, 'sitSink'],
    ],
    [
      [0, 'toneStart'],
      [22, 'toneLow'],
      [49, 'toneHigh'],
      [74, 'tonePair'],
      [105, 'toneEnd'],
    ],
    [
      [0, 'readStart'],
      [36, 'readFeel'],
      [75, 'readAgain'],
      [109, 'readNext'],
      [152, 'readView'],
      [195, 'readAct'],
      [230, 'readEnd'],
    ],
  ][i],
}));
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
  [402, 'inquire'],
  [460, 'passA'],
  [512, 'passB', true],
  [569, 'spaceA'],
  [644, 'gapFeel'],
  [715, 'before'],
  [794, 'fallback'],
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
  [432, 'wider'],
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
  [601, 'askDeep'],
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
    aim: 'Count each new thought once. When the pause between thoughts becomes clear, let the count go and stay with the pause.',
    why: 'If a story takes you away, label it and notice how it changes. Return to your breathing until steady, then start again.',

    cues: observe,
  },
  {
    key: 'care',
    title: 'Widen your concern',
    source: [11, 1437],
    end: 'help',
    aim: 'Start with yourself, then include a friend, a passerby, someone from a small disagreement and finally everyone.',
    why: 'Notice which roles you assign each person and yourself. Let those expectations loosen. Leave the memory if it upsets you.',
    cues: care,
  },
  {
    key: 'combine',
    title: 'Change direction',
    source: [36, 1072],
    end: 'bridge',
    aim: 'As you breathe in, wish everyone well. As you breathe out, notice the pause between thoughts.',
    why: 'Let the breath set the pace. If you lose track, follow one breath at your belly. Return to the wish on the next breath in.',
    cues: alternate,
  },
  {
    key: 'observe',
    title: 'Catch the first hint',
    source: [31, 655],
    end: 'intention',
    aim: 'If a sensation interrupts you, explore how it changes. Later, notice the first hint of a new thought.',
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
      [810, 'fallback'],
    ],
  },
  {
    key: 'care',
    title: 'Picture a passerby',
    source: [11, 1552],
    end: 'listen',
    aim: 'After yourself and a friend, picture the last person you passed on the street. Wish them well and gradually include everyone.',
    why: 'Notice how your view changes when you see a passerby as someone with a whole life of their own. Let that recognition widen.',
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
    aim: 'As your belly expands, wish everyone well. As it settles, notice the pause between thoughts.',
    why: 'If you lose track, follow one breath at your belly and resume the wish on the next breath in.',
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
    aim: 'Ask “Who am I?” Acknowledge each answer with a silent thank you. Ask again, leaving room for a different response.',
    why: 'Pictures and sensations can be replies. If a story takes over, name it, follow two breaths and ask again.',
    cues: inquiry,
  },
];

function savedDaily(raw) {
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
      aim: 'Recall your balance. Follow the belly through two breaths and notice how their pace changes.',
      why: 'A short sit keeps the habit going on a busy day. Your usual length and optional exercises will return next time.',
      hint: cues.bridge,
      source: source([1, 2214]),
      sequence: [...settle.filter(([at]) => at < 220), [222, 'alert'], [260, 'bridge']],
      sections: [{ start: 0, title: 'A short return' }],
    };
  const enabled = classicAdditions.filter((a) => r.additions.includes(a.id));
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
  section(offset, 'Settle into the chair');
  section(offset + root.find(([, key]) => key === 'scanA')[0], 'Scan down three lines');
  section(offset + settle.find(([, key]) => key === 'rhythm')[0], 'Follow your belly');
  sequence.push([offset, 'upright']);
  for (const [at, key, extra] of settle) if (!extra || !r.sparse) sequence.push([offset + at, key]);
  // Extra minutes go to the main practice, never to the instructions for getting seated.
  const stamp = (t) => offset + t + Math.round((Math.max(0, t - 330) / 530) * (r.minutes - 15) * 60);
  const overlap = item.key === 'combine' && r.overlap;
  const focus = overlap
    ? [
        ...item.cues.filter(([at]) => at < 660),
        [700, 'togetherA'],
        [756, 'togetherB'],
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
          why: 'Keep breathing naturally. If the wish fades on the breath out, notice that. Begin again on the next breath in.',
        }
      : {}),
    reading: reading ? { start: offset - reading.minutes * 60, pair: readings[day] } : null,
  };
}
const opening = [
  [14, 'settle'],
  [30, 'balanceRecall'],
  [50, 'centerFeel', true],
  [70, 'frontMap'],
  [109, 'backMap'],
  [148, 'coreMap'],
  [187, 'joinRoot'],
  [214, 'wholeFlow'],
  [251, 'freshDetail'],
  [305, 'ownWatch', true],
];
const dailyPrompts = {
  selfRole: 'selfLens',
  closeC: 'roleFriend',
  roles: 'roleOther',
  askB: 'askThank',
  askC: 'askImage',
  allow: 'gapParts',
};
// Use the later practice once it has been taught. Keep the earlier
// timestamps intact for people returning to a recording from edition 4.
function trainedPractice(day, overlap) {
  const item = cycle[day];
  if (item.key === 'combine')
    return [
      ...item.cues.filter(([t]) => t < 660),
      ...(overlap
        ? [
            [700, 'togetherA'],
            [735, 'togetherB'],
            [766, 'togetherC'],
            [790, 'weaveBoth'],
            [814, 'weaveFree'],
          ]
        : item.cues.filter(([t]) => t >= 660)),
    ];
  if (item.key === 'observe')
    return [
      [340, 'arise'],
      [378, 'inquiryFresh'],
      [420, day === 0 ? 'inquiryAgain' : 'inquiryTaste', true],
      [461, 'inquiryEnd'],
      [494, 'passA'],
      [543, 'spaceA'],
      [603, 'gapFeel', true],
      [666, 'pauseSeed'],
      [713, 'pauseMine'],
      [758, 'pauseEdge', true],
      [810, 'pauseRecover'],
    ];
  if (item.key === 'care')
    return [
      [335, 'selfA'],
      [375, 'roleBeing', true],
      [415, 'closeA'],
      [455, 'roleUse', true],
      [494, 'strangerA'],
      [533, 'roleOther', day !== 4],
      [572, 'frictionA'],
      [612, 'frictionB'],
      [645, 'frictionC'],
      [679, 'everyoneA'],
      [722, 'wider'],
      [771, 'allLife'],
      [815, 'openWish'],
    ];
  return [
    [342, 'askA'],
    [402, 'askThank'],
    [460, 'askImage', true],
    [511, 'askBody', true],
    [566, 'askBright'],
    [625, 'askDeep'],
    [687, 'askWait'],
    [744, 'askReturn', true],
    [803, 'askQuiet'],
  ];
}

export function dailyLesson(raw, saved = false, compact = false) {
  if (saved) return savedDaily(raw);
  const r = routineSettings(raw),
    day = r.count % cycle.length;
  const item = cycle[day];
  if (r.short)
    return {
      ...savedDaily(r),
      sequence: [
        [14, 'settle'],
        [30, 'balanceRecall'],
        [57, 'wholeRecall'],
        [85, 'quickRoot'],
        [120, 'rootTouch'],
        [153, 'wholeFlow'],
        [194, 'freshDetail'],
        [229, 'ownWatch'],
        [260, 'bridge'],
      ],
    };
  const overlap = item.key === 'combine' && r.overlap;
  const focus = !compact
    ? trainedPractice(day, overlap)
    : overlap
      ? [
          ...item.cues.filter(([at]) => at < 660),
          [700, 'togetherA'],
          [756, 'togetherB'],
          [809, 'togetherC'],
        ]
      : item.cues;
  const stamp = (t) => t + Math.round((Math.max(0, t - 330) / 530) * (r.minutes - 15) * 60);
  const sequence = opening.filter(([, , reminder]) => !reminder || !r.sparse);
  for (const [t, k, reminder] of focus) {
    if (reminder && r.sparse) continue;
    const key = dailyPrompts[k] ?? k;
    sequence.push([stamp(t), key]);
  }
  if (!compact) sequence.push([stamp(276), 'flowMomentum']);
  const reading = r.additions.includes('read');
  if (!compact && !r.sparse) sequence.push([r.minutes * 60 - 63, 'promisesEnd']);
  sequence.push([r.minutes * 60 - 40, reading ? 'steady' : item.end]);
  const sections = [
    { start: 30, title: 'Find your balance' },
    { start: 70, title: 'Trace the three paths' },
    { start: 214, title: 'Widen attention' },
    { start: 305, title: 'Follow your breath' },
    { start: stamp(focus[0][0]), title: item.key === 'combine' ? 'Widen your concern' : item.title },
  ];
  if (item.key === 'combine') {
    sections.push(
      { start: stamp(470), title: 'Count new thoughts' },
      { start: stamp(516), title: 'Notice the pause' },
      { start: stamp(563), title: 'Change direction' },
    );
    if (overlap) sections.push({ start: stamp(700), title: 'Hold both in view' });
  }
  return {
    ...item,
    hint: reading ? cues.readChoose : cues[item.end],
    daily: true,
    day,
    overlap,
    source: source(item.source),
    sparse: r.sparse,
    ...(overlap
      ? {
          title: 'Hold both in view',
          source: source([36, 881]),
          aim: 'Keep the wish for everyone in the background as you breathe out and notice the pause.',
          why: 'Notice how much of the wish stays with you. If it fades, begin again with the next breath in.',
        }
      : {}),
    ...exercises({ minutes: r.minutes, sections, sequence }, r.additions, {}, day, compact),
  };
}
