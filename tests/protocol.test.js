import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { cues } from '../web/cues.js';
import { practices, cycle, lessons, makePlan, normalize, extras, timeAt } from '../web/protocol.js';

test('all recorded prompts fit inside their slots, with a buffer for silence', () => {
  const seconds = {};
  for (const id of Object.keys(cues)) {
    // CBR 80 kbps, including headers and padding, so this is an upper bound.
    const sizes = ['willow', 'cedar'].map(
      (v) => statSync('web/audio/' + v + '/' + id + '.mp3').size / 10000,
    );
    assert.ok(Math.min(...sizes) > 2, id);
    seconds[id] = Math.max(...sizes);
  }
  const seen = new Set();
  for (const practice of Object.keys(practices)) {
    for (let minutes = 5; minutes <= 120; minutes++) {
      const plan = makePlan({ minutes, practice, extras: Object.keys(extras) });
      for (const [index, prompt] of plan.track.entries()) {
        const next = plan.track[index + 1]?.at ?? plan.total;
        const stage = plan.phases[prompt.phase];
        const end = Math.min(next, stage.start + stage.seconds);
        assert.ok(prompt.text);
        assert.ok(
          end - prompt.at >= seconds[prompt.key] + 2,
          practice + ' ' + minutes + ' min ' + prompt.key,
        );
        assert.equal(timeAt(plan, prompt.at).prompt, prompt);
        seen.add(prompt.key);
      }
    }
  }
  assert.equal(seen.size, Object.keys(cues).length);
});

test('9,280 plans preserve total time and ordering', () => {
  const choices = Object.keys(extras);
  for (const practice of Object.keys(practices)) {
    for (let minutes = 5; minutes <= 120; minutes++) {
      for (let mask = 0; mask < 16; mask++) {
        const added = choices.filter((_, j) => mask & (1 << j));
        const plan = makePlan({ practice, minutes, extras: added });
        const extra = added.reduce((n, k) => n + extras[k], 0);
        assert.equal(plan.total, (minutes + (practice === 'timer' ? 0 : extra)) * 60);
        let t = 0;
        for (const step of plan.phases) {
          assert.equal(t, step.start);
          assert.equal(timeAt(plan, t).step, step);
          t += step.seconds;
        }
        assert.equal(t, plan.total);
        const order = plan.phases.map((s) => s.id);
        if (practice === 'timer') {
          assert.deepEqual(order, ['timer']);
          assert.equal(plan.track.length, 0);
        } else {
          assert.deepEqual(order, [
            ...added.filter((k) => k !== 'chant'),
            'centre',
            'root',
            'flow',
            'focus',
            ...added.filter((k) => k === 'chant'),
            practice,
            'integrate',
          ]);
        }
      }
    }
  }
});
test('course, storage boundaries and short sits', () => {
  assert.equal(new Set(lessons.map((r) => r[2])).size, 18);
  assert.deepEqual(cycle, ['vipassana', 'metta', 'prajna', 'vipassana', 'metta', 'prajna', 'questing']);
  const bad = normalize({
    practice: '__proto__',
    minutes: 0,
    extras: ['wrong', 'chant', 'chant'],
    volume: 900,
  });
  assert.equal(bad.practice, 'vipassana');
  assert.equal(bad.minutes, 5);
  assert.equal(bad.volume, 100);
  assert.deepEqual(bad.extras, ['chant']);
  assert.equal(
    makePlan(bad).track.some((c) => c.key === 'gap'),
    false,
  );
  assert.equal(
    makePlan({ minutes: 15 }).track.some((c) => c.key === 'gap'),
    true,
  );
});
