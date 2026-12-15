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
      const now = performance.now.bind(performance);
      Object.defineProperty(performance, 'now', { value: () => now() + shift });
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
    const text = (s) => page.locator(s).first().innerText();
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('mw-jv:course:3')));
    const advance = async (seconds) => {
      await page.evaluate((s) => window.advance(s * 1000), seconds);
      await page.waitForTimeout(300);
    };
    const finish = async () => {
      await advance((await state()).active.minutes * 60 + 1);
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
    const initialInstruction = await text('.intro p');
    assert.match(await text('.setup'), /eyes open.*close and reopen/i);
    assert.equal(await page.locator('#minutes,[data-act="more"],[data-act="less"]').count(), 0);
    assert.match(await text('.passes [aria-current]'), /Learn/);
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
    await modal('notes');
    assert.match(await page.locator('dialog a').first().getAttribute('href'), /AdL9Yd0lB_k&t=923s/);
    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('+');
    assert.equal(await text('#amount'), '2');
    await click('notes');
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
    await page.goto(url + 'review.html');
    await find('next').waitFor();
    assert.equal(await text('#cue'), script[0]);
    assert.deepEqual(await state(), untouched);
    await click('back');
    await click('audio');
    await page.locator('#volume').fill('0');
    await modal('close');
    assert.match(await text('.setup'), /eyes open.*screen/i);
    await click('inspect');
    await click('next');
    assert.match(await text('#cue'), /eyes open/i);
    assert.equal(await find('replay').count(), 0);
    await click('back');
    await click('audio');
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
    assert.match(await text('h1'), /feel one full breath/);
    assert.equal((await state()).level, 0);
    assert.equal((await state()).pending, 0);
    await page.reload();
    await click('again');
    assert.match(await text('.passes [aria-current]'), /learn/i);
    await click('start');
    await finish();
    await click('ready');
    assert.equal((await state()).level, 1);
    assert.equal(await text('h1'), 'Feel your belly move');
    assert.match(await text('.passes [aria-current]'), /practice/i);
    assert.equal(await text('.intro p'), initialInstruction);
    await click('notes');
    await modal('review:0');
    assert.equal((await state()).level, 1);
    await click('current');
    await click('start');
    await finish();
    await click('support');
    assert.equal((await state()).level, 1);
    assert.match(await text('.eyeline'), /Review/i);
    await click('start');
    await finish();
    await click('ready');
    assert.equal((await state()).level, 1);
    await click('start');
    await finish();
    await click('ready');
    assert.equal((await state()).level, 2);
    assert.equal(await text('h1'), 'Name the thought');
    await click('progress');
    await modal('review:0');
    await click('start');
    await finish();
    await click('ready');
    assert.equal(await text('h1'), 'Name the thought');
    assert.equal((await state()).level, 2);
    await click('progress');
    await modal('history');
    assert.equal(await page.locator('dialog .entry').count(), 6);
    await modal('clear');
    await modal('erase');
    await modal('close');
    assert.equal((await state()).level, 2);
    assert.equal((await state()).log.length, 0);
    await click('settings');
    await modal('mode:bells');
    await modal('toggle:clock');
    await modal('close');
    await click('notes');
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
    const times = [
      2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15, 18,
    ];
    for (let step = 2; step < times.length * 2; step++) {
      const minutes = times[Math.floor(step / 2)];
      assert.equal(await text('#amount'), String(minutes));
      assert.match(await text('.passes [aria-current]'), step % 2 ? /Practice/ : /Learn/);
      await noOverflow();
      await click('start');
      assert.equal((await state()).active.minutes, minutes);
      await finish();
      assert.equal((await state()).level, step);
      assert.equal((await state()).log[0].seconds, minutes * 60);
      await click('ready');
      assert.equal((await state()).level, step + 1);
    }
    assert.equal((await state()).level, 48);
    assert.equal(await text('h1'), 'Watch thoughts pass');
    assert.equal(await text('#amount'), '15');
    await click('progress');
    assert.equal(await page.locator('dialog .entry').count(), 24);
    await modal('review:46');
    assert.equal(await text('h1'), 'Change direction');
    await click('current');
    // A one-off short sit leaves the rotation and settings alone.
    await click('routine');
    await modal('short');
    assert.equal(await text('#amount'), '5');
    await click('start');
    await finish();
    await page.reload();
    await click('ready');
    assert.equal((await state()).routine.count, 0);
    assert.equal(await text('#amount'), '15');
    // Changes are provisional until accepted.
    await click('routine');
    await modal('duration:30');
    await modal('close');
    assert.equal(await text('#amount'), '15');
    await click('routine');
    await modal('duration:20');
    await page.locator('#extras > summary').click();
    for (const id of ['read', 'walk', 'voice', 'stand', 'seated']) await modal('add:' + id);
    await modal('apply');
    assert.equal(await text('#amount'), '38');
    assert.match(await text('.intro .aim'), /Clear a level path.*Stand beside your chair/);
    assert.match(await text('.setup'), /Stop beside your chair to read/);
    await click('notes');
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
    for (let i = 0; i < 6; i++) await click('previous');
    assert.match(await text('#passage'), /sparrow/);
    assert.doesNotMatch(await text('#cue'), /open your eyes/i);
    await click('previous');
    assert.ok(!(await page.locator('#passage').isVisible()));
    await click('back');
    assert.equal(await text('#phase'), 'Slow walking');
    await advance(303);
    assert.equal(await text('#phase'), 'Standing movement');
    await advance(21);
    assert.match(await text('#cue'), /lift both hands.*lower them to your sides/i);
    await click('pause');
    assert.match(await text('#cue'), /arms hang at your sides/);
    await click('pause');
    await advance(219);
    assert.equal(await text('#phase'), 'Seated movement');
    await advance(23);
    assert.match(await text('#cue'), /Lift your hands.*back on your thighs and rest/);
    await click('pause');
    assert.match(await text('#cue'), /palms down, on your thighs/);
    await click('pause');
    assert.match(await text('#cue'), /Lift your hands.*back on your thighs and rest/);
    await advance(13);
    await click('pause');
    await click('pause');
    assert.equal(await text('#phase'), 'Rest between movements');
    assert.match(await text('#cue'), /palms down, on your thighs/);
    await advance(144);
    assert.equal(await text('#phase'), 'Two notes');
    await advance(120);
    assert.equal(await text('#phase'), 'Settle into the chair');
    assert.match(await text('#cue'), /both hands, palms down, on your thighs/i);
    await advance(14);
    assert.match(await text('#cue'), /eyes open/);
    await click('end');
    await modal('save');
    await page.reload();
    await click('start');
    await advance(1200);
    assert.equal(await text('#phase'), 'Reflective reading');
    assert.match(await text('#passage'), /sparrow/);
    await advance(110);
    assert.match(await text('#passage'), /loudest/);
    await finish();
    assert.equal((await state()).log[0].seconds, 2280);
    await page.reload();
    await click('again');
    assert.equal((await state()).routine.count, 0);
    await click('routine');
    await modal('duration:15');
    await page.locator('#extras > summary').click();
    for (const id of ['seated', 'read', 'walk', 'voice', 'stand']) await modal('add:' + id);
    await page.locator('#fine > summary').click();
    await modal('toggle:sparse');
    await modal('apply');
    for (const [day, title] of [
      'Watch thoughts pass',
      'Widen your concern',
      'Change direction',
      'Catch the first hint',
      'Picture a passerby',
      'Follow the rhythm',
      'Stay with one question',
    ].entries()) {
      assert.equal(await text('h1'), title);
      assert.equal((await state()).routine.count, day);
      assert.equal(await text('#amount'), '15');
      if (day === 2) {
        await click('notes');
        assert.doesNotMatch(await text('.landmarks'), /Hold both/);
        await modal('close');
      }
      await click('start');
      await finish();
      if (day === 6) {
        await page.reload();
        assert.match(await text('h1'), /How did 15 minutes feel/);
        await click('longer');
      } else await click('ready');
    }
    assert.equal(await text('h1'), 'Watch thoughts pass');
    assert.equal(await text('#amount'), '20');
    assert.equal((await state()).routine.count, 7);
    console.log(engine, 'passed all lessons, optional routine, pause, reading, short sit and rotation');
    // A returning learner's saved session retains the v2 schedule and cues.
    await page.evaluate(() => {
      localStorage.removeItem('mw-jv:course:3');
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
    assert.match(await text('#cue'), /notice if you still sense the pause/);
    await finish();
    await click('ready');
    assert.equal((await state()).level, 48);
    assert.equal((await state()).routine.count, 0);
    assert.equal(await text('h1'), 'Watch thoughts pass');
    await click('progress');
    assert.match(await text('dialog'), /New in this course/);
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
      await page.waitForFunction(
        async () => {
          const scope = (await navigator.serviceWorker.ready).scope;
          const keys = (await caches.keys()).filter((k) => k.startsWith('mw-jv:' + scope));
          const saved = await Promise.all(keys.map(async (k) => (await caches.open(k)).keys()));
          return saved.flat().filter((r) => r.url.endsWith('.mp3')).length === 281;
        },
        undefined,
        { timeout: 120000, polling: 750 },
      );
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
      assert.equal((await state()).level, 48);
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
      const saved = await offline.evaluate(() => JSON.parse(localStorage.getItem('mw-jv:course:3')));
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
