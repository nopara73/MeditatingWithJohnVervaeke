import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync, readdirSync, readFileSync } from 'node:fs';
import {
  course,
  sessions,
  steps,
  describe,
  makePlan,
  planFor,
  cueAt,
  instructionAt,
  setup,
  restAt,
  restOnResume,
  defaults,
  startStep,
  settings,
  voiceNames,
} from '../web/protocol.js';
import { classicLesson, classicEnd } from '../web/classic.js';
import { cues } from '../web/cues.js';
import { SessionSound } from '../web/sound.js';
import { MediaSound } from '../web/media.js';
import { home, notes, about, feedback, progress } from '../web/screens.js';
import {
  migrate,
  migrateFour,
  nextStep,
  migratePairs,
  migrateClassic,
  currentLesson,
  restore,
  complete,
  readState,
  save,
  totals,
  titleFor,
  key,
  clearHistory,
} from '../web/course-state.js';

import { additions, cycle, durations, routineSettings } from '../web/routine.js';

const lengths = {};
for (const voice of Object.keys(voiceNames)) {
  const dir = 'web/audio/' + voice;
  assert.deepEqual(
    readdirSync(dir).sort(),
    Object.keys(cues)
      .map((k) => k + '.mp3')
      .sort(),
  );
  for (const name of Object.keys(cues)) {
    const bytes = statSync(dir + '/' + name + '.mp3').size;
    assert.ok(bytes > 13000, name);
    // Local narration is encoded at 80 kbit/s CBR, including header and padding.
    lengths[name] = Math.max(lengths[name] || 0, bytes / 10000);
  }
}
function checkTrack(plan, minutes, maxGap = Infinity) {
  assert.equal(plan.total, minutes * 60);
  assert.equal(plan.track[0].at, 0);
  assert.equal(plan.track.at(-1).at, plan.total - 10);
  plan.track.forEach((c, i) => {
    assert.ok(c.text && c.text === cues[c.key]);
    assert.equal(cueAt(plan, c.at), i, c.key);
    if (i) assert.equal(cueAt(plan, c.at - 0.001), i - 1);
    const slot = (plan.track[i + 1]?.at ?? plan.total) - c.at;
    assert.ok(slot <= maxGap, 'Long gap at ' + c.key + ': ' + slot);
    assert.ok(
      lengths[c.key] + (i === plan.track.length - 1 ? 0.5 : 4) < slot,
      c.key + ' needs ' + lengths[c.key] + 's in ' + slot + 's',
    );
  });
  for (const [index, section] of plan.sections.entries()) {
    assert.ok(section.title && section.start >= 0 && section.start < plan.total);
    if (index) assert.ok(section.start > plan.sections[index - 1].start);
  }
}
const keys = (p) => p.track.map((c) => c.key);
function ordered(plan, sequence) {
  let last = -1;
  for (const k of sequence) {
    const index = keys(plan).indexOf(k);
    assert.ok(index > last, 'Missing or out of order: ' + k + ' in ' + keys(plan));
    last = index;
  }
}
const start = [
  'upright',
  'settle',
  'balanceRecall',
  'frontMap',
  'backMap',
  'coreMap',
  'joinRoot',
  'wholeFlow',
];
const first = (key) => sessions.find((l) => l.key === key).step;
const tracks = (key) => sessions.filter((l) => l.key === key).map((l) => makePlan(l.step));

test('All fifteen lessons build on skills already taught', () => {
  assert.equal(steps, 309);
  assert.equal(course.length, 152);
  assert.ok(!('minutes' in settings({ minutes: 60 })));
  assert.equal(makePlan(0, { minutes: 60 }).total, 120);
  assert.throws(() => makePlan(-1));
  assert.throws(() => makePlan(steps + 1));
  const paused = restore({ prefs: { minutes: 60 }, active: { step: 0, minutes: 60, elapsed: 900 } });
  assert.deepEqual(paused.active, { step: 0, minutes: 2, elapsed: 30 });
  assert.equal(restore({ active: { step: 0, minutes: 1, elapsed: 45 } }).active.elapsed, 45);
  assert.deepEqual(restore(paused), paused);
  const required = [
    'breath',
    'balance',
    'head',
    'memory',
    'name',
    'label',
    'notice',
    'rootMethod',
    'front',
    'back',
    'inside',
    'join',
    'paths',
    'texture',
    'expand',
    'flow',
    'interest',
    'count',
    'recover',
    'free',
    'foundation',
    'self',
    'selfRole',
    'friendRole',
    'roles',
    'care',
    'ask',
    'askThrough',
    'sense',
    'process',
    'parts',
    'react',
    'explore',
    'mood',
    'thought',
    'image',
    'inquiry',
    'life',
    'return',
    'help',
    'want',
    'contact',
    'escape',
    'carry',
    'pass',
    'space',
    'gap',
    'observe',
    'widen',
    'sequence',
    'switch',
    'sustain',
    'verse',
    'resonate',
    'perspective',
    'reading',
    'stand',
    'turn',
    'hands',
    'levels',
    'sphere',
    'low',
    'high',
    'chant',
    'weight',
    'pivot',
    'turning',
    'pace',
    'movingRoot',
    'brush',
    'arcStep',
    'walk',
    'bookends',
    'bridgeMove',
    'whole',
  ];
  assert.deepEqual(
    course.map((l) => l.key).filter((k) => required.includes(k)),
    required,
  );
  const earlier = new Set();
  for (const l of sessions) {
    assert.match(l.source, /^https:\/\/www.youtube.com\/watch\?v=[\w-]{11}&t=\d+s$/);
    assert.ok(l.aim && l.practiceAim && l.why && l.hint);
    const p = makePlan(l.step);
    checkTrack(p, l.minutes, l.step < 3 ? 82 : l.step < 25 ? 105 : 400);
    const names = keys(p);
    if (l.light) {
      const prev = describe(l.step - 1);
      assert.equal(prev.key, l.key);
      assert.equal(prev.minutes, l.minutes);
      assert.ok(makePlan(prev.step).track.length > p.track.length, l.key);
      for (const key of names)
        assert.ok(earlier.has(key), l.key + ' introduces ' + key + ' during practice');
    }
    names.forEach((k) => earlier.add(k));
    if (l.step < first('pass')) assert.ok(!names.includes('passA'));
    if (l.step < first('space')) assert.ok(!names.includes('spaceA'));
    if (l.step < first('switch')) assert.ok(!names.includes('switchB'));
    if (l.step < first('verse')) assert.ok(!l.reading);
    if (l.step >= first('foundation')) {
      if (names.includes('ownOpen')) ordered(p, ['settle', 'ownOpen', 'ownFlow', 'ownWatch']);
      else ordered(p, [...start, 'countAnchor', 'freeFocus']);
    }
    if (names.includes('togetherA')) assert.equal(l.key, 'sustain');
    for (const c of p.track) assert.ok(instructionAt(p, c.at).title);
    if (p.reading) assert.ok(p.reading.change > p.reading.start && p.reading.change < p.total - 10);
  }
  assert.doesNotMatch(
    JSON.stringify([course, cues]),
    /awakening|spiritual|vipassana|metta\b|mantra|chakra|prayer|buddha/i,
  );
});

test('All 183 recordings migrate by exercise and pass without giving credit for insertions', () => {
  const original = sessions.filter((l) => !l.newForm);
  // Sound and reading now precede the longer combinations.
  const previous = [
    ...original.slice(0, 177),
    ...original.slice(179, 181),
    ...original.slice(177, 179),
    ...original.slice(181),
  ];
  assert.equal(previous.length, 183);
  const originalTimes = { bridgeMove: 27, bookends: 21, whole: 33 };
  for (const [i, l] of previous.entries()) {
    const minutes = originalTimes[l.key] ?? l.minutes;
    const data = {
      level: i,
      active: { step: i, minutes, elapsed: minutes * 60 - 2 },
      prefs: { voice: 'cedar' },
    };
    const s = restore(JSON.parse(JSON.stringify(migrateFour(data))));
    assert.equal(s.level - s.added.length, i);
    assert.equal(s.prefs.voice, 'cedar');
    const a = currentLesson(s);
    assert.equal(a.key, l.key);
    assert.equal(a.light, l.light);
    assert.equal(a.step, l.step);
    assert.equal(a.minutes, minutes);
    assert.equal(s.active.elapsed, minutes * 60 - 2);
    assert.equal(complete(s).review, false);
    assert.equal(s.level - s.added.length, i + 1);
    assert.equal(complete(s), null);
    assert.equal(s.log[0].seconds, minutes * 60);
    assert.equal(titleFor(s.log[0]), l.title);
  }
  const s = migrateFour({ level: 46, log: [{ step: 45, date: 50, seconds: 720 }] });
  assert.equal(nextStep(s), first('contactPulse'));
  assert.equal(titleFor(s.log[0]), previous[45].title);
  // Complete the inserted sessions in sequence, skipping past old credit.
  const missing = s.added.slice();
  for (const step of missing) {
    const l = currentLesson(s);
    assert.equal(l.step, step);
    assert.ok(l.newForm);
    s.active = { step, minutes: l.minutes, elapsed: l.minutes * 60 - 1 };
    assert.equal(complete(s).review, false);
  }
  assert.equal(currentLesson(s).step, previous[46].step);
  assert.equal(s.level - s.added.length, 46 + missing.length);
  const pending = migrateFour({ level: 9, pending: 9, log: [{ step: 9, date: 10, seconds: 240 }] });
  assert.equal(pending.level - pending.added.length, 10);
  assert.equal(pending.log[0].step, previous[9].step);
  assert.equal(nextStep(pending), first('contactPulse'));
});

test('A returning daily learner keeps the old timer until it ends, then gets the complete forms', () => {
  const ids = additions.map((a) => a.id);
  const old = migrateFour({
    level: 183,
    active: { step: 183, minutes: 48, elapsed: 2360 },
    routine: { count: 5, minutes: 30, additions: ids },
  });
  assert.equal(old.level, steps);
  assert.equal(old.added.length, steps - 183);
  const s = restore(old);
  assert.equal(currentLesson(s).minutes, 48);
  assert.equal(s.active.elapsed, 2360);
  assert.ok(!keys(planFor(currentLesson(s))).includes('standQuiet'));
  complete(s);
  const l = currentLesson(s);
  assert.equal(l.day, 6);
  assert.equal(l.minutes, 74);
  s.active = { step: steps, minutes: l.minutes, elapsed: 4399 };
  const returned = restore(s);
  assert.equal(returned.active.elapsed, 4399);
  assert.equal(returned.log[0].seconds, 2880);
  ordered(planFor(currentLesson(returned)), [
    'walkContinuous',
    'standQuiet',
    'seatQuiet',
    'toneStream',
    'readAgainBoth',
  ]);
});

test('Complete forms have room to move without waiting on a voice to release a position', () => {
  const budgets = {
    standTree: 48,
    standLink: 115,
    silkRun: 106,
    standQuiet: 300,
    seatAgain: 104,
    seatQuiet: 190,
    seatSeam: 184,
    seatMind: 86,
    walkReturnLeft: 60,
    walkBoth: 105,
    walkContinuous: 192,
    walkUnity: 112,
    toneStream: 72,
  };
  const seen = new Set();
  for (const l of [...sessions, describe(steps, { additions: additions.map((a) => a.id) })]) {
    const p = planFor(l);
    for (const [i, c] of p.track.entries()) {
      if (!(c.key in budgets)) continue;
      const slot = p.track[i + 1].at - c.at;
      assert.ok(slot >= budgets[c.key], c.key + ' ' + slot);
      if (!['seatMind', 'toneStream'].includes(c.key)) assert.ok(c.movement, c.key);
      seen.add(c.key);
    }
    if (keys(p).includes('seatRule')) ordered(p, ['seatCaution', 'seatPortions', 'seatRule']);
    if (keys(p).includes('walkContinuous'))
      ordered(p, [
        'walkSpace',
        'walkSet',
        'walkBoth',
        'walkThread',
        'walkContinuous',
        'walkUnity',
        'walkBack',
      ]);
    if (keys(p).includes('readSecond')) {
      assert.ok(p.reading.change < p.reading.revisit && p.reading.revisit < p.reading.reply);
    }
  }
  assert.equal(seen.size, Object.keys(budgets).length);
  assert.match(cues.seatRule, /keep breathing/i);
  assert.match(cues.standTree, /four.*lower your arms/i);
  assert.match(cues.walkRatio, /three quarters/i);
  assert.match(cues.walkSet, /never twist/i);
  for (const l of sessions.filter(
    (l) =>
      l.advanced &&
      l.enabled.some((x) => ['walk', 'stand', 'seated'].includes(x.id)) &&
      l.enabled.length === 1 &&
      !l.light,
  )) {
    assert.ok(home(restore({ level: l.step }), l).includes(l.source));
  }
});

test('The actual spoken sequence retains each critical element even on quieter passes', () => {
  const requireEach = (skill, ...sequence) => {
    for (const p of tracks(skill)) ordered(p, sequence);
  };
  requireEach('memory', 'hips', 'sides', 'nod', 'tilt', 'sink', 'memorize');
  requireEach('rootMethod', 'aimRoot', 'listenRoot', 'loosenRoot', 'fillRoot', 'letGoRoot');
  requireEach('front', 'rootMethod', 'rootEyes', 'rootChest', 'rootBelly', 'rootSeat', 'earth');
  requireEach('back', 'frontMap', 'backSkull', 'backBlades', 'backMid', 'backSeat', 'earth');
  requireEach(
    'join',
    'frontMap',
    'backMap',
    'coreHead',
    'coreChest',
    'coreBelly',
    'coreSeat',
    'earth',
    'joinRoot',
  );
  requireEach('expand', 'deepBelly', 'rib', 'fieldA', 'shoulders', 'joinChest');
  requireEach('flow', 'rib', 'shoulders', 'backFlow', 'wholeFlow');
  requireEach('count', 'countRule', 'tallyA', 'tallyB');
  requireEach('response', 'responseA', 'responseB');
  requireEach('paths', 'centerAgain', 'paths', 'pauseRoot', 'ownOpen', 'joinRoot');
  requireEach('recover', 'countAnchor', 'countReset', 'countBegin');
  requireEach(
    'care',
    'selfA',
    'closeA',
    'strangerA',
    'frictionA',
    'frictionB',
    'frictionC',
    'everyoneA',
    'wider',
    'openWish',
  );
  requireEach('friendRole', 'roleFriend', 'moreFriend');
  requireEach('roles', 'roleFriction', 'moreFriction');
  requireEach('askThrough', 'askA', 'askThank', 'askDeep');
  requireEach('explore', 'senseA', 'changes', 'separate', 'respond', 'explain');
  requireEach('inquiry', 'curiosity', 'inquire', 'enough');
  requireEach('return', 'recallUse', 'reactLife', 'returnLife', 'repair', 'listen');
  requireEach('gap', 'passA', 'spaceA', 'gapFeel', 'gapUrge', 'gapParts');
  requireEach('switch', 'selfA', 'openWish', 'spaceWarm', 'passA', 'spaceA', 'switchB', 'switchC');
  requireEach(
    'reading',
    'readStart',
    'readCatch',
    'readBody',
    'readLive',
    'readChange',
    'proseCatch',
    'proseBody',
    'proseLive',
    'proseChange',
    'readTogether',
    'readChoose',
    'readEnd',
  );
  requireEach(
    'standingFlow',
    'standOpen',
    'standTurn',
    'standClose',
    'standBack',
    'standCore',
    'sitDown',
  );
  requireEach(
    'sphere',
    'sitOpen',
    'sphereAbove',
    'sphereHead',
    'sphereThroat',
    'sphereChest',
    'sphereRibs',
    'sphereBelly',
    'sphereBase',
  );
  requireEach(
    'levels',
    'sitOpen',
    'sitFace',
    'sitThroat',
    'sitHeart',
    'sitRibs',
    'sitCircle',
    'sitBase',
  );
  requireEach('sustain', 'switchSlow', 'togetherA', 'togetherB', 'togetherC');
  requireEach('turn', 'standSilk', 'standSilkBack', 'standSoft');
  requireEach('pivot', 'walkHip', 'walkHipLeft', 'walkAlign', 'walkLink');
  requireEach('arcStep', 'walkCurve', 'walkArc', 'walkArcBack');
  requireEach('chant', 'ownFlow', 'toneIn', 'toneOut', 'tonePair', 'toneQuiet', 'ownWatch');
  requireEach('walk', 'walkArc', 'walkArcBack', 'walkRoot', 'walkTogether', 'walkBack', 'sitDown');
  requireEach('tree', 'standSeat', 'standFrame', 'standTry', 'standTree');
  requireEach('reel', 'silkBase', 'silkFrame', 'silkLeft', 'silkRight', 'silkPair', 'silkContinue');
  requireEach('eight', 'silkPair', 'silkRecall', 'silkRun', 'silkRhythm');
  requireEach(
    'standForm',
    'standLink',
    'standSpread',
    'silkBase',
    'silkRun',
    'standNarrow',
    'standFinish',
  );
  requireEach('press', 'seatCentre', 'seatPattern', 'seatPair', 'seatAgain');
  requireEach('firstDrop', 'seatCaution', 'seatPortions', 'seatRule', 'seatDrop', 'seatDouble');
  requireEach('joinHands', 'seatCaution', 'seatRule', 'seatBasePrep', 'seatSeam');
  requireEach('insideTurn', 'walkTurnTry', 'walkCross', 'walkAlignEnd', 'walkReturnLeft');
  requireEach('swap', 'walkAlignHands', 'walkSwap', 'walkSwapRight', 'walkAlignStep');
  requireEach('coil', 'walkSpiral', 'walkDrill', 'walkTiger', 'walkCoilBack', 'walkTigerRight');
  requireEach('living', 'selfA', 'closeA', 'strangerA', 'frictionA', 'wider', 'allLife');
  requireEach('commitments', 'lifeCheck', 'repair', 'fiveKinds', 'reviewLife', 'carry');
  requireEach(
    'seed',
    'passA',
    'pauseVoice',
    'spaceA',
    'pauseSeed',
    'pauseMine',
    'pauseEdge',
    'pauseRecover',
  );
  requireEach(
    'simultaneous',
    'openAll',
    'spaceWarm',
    'passA',
    'spaceA',
    'switchB',
    'switchC',
    'weaveBoth',
    'weaveFree',
  );
  requireEach('remind', 'arise', 'inquiryFresh', 'inquiryTaste', 'inquiryAgain', 'inquiryEnd');
  requireEach(
    'conversation',
    'readIntent',
    'readChange',
    'proseChange',
    'readAgainBoth',
    'readSecond',
    'readTogether',
    'readChoose',
    'readThanks',
  );
  requireEach(
    'whole',
    'walkStart',
    'walkBoth',
    'walkThread',
    'walkContinuous',
    'walkUnity',
    'standStart',
    'standQuiet',
    'sitDown',
    'sitMove',
    'seatCaution',
    'seatQuiet',
    'seatMind',
    'upright',
    'settle',
    'ownOpen',
    'ownFlow',
    'toneBegin',
    'toneStream',
    'toneEndless',
    'toneSense',
    'ownWatch',
    'readStart',
    'readAgainBoth',
    'readSecond',
    'readEnd',
  );
  assert.equal(tracks('whole')[0].total, 59 * 60);
});

test('Three two-minute sits fade the guidance before introducing the first new skill', () => {
  const opening = [0, 1, 2].map((step) => makePlan(step));
  assert.deepEqual(
    opening.map((p) => p.track.length),
    [7, 5, 4],
  );
  for (const [step, p] of opening.entries()) {
    assert.equal(describe(step).key, 'breath');
    assert.equal(describe(step).title, classicLesson(step).title);
    assert.deepEqual(p.track, planFor(classicLesson(step)).track);
    checkTrack(p, 2);
    ordered(p, ['arrive', 'settle', 'breathA', 'leave']);
    assert.ok(!keys(p).includes('nameA'));
  }
  const quiet = opening[2];
  assert.deepEqual(
    quiet.track.map((c) => [c.at, c.key]),
    [
      [0, 'arrive'],
      [14, 'settle'],
      [28, 'breathA'],
      [110, 'leave'],
    ],
  );
  assert.ok(quiet.track[3].at - quiet.track[2].at - lengths.breathA > 70);
  assert.equal(quiet.sections.at(-1).start, 28);
  assert.equal(instructionAt(quiet, 87).key, 'breathA');
  assert.equal(instructionAt(quiet, 109.9).key, 'breathA');
  assert.equal(instructionAt(quiet, 110).key, 'leave');
  assert.equal(describe(3).key, 'balance');
  assert.equal(describe(3).minutes, 3);
  assert.ok(keys(makePlan(3)).includes('hips'));
});

test('Centre by feel and keep the resulting posture through the sit, including a saved movement', () => {
  for (let step = 3; step < steps; step++) {
    const lesson = describe(step);
    const state = restore({ level: step });
    for (const guide of ['voice', 'bells', 'silent']) {
      state.prefs.guide = guide;
      state.active = null;
      const plan = planFor(lesson, state.prefs);
      const ids = keys(plan);
      assert.ok(!ids.includes('arrive') && !ids.includes('welcome'));
      if (step < 9) {
        const order = ['upright', 'settle', 'hips', 'sides'];
        if (step >= 5) order.push('nod', 'tilt');
        order.push('sink');
        if (step >= 7) order.push('memorize');
        ordered(plan, [...order, 'leave']);
      } else {
        ordered(plan, [
          'upright',
          'settle',
          step < first('foundation') ? 'centerAgain' : 'balanceRecall',
        ]);
      }
      assert.doesNotMatch(home(state, lesson), /sit back|lean back|against the chair/i);
      assert.match(
        notes(lesson, false, state.prefs),
        /If you need back support, finish centering first/,
      );
      for (const [i, c] of plan.track.entries()) {
        assert.doesNotMatch(
          c.text,
          /sit back|lean back|against the chair|back supported|support your back/i,
        );
        if (c.at >= plan.sitStart && c.at < plan.sitEnd) assert.equal(restAt(plan, c.at), cues.upright);
        if (!c.movement || c.at < plan.sitStart) continue;
        for (const elapsed of [c.at + 1, plan.track[i + 1].at - 1]) {
          state.active = { step, minutes: lesson.minutes, elapsed };
          const saved = restore(state);
          const resumed = home(saved, currentLesson(saved));
          assert.equal(restOnResume(plan, elapsed), elapsed !== c.at + 1);
          assert.match(resumed, /clear of the backrest/);
          assert.doesNotMatch(resumed, /sit back|against the chair/i);
          assert.match(
            resumed,
            plan.spoken ? /close your eyes when you resume/i : /keep your eyes open/i,
          );
        }
      }
    }
  }
  assert.match(cues.hips, /forward and back.*smaller.*balanced/);
  assert.match(cues.sides, /left and right.*smaller/);
  assert.match(cues.sink, /soften.*stay upright/i);
  assert.match(cues.memorize, /remember.*upright/i);
  assert.match(cues.balanceRecall, /already there.*small sway/);
});

test('The end of each movement is a valid starting position for the next instruction', () => {
  const trips = [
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
  ];
  function check(plan, legacy = false) {
    let stance = 'chair',
      closed = false,
      route = false;
    for (const [i, c] of plan.track.entries()) {
      if (c.key === 'upright') stance = 'upright';
      if (c.key === 'walkStart') stance = 'walking';
      if (c.key === 'standStart') stance = 'standing';
      if (c.key === 'tripRule') route = true;
      if (c.key === 'sitDown') {
        assert.ok(['walking', 'standing'].includes(stance));
        stance = 'chair';
      }
      if (c.key === 'arrive') {
        assert.ok(['upright', 'chair'].includes(stance));
        stance = 'chair';
      }
      if (c.key === 'settle') {
        assert.ok(['chair', 'upright'].includes(stance));
        closed = plan.spoken;
      }
      if (c.key === 'readStart' || c.key === 'leave') closed = false;
      if (c.movement) {
        const centre = ['hips', 'sides', 'nod', 'tilt', 'centerAgain', 'balanceRecall'].includes(c.key);
        if (centre) {
          assert.equal(stance, 'upright');
          assert.equal(closed, plan.spoken);
          assert.ok(c.at > plan.sitStart && c.at < plan.sitEnd);
        } else assert.ok(!closed && c.at < plan.sitStart, c.key);
        assert.equal(restOnResume(plan, c.at), false, c.key);
      }
      if (['hips', 'sides'].includes(c.key)) assert.equal(stance, 'upright');
      if (/^(sit(?!Down)|tone|nod|tilt|read)/.test(c.key))
        assert.ok(['upright', 'chair'].includes(stance), c.key);
      if (c.key.startsWith('stand')) assert.equal(stance, 'standing', c.key);
      if (c.key.startsWith('walk')) assert.equal(stance, 'walking', c.key);
      if (!trips.includes(c.key)) continue;
      if (!legacy) assert.ok(route, 'No route before ' + c.key);
      assert.match(c.text, /walk back|out and back/i, c.key);
      assert.match(c.text, /chair.*fac(?:e|ing) the path/i, c.key);
      assert.equal(c.text, cues[c.key]);
      assert.ok(plan.track[i + 1].at - c.at >= (legacy ? 30 : 36), c.key);
      assert.equal(restOnResume(plan, plan.track[i + 1].at - 15), true, c.key);
      assert.match(restAt(plan, c.at), /beside your chair facing the path/i);
    }
    assert.ok(['chair', 'upright'].includes(stance));
    assert.equal(closed, false);
  }
  for (const l of sessions)
    for (const guide of ['voice', 'silent']) check(planFor(l, { ...defaults, guide }));
  for (let n = 0; n <= classicEnd; n++)
    check(planFor(classicLesson(n, { additions: additions.map((a) => a.id) })), true);
  for (let mask = 0; mask < 32; mask++) {
    const ids = additions.filter((_, i) => mask & (1 << i)).map((a) => a.id);
    for (const guide of ['voice', 'bells', 'silent'])
      check(planFor(describe(steps, { additions: ids }), { ...defaults, guide }));
  }
  assert.match(cues.tripRule, /three steps out and three back.*turn in small steps/i);
  assert.match(cues.walkRock, /return the right foot to its starting place/i);
  assert.match(
    cues.sitDown,
    /standing.*step in front of the chair.*turn.*seat is behind you.*sit down/i,
  );
});

test('Every timed sit establishes hand position, eyes, breathing and a clear return', () => {
  function checkEyes(l) {
    const spoken = planFor(l);
    const seated = spoken.track.find((c) => c.key === 'settle');
    const end = spoken.track.find((c) => ['leave', 'readStart'].includes(c.key));
    assert.ok(spoken.spoken);
    const position = l.key === 'breath' ? 'arrive' : 'upright';
    ordered(spoken, [position, 'settle', end.key]);
    assert.equal(seated.at, spoken.track.find((c) => c.key === position).at + 14);
    assert.equal(
      spoken.track.filter((c) => c.at >= spoken.sitStart && /close your eyes/i.test(c.text)).length,
      1,
    );
    assert.match(seated.text, /close your eyes.*breathe naturally.*until/i);
    assert.match(end.text, /open your eyes/i);
    assert.doesNotMatch(end.text, /hands|arms/);
    assert.match(setup(spoken, 0), /eyes open/i);
    assert.match(setup(spoken, seated.at + 1), /close your eyes when you resume/i);
    assert.match(setup(spoken, end.at), /eyes open/i);
    for (const c of spoken.track.filter((c) =>
      ['upright', 'walkStart', 'standStart', 'sitMove', 'toneStart'].includes(c.key),
    )) {
      assert.ok(c.at < seated.at);
      if (c.key !== 'upright') assert.match(c.text, /eyes open/i);
      assert.match(setup(spoken, c.at), /eyes open/i);
    }
    for (const prefs of [{ guide: 'silent' }, { guide: 'bells' }, { volume: 0 }]) {
      const screen = planFor(l, { ...defaults, ...prefs });
      assert.ok(!screen.spoken);
      assert.deepEqual(
        screen.track.map((c) => [c.at, c.key]),
        spoken.track.map((c) => [c.at, c.key]),
      );
      assert.match(setup(screen, seated.at), /eyes open/i);
      assert.match(instructionAt(screen, seated.at).text, /eyes open/i);
      for (const c of screen.track) {
        if (
          c.at >= screen.sitStart ||
          !['seatPrep', 'seatEyes', 'seatPair', 'seatAgain', 'seatPattern', 'seatEyeCue'].includes(c.key)
        )
          assert.doesNotMatch(c.text, /close your eyes|eyes closed|open your eyes|hear the cue/i);
        if (
          !['seatEyes', 'seatPrep', 'walkStart', 'toneBegin', 'settle', 'readStart', 'leave'].includes(
            c.key,
          )
        )
          assert.equal(c.text, cues[c.key]);
      }
    }
  }
  for (let step = 0; step < steps; step++) checkEyes(describe(step));
  for (const count of cycle.keys()) {
    checkEyes(describe(steps, { count }));
    checkEyes(
      describe(steps, { count, sparse: true, overlap: true, additions: additions.map((a) => a.id) }),
    );
  }
  checkEyes(describe(steps, { short: true }));
  assert.match(cues.arrive, /feet flat on the floor.*both hands, palms down, on your thighs/i);
  assert.match(cues.breathA, /belly expand.*settle.*each breath/);
  assert.match(cues.breathB, /faint.*small.*settle/);
  assert.match(cues.breathC, /wanders.*next breath/);
  assert.match(cues.walkWeight, /middle and rest/);
  assert.match(cues.walkStep, /stop.*turn.*walk back/i);
  assert.match(cues.lifeC, /picture speaking honestly and with care/);
  assert.match(cues.askC, /no answer.*stay with the question/i);
  assert.match(cues.allow, /thoughts run together.*let go of the count/i);
});
test('The cue that teaches a drill stops defining the practice once its job is done', () => {
  for (const l of sessions) {
    const p = planFor(l);
    const ids = keys(p);
    if (ids.includes('freeFocus')) {
      const rest = p.track.slice(ids.indexOf('freeFocus') + 1);
      assert.ok(
        rest.every(
          (c) =>
            ![
              'countAnchor',
              'countReset',
              'countBegin',
              'tallyA',
              'tallyB',
              'tallyC',
              'plainCount',
            ].includes(c.key),
        ),
      );
      assert.doesNotMatch(
        rest.map((c) => c.text).join(' '),
        /recall the last breath|remember the last clear breath/i,
      );
    }
    if (l.step >= first('sense') && l.step < first('life')) {
      assert.doesNotMatch(
        JSON.stringify([l.aim, l.why, l.practiceAim, ...p.track.map((c) => c.text)]),
        /left hand|listen for words|wait for the next thought|pressure under/i,
      );
      assert.ok(ids.includes('freshStart') || ids.includes('enough') || ids.includes('inquiryEnd'));
    }
    if (ids.includes('togetherA'))
      ordered(p, [
        'wider',
        'openWish',
        'spaceWarm',
        'passA',
        'spaceA',
        'switchSlow',
        'togetherA',
        'togetherB',
        'togetherC',
      ]);
    if (ids.includes('readChoose'))
      ordered(p, [
        'readStart',
        'readBody',
        'readLive',
        'readChange',
        'proseCatch',
        'proseBody',
        'proseLive',
        'proseChange',
        'readTogether',
        'readChoose',
        'readEnd',
      ]);
  }
  assert.match(cues.freeReturn, /right now/);
  assert.match(cues.askA, /thank you.*ask again/);
  assert.match(cues.openRoles, /both of you to change/);
  assert.match(cues.enough, /second distraction.*let both go/);
  assert.match(cues.inquire, /physical, emotional and mental/);
  assert.match(cues.spaceA, /when the space.*clear.*drop the count/i);
  assert.match(cues.switchC, /no clear pause.*leave the breath alone/i);
  assert.match(cues.togetherC, /if they stay separate/i);
  assert.match(cues.repair, /without blaming yourself/);
  assert.match(cues.readChoose, /if nothing came/i);
});

test('The daily routine keeps the trained order and direction as guidance fades', () => {
  for (const count of cycle.keys())
    for (const sparse of [false, true]) {
      const p = makePlan(steps, { count, sparse, overlap: true, additions: additions.map((a) => a.id) });
      ordered(p, [
        'walkStart',
        'walkSpace',
        'walkTiming',
        'walkBoth',
        'walkThread',
        'walkContinuous',
        'walkUnity',
        'walkBack',
        'standStart',
        'standSeat',
        'silkRecall',
        'standQuiet',
        'standRelease',
        'sitDown',
        'sitMove',
        'seatPrep',
        'seatCaution',
        'seatRule',
        'seatQuiet',
        'seatRoute',
        'seatMind',
        'upright',
        'settle',
        'balanceRecall',
        'frontMap',
        'backMap',
        'coreMap',
        'joinRoot',
        'wholeFlow',
        'freshDetail',
        'toneBegin',
        'toneShapeHigh',
        'toneStream',
        'toneEndless',
        'toneSense',
        'readStart',
        'proseCatch',
        'proseChange',
        'readTogether',
        'readChoose',
        'readEnd',
      ]);
      if (cycle[count].key === 'combine')
        ordered(p, ['wider', 'passA', 'spaceA', 'switchB', 'togetherA', 'togetherB', 'togetherC']);
      assert.doesNotMatch(
        p.track.map((c) => c.text).join(' '),
        /lean back|against the chair|sit back|support your back|back supported/i,
      );
      for (const cue of p.track)
        if (cue.at >= p.sitStart && cue.at < p.sitEnd) assert.equal(restAt(p, cue.at), cues.upright);
    }
  assert.match(cues.sphereRoute, /above your head.*head.*throat/i);
  assert.match(cues.sphereLower, /chest.*breastbone.*belly.*seat/i);
  assert.match(cues.toneBegin, /close them.*hum/i);
  assert.match(cues.walkTogether, /hips and hands finish each step together/i);
});

test('Only one technique is taught at each step', () => {
  const ambiguous =
    /\b(?:or|either|perhaps|maybe|choose|pick (?:one|a|your)|whichever|nostrils?|nose(?! level)|reverse|alternatively|could try|for example|your choice|if you like|whatever works|imagine them)\b/i;
  const check = (l) => {
    for (const text of [l.title, l.aim, l.why, l.hint, l.practiceAim].filter(Boolean))
      assert.doesNotMatch(text, ambiguous);
    const p = planFor(l);
    const names = keys(p);
    const posture = l.key === 'breath' ? 'arrive' : 'upright';
    assert.equal(p.track.find((c) => c.key === posture).text, cues[posture]);
    for (const c of p.track) {
      assert.equal(c.text, cues[c.key]);
      if (c.key === 'walkGuard') assert.match(c.text, /tip of your nose/);
      else assert.doesNotMatch(c.text, ambiguous);
    }
    if (names.includes('frictionA')) ordered(p, ['frictionA', 'frictionB', 'frictionC']);
    if (names.includes('switchB')) {
      ordered(p, ['everyoneA', 'passA', 'spaceA', 'switchB', 'switchC']);
      assert.match(cues.switchB, /belly expands.*goodwill to everyone.*settles.*quiet between thoughts/);
    }
    if (names.includes('process')) ordered(p, ['senseA', 'process']);
    if (names.includes('spaceA')) ordered(p, ['passA', 'spaceA']);
    if (names.includes('freeFocus')) ordered(p, ['countAnchor', 'freeFocus']);
    if (names.includes('soft')) ordered(p, ['tallyA', 'soft']);
    if (names.includes('moodA')) ordered(p, ['moodA', 'moodD', 'recall']);
    if (names.includes('moodC')) ordered(p, ['moodA', 'moodShape', 'moodC', 'moodD']);
  };
  for (let step = 0; step < steps; step++) check(describe(step));
  for (const count of cycle.keys())
    for (const sparse of [true, false])
      for (const overlap of [true, false])
        check(describe(steps, { count, sparse, overlap, additions: additions.map((a) => a.id) }));
  for (const a of additions) assert.doesNotMatch(a.intro, ambiguous);
  check(describe(steps, { short: true }));
  assert.match(cues.nameA, /thinking once/);
  assert.match(cues.tallyA, /end of a breath you followed all the way, count one/i);
  assert.match(cues.passA, /count each new thought once.*spaces between/);
});

test('The practice has a supported resting position on every screen', () => {
  for (const [side, other, brush, arc] of [
    ['left', 'right', cues.walkBrush, cues.walkArc],
    ['right', 'left', cues.walkBrushBack, cues.walkArcBack],
  ]) {
    assert.match(
      brush,
      new RegExp(
        side + ' foot.*' + side + ' hand sweeps past your thigh.*Step back.*lower your arms and rest',
      ),
    );
    assert.match(
      arc,
      new RegExp(
        side +
          ' foot.*' +
          side +
          ' hand.*' +
          other +
          ' palm curves forward.*Step back.*lower your arms and rest',
      ),
    );
  }
  const strain =
    /\b(?:(?:palms?|hands?)(?: .{0,22})? (?:against|on|over) your (?:belly|stomach|chest)|belly button|stay still|keep (?:your )?(?:hands?|body) still|hold your (?:arms?|hands?|breath)|knees slightly bent|under your (?:palm|hand)|hand (?:travels|moves?)|pressure against your palm)\b/i;
  const check = (l) => {
    const state = restore({ level: l.step });
    if (l.daily)
      state.routine = routineSettings({
        count: l.day,
        short: l.short,
        additions: l.enabled?.map((a) => a.id),
      });
    const seated =
      l.key === 'breath'
        ? /sit back in your chair.*feet flat.*both hands, palms down, on your thighs/i
        : /upright, clear of the backrest.*feet flat.*both hands on your thighs/i;
    assert.doesNotMatch([l.aim, l.why, l.hint, l.practiceAim].join(' '), strain);
    for (const guide of ['voice', 'silent']) {
      state.prefs.guide = guide;
      state.active = null;
      const plan = planFor(l, state.prefs);
      const guideText = notes(l, false, state.prefs);
      assert.match(guideText, seated);
      assert.doesNotMatch(guideText, strain);
      const start = home(state, l);
      assert.doesNotMatch(start, strain);
      if (plan.track[0].key === 'walkStart') {
        assert.match(start, /Clear a level path/);
        // A hand can sweep above a thigh mid-step. Resting on it belongs to the sit.
        assert.doesNotMatch(
          start,
          /sit back|palms down|hands?[^.]*\b(on|onto|against|supported by)\b[^.]*thigh/i,
        );
        assert.match(guideText, /Start with slow walking[\s\S]*When the seated practice begins/);
        if (!plan.spoken)
          assert.match(
            plan.track.find((c) => c.key === 'walkStop' || c.key === 'walkBack').text,
            /(?:Stay beside|Stop by) your chair/,
          );
      }
      for (const cue of plan.track) {
        assert.doesNotMatch(cue.text, strain);
        assert.doesNotMatch(setup(plan, cue.at), strain);
        if (cue.at >= plan.sitStart && cue.at < plan.sitEnd) {
          assert.match(restAt(plan, cue.at), seated);
          // Outside the contact exercise, breathing and attention never require
          // tracking a hand. Contact comes solely from its weight on the thigh.
          if (
            ![
              'pulseFeel',
              'pulseSoft',
              'pulseReturn',
              'pulseLight',
              'seatA',
              'senseA',
              'senseB',
              'senseC',
              'senseD',
              'process',
              'use',
            ].includes(cue.key)
          )
            assert.doesNotMatch(cue.text, /\b(?:palms?|hands?|thumb|fingers?)\b/i, cue.key);
        }
        state.active = { step: l.step, minutes: l.minutes, elapsed: cue.at + 2 };
        const view = home(state, l);
        assert.doesNotMatch(view, strain);
        if (cue.at >= plan.sitStart && cue.at < plan.sitEnd) assert.match(view, seated);
      }
    }
  };
  for (let i = 0; i < steps; i++) check(describe(i));
  for (const count of cycle.keys()) {
    check(describe(steps, { count, additions: additions.map((a) => a.id), minutes: 30 }));
    check(describe(steps, { count, sparse: true, overlap: true }));
  }
  check(describe(steps, { short: true }));
  assert.doesNotMatch(about(describe(0)), strain);
  for (const a of additions) assert.doesNotMatch(a.intro, strain);
  assert.match(cues.freshA, /pace|quickly/i);
  assert.match(cues.senseA, /If a sensation draws you away/i);
  assert.match(cues.release, /adjustment/);
});

test('Introductory lifts end within a cue and linked rounds get enough time to finish', () => {
  const arms = [
    'standBall',
    'standOpen',
    'sitOpen',
    'standRound',
    'standEase',
    'standRise',
    'standHeart',
    'standLow',
    'sitCircle',
    'sitHeart',
    'sitFace',
    'sitRibs',
    'sitThroat',
    'sitBase',
    'walkCurve',
    'walkBrush',
    'walkBrushBack',
    'walkArc',
    'walkArcBack',
    'walkTogether',
  ];
  for (const [key, line] of Object.entries(cues)) {
    if (/\b(lift|raise)\b.*\b(hands|arms)\b/i.test(line)) {
      assert.ok([...arms, 'standOrbit', 'standAwe', 'seatAgain'].includes(key), key);
      assert.match(
        line,
        /lower your (?:arms|hands)|lower them|back on your thighs and rest|come back in\. Rest/i,
        key,
      );
    }
  }
  for (const ids of [['stand'], ['seated'], ['walk', 'stand', 'seated', 'voice', 'read']]) {
    for (const guide of ['voice', 'bells', 'silent']) {
      const l = describe(steps, { additions: ids });
      const plan = planFor(l, { ...defaults, guide });
      for (const [index, cue] of plan.track.entries()) {
        if (arms.includes(cue.key)) {
          assert.ok(cue.movement);
          assert.match(cue.text, /lower.*rest|back on your thighs and rest/i, cue.key);
          assert.match(
            restAt(plan, cue.at),
            cue.key.startsWith('sit')
              ? /both hands on your thighs/i
              : /arms (?:hang|rest) at your sides/i,
          );
        }
        if (cue.movement) {
          const next = plan.track[index + 1].at;
          assert.equal(restOnResume(plan, cue.at), false);
          assert.equal(restOnResume(plan, cue.at + 10), true);
          assert.equal(restOnResume(plan, next - 1), true);
          const state = restore({
            level: steps,
            routine: { additions: ids },
            active: { step: steps, minutes: l.minutes, elapsed: next - 1 },
          });
          assert.match(home(state, l), /Rest until the next instruction/);
        }
        if (
          !plan.spoken &&
          ['walkStep', 'walkMove', 'walkTurn', 'walkBreath', 'walkFlow'].includes(cue.key)
        ) {
          assert.match(cue.text, /chair.*fac(?:e|ing) the path/i);
          assert.match(setup(plan, cue.at), /Stop beside your chair to read/);
        }
      }
    }
  }
});
test('Resume plays a complete movement once or lets the learner rest in both audio players', async () => {
  const plan = planFor(describe(steps, { additions: ['stand', 'seated'] }));
  const prefs = { ...defaults, bells: false };
  for (const cue of plan.track.filter((c) => c.movement)) {
    for (const offset of [2, 12]) {
      const elapsed = cue.at + offset;
      const starts = [];
      const sound = new SessionSound(assert.fail);
      sound.bus = { sources: [] };
      sound.base = 0;
      sound.load = async (_, key) => ({ duration: lengths[key], key });
      sound.ctx = {
        currentTime: elapsed,
        createBufferSource() {
          return {
            connect() {},
            start(at, position) {
              if (at <= elapsed) starts.push([this.buffer.key, position]);
            },
            stop(at) {
              assert.ok(at >= elapsed + this.buffer.duration);
            },
          };
        },
      };
      sound.schedule(plan, prefs, elapsed, true);
      sound.schedule(plan, prefs, elapsed + 0.1);
      await Promise.resolve();
      const next = plan.track[plan.track.indexOf(cue) + 1];
      const expected = offset === 2 && next.at - elapsed >= 14 ? [[cue.key, 0]] : [];
      assert.deepEqual(starts, expected);
      const fallback = Object.create(MediaSound.prototype);
      const plays = [];
      fallback.play = (_, file) => plays.push([file.split('/')[1], 0]);
      fallback.schedule(plan, prefs, elapsed);
      fallback.schedule(plan, prefs, elapsed + 0.1);
      assert.deepEqual(plays, expected);
    }
  }
});

test('A finished session advances once at the bell, even if the page closes before Done', () => {
  let state = restore();
  const titles = new Set();
  for (let step = 0; step < steps; step++) {
    const l = currentLesson(state);
    assert.equal(l.step, step);
    assert.equal(startStep(step, steps - 1), step);
    const start = home(state, l);
    assert.ok(start.includes('Session ' + (step + 1) + ' of ' + steps));
    assert.ok(start.includes('Start session ' + (step + 1)));
    if (l.light) {
      assert.ok(start.includes('Same exercise as session ' + step + '.'));
      assert.ok(start.includes(l.guidance));
      assert.ok(start.includes(l.practiceAim));
    }
    titles.add(l.title);
    state.active = { step, minutes: l.minutes, elapsed: 5 };
    state = restore(state);
    assert.equal(state.active.elapsed, 5);
    assert.equal(state.level, step);
    const receipt = complete(state);
    assert.equal(complete(state), null);
    assert.equal(state.active, null);
    assert.equal(state.level, step + 1);
    assert.equal(state.log.length, step + 1);
    assert.equal(titleFor(state.log[0]), l.title);
    const screen = feedback(state, receipt);
    assert.ok(screen.includes(step + 1 + ' of 309 complete'));
    assert.ok(screen.includes(currentLesson(state).title));
    assert.ok(!/data-act="(?:again|longer|support)"/.test(screen));
    state = restore(JSON.parse(JSON.stringify(state)));
    assert.equal(state.level, step + 1);
    assert.equal(startStep(state.level, step), step);
    assert.ok(home(state, currentLesson(state)).includes('Session ' + (step + 1) + ' complete'));
  }
  assert.equal(titles.size, steps);
  assert.deepEqual(totals(state.log), {
    minutes: sessions.reduce((sum, l) => sum + l.minutes, 0),
    sessions: steps,
  });
  assert.equal(startStep(state.level), steps);
});

test('Yesterday is the previous calendar day, not a rolling 24 hours', () => {
  const now = new Date(2026, 0, 1, 0, 1).getTime();
  const last = { date: new Date(2025, 11, 31, 23, 59).getTime(), seconds: 120, step: 0 };
  const state = restore({ level: 1, log: [last] });
  const h = () => home(state, currentLesson(state), now);
  assert.match(h(), /Session 1 complete[\s\S]*Yesterday[\s\S]*Feel your belly move · 2 min/);
  assert.match(h(), /Session 2 of 309[\s\S]*Follow the rise and fall[\s\S]*Same exercise as session 1/);
  assert.match(h(), /Coming up · Session 3[\s\S]*Stay with your breath · 2 min/);
  assert.doesNotMatch(h(), /data-act="(?:audio|notes|routine)"|Learn|Willow/);
  last.date = now;
  assert.match(h(), /Today/);
  last.date = new Date(2025, 11, 20).getTime();
  assert.match(h(), /Dec 20, 2025/);
  clearHistory(state);
  assert.doesNotMatch(h(), /Yesterday|Today|previous-stop/);
  assert.match(h(), /Session 2 of 309/);
  assert.match(progress(state, currentLesson(state)), /1 of 309 complete/);
});

test('Older finished sessions resume at the next position without another log entry', () => {
  for (const [step, level] of [
    [0, 0],
    [0, 2],
    [1, 1],
    [steps - 1, steps - 1],
    [steps, steps],
  ]) {
    const item = { step, date: 10000, seconds: describe(step).minutes * 60 };
    const upgraded = restore({ level, pending: step, log: [item], prefs: { voice: 'cedar' } });
    assert.equal(upgraded.level, Math.min(steps, level + Number(step === level)));
    assert.equal(upgraded.routine.count, Number(step === steps));
    assert.equal(upgraded.prefs.voice, 'cedar');
    assert.deepEqual(upgraded.log, [item]);
    assert.deepEqual(restore(upgraded), upgraded);
  }
  assert.equal(restore({ pending: 0, level: 0, log: [] }).level, 0);
  assert.equal(restore({ level: 1, log: [{ date: 100, seconds: 120, step: 0 }] }).level, 1);
});

test('A two-session save opens the quiet sit once, including from the old completion screen', () => {
  const log = [
    { step: 1, date: 2, seconds: 120 },
    { step: 0, date: 1, seconds: 120 },
  ];
  for (const old of [
    { level: 2 },
    { level: 1, pending: 1 },
    { level: 2, active: { step: 2, minutes: 3, elapsed: 180 } },
  ]) {
    const s = migratePairs({ ...old, log, prefs: { voice: 'cedar' } });
    assert.equal(s.level, 2);
    assert.equal(s.prefs.voice, 'cedar');
    assert.deepEqual(s.added, []);
    assert.deepEqual(s.log, log);
    assert.match(
      home(s, currentLesson(s)),
      /Session 3 of 309[\s\S]*Even fewer prompts[\s\S]*Same exercise as session 2/,
    );
    s.active = { step: 2, minutes: 2, elapsed: 87 };
    assert.equal(instructionAt(planFor(currentLesson(restore(s))), 87).key, 'breathA');
    const receipt = complete(s);
    assert.equal(s.log.length, 3);
    assert.equal(restore(s).level, 3);
    assert.equal(currentLesson(s).key, 'balance');
    assert.match(feedback(s, receipt), /Session 4 · New skill/);
  }
});

test('Earlier courses preserve the three opening sessions and resume every saved recording', () => {
  for (let step = 0; step <= classicEnd; step++) {
    const l = classicLesson(step);
    const active = { step, minutes: l.minutes, elapsed: 38 };
    const log = step === 0 ? [] : [{ step: step - 1, date: 11, seconds: 120 }];
    const state = migrateClassic({
      level: step,
      active,
      log,
      prefs: { voice: 'cedar' },
      routine: { count: 7 },
    });
    assert.equal(state.active.elapsed, 38);
    assert.equal(state.prefs.voice, 'cedar');
    assert.equal(currentLesson(state).title, l.title);
    assert.deepEqual(keys(planFor(currentLesson(state))), keys(planFor(l)));
    assert.deepEqual(restore(state), state);
    if (step > 0) assert.equal(titleFor(state.log[0]), classicLesson(step - 1).title);
    complete(state);
    assert.equal(titleFor(state.log[0]), l.title);
    assert.equal(state.level, step === classicEnd ? steps : Math.min(3, step + 1));
    assert.equal(state.routine.count, step === classicEnd ? 8 : 7);
    if (step >= 3 && step < classicEnd) assert.equal(currentLesson(state).key, 'balance');
  }
  for (let i = 2; i <= 48; i++) {
    const s = migratePairs({
      level: i,
      active: { step: i, minutes: classicLesson(i + 1).minutes, elapsed: 38 },
    });
    assert.equal(currentLesson(s).title, classicLesson(i + 1).title);
    assert.equal(s.active.elapsed, 38);
    assert.equal(s.level, i === 48 ? steps : 2);
  }
  const daily = migrateClassic({
    level: 49,
    active: { step: 49, minutes: 38, elapsed: 711 },
    routine: { count: 2, minutes: 20, additions: additions.map((a) => a.id) },
  });
  assert.equal(currentLesson(daily).minutes, 38);
  assert.equal(daily.active.elapsed, 711);
  assert.equal(currentLesson(daily).key, 'combine');
  const restored = migrateClassic({ level: 3, log: [{ step: 2, date: 1, seconds: 120 }] });
  assert.match(home(restored, currentLesson(restored)), /Session 4 of 309[\s\S]*Find your balance/);
  const finished = migratePairs({
    level: 48,
    pending: 48,
    routine: { count: 4 },
    log: [{ step: 48, seconds: 900, date: 1, day: 4 }],
  });
  assert.equal(finished.routine.count, 5);
  assert.equal(finished.log[0].step, steps);
  assert.equal(currentLesson(finished).day, 5);
});

test('Only a full daily practice advances the rotation, exactly once', () => {
  let state = restore({ level: steps });
  for (let i = 0; i < steps; i++) {
    assert.equal(startStep(i, steps), i);
    assert.equal(restore({ level: i, active: { step: steps, minutes: 15, elapsed: 0 } }).active, null);
  }
  for (let i = 0; i < 14; i++) {
    const l = currentLesson(state);
    assert.equal(l.day, i % 7);
    assert.equal(l.key, ['observe', 'care', 'combine', 'observe', 'care', 'combine', 'inquire'][i % 7]);
    assert.equal(l.minutes, 15);
    assert.ok(!keys(planFor(l)).includes('togetherA'));
    state.active = { step: steps, minutes: 15, elapsed: 500 };
    const receipt = complete(state);
    assert.equal(complete(state), null);
    state = restore(state);
    assert.equal(state.routine.count, i + 1);
    assert.equal(titleFor(state.log[0]), l.title);
    assert.ok(feedback(state, receipt).includes(currentLesson(state).title));
  }
  clearHistory(state);
  assert.equal(state.routine.count, 14);
  state.routine = routineSettings({ count: 3, minutes: 20, additions: ['walk', 'read'], short: true });
  assert.equal(currentLesson(state).minutes, 5);
  state.active = { step: steps, minutes: 5, elapsed: 72 };
  complete(state);
  assert.equal(titleFor(state.log[0]), 'A short return');
  assert.equal(currentLesson(state).minutes, 41);
  assert.equal(state.routine.count, 3);
  assert.equal(currentLesson(state).day, 3);
});

test('Both voices fit every combination of days, lengths, guidance and optional practices', () => {
  const used = new Set();
  for (let step = 0; step < steps; step++) keys(makePlan(step)).forEach((k) => used.add(k));
  checkTrack(makePlan(steps, { short: true }), 5);
  keys(makePlan(steps, { short: true })).forEach((k) => used.add(k));
  for (let step = 0; step <= classicEnd; step++)
    for (let count = 0; count < 7; count++)
      keys(planFor(classicLesson(step, { count, additions: additions.map((a) => a.id) }))).forEach((k) =>
        used.add(k),
      );
  for (const count of cycle.keys())
    for (const minutes of durations)
      for (const sparse of [false, true])
        for (const overlap of [false, true])
          for (let mask = 0; mask < 2 ** additions.length; mask++) {
            const added = additions.filter((a, i) => mask & (1 << i));
            const r = { count, minutes, sparse, overlap, additions: added.map((a) => a.id).reverse() };
            const l = describe(steps, r),
              p = planFor(l);
            checkTrack(p, minutes + added.reduce((s, a) => s + a.minutes, 0));
            keys(p).forEach((k) => used.add(k));
            ordered(p, [...start, 'freshDetail']);
            assert.equal(keys(p).includes('togetherA'), l.key === 'combine' && overlap);
            if (l.key === 'combine') ordered(p, ['everyoneA', 'passA', 'spaceA', 'switchB', 'switchC']);
            else assert.ok(!keys(p).includes('switchB'));
            assert.equal(keys(p).includes('sitDown'), !!(mask & 3));
            assert.equal(
              p.sections.filter((s) => added.some((a) => a.title === s.title)).length,
              added.length,
            );
            if (mask === 31)
              ordered(p, [
                'walkStart',
                'standStart',
                'sitDown',
                'sitMove',
                'upright',
                'settle',
                'wholeFlow',
                'toneBegin',
                'toneSense',
                'readStart',
                'proseCatch',
                'readEnd',
              ]);
          }
  assert.deepEqual([...used].sort(), Object.keys(cues).sort());
  assert.ok(readFileSync('web/audio/bell.mp3').length > 10000);
});

test('Saved sessions keep the old timing while new sessions use the expanded course', () => {
  const times = [2, 2, 3, 3, 4, 4, 4, 4, 5, 5, 5, 6, 5, 6, 6, 3, 7, 8, 9, 10, 10];
  for (let step = 0; step <= 40; step++) {
    const minutes = times[Math.floor(step / 2)];
    const s = restore(migrate({ level: step, active: { step, minutes, elapsed: minutes * 60 - 5 } }));
    const l = currentLesson(s);
    assert.equal(l.previous, true);
    checkTrack(planFor(l), minutes);
    ordered(planFor(l), ['settle', 'leave']);
    assert.match(setup(planFor(l), minutes * 60 - 5), /eyes open/i);
    assert.equal(s.active.elapsed, minutes * 60 - 5);
    complete(s);
    assert.equal(s.log[0].seconds, minutes * 60);
    assert.equal(titleFor(s.log[0]), l.title);
    assert.equal(restore(s).level, step === 40 ? steps : Math.min(2, step + 1));
    assert.ok(!currentLesson(s).previous);
    assert.equal(s.routine.count, 0);
  }
  const upgraded = migrate({
    level: 40,
    log: [{ step: 38, date: 10, seconds: 600 }],
    prefs: { voice: 'cedar' },
  });
  assert.equal(upgraded.level, steps);
  assert.equal(currentLesson(upgraded).minutes, 15);
  assert.equal(titleFor(upgraded.log[0]), 'Hold both in view');
  assert.equal(upgraded.prefs.voice, 'cedar');
  assert.equal(upgraded.added.length, steps - 2);
  upgraded.active = { step: 15, minutes: describe(15).minutes, elapsed: 0 };
  complete(upgraded);
  assert.ok(!upgraded.added.includes(15) && upgraded.added.includes(16));
  assert.match(progress(upgraded, currentLesson(upgraded)), /3 of 309 complete/);
});

test('Invalid stored sessions cannot skip or break a lesson', () => {
  const data = restore({
    prefs: { voice: 'unknown', minutes: 600, volume: 101 },
    level: -2,
    log: [null, {}],
    active: { step: 19, minutes: 5, elapsed: 2 },
    pending: 3,
  });
  assert.equal(data.level, 0);
  assert.equal(data.active, null);
  assert.ok(!('pending' in data));
  assert.equal(data.prefs.voice, 'willow');
  assert.ok(!('minutes' in data.prefs));
  assert.equal(data.prefs.volume, 100);
  assert.equal(data.log.length, 0);
  assert.equal(restore({ active: { step: 0, minutes: 1, elapsed: 60 } }).active, null);
  assert.equal(
    restore({ level: 1, pending: 0, active: { step: 1, minutes: 1, elapsed: 5 } }).active,
    null,
  );
});

test('Legacy practice keeps minutes and voice without bypassing lesson one', (t) => {
  const entries = new Map([
    ['mw-jv:v1:history', JSON.stringify([{ when: Date.now(), seconds: 1200 }])],
    ['mw-jv:v1:settings', JSON.stringify({ voice: 'cedar', minutes: 60, guide: 'bells', clock: false })],
  ]);
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => entries.get(k),
      setItem: (k, v) => entries.set(k, v),
      removeItem: (k) => entries.delete(k),
    },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  const state = readState();
  assert.equal(state.level, 0);
  assert.equal(describe(state.level).minutes, 2);
  assert.equal(state.prefs.voice, 'cedar');
  assert.equal(state.prefs.guide, 'bells');
  assert.equal(state.prefs.clock, false);
  assert.equal(titleFor(state.log[0]), 'Earlier practice');
  assert.deepEqual(totals(state.log), { minutes: 20, sessions: 1 });
  assert.ok(save(state));
  assert.deepEqual(readState(), state);
  clearHistory(state);
  assert.ok(save(state));
  assert.ok(!entries.has('mw-jv:v1:history'));
  assert.deepEqual(readState().log, []);
  entries.set(key, '{oops');
  assert.deepEqual(readState(), restore());
});
test('Repeating a completed session records time and preserves the current one', () => {
  for (let i = 1; i <= steps; i++) {
    const state = restore({
      level: i,
      active: { step: i - 1, minutes: describe(i - 1).minutes, elapsed: 10 },
    });
    const receipt = complete(state);
    assert.equal(receipt.review, true);
    assert.equal(state.log[0].review, true);
    assert.equal(currentLesson(state).step, i);
    assert.equal(state.routine.count, 0);
    assert.equal(state.log.length, 1);
    assert.match(feedback(state, receipt), /Session \d+ repeated/);
  }
});
