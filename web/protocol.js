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
  align: 'Find a supported seat',
  hips: 'Find the middle',
  sides: 'Balance from side to side',
  nod: 'Balance your head',
  tilt: 'Let your head settle',
  sink: 'Release extra tension',
  memorize: 'Remember the feeling',
  centerAgain: 'Find your balance',
  centerFeel: 'Feel your support',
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
  arise: 'Wait for a distraction',
  curiosity: 'Explore what comes up',
  senseA: 'Notice the pressure',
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
  changeA: 'Listen to a thought',
  investigate: 'Listen to a thought',
  passA: 'Count new thoughts',
  spaceA: 'Notice the pause',
};
// Build the guide and the player's current instruction from the same cues.
// The reduced pass keeps the same landmarks even when a reminder is omitted.
function lessonSections(lesson, track) {
  if (lesson.sections) return lesson.sections;
  if (lesson.previous) return [{ start: 0, title: lesson.title }];
  const sections = [{ start: 0, title: 'Settle into the chair' }];
  for (const { at, key } of track) {
    if (at > lesson.focusAt) break;
    const title = at === lesson.focusAt ? course[lesson.index].title : headings[key];
    if (title && sections.at(-1).title !== title) sections.push({ start: at, title });
  }
  return sections;
}
export const hasVoice = (prefs) => prefs.guide === 'voice' && prefs.volume > 0;

// A learner reading the prompts needs to see the next one. The exercise,
// timestamps and cue IDs stay the same when the audio setting changes.
const screenText = {
  settle:
    'Keep your eyes open. Breathe naturally. Rest your gaze on the words and follow each new instruction.',
  leave: 'Look up from the screen and slowly look around the room. Take a moment before getting up.',
  toneBegin:
    'Keep your eyes open. Sing a short low ohm on an easy breath out. Breathe normally afterwards.',
  readStart: 'Read the three lines on screen aloud, taking your time.',
  walkStart:
    'Stand beside your chair. Keep your eyes open. Look at the path while walking. Read only when stopped beside the chair.',
  walkStep:
    'Walk three small steps, right foot first. Stop, turn with small steps and walk back. Stop by your chair to read.',
  walkMove:
    'Walk the same short path out and back. Feel your weight roll from heel to toes. Stop by your chair before reading.',
  walkTurn:
    'On the next trip, stop before turning with small steps. Walk back and stop by your chair to read.',
  walkBreath: 'Walk out and back, feeling each heel meet the floor. Stop by your chair to read.',
  walkFlow:
    'As you walk out and back, notice when your weight leaves the back foot. Stop by your chair to read.',
  walkStop: 'Stay beside your chair. Place your feet hip width apart. Feel both soles on the floor.',
};
// The last change of position determines where a learner can rest. Every
// individual exercise starts and finishes there, including the arm movements.
const positions = {
  walkStart: 'walk',
  standStart: 'stand',
  sitDown: 'chair',
  sitMove: 'chair',
  toneStart: 'chair',
  arrive: 'chair',
};
const movements = new Set([
  'hips',
  'sides',
  'nod',
  'tilt',
  'centerAgain',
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
  'walkHeel',
  'walkLeft',
  'walkRock',
  'walkHip',
  'walkHipLeft',
  'walkLink',
  'walkArc',
  'walkArcBack',
  'walkBrush',
  'walkBrushBack',
  'walkTogether',
  'walkStep',
  'walkMove',
  'walkTurn',
  'walkFlow',
  'walkBreath',
  'walkLanes',
  'walkDraw',
  'walkTime',
  'walkNatural',
  'walkRoot',
  'centre',
  'seatB',
  'seatC',
  'walkWeight',
  'standBall',
  'standOpen',
  'standTurn',
  'standFlow',
  'sitOpen',
]);
// Read a walking cue only at the chair. Look at the path throughout the trip.
for (const key of ['walkLanes', 'walkDraw', 'walkTime', 'walkNatural', 'walkRoot', 'walkTogether']) {
  screenText[key] = cues[key] + ' Read the next cue at the chair.';
}
export function restAt(plan, t) {
  const last = plan.track.findLast((c) => c.at <= t && positions[c.key]);
  const position = positions[last?.key] ?? 'chair';
  if (position === 'walk') return 'Stop beside your chair. Let your arms rest at your sides.';
  if (position === 'stand') return 'Face forward beside your chair. Let both arms hang at your sides.';
  return cues.arrive;
}
export function planFor(lesson, prefs = defaults) {
  const total = lesson.minutes * 60;
  const schedule = [...lesson.sequence];
  if (schedule[0][0] !== 0) schedule.unshift([0, 'arrive']);
  if (!lesson.reading) schedule.push([total - 10, 'leave']);
  const spoken = hasVoice(prefs);
  const track = schedule
    .filter(([, , mode]) => !lesson.light || mode !== 'learn')
    .sort(([a], [b]) => a - b)
    .map(([at, key]) => ({
      at,
      key,
      movement: movements.has(key),
      text: spoken ? cues[key] : (screenText[key] ?? cues[key]),
    }));
  const sections = lessonSections(lesson, track);
  const sitStart = track.find((c) => c.key === 'settle').at;
  const sitEnd = lesson.reading?.start ?? total - 10;
  const reading = lesson.reading && {
    ...lesson.reading,
    change: track.find((c) => ['readNext', 'proseCatch'].includes(c.key))?.at,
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
  // A one-off movement is over once its instruction has played. Leave at
  // least fourteen seconds before the next cue for a complete restart.
  const remaining = (plan.track[index + 1]?.at ?? plan.total) - t;
  return t - cue.at >= 10 || remaining < 14;
}
export function instructionAt(plan, t) {
  const cue = plan.track[cueAt(plan, t)];
  const section = plan.sections.findLast((s) => s.start <= t);
  const title =
    {
      arrive: 'Settle into the chair',
      readCatch: 'Notice one word',
      readBody: 'Feel your response',
      readLive: 'Try the perspective',
      readChange: 'What changes?',
      proseCatch: 'Read the second passage',
      proseLive: 'Imagine the next encounter',
      readTogether: 'Bring the passages together',
      readChoose: 'Choose one action',
      settle: 'Settle in',
      welcome: 'Relax your shoulders',
      sitDown: 'Take a seat',
      release: 'Let the chair support you',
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
    const start = track.findLast((c) => c.at <= t && positions[c.key]);
    if (start?.key === 'walkStart')
      return spoken
        ? 'Keep your eyes open and look along the path as you walk.'
        : 'Keep your eyes open. Look along the path. Stop beside your chair to read.';
    if (start?.key === 'standStart')
      return 'Keep your eyes open. Let your arms rest at your sides between movements.';
    if (start && start.key !== 'arrive')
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
