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
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('mw-jv:course:2')));
    const advance = async (seconds) => {
      await page.evaluate((s) => window.advance(s * 1000), seconds);
      await page.waitForTimeout(300);
    };
    const finish = async () => {
      await advance(65);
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
    assert.equal(await text('h1'), 'Follow one breath');
    assert.equal(await text('#amount'), '3');
    assert.doesNotMatch(
      await text('#app'),
      /Name the distraction|Count each breath|Vipassana|Awakening/i,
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
    assert.doesNotMatch(await text('dialog'), /Name the distraction/);
    await modal('about');
    assert.match(await page.locator('dialog a').first().getAttribute('href'), /AdL9Yd0lB_k&t=953s/);
    await page.keyboard.press('Escape');
    await click('more');
    assert.equal(await text('#amount'), '5');
    await click('less');
    assert.equal(await text('#amount'), '3');
    await page.locator('#minutes').press('End');
    assert.equal(await text('#amount'), '60');
    assert.equal(await text('h1'), 'Follow one breath');
    await click('time:0');
    assert.equal(await text('#unit').then((t) => t.toLowerCase()), 'minute');
    await click('audio');
    await modal('voice:cedar');
    await page.waitForFunction(() => window.clips.length > 0);
    await modal('voice:willow');
    await modal('close');
    await page.evaluate(() => (window.clips = []));
    await click('start');
    await page.waitForFunction(() => window.clips.length > 0);
    assert.match(await text('#cue'), /comfortable seat/);
    await click('pause');
    const fixed = await text('#elapsed');
    await advance(10);
    assert.equal(await text('#elapsed'), fixed);
    await click('clock');
    assert.equal(await page.locator('#elapsed').isVisible(), false);
    await click('clock');
    await click('pause');
    await advance(14);
    assert.match(await text('#cue'), /one breath|breathing|your mind/i);
    await click('replay');
    assert.equal(await find('pause').getAttribute('aria-label'), 'Resume');
    await click('end');
    await modal('save');
    assert.match(await find('start').innerText(), /Resume/);
    assert.equal((await state()).level, 0);
    assert.ok((await state()).active.elapsed >= 14);
    await page.reload();
    await click('start');
    await finish();
    assert.match(await text('h1'), /follow a breath/);
    assert.equal((await state()).level, 0);
    assert.equal((await state()).pending, 0);
    await page.reload();
    await click('again');
    assert.match(await text('.eyeline'), /learn/i);
    await click('start');
    await finish();
    await click('ready');
    assert.equal((await state()).level, 1);
    assert.equal(await text('h1'), 'Follow one breath');
    assert.match(await text('.eyeline'), /practice/i);
    await click('start');
    await finish();
    await click('support');
    assert.equal((await state()).level, 0);
    for (const target of [1, 2]) {
      await click('start');
      await finish();
      await click('ready');
      assert.equal((await state()).level, target);
    }
    assert.equal(await text('h1'), 'Name the distraction');
    await click('progress');
    await modal('review:0');
    await click('start');
    await finish();
    await click('ready');
    assert.equal(await text('h1'), 'Name the distraction');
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
    await click('start');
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
    await page.evaluate(() => {
      const key = 'mw-jv:course:2';
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), level: 39 }));
    });
    await page.reload();
    await click('start');
    await finish();
    await click('ready');
    assert.equal((await state()).level, 40);
    assert.equal(await text('h1'), 'Daily practice');
    await click('progress');
    assert.equal(await page.locator('dialog .entry').count(), 20);
    await modal('review:36');
    assert.equal(await text('h1'), 'Shift your attention');
    console.log(
      engine,
      'passed setup, timing, audio, resume, repeat, support, progression, review, completion',
    );
    if (engine === 'chromium') {
      await page.waitForFunction(() => !!navigator.serviceWorker?.controller, undefined, {
        timeout: 120000,
      });
      await page.context().setOffline(true);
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
      assert.equal((await state()).level, 40);
      assert.equal(
        await page.evaluate(() =>
          document.querySelector('#notice')?.textContent.includes('unavailable'),
        ),
        false,
      );
      assert.equal(
        await page.evaluate(async () => (await fetch('./audio/cedar/togetherC.mp3')).ok),
        true,
      );
      console.log('Offline reload and playback passed');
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
