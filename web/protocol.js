import { attempts } from './forms.js';
import { cues } from './cues.js';
import { course } from './curriculum.js';
import { dailyLesson } from './routine.js';
export { course };

export const defaults = { voice: 'willow', guide: 'voice', bells: true, clock: true, volume: 80 };
export const voiceNames = { willow: 'Willow', cedar: 'Cedar' };
export const modes = { voice: 'Voice', bells: 'Bells only', silent: 'Silent' };
export const fmt = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
// Number the sessions in teaching order. A skill can have an extra quiet
// sit without changing which exercise the next session teaches.
export const sessions = course
  .flatMap(({ quietPass, ...lesson }) => {
    const practice = { ...lesson, light: true, title: lesson.practiceTitle, guidance: 'Fewer prompts' };
    const passes = [{ ...lesson, light: false }, practice];
    if (quietPass) passes.push({ ...practice, ...quietPass, guidance: 'Even fewer prompts' });
    return passes;
  })
  .map((lesson, step) => ({ ...lesson, step }));
export const steps = sessions.length;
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
  return { ...sessions[step] };
}

export function makePlan(step, routine) {
  return planFor(describe(step, routine));
}

const headings = {
  upright: 'Sit clear of the backrest',
  align: 'Level your chin',
  hips: 'Balance front to back',
  sides: 'Balance from side to side',
  nod: 'Balance your head',
  tilt: 'Let your head settle',
  sink: 'Release extra tension',
  memorize: 'Remember the feeling',
  centerAgain: 'Find your balance',
  balanceRecall: 'Recall your balance',
  centerFeel: 'Remember your balance',
  wholeRecall: 'Remember your balance',
  rootMethod: 'Soften and release',
  pauseRoot: 'Pause along the way',
  rootEyes: 'Trace the front',
  backSkull: 'Trace the back',
  coreHead: 'Trace the middle',
  joinRoot: 'Connect all three paths',
  rootRecall: 'Feel the support',
  rootShort: 'Feel the support',
  frontMap: 'Trace the front',
  backMap: 'Trace the back',
  coreMap: 'Trace the middle',
  paths: 'Trace the three paths',
  ownOpen: 'Find balance and trace the paths',
  wholeFlow: 'Widen your attention',
  ownFlow: 'Widen your attention',
  ownWatch: 'Follow your breathing',
  countAnchor: 'Count whole breaths',
  freeFocus: 'Leave the count behind',
  freeReturn: 'Return to the breath',
  arise: 'Stay with your breath',
  curiosity: 'Explore what comes up',
  senseA: 'Notice an interruption',
  moodA: 'Notice a feeling',
  selfLens: 'Notice your role',
  roleFriend: 'Notice both roles',
  openWish: 'Let the words fade',
  wider: 'Include everyone',
  spaceWarm: 'Return to the breath',
  reviewLife: 'Recall the last time',
  reflection: 'Take this into the day',
  followReturn: 'Return to the room',
  returnRoom: 'Return to the room',
  gapLook: 'Notice the pause',
  switchB: 'Change direction',
  switchSlow: 'Switch without words',
  centre: 'Find your balance',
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
  changeA: 'If words interrupt you',
  investigate: 'If a thought takes over',
  passA: 'Count new thoughts',
  spaceA: 'Notice the pause',
};
// Build the guide and the player's current instruction from the same cues.
// The reduced pass keeps the same landmarks even when a reminder is omitted.
function lessonSections(lesson, track) {
  if (lesson.sections) return lesson.sections;
  if (lesson.previous) return [{ start: 0, title: lesson.title }];
  const sections = [
    { start: 0, title: track[0].key === 'upright' ? 'Find your balance' : 'Settle into the chair' },
  ];
  for (const { at, key } of track) {
    if (!at || at > lesson.focusAt) continue;
    const title = at === lesson.focusAt ? course[lesson.index].title : headings[key];
    if (title && sections.at(-1).title !== title) sections.push({ start: at, title });
  }
  return sections;
}
export const hasVoice = (prefs) => prefs.guide === 'voice' && prefs.volume > 0;

// A learner reading the prompts needs to see the next one. The exercise,
// timestamps and cue IDs stay the same when the audio setting changes.
const screenText = {
  seatEyes:
    'Read this first. Open your hands as you inhale. Exhale and shut your eyes as palms meet. Lower your hands, then look at the screen.',
  seatPrep:
    'Read each instruction through before moving. Begin and end each round with eyes open, hands on your thighs. Look back at the screen between rounds.',
  settle:
    'Keep your eyes open. Breathe naturally. Rest your gaze on the words and follow each new instruction.',
  leave: 'Look up from the screen and slowly look around the room. Take a moment before getting up.',
  toneBegin:
    'Keep your eyes open. Sing a low ohm on one easy breath out. Close your lips and let the hum continue.',
  readStart: 'Read the three lines on screen aloud, taking your time.',
  walkStart:
    'Stand beside your chair, feet hip width apart. Keep your eyes open. Look along the path while moving. Read only when stopped by the chair.',
};
// The last change of position determines where a learner can rest. Every
// individual exercise starts and finishes there, including the arm movements.
const positions = {
  upright: 'upright',
  walkStart: 'walk',
  standStart: 'stand',
  sitDown: 'upright',
  sitMove: 'upright',
  toneStart: 'upright',
  arrive: 'chair',
};
const movements = new Set([
  'centerAgain',
  'balanceRecall',
  'hips',
  'sides',
  'nod',
  'tilt',
  'standRound',
  'standEase',
  'standRise',
  'standLow',
  'standHeart',
  'standSilk',
  'standSilkBack',
  'standSoft',
  'sitCircle',
  'sitHeart',
  'sitFace',
  'sitRibs',
  'sitThroat',
  'sitBase',
  'walkHeel',
  'walkLeft',
  'walkRock',
  'walkHip',
  'walkHipLeft',
  'walkLink',
  'walkAlign',
  'walkCurve',
  'walkArc',
  'walkArcBack',
  'walkBrush',
  'walkBrushBack',
  'walkTime',
  'walkWeight',
  'standBall',
  'standOpen',
  'standTurn',
  'standFlow',
  'sitOpen',
  'sitDown',
]);
// Each trip ends at its starting position. A resumed trip needs enough
// time for both turns and the return, even when the words are brief.
const trips = new Set([
  'walkStep',
  'walkMove',
  'walkTurn',
  'walkBreath',
  'walkFlow',
  'walkLanes',
  'walkDraw',
  'walkNatural',
  'walkRoot',
  'walkTogether',
]);
function postureAt(plan, t) {
  return positions[plan.track.findLast((c) => c.at <= t && positions[c.key])?.key] ?? 'chair';
}
export function restAt(plan, t) {
  const position = postureAt(plan, t);
  if (position === 'upright') return cues.upright;
  if (position === 'walk')
    return 'Stop beside your chair facing the path. Let your arms rest at your sides.';
  if (position === 'stand') return 'Face forward beside your chair. Let both arms hang at your sides.';
  return cues.arrive;
}
export function planFor(lesson, prefs = defaults) {
  const total = lesson.minutes * 60;
  const schedule = [...lesson.sequence];
  if (schedule[0][0] !== 0) schedule.unshift([0, lesson.key === 'breath' ? 'arrive' : 'upright']);
  if (!lesson.reading) schedule.push([total - 10, 'leave']);
  const spoken = hasVoice(prefs);
  const track = schedule
    .filter(([, , mode]) => !lesson.light || mode !== 'learn')
    .sort(([a], [b]) => a - b)
    .map(([at, key]) => ({
      at,
      key,
      movement: movements.has(key) || trips.has(key) || attempts.has(key),
      text: spoken ? cues[key] : (screenText[key] ?? cues[key]),
    }));
  const sections = lessonSections(lesson, track);
  const sitStart = track.find((c) => c.key === 'settle').at;
  const sitEnd = lesson.reading?.start ?? total - 10;
  const reading = lesson.reading && {
    ...lesson.reading,
    change: track.find((c) => ['readNext', 'proseCatch'].includes(c.key))?.at,
    revisit: track.find((c) => c.key === 'readAgainBoth')?.at,
    reply: track.find((c) => c.key === 'readSecond')?.at,
  };
  return {
    total,
    track,
    sections,
    spoken,
    sitStart,
    sitEnd,
    reading,
    phases: [{ start: 0 }],
  };
}
// Give a movement enough time for the complete instruction and the return
// to rest. A late resume waits for the next prompt instead of rushing a lift.
export function restOnResume(plan, t, index = cueAt(plan, t)) {
  const cue = plan.track[index];
  if (!cue.movement) return false;
  const remaining = (plan.track[index + 1]?.at ?? plan.total) - t;
  const minimum = attempts.has(cue.key)
    ? Math.max(14, plan.track[index + 1].at - cue.at - 9)
    : trips.has(cue.key)
      ? 30
      : 14;
  return t - cue.at >= 10 || remaining < minimum;
}
export function instructionAt(plan, t) {
  const cue = plan.track[cueAt(plan, t)];
  const section = plan.sections.findLast((s) => s.start <= t);
  const title =
    {
      arrive: 'Settle into the chair',
      tripRule: 'Three steps each way',
      walkTime: 'One step with the breath',
      standLink: 'Join the stance and arc',
      standSpread: 'Open and gather',
      standQuiet: 'Lead the whole sequence',
      standFinish: 'Four closing sweeps',
      silkRun: 'Eight breaths of reeling',
      silkContinue: 'Reel a continuous thread',
      seatCaution: 'Breathe at your own pace',
      seatSeam: 'Link the five levels',
      seatQuiet: 'From opening to descent',
      seatMind: 'Move attention alone',
      walkOutTurn: 'Turn across the path',
      walkBoth: 'Turn at both ends',
      walkThread: 'Carry the arms through the turn',
      walkContinuous: 'Two continuous trips',
      walkUnity: 'Walk the full sequence',
      readAgainBoth: 'Return to the poem',
      readSecond: 'Read the prose again',
      walkBack: 'Return to rest',
      walkStop: 'Return to rest',
      joinChest: 'Feel one movement',
      walkCurve: 'Practise the curve',
      walkAlign: 'Align your knee and foot',
      standBelly: 'Feel four breaths',
      sphereRoute: 'Move your attention alone',
      sphereLower: 'Follow the remaining levels',
      freshStart: 'When to return to the breath',
      openRoles: 'Look beyond familiar roles',
      readCatch: 'Notice one word',
      readNext: 'Read the second passage',
      proseBody: 'Picture the second passage',
      readBody: 'Feel your response',
      readLive: 'Try the perspective',
      readChange: 'What changes?',
      proseCatch: 'Read the second passage',
      proseChange: 'What does this passage reveal?',
      proseLive: 'Imagine the next encounter',
      readTogether: 'Bring the passages together',
      readChoose: 'Choose one action',
      settle: 'Settle in',
      welcome: 'Relax your shoulders',
      sitDown: 'Take a seat',
      release: 'Adjust only if you drift',
      ground: 'Feel the chair and floor',
      recall: 'Return to your belly',
      reset: 'Return to your belly',
      steady: 'Follow one breath',
      quiet: 'Follow your breathing',
      askE: 'Return to your belly',
      frictionC: 'Return to your belly',
      everyoneA: 'Include your street',
      everyoneB: 'Include your whole town',
      wider: 'Include everyone',
      passB: 'Count new thoughts',
      room: 'Include the next street',
      roles: 'Picture a passerby',
      closeC: 'Picture a friend',
      frictionB: 'After a disagreement',
      strangerB: 'Picture a passerby',
      strangerC: 'Picture a passerby',
      gapParts: 'Explore the pause',
      togetherA: 'Look for quiet in the background',
      togetherB: 'Notice any remaining goodwill',
      togetherC: 'Let the two overlap',
      before: 'Catch the first hint',
      bridge: 'In your next conversation',
      listen: 'In your next conversation',
      use: 'When you pick up a cup',
      intention: 'When you reach for your phone',
      help: 'When someone helps you',
      action: 'At the next doorway',
      leave: 'Finish the sit',
      readEnd: 'Finish the reading',
    }[cue.key] ??
    headings[cue.key] ??
    section.title;
  return { title, text: cue.text, key: cue.key };
}

// Derive the setup from the actual timeline, including a saved session with
// optional movement before the sit and reading after it.
export function setup(plan, t = 0) {
  const { track, spoken, reading } = plan;
  if (t >= plan.total - 10) return 'Eyes open. Stay seated until the timer ends.';
  if (reading && t >= reading.start) return 'Keep your eyes open. Follow the passage on screen.';
  if (t < plan.sitStart) {
    const position = postureAt(plan, t);
    if (position === 'upright' && t >= plan.sitStart - 14)
      return spoken
        ? 'Start with your eyes open. Close them at the cue to find your balance by feel.'
        : 'Keep your eyes open to read. Soften your gaze and feel your balance as you move.';
    if (position === 'walk')
      return spoken
        ? 'Keep your eyes open and look along the path as you walk.'
        : 'Keep your eyes open. Look along the path. Stop beside your chair to read.';
    if (position === 'stand')
      return 'Keep your eyes open. Let your arms rest at your sides between rounds.';
    if (position === 'upright' && track.some((c) => c.key === 'seatPrep')) {
      return spoken
        ? 'Start with eyes open. Reopen them after every palm press and spread. Breathe out whenever you need to.'
        : 'Start with eyes open. Read each round first. Reopen your eyes after the press and spread. Breathe out whenever you need to.';
    }
    if (position === 'upright')
      return 'Sit upright with your eyes open. Rest your hands on your thighs between movements.';
    if (track[0].key !== 'arrive')
      return spoken
        ? 'Keep your eyes open until the voice asks you to close them.'
        : 'Keep your eyes open to follow the screen.';
    return spoken
      ? 'Start with your eyes open. The voice will tell you when to close and reopen them.'
      : 'Keep your eyes open and follow the instructions on screen.';
  }
  return spoken
    ? 'Close your eyes when you resume. Keep them closed until the voice asks you to open them.'
    : 'Keep your eyes open and follow the instructions on screen.';
}
export function cueAt(plan, t) {
  return plan.track.findLastIndex((c) => c.at <= t);
}
export function startStep(level, review) {
  if (Number.isInteger(review) && review >= 0 && review < level) return review;
  return Math.min(level, steps);
}
