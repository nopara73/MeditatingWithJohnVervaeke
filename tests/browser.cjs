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
      '.webp': 'image/webp',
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
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().startsWith(url)) errors.push(r.url() + ' ' + r.status());
    });
    await page.addInitScript(() => {
      let shift = 0;
      const now = Date.now;
      Date.now = () => now() + shift;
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
    const find = (a) => page.locator('[data-act="' + a + '"]').first();
    const click = (a) => find(a).click();
    const text = (s) => page.locator(s).first().innerText();
    const advance = async (s) => {
      await page.evaluate((ms) => window.advance(ms), s * 1000);
      await page.waitForTimeout(350);
    };
    const action = (a) =>
      page
        .locator('dialog [data-act="' + a + '"]')
        .first()
        .click();
    await page.goto(url);
    await find('start').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await text('h1'), 'Vipassana');
    assert.equal(await page.locator('.phases li').count(), 6);
    for (const w of [1440, 1366, 1100, 1001, 870, 768, 621, 580, 390, 340]) {
      await page.setViewportSize({ width: w, height: 768 });
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        w + ' px overflow',
      );
      assert.ok(
        await page.evaluate(() =>
          [...document.querySelectorAll('.times,.choice-btn,.hero-actions')].every(
            (n) => n.scrollWidth <= n.clientWidth + 1,
          ),
        ),
        w + ' controls overflow',
      );
    }
    await page.setViewportSize({ width: 1320, height: 837 });
    await click('minutes:10');
    await click('duration');
    await page.fill('[name=minutes]', '17');
    await page.press('[name=minutes]', 'Enter');
    assert.equal(await text('#total'), '17 min');
    await click('customize');
    for (const id of ['walk', 'standing', 'seated', 'chant']) await action('toggle:' + id);
    await action('apply');
    assert.equal(await text('#total'), '34 min');
    assert.equal(await page.locator('.phases li').count(), 10);
    await click('info:walk');
    assert.match(await page.getAttribute('.watch', 'href'), /pBn_Sqv5N_g/);
    await page.keyboard.press('Escape');
    await click('customize');
    for (const id of ['walk', 'standing', 'seated', 'chant']) await action('toggle:' + id);
    await action('apply');
    await click('choose');
    await click('practice:prajna');
    await click('minutes:5');
    await click('start');
    await page.waitForFunction(() => window.clips.length > 0);
    assert.equal(await text('#phase-name'), 'Centre');
    await advance(27);
    assert.equal(await text('#phase-name'), 'Root');
    await click('pause');
    const frozen = await text('#clock-value');
    await advance(80);
    assert.equal(await text('#clock-value'), frozen);
    await click('next');
    assert.equal(await text('#phase-name'), 'Flow');
    await click('previous');
    await click('pause');
    await click('clock');
    assert.ok(!(await page.locator('#clock-value').isVisible()));
    await click('audio');
    await action('voice:cedar');
    await action('close');
    await click('leave');
    await action('save');
    await page.reload();
    await click('continue');
    assert.equal(await text('#phase-name'), 'Root');
    await click('jump:4');
    assert.equal(await text('#phase-name'), 'Prajna');
    await page.reload();
    await click('continue');
    assert.equal(await text('#phase-name'), 'Prajna');
    await click('jump:5');
    await advance(44);
    assert.equal(await text('h1'), 'Session complete');
    await click('promise:2');
    await click('reading');
    for (let n = 0; n < 8; n++) await click('read-next');
    assert.equal(await text('h1'), 'Vipassana');
    await page.click('[href="#history"]');
    assert.equal(await page.locator('.history-row').count(), 1);
    assert.notEqual(await text('.history-row>span'), '5 min');
    await click('repeat:0');
    assert.equal(await text('h1'), 'Prajna');
    await page.click('[href="#library"]');
    assert.equal(await page.locator('.lesson').count(), 18);
    await click('filter:3');
    assert.equal(await page.locator('.lesson').count(), 6);
    await click('info:metta');
    await action('practice:metta');
    assert.equal(await text('h1'), 'Metta');
    await click('guidance');
    await action('guide:bells');
    await click('sounds');
    await action('ambience:ocean');
    await click('start');
    await page.keyboard.press('Escape');
    await action('quit');
    await click('choose');
    await action('practice:timer');
    await click('sounds');
    await action('ambience:off');
    await click('guidance');
    await action('guide:silent');
    await click('start');
    await advance(301);
    assert.equal(await text('h1'), 'Session complete');
    await click('done');
    await page.click('[href="#history"]');
    await click('clear');
    await action('wipe');
    assert.equal(await page.locator('.history-row').count(), 0);
    console.log(engine, 'session controls, recovery, history, audio and library passed');
    if (engine === 'chromium') {
      await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, undefined, {
        timeout: 90000,
      });
      console.log('Service worker ready');
      await page.context().setOffline(true);
      await page.reload();
      await page.click('nav a[href="#practice"]');
      await click('choose');
      await action('practice:vipassana');
      await click('guidance');
      await action('guide:voice');
      await click('start');
      await page.waitForFunction(() => window.clips.length > 0);
      assert.ok(await page.evaluate(() => window.clips[0] > 2));
      console.log('Offline load and playback passed');
    }
    assert.deepEqual(errors, []);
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
