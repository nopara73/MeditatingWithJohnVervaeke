import { cues } from './cues.js';

export const practices = {
  vipassana: {
    title: 'Vipassana',
    symbol: 'peak',
    subtitle: 'Insight meditation',
    intro: 'Follow the breath and explore the quiet spaces between thoughts.',
    about:
      'Begin with the sensations of breathing. If something else takes centre stage, give it a gentle name like “planning”. Get curious about how it feels and changes. Separate thoughts from sensations and notice your reactions. If it fades or you wander again, come back to the breath.',
    deeper:
      'Once settled, ease your effort and lightly count passing thoughts. When you can sense the gaps, put down the count and explore the quiet itself. Stay curious about the very first stirrings of a thought. Return to basic breath awareness any time.',
    day: 31,
  },
  metta: {
    title: 'Metta',
    symbol: 'flower',
    subtitle: 'Loving-kindness',
    intro: 'Open to yourself and others with a quiet wish for well-being.',
    about:
      'Settle with a few breaths. Slowly repeat a wish for happiness and health for yourself, someone close, a neutral person, someone difficult and finally everyone. Notice how the relationship feels in your body.',
    deeper:
      'What role do you give yourself? What role do you give the other person? Explore the possibility of more in both of you. There is no need to force affection or forgiveness. If distracted, take a few breaths and start again with the same person.',
    day: 11,
  },
  prajna: {
    title: 'Prajna',
    symbol: 'sun',
    subtitle: 'Integrated awareness',
    intro: 'Bring the depth of Vipassana and the openness of Metta into each breath.',
    about:
      'First recall the widest Metta you know. Next turn to the quiet between thoughts. With a natural inhale, open towards all beings. With the exhale, settle into the space between thoughts. You can reverse the pairing if it feels more natural.',
    deeper:
      'Begin with a glimpse of each. Leave the breath alone. Over time the inner quiet may remain as you open out, and openness may remain as you turn in. Continue to practise Vipassana and Metta separately. This sit assumes familiarity with both.',
    day: 36,
  },
  questing: {
    title: 'Questing',
    symbol: 'leaf',
    subtitle: 'Meditative inquiry',
    intro: 'Stay with a familiar question and let each answer lead a little deeper.',
    about:
      'After a few minutes of attention to the breath, ask “Who am I?” Let a name, a memory, an image or a felt sense arise. Welcome it with gratitude. Ask the question again, through that answer.',
    deeper:
      'Let even an insight pass. Stay open to the unfamiliar. If you lose the question, return to the breath, then ask again. You can use this practice occasionally to renew your sense of wonder.',
    day: 16,
  },
  timer: {
    title: 'Open timer',
    symbol: 'bell',
    subtitle: 'Self-led meditation',
    intro: 'Set aside uninterrupted time for a practice of your own.',
    about:
      'Choose your length and settle in. You can keep the opening and closing bells, use a soundscape or stay in complete silence. There are no spoken prompts or additional stages in this mode.',
    deeper: 'You can hide the clock from the session controls. A gentle time indicator will remain.',
    day: 1,
  },
};

export const cycle = ['vipassana', 'metta', 'prajna', 'vipassana', 'metta', 'prajna', 'questing'];

export const steps = {
  walk: [
    'Mindful walking',
    'walk',
    82,
    'Use a clear space and keep your eyes open. Stay balanced over the pelvis. Take slow heel-first steps, transferring weight from the hips. Inhale drawing back, exhale moving forward. Keep a chair nearby if you need support. Learn the turns from the demonstration.',
  ],
  standing: [
    'Standing qigong',
    'tree',
    55,
    'Start upright with soft knees. Move through Embracing the Tree, opening and closing, warming the belly, the orbit and Reeling Silk. Finish with the settling waves down the body. Watch the movement demonstration before practising.',
  ],
  seated: [
    'Seated qigong',
    'wave',
    65,
    'An adapted transition from movement to stillness. Let hand gestures grow still. With each breath expand awareness in all directions, then gather and descend through the head, throat, heart, solar plexus, belly and seat. This version leaves out breath holds.',
  ],
  centre: [
    'Centre',
    'stones',
    1,
    'Find a supported, upright seat. Let the knees rest level with or below the hips. Rock gently forward and back, then side to side, with smaller movements until balanced. Do the same with the head. Relax and remember how being centred feels.',
  ],
  root: [
    'Root',
    'tree',
    3,
    'Starting at the crown, follow the front, back and interior of the body down to the seat. At each stop, listen to sensation, loosen, allow the feeling to unfold and release. Imagine three roots joining in the earth. In a shorter sit, trace the central path alone.',
  ],
  flow: [
    'Flow',
    'wave',
    6,
    'Sense the breath across and inside your belly. Gradually include the chest, shoulders and back. Notice movement, pressure and temperature, feeling the torso as one field. Let the lower abdomen stay in focus as the rest remains present.',
  ],
  focus: [
    'Focus',
    'leaf',
    9,
    'Renew your interest in the next breath. Count each complete cycle while the breath stays central. If you lose the thread, recall what continuity felt like, gently name the distraction, and start again. Let the count fall away when attention carries itself.',
  ],
  chant: [
    'Om & One',
    'bell',
    74,
    'Voice a low Om on one exhale. Feel it resonate in the chest as it closes into a hum. Inhale naturally. Sound One slightly higher on the next exhale, with a sense of connection. Keep alternating, then settle into silence. Skip this if it feels overstimulating.',
  ],
  integrate: [
    'Integration',
    'sun',
    26,
    'Before opening your eyes, choose one commitment. Consider how you care for life, use possessions, speak, relate to sexuality or approach altered states. Bring awareness into the next ordinary action. A missed opportunity can be a reminder to begin again.',
  ],
};

export const extras = { walk: 5, standing: 7, seated: 3, chant: 2 };
export const defaults = {
  practice: 'vipassana',
  minutes: 15,
  guide: 'voice',
  ambience: 'off',
  voice: 'willow',
  volume: 80,
  environment: 28,
  bells: true,
  clock: true,
  auto: true,
  extras: [],
};
export const guideNames = { voice: 'Guided', bells: 'Bells only', silent: 'No cues' };
export const soundNames = { off: 'None', rain: 'Soft rain', ocean: 'Ocean waves', haze: 'Deep hum' };

export const lessons = [
  [1, 'Finding your centre', 'AdL9Yd0lB_k', 645, 'Posture, attention and a friendly return.'],
  [3, 'Finding your root', 'qsE_XxfFQ0w', 864, 'Follow three paths towards stability.'],
  [6, 'Finding your flow', 'quJgxBZoNfc', 869, 'Feel the whole breathing torso.'],
  [9, 'Finding your focus', 'SkQW3e0SOu8', 651, 'Find gentle and continuous concentration.'],
  [11, 'Metta contemplation', 'IXWB60QaAVA', 1275, 'Explore kindness and the roles we assume.'],
  [16, 'Meditative questing', 'TIXdtrSk5RQ', 677, 'Ask a familiar question with fresh attention.'],
  [21, 'Inquiring mindfulness', 'A_3p0cMsSn0', 260, 'Explore distractions using five factors.'],
  [26, 'Integration', '0SnhiF4fYTY', 1397, 'Make a promise you can take into the day.'],
  [31, 'Deepening Vipassana', 'oszQ5QL11W8', 428, 'Notice the quiet between thoughts.'],
  [36, 'Prajna', 'O8rZNE0hVyA', 592, 'Join inward attention and outward openness.'],
  [45, 'Lectio divina', 'j_dUgJCja48', 1075, 'A four-part practice of contemplative reading.'],
  [55, 'Standing qigong', 'OWiANJeO_yc', 166, 'Stay centred in movement.'],
  [65, 'Seated qigong', 'H9-OOklMJCY', 761, 'Move from gesture to stillness.'],
  [74, 'Chanting', 'XEwIXVhK3p4', 352, 'Use Om and One to enter silence.'],
  [82, 'Walking meditation I', 'pBn_Sqv5N_g', 236, 'Learn the step, pivot and transfer of weight.'],
  [84, 'Walking meditation II', '9iptXZW3JD8', 128, 'Practise turning in both directions.'],
  [85, 'Walking meditation III', 'BMqbW0M6VUw', 88, 'Coordinate turns and the upper body.'],
  [91, 'Walking meditation IV', 'fE0A5zHzAms', 199, 'Add the optional Brush Knees arm movements.'],
];
export function source(day, full = false) {
  const row = lessons.find((item) => item[0] === day);
  return 'https://www.youtube.com/watch?v=' + row[2] + (full ? '' : '&t=' + row[3] + 's');
}

export function normalize(input = {}) {
  if (!input || typeof input !== 'object') input = {};
  const result = { ...defaults };
  for (const [key, list] of Object.entries({
    practice: practices,
    guide: guideNames,
    ambience: soundNames,
    voice: { willow: 1, cedar: 1 },
  })) {
    if (typeof input[key] === 'string' && Object.hasOwn(list, input[key])) result[key] = input[key];
  }
  for (const key of ['clock', 'bells', 'auto'])
    if (typeof input[key] === 'boolean') result[key] = input[key];
  for (const key of ['volume', 'environment', 'minutes']) {
    if (Number.isInteger(input[key]))
      result[key] = Math.max(
        key === 'minutes' ? 5 : 0,
        Math.min(key === 'minutes' ? 120 : 100, input[key]),
      );
  }
  result.extras = Object.keys(extras).filter(
    (k) => Array.isArray(input.extras) && input.extras.includes(k),
  );
  return result;
}

export function describe(id) {
  if (practices[id]) {
    const p = practices[id];
    return { id, name: p.title, art: p.symbol, day: p.day, description: p.about, more: p.deeper };
  }
  const [name, art, day, description] = steps[id];
  return { id, name, art, day, description };
}

// The times are editorial allocations. Longer sits keep a larger proportion of silence.
function foundation(m) {
  if (m < 8) return [25, 40, 25, 25, 40];
  if (m < 12) return [60, 90, 60, 50, 60];
  if (m < 17) return [90, 150, 90, 90, 60];
  if (m < 25) return [120, 180, 120, 90, 90];
  return [120, 270, 150, 120, 120];
}
function mainCues(p, seconds) {
  const brief = seconds < 230;
  switch (p) {
    case 'metta':
      return brief
        ? ['follow', 'self', 'friend', 'neutral', 'conflict', 'all']
        : ['follow', 'wander', 'wish', 'self', 'friend', 'neutral', 'conflict', 'all', 'allLife'];
    case 'prajna':
      return brief
        ? ['follow', 'wide', 'inward', 'join', 'easy']
        : ['follow', 'wander', 'wide', 'inward', 'join', 'easy', 'overlap', 'silence'];
    case 'questing':
      return brief
        ? ['follow', 'quest', 'answer', 'wonder']
        : ['follow', 'wander', 'quest', 'answer', 'wonder', 'returnQuest'];
    default:
      return brief
        ? ['follow', 'wander', 'inquiry', 'silence']
        : ['follow', 'wander', 'inquiry', 'inquiryEnd', 'deep', 'gap', 'quiet', 'restart'];
  }
}

export function makePlan(input) {
  const { minutes: m, practice: p, extras: added } = normalize(input);
  const phases = [];
  const track = [];
  let cursor = 0;
  function add(id, seconds, keys) {
    const phase = { ...describe(id), start: cursor, seconds };
    phases.push(phase);
    // Every clip has room to finish. Leave additional quiet at the end of each phase.
    keys.forEach((key, i) => {
      const at = Math.floor((i * seconds) / (keys.length + 0.35));
      track.push({ key, text: cues[key], at: cursor + at, phase: phases.length - 1 });
    });
    cursor += seconds;
  }
  if (p === 'timer') add(p, m * 60, []);
  else {
    const [centre, root, flow, focus, end] = foundation(m);
    const core = m * 60 - centre - root - flow - focus - end;
    if (added.includes('walk'))
      add('walk', extras.walk * 60, ['beginWalk', 'step', 'turn', 'move', 'endWalk']);
    if (added.includes('standing'))
      add('standing', extras.standing * 60, [
        'stand',
        'ball',
        'belly',
        'orbit',
        'opening',
        'silk',
        'sky',
      ]);
    if (added.includes('seated'))
      add('seated', extras.seated * 60, ['seated', 'seatedBody', 'seatedMind', 'levels']);
    add('centre', centre, m < 8 ? ['shortSeat'] : ['settle', 'centre', 'head']);
    add(
      'root',
      root,
      m < 8
        ? ['contact', 'rootOut']
        : m < 12
          ? ['rootIn', 'rootTrace', 'rootOut']
          : ['scan', 'front', 'back', 'core', 'roots'],
    );
    add('flow', flow, m < 8 ? ['shortFlow'] : ['flow', 'expand', 'field']);
    add(
      'focus',
      focus,
      m < 8 ? ['focus'] : m < 12 ? ['count', 'release'] : ['focus', 'count', 'release'],
    );
    if (added.includes('chant')) add('chant', extras.chant * 60, ['chant', 'one', 'both', 'ending']);
    add(p, core, mainCues(p, core));
    add('integrate', end, end < 60 ? ['promise', 'finish'] : ['promise', 'integrate', 'finish']);
    track.at(-1).at = cursor - 16;
  }
  return { phases, track, total: cursor };
}

export function timeAt(plan, seconds) {
  const phase = Math.max(
    0,
    plan.phases.findLastIndex((s) => seconds >= s.start),
  );
  const cue = plan.track.findLastIndex((c) => seconds >= c.at);
  return { phase, cue, step: plan.phases[phase], prompt: plan.track[cue] };
}
export const clock = (s) =>
  [Math.floor(s / 60), Math.floor(s % 60)].map((n) => String(n).padStart(2, '0')).join(':');
export const duration = (s) =>
  s < 60 ? s + ' sec' : s % 60 ? Math.floor(s / 60) + 'm ' + (s % 60) + 's' : s / 60 + ' min';
