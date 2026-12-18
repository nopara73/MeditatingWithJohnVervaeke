// Run after npm run build with Playwright available. Set SITE_URL to exercise the public site.
const { chromium, firefox, webkit } = require('playwright');
const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const dir = path.resolve('dist'),
  external = process.env.SITE_URL;
let server;
async function serve() {
  if (external) return external;
  const prefix = '/MeditatingWithJohnVervaeke/';
  server = http.createServer((req, res) => {
    const key = req.url.split('?')[0].slice(prefix.length) || 'index.html';
    const f = path.resolve(dir, key);
    if (req.url === '/favicon.ico') {
      res.writeHead(204).end();
      return;
    }
    if (!req.url.startsWith(prefix) || !f.startsWith(dir + path.sep) || !fs.existsSync(f)) {
      res.writeHead(404).end();
      return;
    }
    const mime = {
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.html': 'text/html',
      '.svg': 'image/svg+xml',
      '.mp3': 'audio/mpeg',
      '.woff2': 'font/woff2',
    };
    res.setHeader('Content-Type', mime[path.extname(f)] || 'text/plain');
    res.end(fs.readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return 'http://localhost:' + server.address().port + prefix;
}
async function main() {
  const url = await serve();
  const engine = process.env.ENGINE || 'chromium';
  const browser = await { chromium, firefox, webkit }[engine].launch({ headless: true });
  try {
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      serviceWorkers: engine === 'chromium' ? 'allow' : 'block',
      viewport: { width: 1366, height: 768 },
    });
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().startsWith(url)) errors.push(r.url() + ' ' + r.status());
    });
    await page.addInitScript(() => {
      let shift = 0;
      // Keep the session clock deterministic even when browsers decode a large
      // voice pack in the background. Rendering and audio still run in real time.
      const startTime = performance.now();
      Object.defineProperty(performance, 'now', { value: () => startTime + shift });
      window.advance = (ms) => {
        shift += ms;
      };
      window.clips = [];
      if (!window.AudioContext && !window.webkitAudioContext) {
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
          if (this.src.match(/\/(willow|cedar)\//)) window.clips.push(this.src);
          return play.call(this);
        };
        return;
      }
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (!this.loop) window.clips.push(this.buffer.duration);
        return start.apply(this, args);
      };
    });
    const find = (a) => page.locator('[data-act="' + a + '"]:visible').first();
    const click = (a) => find(a).click();
    const modal = (a) =>
      page
        .locator('dialog[open] [data-act="' + a + '"]')
        .first()
        .click();
    const setting = async (name) => {
      await click('settings');
      await modal(name);
    };
    const text = (s) => page.locator(s).first().innerText();
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('mw-jv:course:6')));
    const advance = async (seconds) => {
      await page.evaluate((s) => window.advance(s * 1000), seconds);
      await page.waitForTimeout(300);
    };
    const finish = async () => {
      await page.evaluate(
        (minutes) => window.advance((minutes * 60 + 1) * 1000),
        (await state()).active.minutes,
      );
      await find('ready').waitFor();
    };
    const noOverflow = async () =>
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'overflow at ' + page.viewportSize().width,
      );
    await page.goto(url);
    await find('start').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await text('h1'), 'Feel your belly move');
    assert.equal(await text('#amount'), '2');
    assert.match(await text('.intro p'), /both hands, palms down, on your thighs/i);
    assert.match(await text('.next-stop'), /Session 2/);
    assert.equal(
      await page.locator('.previous-stop,header .notes,[data-act=audio],[data-act=routine]').count(),
      0,
    );
    assert.match(await text('.setup'), /eyes open.*close and reopen/i);
    assert.equal(await page.locator('#minutes,[data-act="more"],[data-act="less"]').count(), 0);
    assert.match(await text('.eyeline'), /Session 1 of 309/i);
    assert.doesNotMatch(
      await text('#app'),
      /Name the thought|Count complete breaths|Vipassana|Awakening/i,
    );
    for (const [width, height] of [
      [320, 620],
      [390, 840],
      [550, 800],
      [620, 705],
      [815, 670],
      [1024, 700],
      [1440, 900],
      [1366, 768],
    ]) {
      await page.setViewportSize({ width, height });
      await noOverflow();
      if (width >= 815)
        assert.ok(
          await page.evaluate(
            () =>
              document.querySelector('[data-act="start"]').getBoundingClientRect().bottom <= innerHeight,
          ),
        );
    }
    await click('progress');
    assert.equal(await page.locator('dialog .entry').count(), 1);
    assert.doesNotMatch(await text('dialog'), /Name the thought/);
    await modal('close');
    await setting('notes');
    assert.match(await page.locator('dialog a').first().getAttribute('href'), /AdL9Yd0lB_k&t=923s/);
    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('+');
    assert.equal(await text('#amount'), '2');
    await setting('notes');
    assert.match(await text('.landmarks'), /Settle into the chair[\s\S]*Feel your belly move/);
    await page.locator('summary').click();
    assert.match(await text('.script'), /both hands, palms down, on your thighs/i);
    assert.deepEqual(await page.locator('.script time').allTextContents(), [
      '0:00',
      '0:14',
      '0:29',
      '0:44',
      '1:05',
      '1:27',
      '1:50',
    ]);
    const script = await page.locator('.script li span').allTextContents();
    await modal('close');

    // Reading the whole script is not a completed practice, even after a long pause.
    const untouched = await state();
    await click('inspect');
    assert.ok(await find('previous').isDisabled());
    assert.equal(await text('#cue'), script[0]);
    await click('next');
    assert.equal(await text('#cue-time'), '0:14');
    assert.match(await text('#cue'), /close your eyes/i);
    await click('replay');
    await page.waitForFunction(() => window.clips.length > 0);
    await page.keyboard.press('ArrowLeft');
    for (let i = 1; i < script.length; i++) {
      await page.keyboard.press('ArrowRight');
      assert.equal(await text('#cue'), script[i]);
    }
    assert.ok(await find('next').isDisabled());
    assert.match(await text('#cue'), /open your eyes/i);
    await advance(150);
    assert.deepEqual(await state(), untouched);
    await page.keyboard.press('Home');
    assert.equal(await text('#cue'), script[0]);
    await page.keyboard.press('Escape');
    await page.goto(url + 'start.html');
    assert.equal(await text('.intro .aim'), script[0]);
    await page.goto(url + 'start.html?review=coil&cue=walkSpiral');
    assert.match(await text('#cue'), /After brushing right/i);
    await click('next');
    assert.match(await text('#cue'), /Picture the turn first/i);
    await click('back');
    assert.deepEqual(await state(), untouched);
    assert.equal(await text('.intro .aim'), script[0]);
    await page.goto(url + 'review.html');
    await find('next').waitFor();
    assert.equal(await text('#cue'), script[0]);
    assert.deepEqual(await state(), untouched);
    await click('back');
    await click('settings');
    await page.locator('#volume').fill('0');
    await modal('close');
    assert.match(await text('.setup'), /eyes open.*screen/i);
    await click('inspect');
    await click('next');
    assert.match(await text('#cue'), /eyes open/i);
    assert.equal(await find('replay').count(), 0);
    await click('back');
    await click('settings');
    await page.locator('#volume').fill('80');
    await modal('voice:cedar');
    await page.waitForFunction(() => window.clips.length > 0);
    await modal('voice:willow');
    await modal('close');
    await page.evaluate(() => (window.clips = []));
    await click('start');
    await page.waitForFunction(() => window.clips.length > 0);
    assert.match(await text('#cue'), /both hands, palms down, on your thighs/i);
    await click('pause');
    const fixed = await text('#elapsed');
    await advance(10);
    assert.equal(await text('#elapsed'), fixed);
    await click('clock');
    assert.equal(await page.locator('#elapsed').isVisible(), false);
    await click('clock');
    await click('pause');
    await advance(16);
    assert.match(await text('#cue'), /close your eyes/i);
    await click('next');
    assert.equal(await text('#cue'), script[2]);
    assert.match(script[2], /chair support your back/);
    assert.ok(!(await page.locator('#orientation').isVisible()));
    const paused = await state();
    assert.ok(paused.active.elapsed >= 16 && paused.active.elapsed < 29);
    await page.keyboard.press('End');
    assert.equal(await text('#cue'), script.at(-1));
    assert.ok(await find('next').isDisabled());
    await advance(250);
    await click('previous');
    assert.equal(await text('#cue'), script.at(-2));
    assert.deepEqual(await state(), paused);
    await click('back');
    assert.equal(await text('#cue'), script[1]);
    assert.equal(await find('pause').getAttribute('aria-label'), 'Pause');
    await click('settings');
    await modal('mode:silent');
    await modal('close');
    assert.match(await text('#cue'), /eyes open/i);
    await click('settings');
    await modal('mode:voice');
    await modal('close');
    assert.equal(await text('#cue'), script[1]);
    await advance(29);
    assert.match(await text('#cue'), /belly expand.*settle/i);
    await click('replay');
    assert.equal(await find('pause').getAttribute('aria-label'), 'Resume');
    const beforeSave = await state();
    await click('next');
    await page.keyboard.press('Escape');
    assert.equal(await find('pause').getAttribute('aria-label'), 'Resume');
    await click('next');
    await click('end');
    await modal('save');
    assert.match(await find('start').innerText(), /Resume/);
    assert.equal((await state()).level, 0);
    assert.deepEqual(await state(), beforeSave);
    await page.reload();
    assert.equal(await text('.intro .rest'), script[0]);
    assert.equal(await text('.intro .aim'), script[3]);
    assert.match(await text('.setup'), /close your eyes when you resume/i);
    await click('inspect');
    await page.keyboard.press('End');
    await click('back');
    assert.deepEqual(await state(), beforeSave);
    await click('start');
    await finish();
    assert.equal(await text('h1'), 'Session 1 complete');
    assert.equal((await state()).level, 1);
    assert.equal((await state()).log.length, 1);
    assert.match(await text('.meter'), /1 of 309 complete/);
    assert.match(await text('.upcoming'), /Session 2.*Fewer prompts/);
    assert.equal(await page.locator('.feedback button').count(), 1);
    // Closing the tab at the bell needs no extra confirmation.
    await page.reload();
    assert.match(
      await text('.previous-stop'),
      /Session 1 complete[\s\S]*Today.*Feel your belly move.*2 min/,
    );
    assert.equal(await text('h1'), 'Follow the rise and fall');
    assert.match(await text('.eyeline'), /Session 2 of 309.*fewer prompts/is);
    assert.match(await text('.aim'), /Same exercise as session 1/);
    assert.match(await find('start').innerText(), /Start session 2[\s\S]*2 min/);
    assert.match(await text('.next-stop'), /Session 3[\s\S]*Stay with your breath.*2 min/);
    await click('inspect');
    assert.match(await text('#position'), /1 of 5/);
    await click('back');
    await click('progress');
    assert.equal(await page.locator('dialog .entry').count(), 2);
    assert.match(await text('dialog .meter'), /1 of 309 complete/);
    await modal('review:0');
    assert.match(await text('.eyeline'), /Repeat/i);
    assert.equal((await state()).level, 1);
    await click('current');
    await click('start');
    assert.match(await text('#lesson-label'), /Session 2 of 309/i);
    await finish();
    assert.equal(await text('h1'), 'Session 2 complete');
    assert.equal((await state()).level, 2);
    assert.match(await text('.upcoming'), /Session 3.*Even fewer prompts/i);
    await click('ready');
    assert.match(await text('.eyeline'), /Session 3 of 309.*Even fewer prompts/is);
    assert.equal(await text('h1'), 'Stay with your breath');
    assert.match(await text('.aim'), /Same exercise as session 2.*over a minute/);
    assert.match(await text('.next-stop'), /Session 4[\s\S]*Find your balance.*3 min/);
    await click('inspect');
    assert.match(await text('#position'), /1 of 4/);
    for (const [time, instruction] of [
      ['0:14', script[1]],
      ['0:28', script[3]],
      ['1:50', script.at(-1)],
    ]) {
      await click('next');
      assert.equal(await text('#cue-time'), time);
      assert.equal(await text('#cue'), instruction);
    }
    assert.ok(await find('next').isDisabled());
    await click('back');
    assert.equal((await state()).level, 2);
    await click('progress');
    await modal('review:0');
    await click('start');
    await finish();
    assert.equal(await text('h1'), 'Session 1 repeated');
    await click('ready');
    assert.equal(await text('h1'), 'Stay with your breath');
    assert.equal((await state()).level, 2);
    await click('progress');
    assert.match(await text('dialog .meter'), /2 of 309 complete/);
    await modal('history');
    assert.equal(await page.locator('dialog .entry').count(), 3);
    assert.match(await text('dialog .entry'), /Session 1 repeat/);
    await modal('clear');
    await modal('erase');
    await modal('close');
    assert.equal((await state()).level, 2);
    assert.equal((await state()).log.length, 0);
    await click('settings');
    await modal('mode:bells');
    await modal('toggle:clock');
    await modal('close');
    await setting('notes');
    await page.locator('.sheet summary').click();
    assert.doesNotMatch(await text('.script'), /close your eyes|open your eyes/i);
    await modal('close');
    await click('start');
    assert.match(await text('#cue'), /both hands, palms down, on your thighs/i);
    assert.equal(await find('replay').count(), 0);
    assert.ok(!(await page.locator('#elapsed').isVisible()));
    await click('settings');
    await modal('mode:silent');
    await modal('close');
    assert.equal(await find('pause').getAttribute('aria-label'), 'Pause');
    await click('end');
    await modal('save');
    await click('discard');
    await modal('discard-now');
    assert.equal((await state()).active, null);
    assert.equal((await state()).prefs.guide, 'silent');
    assert.equal((await state()).level, 2);
    await page.reload();
    // Walk every remaining lesson in order. No direct progress writes.
    const { sessions } = await import('../web/protocol.js');
    const durations = sessions.map((l) => l.minutes);
    assert.equal(durations.length, 309);
    for (let step = 2; step < durations.length; step++) {
      const minutes = durations[step];
      assert.equal(await text('#amount'), String(minutes));
      assert.ok((await text('.eyeline')).toLowerCase().includes('session ' + (step + 1) + ' of 309'));
      assert.match(await text('.eyeline'), new RegExp(sessions[step].guidance ?? 'New skill', 'i'));
      assert.equal(await text('h1'), sessions[step].title);
      if (step === 3) {
        assert.equal(await text('h1'), 'Find your balance');
        assert.match(await text('.aim'), /upright.*clear of the backrest/);
        await setting('notes');
        assert.match(
          await text('.lesson-prep'),
          /Getting ready[\s\S]*clear of the backrest[\s\S]*Keep the balance you find/,
        );
        await modal('close');
      }
      if (step % 40 === 0) console.log(engine, 'reached session', step + 1);
      if (step === 307) assert.equal(await text('#amount'), '59');
      if (step === 205) assert.match(await text('a.link'), /Watch John demonstrate/);
      if (step > 2) assert.ok((await text('.previous-stop')).includes('Session ' + step + ' complete'));
      await noOverflow();
      await click('start');
      assert.equal((await state()).active.minutes, minutes);
      if (step === 3) {
        assert.match(await text('#cue'), /upright, clear of the backrest/i);
        await advance(15);
        assert.match(await text('#cue'), /Keep your eyes open/);
        await advance(17);
        assert.match(await text('#cue'), /Rock very slightly forward and back/);
        await click('pause');
        assert.match(await text('#cue'), /clear of the backrest/);
        await click('end');
        await modal('save');
        await page.reload();
        assert.match(await text('.rest'), /clear of the backrest/);
        assert.doesNotMatch(await text('.intro'), /sit back|close your eyes/i);
        await click('start');
        assert.match(await text('#cue'), /Rock very slightly/);
        await advance(24);
        assert.match(await text('#cue'), /left and right/);
        await advance(25);
        assert.match(await text('#cue'), /enough effort to stay upright/);
      }
      if (step === 5) {
        await advance(96);
        assert.match(await text('#cue'), /Tip your head/);
        await click('pause');
        assert.match(await text('#cue'), /clear of the backrest/);
        await click('pause');
        await advance(20);
        assert.match(await text('#cue'), /Tilt your head/);
      }
      if (step === 205) {
        await advance(191);
        await click('pause');
        assert.ok(await find('round').isVisible());
        await click('round');
        assert.match(await text('#cue'), /eight breaths.*sweeps/);
        assert.equal((await state()).active.elapsed, 178);
      }
      if (step === 247) {
        await advance(55);
        assert.match(await text('#cue'), /three steps out and three back/);
        await advance(51);
        assert.match(await text('#cue'), /walk back.*chair.*face the path/);
        await click('pause');
        assert.match(await text('#cue'), /beside your chair facing the path/);
        await click('pause');
      }
      if (step === 17 || step === 23 || step === 307) {
        await click('next');
        await page.keyboard.press('End');
        if (step === 307) assert.match(await text('#passage'), /old question stay open/);
        else assert.match(await text('#cue'), /look up from the screen/i);
        await click('back');
        assert.equal(await find('pause').getAttribute('aria-label'), 'Pause');
      }
      if (step === 2) {
        assert.match(await text('#lesson-label'), /Even fewer prompts/i);
        await advance(30);
        assert.equal(await text('#cue'), script[3]);
        await advance(65);
        assert.equal(await text('#cue'), script[3]);
        await advance(16);
        assert.match(await text('#cue'), /look up from the screen/i);
      }
      await finish();
      if (step === 2) assert.match(await text('.upcoming'), /Session 4.*New skill/);
      assert.equal((await state()).level, step + 1);
      assert.equal(
        await text('h1'),
        step === durations.length - 1 ? 'Course complete' : 'Session ' + (step + 1) + ' complete',
      );
      assert.equal(await page.locator('.track').getAttribute('aria-valuenow'), String(step + 1));
      assert.equal((await state()).log[0].seconds, minutes * 60);
      await click('ready');
      assert.equal((await state()).level, step + 1);
    }
    assert.equal((await state()).level, 309);
    assert.equal(await text('h1'), 'Watch thoughts pass');
    assert.equal(await text('#amount'), '15');
    await click('progress');
    assert.equal(await page.locator('dialog .entry').count(), 310);
    await modal('review:148');
    assert.equal(await text('h1'), 'Change direction with the breath');
    await click('current');
    // A one-off short sit leaves the rotation and settings alone.
    await setting('routine');
    await modal('short');
    assert.equal(await text('#amount'), '5');
    await click('start');
    await finish();
    await page.reload();
    assert.equal((await state()).routine.count, 0);
    assert.equal(await text('#amount'), '15');
    // Changes are provisional until accepted.
    await setting('routine');
    await modal('duration:30');
    await modal('close');
    assert.equal(await text('#amount'), '15');
    await setting('routine');
    await modal('duration:20');
    await page.locator('#extras > summary').click();
    for (const id of ['read', 'walk', 'voice', 'stand', 'seated']) await modal('add:' + id);
    await modal('apply');
    assert.equal(await text('#amount'), '64');
    assert.match(await text('.intro .aim'), /Clear a level path.*Stand beside your chair/);
    assert.match(await text('.setup'), /Stop beside your chair to read/);
    await setting('notes');
    assert.match(
      await text('.landmarks'),
      /Slow walking[\s\S]*Standing movement[\s\S]*Reflective reading/,
    );
    await modal('close');
    await click('start');
    assert.match(await text('#cue'), /eyes open/);
    const controls = await find('next').boundingBox();
    await click('next');
    await page.keyboard.press('End');
    assert.match(await text('#passage'), /loudest/);
    assert.ok(Math.abs((await find('next').boundingBox()).y - controls.y) < 6);
    for (let i = 0; i < 16; i++) await click('previous');
    assert.match(await text('#passage'), /sparrow/);
    assert.doesNotMatch(await text('#cue'), /open your eyes/i);
    await click('previous');
    assert.ok(!(await page.locator('#passage').isVisible()));
    await click('back');
    assert.equal(await text('#phase'), 'Slow walking');
    await advance(843);
    assert.equal(await text('#phase'), 'Standing movement');
    await advance(177);
    assert.match(await text('#cue'), /eight breaths.*sweeps/);
    await click('pause');
    assert.match(await text('#cue'), /arms hang at your sides/);
    await click('pause');
    await advance(363);
    assert.equal(await text('#phase'), 'Seated movement');
    await advance(203);
    assert.match(await text('#cue'), /four openings.*five levels/);
    await click('pause');
    assert.match(await text('#cue'), /both hands on your thighs/);
    await click('pause');
    assert.match(await text('#cue'), /four openings.*five levels/);
    await advance(11);
    await click('pause');
    await click('pause');
    assert.equal(await text('#phase'), 'Rest between movements');
    assert.match(await text('#cue'), /both hands on your thighs/);
    await advance(326);
    assert.equal(await text('#phase'), 'Sit clear of the backrest');
    assert.match(await text('#cue'), /both hands on your thighs/i);
    await advance(14);
    assert.match(await text('#cue'), /eyes open/);
    await advance(282);
    assert.equal(await text('#phase'), 'Two notes');
    assert.match(await text('#cue'), /eyes open/);
    await advance(311);
    assert.match(await text('#cue'), /follow your breathing on your own/i);
    await click('end');
    await modal('save');
    await page.reload();
    await click('start');
    await advance(894);
    assert.equal(await text('#phase'), 'Reflective reading');
    assert.match(await text('#passage'), /sparrow/);
    await advance(165);
    assert.match(await text('#passage'), /loudest/);
    await advance(106);
    assert.match(await text('#passage'), /sparrow/);
    await advance(27);
    assert.match(await text('#passage'), /loudest/);
    await finish();
    assert.equal((await state()).log[0].seconds, 3840);
    await page.reload();
    assert.equal((await state()).routine.count, 1);
    await setting('routine');
    await modal('duration:15');
    await page.locator('#extras > summary').click();
    for (const id of ['seated', 'read', 'walk', 'voice', 'stand']) await modal('add:' + id);
    await page.locator('#fine > summary').click();
    await modal('toggle:sparse');
    await modal('apply');
    for (const [offset, title] of [
      'Widen your concern',
      'Change direction',
      'Catch the first hint',
      'Picture a passerby',
      'Follow the rhythm',
      'Stay with one question',
    ].entries()) {
      assert.equal(await text('h1'), title);
      const day = offset + 1;
      assert.equal((await state()).routine.count, day);
      assert.equal(await text('#amount'), '15');
      if (day === 2) {
        await setting('notes');
        assert.doesNotMatch(await text('.landmarks'), /Hold both/);
        await modal('close');
      }
      await click('start');
      await finish();
      if (day === 6) assert.equal(await text('h1'), 'Seven practices complete');
      await click('ready');
    }
    assert.equal(await text('h1'), 'Watch thoughts pass');
    assert.equal(await text('#amount'), '15');
    await setting('routine');
    await modal('duration:20');
    await modal('apply');
    assert.equal(await text('#amount'), '20');
    assert.equal((await state()).routine.count, 7);
    console.log(engine, 'passed all lessons, optional routine, pause, reading, short sit and rotation');
    // A returning learner's saved session retains the v2 schedule and cues.
    await page.evaluate(() => {
      localStorage.removeItem('mw-jv:course:6');
      localStorage.setItem(
        'mw-jv:course:2',
        JSON.stringify({
          level: 40,
          active: { step: 40, minutes: 10, elapsed: 509 },
          prefs: { guide: 'silent' },
        }),
      );
    });
    await page.reload();
    assert.equal(await text('h1'), 'Daily practice');
    await click('start');
    assert.match(await text('#cue'), /quiet stays in the background/);
    await finish();
    await click('ready');
    assert.equal((await state()).level, 309);
    assert.equal((await state()).routine.count, 0);
    assert.equal(await text('h1'), 'Watch thoughts pass');
    await click('progress');
    assert.match(await text('dialog'), /A plus marks new sessions/);
    await modal('close');
    const beforePreview = await state();
    await page.goto(url + 'daily.html');
    assert.equal(await text('h1'), 'Watch thoughts pass');
    await click('browse:previous');
    assert.equal(await text('h1'), 'Stay with one question');
    for (let i = 0; i < 3; i++) await click('browse:next');
    assert.equal(await text('h1'), 'Change direction');
    await click('routine');
    await page.locator('#fine > summary').click();
    await modal('toggle:overlap');
    await modal('duration:20');
    await modal('apply');
    assert.equal(await text('h1'), 'Hold both in view');
    await click('inspect');
    await click('next');
    await page.keyboard.press('End');
    await click('back');
    assert.deepEqual(await state(), beforePreview);
    await click('start');
    await advance(1202);
    await click('ready');
    assert.equal(await text('h1'), 'Catch the first hint');
    assert.deepEqual(await state(), beforePreview);
    await page.locator('header a').click();
    assert.equal(await text('h1'), 'Watch thoughts pass');
    assert.deepEqual(await state(), beforePreview);
    console.log('Independent preview passed');
    if (engine === 'chromium') {
      await page.waitForFunction(() => !!navigator.serviceWorker?.controller, undefined, {
        timeout: 120000,
      });
      const recordings = 1 + 2 * Object.keys((await import('../web/cues.js')).cues).length;
      const cached = () =>
        page.evaluate(async () => {
          const scope = (await navigator.serviceWorker.ready).scope;
          const keys = (await caches.keys()).filter((k) => k.startsWith('mw-jv:' + scope));
          const saved = await Promise.all(keys.map(async (k) => (await caches.open(k)).keys()));
          return saved.flat().filter((r) => r.url.endsWith('.mp3')).length;
        });
      const deadline = Date.now() + 300000;
      while ((await cached()) !== recordings && Date.now() < deadline) await page.waitForTimeout(1000);
      assert.equal(await cached(), recordings);
      await page.context().setOffline(true);
      await page.goto(url + 'start.html');
      assert.equal(await text('h1'), 'Watch thoughts pass');
      await page.reload();
      await find('start').waitFor();
      await click('settings');
      await modal('mode:voice');
      await modal('voice:cedar');
      await modal('close');
      await page.evaluate(() => (window.clips = []));
      await click('start');
      await page.waitForFunction(() => window.clips.length > 0);
      await finish();
      assert.equal((await state()).level, 309);
      assert.equal(
        await page.evaluate(() =>
          document.querySelector('#notice')?.textContent.includes('unavailable'),
        ),
        false,
      );
      assert.equal(
        await page.evaluate(async () => {
          const script = document.querySelector('script[type="module"]').src;
          const recording = new URL('./audio/cedar/togetherC.mp3', script);
          return (await fetch(recording)).ok;
        }),
        true,
      );
      console.log('Offline reload and playback passed');
    }
    // Reproduce an upgrade with the previous version's overnight checkpoint,
    // including a completed session whose confirmation screen was left open.
    const returning = await browser.newPage({
      serviceWorkers: 'block',
      viewport: { width: 2090, height: 1426 },
    });
    returning.on('pageerror', (e) => errors.push(e.message));
    await returning.clock.setFixedTime(new Date(2026, 11, 16, 9, 0));
    await returning.goto(url + 'start.html');
    for (const pending of [0, null]) {
      await returning.evaluate((pending) => {
        const date = new Date(2026, 11, 15, 22, 0).getTime();
        localStorage.setItem(
          'mw-jv:course:3',
          JSON.stringify({
            level: pending === null ? 1 : 0,
            pending,
            active: null,
            log: [{ step: 0, date, seconds: 120 }],
            prefs: { voice: 'cedar' },
          }),
        );
      }, pending);
      await returning.reload();
      assert.equal(await returning.locator('.previous-stop time').innerText(), 'Yesterday');
      assert.match(await returning.locator('.previous-stop strong').innerText(), /Session 1 complete/);
      assert.equal(await returning.locator('h1').innerText(), 'Follow the rise and fall');
      assert.match(await returning.locator('[data-act=start]').innerText(), /Start session 2/);
      assert.match(await returning.locator('.next-stop').innerText(), /Session 3/);
    }
    // The app can still be open the next morning. Refocusing must never
    // require another click to advance or add a duplicate history entry.
    await returning.evaluate(() => {
      const key = 'mw-jv:course:3';
      const saved = JSON.parse(localStorage.getItem(key));
      saved.active = { step: 1, minutes: 2, elapsed: 119.8 };
      saved.prefs.guide = 'silent';
      localStorage.setItem(key, JSON.stringify(saved));
    });
    await returning.reload();
    await returning.locator('[data-act=start]').click();
    await returning.locator('.feedback').waitFor();
    assert.equal(await returning.locator('h1').innerText(), 'Session 2 complete');
    await returning.clock.setFixedTime(new Date(2026, 11, 17, 8, 0));
    await returning.evaluate(() => window.dispatchEvent(new Event('focus')));
    assert.equal(await returning.locator('.previous-stop time').innerText(), 'Yesterday');
    assert.equal(await returning.locator('h1').innerText(), 'Stay with your breath');
    const nextDay = await returning.evaluate(() => JSON.parse(localStorage.getItem('mw-jv:course:6')));
    assert.equal(nextDay.level, 2);
    assert.equal(nextDay.prefs.voice, 'cedar');
    assert.equal(nextDay.log.length, 2);
    // Upgrade the exact checkpoint after session 2. A sit already in
    // progress keeps its exercise even though its session number changed.
    for (const active of [null, { step: 2, minutes: 3, elapsed: 75 }]) {
      await returning.evaluate(
        ({ active, log }) => {
          localStorage.removeItem('mw-jv:course:6');
          localStorage.setItem('mw-jv:course:3', JSON.stringify({ level: 2, log, active }));
        },
        { active, log: nextDay.log },
      );
      await returning.reload();
      assert.match(await returning.locator('.previous-stop').innerText(), /Session 2 complete/);
      assert.equal(
        await returning.locator('h1').innerText(),
        active ? 'Name the thought' : 'Stay with your breath',
      );
      assert.match(
        await returning.locator('[data-act=start]').innerText(),
        active ? /Resume[\s\S]*1:45 left/ : /Start session 3[\s\S]*2 min/,
      );
      await returning.locator('[data-act=progress]').first().click();
      assert.match(await returning.locator('dialog .meter').innerText(), /2 of 309 complete/);
      if (active)
        assert.match(
          await returning.locator('dialog .entry').first().innerText(),
          /Stay with your breath/,
        );
      await returning.keyboard.press('Escape');
    }
    // The last live release already included the quiet third sit.
    await returning.evaluate(() => {
      localStorage.removeItem('mw-jv:course:6');
      localStorage.setItem(
        'mw-jv:course:4',
        JSON.stringify({
          level: 3,
          log: [2, 1, 0].map((step) => ({ step, date: Date.now(), seconds: 120 })),
          prefs: { voice: 'cedar' },
        }),
      );
    });
    await returning.reload();
    assert.equal(await returning.locator('h1').innerText(), 'Find your balance');
    assert.match(await returning.locator('.previous-stop').innerText(), /Session 3 complete/);
    await returning.locator('[data-act=start]').click();
    await returning.locator('[data-act=pause]').click();
    const checkpoint = await returning.evaluate(() =>
      JSON.parse(localStorage.getItem('mw-jv:course:6')),
    );
    assert.equal(checkpoint.log.length, 3);
    assert.equal(checkpoint.active.step, 3);
    assert.equal(checkpoint.prefs.voice, 'cedar');
    await returning.locator('[data-act=next]').click();
    assert.match(await returning.locator('#cue').innerText(), /Gently close your eyes/);
    for (const pattern of [
      /Rock very slightly forward and back/,
      /left and right/,
      /effort to stay upright/,
    ]) {
      await returning.locator('[data-act=next]').click();
      assert.match(await returning.locator('#cue').innerText(), pattern);
    }
    await returning.goto(url + 'daily.html');
    // A fourth-edition timer may be inside a four-minute standing block.
    await returning.evaluate(() => {
      localStorage.removeItem('mw-jv:course:6');
      localStorage.setItem(
        'mw-jv:course:5',
        JSON.stringify({
          level: 181,
          log: [],
          prefs: { guide: 'silent' },
          active: { step: 181, minutes: 33, elapsed: 320 },
        }),
      );
    });
    await returning.goto(url + 'start.html');
    assert.match(await returning.locator('h1').innerText(), /Put the routine together/);
    assert.match(await returning.locator('[data-act=start]').innerText(), /27:40 left/);
    await returning.locator('[data-act=start]').click();
    assert.match(await returning.locator('#cue').innerText(), /heels and the balls/);
    await returning.reload();
    const oldTimer = await returning.evaluate(() => JSON.parse(localStorage.getItem('mw-jv:course:6')));
    assert.equal(oldTimer.active.minutes, 33);
    assert.equal(oldTimer.level - oldTimer.added.length, 181);
    await returning.close();
    console.log('Previous release and overnight return passed');
    if (!external && engine === 'chromium') {
      const shared = await browser.newContext({ serviceWorkers: 'block' });
      const timer = await shared.newPage();
      const reader = await shared.newPage();
      await timer.goto(url);
      await timer.locator('[data-act="start"]').click();
      await timer.locator('[data-act="pause"]').click();
      await reader.goto(url + 'review.html');
      await reader.locator('[data-act="next"]').click();
      await timer.locator('[data-act="pause"]').click();
      await timer.locator('[data-act="pause"]').click();
      await reader.keyboard.press('End');
      assert.match(await reader.locator('#cue').innerText(), /open your eyes/i);
      await reader.locator('#return').click();
      assert.match(await reader.locator('[data-act="start"]').innerText(), /Resume/);
      await shared.close();
      // If the closing instruction is missing, don't send the learner into
      // silence with eyes shut. The preference should survive the outage.
      const offline = await browser.newPage({ serviceWorkers: 'block' });
      offline.on('pageerror', (e) => errors.push(e.message));
      await offline.route('**/willow/leave.mp3', (route) => route.abort());
      await offline.goto(url);
      await offline.locator('[data-act="start"]').click();
      await offline.locator('#orientation:visible').waitFor();
      assert.match(await offline.locator('#orientation').innerText(), /audio unavailable.*eyes open/i);
      await offline.locator('[data-act="next"]').click();
      assert.match(await offline.locator('#cue').innerText(), /eyes open/i);
      assert.equal(await offline.locator('[data-act="replay"]').isVisible(), false);
      const saved = await offline.evaluate(() => JSON.parse(localStorage.getItem('mw-jv:course:6')));
      assert.equal(saved.prefs.guide, 'voice');
      assert.equal(saved.level, 0);
      await offline.close();
      console.log('Unavailable reopening cue fell back to on-screen prompts');
    }
    assert.deepEqual(errors, []);
    console.log('OK', engine, url);
  } finally {
    await browser.close();
  }
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server?.close());
