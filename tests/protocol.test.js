import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync, readdirSync, readFileSync } from 'node:fs';
import {
  course,
  steps,
  describe,
  makePlan,
  planFor,
  cueAt,
  instructionAt,
  setup,
  defaults,
  decide,
  startStep,
  settings,
  voiceNames,
} from '../web/protocol.js';
import { cues } from '../web/cues.js';
import {
  migrate,
  currentLesson,
  restore,
  complete,
  respond,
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
const start = ['arrive', 'settle', 'centre', 'scanA', 'scanB', 'scanC', 'ground', 'rhythm'];

test('Each lesson builds on prior skills at its own pace', () => {
  assert.ok(!('minutes' in settings({ minutes: 60 })));
  assert.deepEqual(
    course.map((l) => l.minutes),
    [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15, 18],
  );
  assert.equal(makePlan(0, { minutes: 60 }).total, 120);
  assert.throws(() => makePlan(-1));
  assert.throws(() => makePlan(steps + 1));
  const paused = restore({ prefs: { minutes: 60 }, active: { step: 0, minutes: 60, elapsed: 900 } });
  assert.deepEqual(paused.active, { step: 0, minutes: 2, elapsed: 30 });
  assert.equal(restore({ active: { step: 0, minutes: 1, elapsed: 45 } }).active.elapsed, 45);
  assert.deepEqual(restore(paused), paused);
  const core = [
    'breathC',
    'nameB',
    'seatB',
    'scanA',
    'fieldA',
    'tallyA',
    'freshA',
    'quiet',
    'selfA',
    'closeA',
    'strangerA',
    'frictionC',
    'everyoneA',
    'askB',
    'senseB',
    'moodB',
    'changeA',
    'responseA',
    'lifeB',
    'passA',
    'spaceA',
    'before',
    'wider',
    'switchB',
  ];
  for (const l of course) {
    assert.match(l.source, /^https:\/\/www.youtube.com\/watch\?v=[\w-]{11}&t=\d+s$/);
    assert.ok(l.aim && l.question && l.hint && l.why);
    const learn = makePlan(2 * l.index),
      practice = makePlan(2 * l.index + 1);
    assert.equal(describe(2 * l.index).aim, describe(2 * l.index + 1).aim);
    assert.deepEqual(learn.sections, practice.sections);
    assert.equal(learn.sections.at(-1).title, l.title);
    assert.ok(learn.track.length > practice.track.length, l.key);
    for (const c of practice.track) assert.ok(learn.track.some((x) => x.key === c.key && x.at === c.at));
    for (const p of [learn, practice]) {
      checkTrack(p, l.minutes, l.index < 3 ? 70 : l.index < 7 ? 100 : 155);
      assert.ok(keys(p).includes(core[l.index]), l.key);
      if (l.index >= 7) ordered(p, [...start, 'tallyA', 'soft', core[l.index]]);
      if (l.index < 19) assert.ok(!keys(p).includes('passA'));
      if (l.index < 20) assert.ok(!keys(p).includes('spaceA'));
      if (l.index < 23) assert.ok(!keys(p).includes('switchB'));
      assert.ok(!keys(p).includes('togetherA'));
      if (l.key === 'switch') {
        ordered(p, ['selfA', 'everyoneA', 'passA', 'spaceA', 'switchB', 'switchC', 'switchLong']);
        assert.ok(p.total - p.track.find((c) => c.key === 'switchB').at >= 7 * 60);
      }
    }
  }
  assert.doesNotMatch(
    JSON.stringify([course, cues]),
    /awakening|spiritual|vipassana|metta\b|mantra|chakra|prayer|buddha/i,
  );
});

test('Every timed sit establishes hand position, eyes, breathing and a clear return', () => {
  function checkEyes(l) {
    const spoken = planFor(l);
    const seated = spoken.track.find((c) => c.key === 'settle');
    const end = spoken.track.find((c) => ['leave', 'readStart'].includes(c.key));
    assert.ok(spoken.spoken);
    ordered(spoken, ['arrive', 'settle', end.key]);
    assert.equal(seated.at, spoken.track.find((c) => c.key === 'arrive').at + 14);
    assert.equal(spoken.track.filter((c) => /close your eyes/i.test(c.text)).length, 1);
    assert.match(seated.text, /close your eyes.*breathe naturally.*until/i);
    assert.match(end.text, /open your eyes.*both hands on your thighs/i);
    assert.match(setup(spoken, 0), /eyes open/i);
    assert.match(setup(spoken, seated.at + 1), /close your eyes when you resume/i);
    assert.match(setup(spoken, end.at), /eyes open/i);
    for (const c of spoken.track.filter((c) =>
      ['walkStart', 'standStart', 'sitMove', 'toneStart'].includes(c.key),
    )) {
      assert.ok(c.at < seated.at);
      assert.match(c.text, /eyes open/i);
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
        assert.doesNotMatch(c.text, /close your eyes|eyes closed|open your eyes|hear the cue/i);
        if (!['walkStart', 'settle', 'readStart', 'leave'].includes(c.key))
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
  assert.match(
    cues.arrive,
    /feet flat on the floor.*left palm on your left thigh.*right palm over your belly button/i,
  );
  assert.match(cues.breathA, /until the next cue/);
  assert.match(cues.breathB, /pressure.*usual pace/);
  assert.match(cues.breathC, /wandered.*next breath/);
  assert.match(cues.walkStep, /stop.*turn.*walk back/);
  assert.match(cues.lifeC, /silence.*imagine your reply/);
  assert.match(cues.askC, /no answer.*breathing/i);
  assert.match(cues.allow, /without a pause/);
});
test('Only one technique is taught at each step', () => {
  const ambiguous =
    /\b(?:or|either|perhaps|maybe|choose|pick (?:one|a|your)|whichever|nostrils?|nose|reverse|alternatively|could try|for example|your choice|if you like|whatever works|imagine them)\b/i;
  const check = (l) => {
    for (const text of [l.title, l.aim, l.why, l.hint, l.question].filter(Boolean))
      assert.doesNotMatch(text, ambiguous);
    const p = planFor(l);
    const names = keys(p);
    assert.match(p.track.find((c) => c.key === 'arrive').text, /right palm over your belly button/i);
    for (const c of p.track) {
      assert.equal(c.text, cues[c.key]);
      assert.doesNotMatch(c.text, ambiguous);
    }
    if (names.includes('frictionA')) ordered(p, ['frictionA', 'frictionB', 'frictionC']);
    if (names.includes('switchB')) {
      ordered(p, ['everyoneA', 'passA', 'spaceA', 'switchB', 'switchC']);
      assert.match(cues.switchB, /breathe in, wish everyone well.*breathe out, notice the pause/);
    }
    if (names.includes('process')) ordered(p, ['senseA', 'process']);
    if (names.includes('spaceA')) ordered(p, ['passA', 'spaceA']);
    if (names.includes('soft')) ordered(p, ['tallyA', 'soft']);
    if (names.includes('moodA')) ordered(p, ['moodA', 'moodB', 'moodC', 'moodD']);
  };
  for (let step = 0; step < steps; step++) check(describe(step));
  for (const count of cycle.keys())
    for (const sparse of [true, false])
      for (const overlap of [true, false])
        check(describe(steps, { count, sparse, overlap, additions: additions.map((a) => a.id) }));
  for (const a of additions) assert.doesNotMatch(a.intro, ambiguous);
  check(describe(steps, { short: true }));
  assert.match(cues.nameA, /thinking once/);
  assert.match(cues.tallyA, /count one as the breath ends/);
  assert.match(cues.passA, /count one as a thought begins/);
});
test('Readiness is required on every step, including after a reload', () => {
  let state = restore();
  for (let step = 0; step < steps; step++) {
    assert.equal(startStep(state.level, steps - 1), step);
    respond(state, 'ready');
    assert.equal(state.level, step);
    state.active = { step, minutes: describe(step).minutes, elapsed: 5 };
    state = restore(state);
    assert.equal(state.active.elapsed, 5);
    complete(state);
    complete(state);
    state = restore(state);
    assert.equal(state.level, step);
    assert.equal(state.pending, step);
    assert.equal(state.active, null);
    respond(state, 'again');
    assert.equal(state.level, step);
    state.active = { step, minutes: describe(step).minutes, elapsed: 59 };
    complete(state);
    respond(state, 'ready');
    respond(state, 'ready');
    assert.equal(state.level, step + 1);
    assert.equal(startStep(state.level, step), step);
    assert.equal(decide(state.level, step, 'ready'), step + 1);
    assert.equal(decide(state.level, step, 'support'), step + 1);
  }
  assert.deepEqual(totals(state.log), {
    minutes: course.reduce((s, l) => s + 4 * l.minutes, 0),
    sessions: steps * 2,
  });
  assert.equal(startStep(state.level), steps);
  assert.equal(decide(steps, steps - 1, 'ready'), steps);
  assert.equal(decide(1, 1, 'support'), 1);
  assert.equal(decide(2, 2, 'support'), 2);
});

test('The seven sessions repeat only after each full practice is accepted', () => {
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
    for (const answer of ['again', 'ready']) {
      state.active = { step: steps, minutes: 15, elapsed: 500 };
      complete(state);
      state = restore(state);
      assert.equal(state.routine.count, i);
      assert.equal(titleFor(state.log[0]), l.title);
      respond(state, answer);
      respond(state, answer);
      assert.equal(state.routine.count, answer === 'again' ? i : i + 1);
    }
  }
  clearHistory(state);
  assert.equal(state.routine.count, 14);
  state.routine = routineSettings({ count: 3, minutes: 20, additions: ['walk', 'read'], short: true });
  assert.equal(currentLesson(state).minutes, 5);
  state.active = { step: steps, minutes: 5, elapsed: 72 };
  complete(state);
  assert.equal(titleFor(state.log[0]), 'A short return');
  respond(state, 'ready');
  assert.equal(currentLesson(state).minutes, 29);
  assert.equal(state.routine.count, 3);
  assert.equal(currentLesson(state).day, 3);
});

test('Both voices fit every combination of days, lengths, guidance and optional practices', () => {
  const used = new Set();
  for (let step = 0; step < steps; step++) keys(makePlan(step)).forEach((k) => used.add(k));
  checkTrack(makePlan(steps, { short: true }), 5);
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
            ordered(p, [...start, 'alert']);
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
                'toneStart',
                'arrive',
                'readStart',
                'readNext',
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
    assert.equal(currentLesson(restore(s)).title, l.title);
    respond(s, 'ready');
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
  assert.deepEqual(upgraded.added, ['foundation', 'sense', 'mood', 'observe', 'care']);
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
  assert.equal(data.pending, null);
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
test('More guidance preserves the learner’s place', () => {
  for (let i = 1; i < steps; i += 2) {
    const state = restore({ level: i, pending: i });
    const guided = respond(state, 'support');
    assert.equal(guided, i - 1);
    assert.equal(state.level, i);
    state.pending = guided;
    respond(state, 'ready');
    assert.equal(state.level, i);
  }
});
