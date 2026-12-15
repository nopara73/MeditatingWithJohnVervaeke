import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync, readdirSync, readFileSync } from 'node:fs';
import {
  course,
  steps,
  describe,
  makePlan,
  cueAt,
  decide,
  startStep,
  cueText,
  settings,
  voiceNames,
} from '../web/protocol.js';
import { cues } from '../web/cues.js';
import {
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

test('Lesson timing belongs to the exercise, even with an old 60 minute preference', () => {
  assert.ok(!('minutes' in settings({ minutes: 60 })));
  assert.equal(describe(0).title, 'Return to the breath');
  assert.deepEqual(
    course.map((l) => l.minutes),
    [2, 2, 3, 3, 4, 4, 4, 4, 5, 5, 5, 6, 5, 6, 6, 3, 7, 8, 9, 10],
  );
  assert.equal(makePlan(0, 60).total, 120);
  assert.deepEqual(
    makePlan(0).track.map((c) => c.key),
    ['arrive', 'breathA', 'breathC', 'breathB', 'leave'],
  );
  assert.deepEqual(
    makePlan(1).track.map((c) => c.key),
    ['arrive', 'breathA', 'breathC', 'leave'],
  );
  assert.throws(() => makePlan(-1));
  assert.throws(() => makePlan(steps + 1));
  const paused = restore({ prefs: { minutes: 60 }, active: { step: 0, minutes: 60, elapsed: 900 } });
  assert.deepEqual(paused.active, { step: 0, minutes: 2, elapsed: 30 });
  assert.equal(restore({ active: { step: 0, minutes: 1, elapsed: 45 } }).active.elapsed, 45);
  assert.deepEqual(restore(paused), paused);
});
test('The quieter pass still teaches the goal and retains the same landmarks', () => {
  const known = new Set(['arrive', 'leave']);
  const essential = [
    'breathC',
    'nameB',
    'seatB',
    'scanA',
    'fieldA',
    'tallyA',
    'freshA',
    'selfA',
    'closeA',
    'strangerA',
    'frictionC',
    'everyoneA',
    'askB',
    'changeA',
    'responseA',
    'lifeB',
    'passA',
    'spaceA',
    'switchB',
    'togetherA',
  ];
  for (const l of course) {
    assert.match(l.source, /^https:\/\/www.youtube.com\/watch\?v=[\w-]{11}&t=\d+s$/);
    assert.ok(l.aim && l.question && l.hint && l.why && l.practice && l.aim !== l.practice);
    const learn = makePlan(2 * l.index),
      practice = makePlan(2 * l.index + 1);
    assert.equal(learn.total, practice.total);
    assert.ok(learn.track.length > practice.track.length, l.key);
    const current = ['A', 'B', 'C'].map((s) => l.key + s);
    for (const c of learn.track)
      assert.ok(known.has(c.key) || current.includes(c.key), 'premature ' + c.key);
    for (const key of current)
      assert.ok(
        learn.track.some((c) => c.key === key),
        key,
      );
    for (const c of practice.track) assert.ok(learn.track.some((x) => x.key === c.key && x.at === c.at));
    assert.ok(practice.track.some((c) => c.key === essential[l.index]));
    for (const track of [learn.track, practice.track]) {
      const names = track.map((c) => c.key);
      for (const [cue, prior] of [
        ['freshA', 'tallyA'],
        ['spaceA', 'passA'],
        ['everyoneA', 'selfA'],
        ['closeA', 'selfA'],
        ['switchB', 'spaceA'],
        ['switchB', 'everyoneA'],
        ['togetherA', 'switchB'],
        ['responseA', 'changeA'],
        ['seatC', 'seatB'],
      ]) {
        if (names.includes(cue))
          assert.ok(
            names.includes(prior) && names.indexOf(prior) < names.indexOf(cue),
            l.key + ' missing ' + prior,
          );
      }
    }
    current.forEach((k) => known.add(k));
  }
  assert.doesNotMatch(
    JSON.stringify([course, cues]),
    /awakening|spiritual|vipassana|metta\b|mantra|chakra|prayer|buddha/i,
  );
});
test('The visual instructions work with the sound off', () => {
  for (const opts of [{ guide: 'voice', volume: 0 }, { guide: 'bells' }, { guide: 'silent' }]) {
    assert.match(cueText(makePlan(0).track[0], opts), /screen/);
    assert.doesNotMatch(cueText(makePlan(0).track.at(-1), opts), /eyes/);
  }
});
test('Every cue fits both local narrators, with room to practice between cues', () => {
  const used = new Set(),
    lengths = {};
  for (const voice of Object.keys(voiceNames)) {
    const dir = 'web/audio/' + voice;
    assert.deepEqual(
      readdirSync(dir).sort(),
      Object.keys(cues)
        .map((k) => k + '.mp3')
        .sort(),
    );
    for (const name of Object.keys(cues)) {
      const file = dir + '/' + name + '.mp3',
        bytes = statSync(file).size;
      assert.ok(bytes > 13000, file);
      // All course narration is encoded at 80 kbit/s CBR. This includes the header and padding.
      lengths[name] = Math.max(lengths[name] || 0, bytes / 10000);
    }
  }
  for (let step = 0; step <= steps; step++) {
    {
      const minutes = describe(step).minutes;
      const plan = makePlan(step);
      assert.equal(plan.total, minutes * 60);
      assert.equal(plan.track[0].at, 0);
      assert.equal(plan.track.at(-1).at, plan.total - 10);
      plan.track.forEach((c, i) => {
        used.add(c.key);
        assert.ok(c.text && c.text === cues[c.key]);
        assert.equal(cueAt(plan, c.at), i);
        if (i) assert.equal(cueAt(plan, c.at - 0.001), i - 1);
        const slot = (plan.track[i + 1]?.at ?? plan.total) - c.at;
        assert.ok(slot <= (step < 4 ? 65 : step < 14 ? 95 : 125), 'Long gap at ' + step + ' ' + c.key);
        assert.ok(
          lengths[c.key] + (c.key === 'leave' ? 0.5 : 4) < slot,
          c.key + ' needs ' + lengths[c.key] + 's in ' + slot + 's',
        );
      });
    }
  }
  assert.deepEqual([...used].sort(), Object.keys(cues).sort());
  assert.ok(readFileSync('web/audio/bell.mp3').length > 10000);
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

test('Ongoing practice only opens after the course and only uses previously learned cues', () => {
  const learned = new Set();
  for (let i = 0; i < steps; i++) {
    assert.equal(startStep(i, steps), i);
    assert.equal(restore({ level: i, active: { step: steps, minutes: 1, elapsed: 0 } }).active, null);
    makePlan(i).track.forEach((c) => learned.add(c.key));
  }
  assert.equal(makePlan(steps).total, 600);
  makePlan(steps).track.forEach((c) => assert.ok(learned.has(c.key)));
  const daily = restore({ level: steps, active: { step: steps, minutes: 5, elapsed: 171 } });
  complete(daily);
  assert.equal(titleFor(daily.log[0]), 'Daily practice');
  respond(daily, 'ready');
  assert.equal(daily.level, steps);
  assert.equal(daily.pending, null);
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
