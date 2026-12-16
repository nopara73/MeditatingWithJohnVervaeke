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
import { cues } from '../web/cues.js';
import { SessionSound } from '../web/sound.js';
import { MediaSound } from '../web/media.js';
import { home, notes, about, feedback, progress } from '../web/screens.js';
import {
  migrate,
  migratePairs,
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
    assert.ok(l.aim && l.practiceTitle && l.practiceAim && l.hint && l.why);
    const first = sessions.find((s) => s.key === l.key).step;
    const learn = makePlan(first),
      practice = makePlan(first + 1);
    assert.equal(describe(first).aim, describe(first + 1).aim);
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

test('Three two-minute sits fade the guidance before introducing the first new skill', () => {
  const opening = [0, 1, 2].map((step) => makePlan(step));
  assert.deepEqual(
    opening.map((p) => p.track.length),
    [7, 5, 4],
  );
  for (const [step, p] of opening.entries()) {
    assert.equal(describe(step).key, 'breath');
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
  assert.equal(describe(3).key, 'name');
  assert.equal(describe(3).minutes, 3);
  assert.ok(keys(makePlan(3)).includes('nameA'));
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
    assert.match(end.text, /open your eyes/i);
    assert.doesNotMatch(end.text, /hands|arms/);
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
        if (
          ![
            'walkStart',
            'walkStep',
            'walkMove',
            'walkTurn',
            'walkBreath',
            'walkFlow',
            'walkStop',
            'settle',
            'readStart',
            'leave',
          ].includes(c.key)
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
  assert.match(cues.lifeC, /silence.*imagine your reply/);
  assert.match(cues.askC, /no answer.*breathing/i);
  assert.match(cues.allow, /without a pause/);
});
test('Only one technique is taught at each step', () => {
  const ambiguous =
    /\b(?:or|either|perhaps|maybe|choose|pick (?:one|a|your)|whichever|nostrils?|nose|reverse|alternatively|could try|for example|your choice|if you like|whatever works|imagine them)\b/i;
  const check = (l) => {
    for (const text of [l.title, l.aim, l.why, l.hint, l.practiceAim].filter(Boolean))
      assert.doesNotMatch(text, ambiguous);
    const p = planFor(l);
    const names = keys(p);
    assert.equal(p.track.find((c) => c.key === 'arrive').text, cues.arrive);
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

test('The practice has a supported resting position on every screen', () => {
  const seated = /sit back in your chair.*feet flat.*both hands, palms down, on your thighs/i;
  const strain =
    /\b(?:right (?:palm|hand)|belly button|stay still|keep (?:your )?(?:hands?|body) still|hold your (?:arms?|hands?|breath)|knees slightly bent|under your (?:palm|hand)|hand (?:travels|moves?)|pressure against your palm)\b/i;
  const check = (l) => {
    const state = restore({ level: l.step });
    if (l.daily)
      state.routine = routineSettings({
        count: l.day,
        short: l.short,
        additions: l.enabled?.map((a) => a.id),
      });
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
        assert.match(start, /Clear a level path.*Stand beside your chair/);
        assert.doesNotMatch(start, /hands? .*thigh/i);
        assert.match(guideText, /Start with slow walking[\s\S]*When the seated practice begins/);
        if (!plan.spoken)
          assert.match(plan.track.find((c) => c.key === 'walkStop').text, /Stay beside your chair/);
      }
      for (const cue of plan.track) {
        assert.doesNotMatch(cue.text, strain);
        assert.doesNotMatch(setup(plan, cue.at), strain);
        if (cue.at >= plan.sitStart && cue.at < plan.sitEnd) {
          assert.match(restAt(plan, cue.at), seated);
          // Outside the contact exercise, breathing and attention never require
          // tracking a hand. Contact comes solely from its weight on the thigh.
          if (!['seatA', 'senseA', 'senseB', 'senseC', 'senseD', 'process', 'use'].includes(cue.key))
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
  assert.match(cues.senseA, /resting on your thigh/i);
  assert.match(cues.release, /adjustment/);
});

test('Each arm lift returns to rest within the same cue, even in a combined routine', () => {
  const arms = ['standBall', 'standOpen', 'sitOpen'];
  for (const [key, line] of Object.entries(cues)) {
    if (/\b(lift|raise)\b.*\b(hands|arms)\b/i.test(line)) {
      assert.ok(arms.includes(key), key);
      assert.match(line, /lower.*rest|back on your thighs and rest/i, key);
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
            cue.key === 'sitOpen' ? /palms down, on your thighs/i : /arms hang at your sides/i,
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
        )
          assert.match(cue.text, /stop by your chair.*read/i);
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
      const expected = offset === 2 ? [[cue.key, 0]] : [];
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
      assert.ok(start.includes(step === 2 ? 'Even fewer prompts' : 'Fewer prompts'));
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
    assert.ok(screen.includes(step + 1 + ' of 49 complete'));
    assert.ok(screen.includes(currentLesson(state).title));
    assert.ok(!/data-act="(?:again|longer|support)"/.test(screen));
    state = restore(JSON.parse(JSON.stringify(state)));
    assert.equal(state.level, step + 1);
    assert.equal(startStep(state.level, step), step);
    assert.ok(home(state, currentLesson(state)).includes('Session ' + (step + 1) + ' complete'));
  }
  assert.equal(titles.size, steps);
  assert.deepEqual(totals(state.log), {
    minutes: course.reduce((s, l) => s + 2 * l.minutes, 0) + 2,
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
  assert.match(h(), /Session 2 of 49[\s\S]*Follow the rise and fall[\s\S]*Same exercise as session 1/);
  assert.match(h(), /Coming up · Session 3[\s\S]*Stay with your breath · 2 min/);
  assert.doesNotMatch(h(), /data-act="(?:audio|notes|routine)"|Learn|Willow/);
  last.date = now;
  assert.match(h(), /Today/);
  last.date = new Date(2025, 11, 20).getTime();
  assert.match(h(), /Dec 20, 2025/);
  clearHistory(state);
  assert.doesNotMatch(h(), /Yesterday|Today|previous-stop/);
  assert.match(h(), /Session 2 of 49/);
  assert.match(progress(state, currentLesson(state)), /1 of 49 complete/);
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
      /Session 3 of 49[\s\S]*Even fewer prompts[\s\S]*Same exercise as session 2/,
    );
    s.active = { step: 2, minutes: 2, elapsed: 87 };
    assert.equal(instructionAt(planFor(currentLesson(restore(s))), 87).key, 'breathA');
    const receipt = complete(s);
    assert.equal(s.log.length, 3);
    assert.equal(restore(s).level, 3);
    assert.equal(currentLesson(s).key, 'name');
    assert.match(feedback(s, receipt), /Session 4 · New skill/);
  }
});

test('Existing practices keep their place, timing, history and daily rotation when the quiet sit is inserted', () => {
  for (let step = 2; step <= 48; step++) {
    const l = describe(step + 1);
    const s = migratePairs({
      level: step,
      active: { step, minutes: l.minutes, elapsed: 38 },
      routine: { count: 7 },
      log: [
        { step: step - 1, seconds: 120, date: 2 },
        { step: null, seconds: 42, date: 1 },
      ],
    });
    assert.equal(s.level, step + 1);
    assert.equal(currentLesson(s).title, l.title);
    assert.deepEqual(s.active, { step: step + 1, minutes: l.minutes, elapsed: 38 });
    assert.equal(s.routine.count, 7);
    assert.deepEqual(s.added, [2]);
    assert.equal(s.log[0].step, step === 2 ? 1 : step);
    assert.equal(s.log[1].step, null);
    assert.deepEqual(restore(s), s);
    assert.match(progress(s, currentLesson(s)), new RegExp(step + ' of 49 complete'));
  }
  const s = migratePairs({ level: 3, log: [{ step: 2, seconds: 180, date: 1 }] });
  assert.equal(titleFor(s.log[0]), 'Name the thought');
  assert.equal(s.level, 4);
  assert.match(home(s, currentLesson(s, 2)), /Start session 3/);
  s.active = { step: 2, minutes: 2, elapsed: 40 };
  const receipt = complete(s);
  assert.equal(receipt.review, false);
  assert.equal(s.level, 4);
  assert.deepEqual(s.added, []);
  assert.match(feedback(s, receipt), /Session 3 complete/);
  assert.deepEqual(migratePairs({ level: 18, added: [14, 15] }).added, [2, 15, 16]);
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
    assert.equal(restore(s).level, Math.min(l.step + 1, steps));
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
  assert.deepEqual(upgraded.added, [2, 15, 16, 29, 30, 31, 32, 43, 44, 45, 46]);
  upgraded.active = { step: 15, minutes: 9, elapsed: 0 };
  complete(upgraded);
  assert.ok(!upgraded.added.includes(15) && upgraded.added.includes(16));
  assert.match(progress(upgraded, currentLesson(upgraded)), /39 of 49 complete/);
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
