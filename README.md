# Meditating with John Vervaeke

[**Open the browser app**](https://nopara73.github.io/MeditatingWithJohnVervaeke/) · [Watch the original series](https://www.youtube.com/playlist?list=PLND1JCRq8VujAHvDA482SXF1cJTQrwlx3)

An independent practice companion inspired by John Vervaeke’s meditation series. Choose a practice and a duration, then press **Begin session**. No account or installation is required.

## Practising

- Start with Vipassana, Metta, Prajna, meditative questing or an open timer. Selecting a stage in the session flow opens its explanation and a link to the corresponding teaching.
- Choose 5 to 120 minutes of seated practice. **Customize** adds optional walking, standing qigong, seated qigong and chanting. The total updates before you sit.
- Guided sessions use short spoken cues with quiet intervals. The other options are bells only or visual prompts. A soundscape can play independently. The eye button hides the clock.
- Use Space to pause or resume, the arrow keys to move between stages and Escape for the exit options. Save a sit for later or return after a refresh. Time spent paused or skipped is excluded from completed minutes.
- The suggested rotation is Vipassana, Metta, Prajna, then a repeat of those three and a session of inquiry. Change the practice freely or disable automatic suggestions in Settings.
- Optional contemplative reading after a session uses a poem and a prose passage of your own choosing.

The timers and spoken instructions are original adaptations. The [Prajna lesson](https://www.youtube.com/watch?v=O8rZNE0hVyA&t=1022s), [later scheduling discussion](https://www.youtube.com/watch?v=XEwIXVhK3p4&t=1702s) and [movement sequence](https://www.youtube.com/watch?v=pBn_Sqv5N_g&t=1831s) inform the flow. Learn unfamiliar movements from the demonstrations in the Library. Pause if you feel uncomfortable.

## Privacy and audio

Preferences, the current sit and completed sessions are stored in this browser. There is no sign-in, tracking script, microphone use or app server. The site is hosted on GitHub Pages. Links to lessons open YouTube separately.

A service worker stores the interface and both narration sets after its first successful download. Offline availability depends on the browser retaining site storage. Keep the tab open during a session. Power saving, system sleep and browser suspension can interrupt sound.

Willow and Cedar are synthetic narration generated locally with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) using af_heart and bm_george. The app contains no audio from John Vervaeke and has no affiliation with him. The guided text is in [cues.js](web/cues.js). Bells and ambient sounds are synthesized by the Web Audio API.

## Local development

Use Node.js 24 and Python 3. The shipped site has no runtime package dependencies.

```sh
npm test
npm run build
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Visit [localhost](http://localhost:8080/). For local development without a service worker use [127.0.0.1](http://127.0.0.1:8080/).

To run the browser checks, install Playwright and the desired browser engines in your development environment.

```sh
npm install --no-save playwright@1.60.0
npx playwright install chromium
npm run test:browser
```

The browser check serves the built site from a temporary loopback server. Use the `ENGINE` environment variable for Firefox or WebKit, or `SITE_URL` for a deployed site. Tests use a fresh, isolated browser context. Pushes to `master` run the protocol checks and deploy the generated `dist` folder through GitHub Actions.

## Design credits

[DM Sans](licenses/dm-sans.txt) and [Newsreader](licenses/newsreader.txt) are self-hosted. Interface icons come from [Lucide](licenses/lucide.txt). The lotus mark and stage illustrations are custom SVG. See [artwork notes](docs/artwork.md) for the landscape.
