# Meditating with John Vervaeke

[Start the first lesson](https://nopara73.github.io/MeditatingWithJohnVervaeke/) · [Watch the original series](https://www.youtube.com/playlist?list=PLND1JCRq8VujAHvDA482SXF1cJTQrwlx3)

An independent browser course adapted from John Vervaeke’s teaching. Start with two minutes. Pick a place where you can feel your breath, follow it and come back when your mind wanders.

## How it works

- **Learn.** Each of the 20 lessons adds one skill. The time belongs to that exercise. Open the lesson guide to see why it matters, preview each prompt or watch John teach it in the original video.
- **Practice.** Try the same exercise at the same pace, with fewer interruptions. Essential instructions stay in place. You can revisit full guidance without losing progress.
- **Choose when to move on.** After each session, consider a question about that skill. Repeat the step or continue. No new lesson starts automatically.

The first lessons train attention through breathing, posture and counting. Later lessons introduce perspective taking, observing thoughts and noticing reactions. Durations vary with the task. For example, rehearsing a pause in conversation takes three minutes. Combining attention to others with the quiet between thoughts takes ten. After the last lesson, the home screen becomes a ten-minute daily practice.

The lesson sequence, two passes, timing, questions and scripts are design choices for this adaptation. This is an unofficial project. Willow and Cedar are synthesized narrators created locally with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). The app includes no recordings of John Vervaeke or copies of his transcripts.

## Controls and storage

- Press Enter on the home screen to start when no other button has focus. Choose a voice, bells only or silence. The instructions also appear on screen.
- During practice, Space pauses or resumes when the page or play button has focus. Escape opens the exit options. Replaying a cue pauses the timer until you press play.
- Save a session and return later. Reloading recovers a paused checkpoint. Time spent away from the app after closing it does not count as practice.
- Progress and preferences stay in this browser. Clear history removes past entries and keeps your current lesson. Clearing the site’s data resets the course.
- Earlier completed sessions stay in history. The old timer setting is ignored. A paused lesson from the adjustable timer keeps the smaller of its elapsed time and its proportional position in the new session.
- The lesson loads first. Both voices download for offline playback in the background. Open the [direct course link](https://nopara73.github.io/MeditatingWithJohnVervaeke/course.html) to reach the course from a browser that cached an earlier menu.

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
