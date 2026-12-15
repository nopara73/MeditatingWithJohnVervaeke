# Meditating with John Vervaeke

[Start the first lesson](https://nopara73.github.io/MeditatingWithJohnVervaeke/) · [Watch the original series](https://www.youtube.com/playlist?list=PLND1JCRq8VujAHvDA482SXF1cJTQrwlx3)

A browser course in attention, adapted independently from John Vervaeke’s meditation teaching. The first lesson takes three minutes. Feel one breath all the way in and out. If attention wanders, gently return.

## How it works

1. **Learn one skill.** Pick a length from one minute to an hour. More time gives you longer pauses with the same exercise. The prompts are available as text, with optional spoken guidance and bells.
2. **Practise with fewer reminders.** Each lesson ends with a question about what you noticed. Repeat as often as you like. If you feel ready, try the same skill with a single reminder in place of three.
3. **Choose when to advance.** You can repeat, bring the full guidance back or move on. Each new exercise adds one challenge, often after a brief reminder of something familiar. Only completed lessons and the current lesson are visible in Progress.

The twenty lessons go from returning to a breath through directing attention, considering other people, observing thoughts and combining inward and outward attention. Once you finish the last lesson, the home screen becomes a daily practice that brings those familiar skills together. To see where an exercise came from, select the wordmark or open **Settings → Lesson notes and sources**.

The lesson sequence, two passes per lesson, timing, questions and scripts are design choices for this adaptation. This is an unofficial project. Willow and Cedar are synthesized narrators, created locally with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). The app includes no recordings of John Vervaeke or copies of his transcripts.

## Controls and storage

- Use the slider, the time labels or the + and − buttons. Arrow keys adjust the time. Enter starts the lesson when no other button has focus.
- During practice, Space pauses or resumes when the page or play button has focus. Escape opens the exit options. Replaying a cue pauses the timer until you press play.
- Save a session and return later. Reloading recovers a paused checkpoint. Closing the browser does not count as practice time.
- Progress and preferences stay in this browser, with no account or analytics. Clear history removes past entries and keeps your lesson. Clearing site data resets the course.
- The redesign reads earlier completed minutes and voice preferences. Everyone starts the new sequence at lesson one. A paused session from the old routine picker cannot be resumed in this edition.
- After the first successful online installation the service worker caches the app and both voices. Source links open YouTube separately.

## Development

Use Node.js 24. The app and build have no runtime package dependencies.

```sh
npm test
npm run build
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://localhost:8080/) for offline support or [127.0.0.1](http://127.0.0.1:8080/) during development without a service worker.

The optional browser suite checks the built site in a fresh context. It starts its own temporary loopback server.

```sh
npm install --no-save playwright@1.60.0
npx playwright install chromium
npm run test:browser
```

Set `ENGINE` to `firefox` or `webkit` for another installed browser. Set `SITE_URL` to a deployed site with a trailing slash to test it directly. Chromium also checks offline playback. Pushes to `master` run the lesson tests and publish the generated `dist` directory on GitHub Pages.

The [DM Sans](licenses/dm-sans.txt) font and [Lucide icons](licenses/lucide.txt) are served locally. The V mark and contour dial are original SVG designs.
