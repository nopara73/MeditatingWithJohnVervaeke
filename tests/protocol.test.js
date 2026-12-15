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
  durations,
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

test('A beginner has only one task, at every duration', () => {
  assert.equal(settings().minutes, 3);
  assert.equal(describe(0).title, 'Follow one breath');
  for (const minutes of durations) {
    assert.deepEqual(
      makePlan(0, minutes).track.map((c) => c.key),
      ['arrive', 'breathA', 'breathB', 'breathC', 'leave'],
    );
    assert.deepEqual(
      makePlan(1, minutes).track.map((c) => c.key),
      ['arrive', 'breathA', 'leave'],
    );
  }
  assert.throws(() => makePlan(0, 4));
  assert.throws(() => makePlan(-1, 1));
  assert.throws(() => makePlan(steps + 1, 1));
});

test('Every lesson teaches one skill and repeats it with two fewer reminders', () => {
  assert.equal(course.length, 20);
  assert.equal(new Set(course.map((l) => l.key)).size, course.length);
  const known = new Set();
  for (const l of course) {
    assert.match(l.source, /^https:\/\/www.youtube.com\/watch\?v=[\w-]{11}&t=\d+s$/);
    assert.ok(l.aim && l.question && l.hint);
    assert.ok(l.index === 0 ? l.review === null : known.has(l.review));
    for (const minutes of durations) {
      const learning = makePlan(l.index * 2, minutes),
        practice = makePlan(l.index * 2 + 1, minutes);
      const bridge = l.review && minutes > 1 ? [l.review + 'A'] : [];
      assert.deepEqual(
        learning.track.map((c) => c.key),
        ['arrive', ...bridge, l.key + 'A', l.key + 'B', l.key + 'C', 'leave'],
      );
      assert.equal(practice.track.length, learning.track.length - 2);
      const simple = practice.track.map((c) => c.key);
      assert.ok(simple.at(-2).startsWith(l.key));
      assert.deepEqual(simple.slice(0, -2), ['arrive', ...bridge]);
      assert.equal(simple.at(-1), 'leave');
    }
    known.add(l.key);
  }
  assert.doesNotMatch(
    JSON.stringify([course, cues]),
    /awakening|spiritual|vipassana|metta\b|mantra|chakra|prayer|buddha/i,
  );
});

test('All 451 timelines fit both local narrators, including the shortest sits', () => {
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
    for (const minutes of durations) {
      const plan = makePlan(step, minutes);
      assert.equal(plan.total, minutes * 60);
      assert.equal(plan.track[0].at, 0);
      assert.equal(plan.track.at(-1).at, plan.total - 9);
      plan.track.forEach((c, i) => {
        used.add(c.key);
        assert.ok(c.text && c.text === cues[c.key]);
        assert.equal(cueAt(plan, c.at), i);
        if (i) assert.equal(cueAt(plan, c.at - 0.001), i - 1);
        const slot = (plan.track[i + 1]?.at ?? plan.total) - c.at;
        assert.ok(
          lengths[c.key] + (i ? 0.5 : 1.6) < slot,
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
    state.active = { step, minutes: 3, elapsed: 5 };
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
    state.active = { step, minutes: 1, elapsed: 59 };
    complete(state);
    respond(state, 'ready');
    respond(state, 'ready');
    assert.equal(state.level, step + 1);
    assert.equal(startStep(state.level, step), step);
    assert.equal(decide(state.level, step, 'ready'), step + 1);
    assert.equal(decide(state.level, step, 'support'), step + 1);
  }
  assert.deepEqual(totals(state.log), { minutes: steps * 4, sessions: steps * 2 });
  assert.equal(startStep(state.level), steps);
  assert.equal(decide(steps, steps - 1, 'ready'), steps);
  assert.equal(decide(1, 1, 'support'), 0);
  assert.equal(decide(2, 2, 'support'), 2);
});

test('Ongoing practice only opens after the course and only uses previously learned cues', () => {
  const learned = new Set();
  for (let i = 0; i < steps; i++) {
    assert.equal(startStep(i, steps), i);
    assert.equal(restore({ level: i, active: { step: steps, minutes: 1, elapsed: 0 } }).active, null);
    makePlan(i, 3).track.forEach((c) => learned.add(c.key));
  }
  for (const m of durations) {
    makePlan(steps, m).track.forEach((c) => assert.ok(learned.has(c.key)));
  }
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
  assert.equal(data.prefs.minutes, 3);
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
  assert.equal(state.prefs.minutes, 3);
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
