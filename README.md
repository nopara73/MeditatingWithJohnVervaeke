# Meditating with John Vervaeke

[Start the course](https://nopara73.github.io/MeditatingWithJohnVervaeke/start.html) · [Try the daily rotation](https://nopara73.github.io/MeditatingWithJohnVervaeke/daily.html) · [Original video series](https://www.youtube.com/playlist?list=PLND1JCRq8VujAHvDA482SXF1cJTQrwlx3)

An independent browser course adapted from John Vervaeke’s teaching. The first session takes two minutes. Sit back in your chair with your feet flat on the floor. [Rest both hands on your thighs](https://www.youtube.com/watch?v=AdL9Yd0lB_k&t=470s), palms down. Let the chair support your back.

Follow [the movement of your belly](https://www.youtube.com/watch?v=AdL9Yd0lB_k&t=923s). Notice it expand as you breathe in and settle as you breathe out. If the movement is faint, let it stay small. When your mind wanders, come back to the next breath.

As in [John’s first guided sit](https://www.youtube.com/watch?v=AdL9Yd0lB_k&t=1224s), start with your eyes open and close them when the voice asks. Keep them closed until the voice asks you to open them. Keep your eyes open for movement and reading. With bells only, silence or the app volume at zero, keep your eyes open to read each new instruction.

## Learning the practice

The first three sessions take two minutes each. Stay with the rise and fall of your belly each time. Session 1 guides you through the exercise. Session 2 leaves more space between prompts. In session 3 you get one breathing cue after settling in, then over a minute of quiet until the closing instruction.

Session 4 introduces a way to notice distractions. From there, each new skill gets a guided session and a second session of the same length with fewer prompts. There are 49 sessions in all.

The home screen shows your most recent finish, the session to start and the one coming next. Time and progress are saved together when the timer ends. **Done** closes the summary. You can close the tab at the bell and pick up at the next session.

Open **Progress** to see your course position and history. **Repeat** lets you practise a past session and adds time to your history without moving you ahead. **Review instructions** lets you read or hear each prompt without starting the timer. Settings holds the voice controls, session guide and links to the teaching.

| Sessions | Time per sit | What you learn |
| --- | --- | --- |
| 1–17 | 2–9 min | Return to the breath, label distractions, find your balance, release tension, widen attention and stay curious. These become [one familiar opening](https://www.youtube.com/watch?v=SkQW3e0SOu8&t=2190s). |
| 18–27 | 10–12 min | After [settling in](https://www.youtube.com/watch?v=fNkRhj0nqpM&t=162s), extend goodwill from yourself to people you know, strangers and a wider circle. |
| 28–39 | 12–14 min | Stay with a question. [Explore sensations, emotions and thoughts](https://www.youtube.com/watch?v=A_3p0cMsSn0&t=230s). Bring the practice into a conversation. |
| 40–49 | 15–18 min | Notice [intervals between thoughts](https://www.youtube.com/watch?v=oszQ5QL11W8&t=578s), give observation and care a full sit each, then practise switching between them. |

## Daily practice

The [seven-session rotation](https://www.youtube.com/watch?v=O8rZNE0hVyA&t=1022s) goes from observation to goodwill to combining them, twice, then ends with a question. It moves forward when you finish a full session. Missed days leave your place intact.

- **Timing.** Start at 15 minutes. When you’re ready, open **Settings → Edit daily routine** for 20, 25 and 30 minutes. The extra time goes to the main exercise. A one-off five-minute session preserves your usual settings and rotation. See [daily duration](https://www.youtube.com/watch?v=AdL9Yd0lB_k&t=2214s) and [increasing the challenge](https://www.youtube.com/watch?v=vV0lxsAWp0c&t=1287s).
- **Changing direction.** As you breathe in, wish everyone well. As you breathe out, notice the pause between thoughts. Keep breathing naturally. If you lose track, follow one full breath at your belly and resume the wish on the next inbreath. Exploring [overlap](https://www.youtube.com/watch?v=O8rZNE0hVyA&t=881s) is optional and off by default.
- **Optional practices.** Add slow walking, standing movement, seated movement and two sung notes [before the sit](https://www.youtube.com/watch?v=pBn_Sqv5N_g&t=1848s). Add [reflective reading](https://www.youtube.com/watch?v=j_dUgJCja48&t=1036s) afterwards. Each arm movement ends with your hands back at rest. If you pause, the player shows where to rest. If you resume too late to finish a movement, wait for the next cue. When walking, stop by your chair before reading the screen. Open an exercise for John’s full demonstrations. The timer includes each addition, so all five with a 20-minute sit take 38 minutes.
- **Preview.** Use the arrows on the [preview page](https://nopara73.github.io/MeditatingWithJohnVervaeke/daily.html) to explore all seven sessions without recording history or changing your place. Preview changes last until reload.

The lessons, timings, prompts and readings are original adaptations. John describes [flexibility in choosing practices](https://www.youtube.com/watch?v=XEwIXVhK3p4&t=1702s). Willow and Cedar are synthesized narrators created locally with [Kokoro](https://github.com/hexgrad/kokoro). The app contains no recordings of John or copies of his transcripts.

## Controls and storage

- Press Enter on the home screen to start when no other button has focus. Choose a voice, bells only or silence. The instructions also appear on screen.
- Use [Review instructions](https://nopara73.github.io/MeditatingWithJohnVervaeke/review.html) before starting. Use the small arrows beside the instruction number or the left and right arrow keys. Home and End jump to the first and last instructions in review. With a voice enabled, use the audio button to hear the selected instruction.
- During a sit, the arrows pause the timer while you look ahead or back. Resume returns to the point you left. Escape returns paused. Reviewing instructions adds no practice time and never completes a session.
- During practice, Space pauses or resumes when the page or play button has focus. Escape opens the exit options. Replaying a cue pauses the timer until you press play.
- Save a session and return later. Reloading recovers a paused checkpoint. Time spent away from the app after closing it does not count as practice.
- Progress and preferences stay in this browser. Clear history removes past entries and keeps your course position. Clearing the site’s data resets the course.
- Existing users keep history, preferences and their place by skill. A saved session from the previous course keeps its original timing. Progress marks newly added sessions with a plus sign. The older free timer’s duration is ignored.
- The session loads first. Both voices download for offline playback in the background. The [start link](https://nopara73.github.io/MeditatingWithJohnVervaeke/start.html) checks for the current version online and can open the saved course offline.

## Development

Use Node.js 24. The app and build have no runtime package dependencies.

```sh
npm test
npm run build
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://localhost:8080/) for offline support or [127.0.0.1](http://127.0.0.1:8080/) during development without a service worker.

The unit suite checks cue order, resting positions, complete movements, eye position, narration timing, migration and every combination of daily settings. The browser suite runs the built site in a fresh context on a temporary loopback server. It advances the session clock to exercise all 49 sessions and the daily rotation, including overnight returns and upgrades from earlier saved progress.

```sh
npm install --no-save playwright@1.60.0
npx playwright install chromium
npm run test:browser
```

Set `ENGINE` to `firefox` or `webkit` for another installed browser. Set `SITE_URL` to a deployed site with a trailing slash to test it directly. Chromium also checks offline playback. Pushes to `master` run the course tests and publish the generated `dist` directory on GitHub Pages.

The [DM Sans](licenses/dm-sans.txt) font and [Lucide icons](licenses/lucide.txt) are served locally. The V mark and contour dial are original SVG designs.
