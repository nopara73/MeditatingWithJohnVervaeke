import { icon as i } from './icons.js';
import { renderDial } from './dial.js';
import { totals, titleFor } from './course-state.js';
import { durations, describe, course, voiceNames, modes, steps, fmt } from './protocol.js';

const btn = (act, title, glyph, style = 'round', size = 20) =>
  `<button type="button" class="${style}" data-act="${act}" aria-label="${title}" title="${title}">${i(glyph, size)}</button>`;
const link = (url, text) =>
  `<a href="${url}" rel="noopener noreferrer" target="_blank" class="link">${text}${i('arrow-up-right', 16)}</a>`;
const label = (lesson, review) =>
  lesson.daily
    ? '<div class="eyeline">Course complete</div>'
    : `<div class="eyeline">Lesson ${lesson.number}<span></span>${review ? 'Review' : lesson.stage}</div>`;
const brand = `<button class="brand" data-act="about" aria-label="About Meditating with John Vervaeke">
  <img src="./assets/mark.svg" alt="" width="39" height="37">
  <span>Meditating <span>with John Vervaeke</span></span>
</button>`;
function header(live = false) {
  return `<header>${live ? `<button class="flat" data-act="end">${i('x', 20)}End session</button>` : brand}
 <nav>${
   live
     ? `${document.fullscreenEnabled ? btn('fullscreen', 'Full screen', 'maximize', 'round bare') : ''}`
     : `
 <button class="flat progress" data-act="progress" aria-label="Progress">${i('chart-no-axes-column', 19)}<span>Progress</span></button>`
 }
 ${btn('settings', 'Settings', 'settings', 'round bare', 21)}</nav></header>`;
}
export function guide(prefs, light) {
  const summary =
    prefs.guide === 'voice'
      ? voiceNames[prefs.voice] + (light ? ' · Fewer reminders' : ' · Guided')
      : modes[prefs.guide];
  return `<button class="guide" data-act="audio" aria-label="Audio settings, ${summary}">
 ${i(prefs.guide === 'voice' ? 'audio-lines' : prefs.guide === 'bells' ? 'bell' : 'volume-x', 18)}
 ${summary}${i('chevron-down', 15)}</button>`;
}
function timer(content) {
  return `<div class="dial">${renderDial()}<div class="middle">${content}</div></div>`;
}
export function home(state, lesson) {
  const { prefs, active } = state;
  const reviewing = lesson.step < state.level;
  const mins = active ? active.minutes : prefs.minutes;
  const selected = durations.indexOf(mins);
  const remaining = active ? Math.ceil(mins * 60 - active.elapsed) : 0;
  return (
    header() +
    `<main class="home">
  <div class="intro">
    ${label(lesson, reviewing)}
    <h1>${lesson.title}</h1>
    <p>${active ? 'Your session is paused. Pick up where you left off.' : lesson.aim}</p>
  </div>
  <section class="instrument" aria-label="Session duration">
    <div class="adjust">
      ${active ? '' : btn('less', 'Shorter session', 'minus', 'round stepper', 22)}
      ${timer(active ? `<strong class="clock">${fmt(remaining)}</strong><div class="unit">Remaining</div>` : `<output class="value" for="minutes" id="amount">${mins}</output><div class="unit" id="unit">${mins === 1 ? 'Minute' : 'Minutes'}</div>`)}
      ${active ? '' : btn('more', 'Longer session', 'plus', 'round stepper', 22)}
    </div>
    ${
      active
        ? ''
        : `<div class="scale">
      <input type="range" aria-label="Session length" min="0" max="${durations.length - 1}" step="1" value="${selected}" id="minutes">
      <div class="ticks">${durations.map((n, j) => `<button data-act="time:${j}" aria-label="${n} minute${n === 1 ? '' : 's'}" style="left:${(100 * j) / (durations.length - 1)}%">${n}</button>`).join('')}</div>
    </div>`
    }
  </section>
  <div class="actions">
    <button class="primary" data-act="start">${i('play', 19)}${active ? 'Resume session' : reviewing ? 'Start review' : 'Start session'}</button>
    ${active ? '<button class="flat muted" data-act="discard">Discard paused session</button>' : reviewing ? '<button class="flat muted" data-act="current">Return to ' + (state.level === steps ? 'daily practice' : 'current lesson') + '</button>' : guide(prefs, lesson.light)}
  </div>
 </main>`
  );
}

export function player(state, lesson) {
  const { prefs } = state;
  return (
    header(true) +
    `<main class="playing">
   <div class="intro">${label(lesson, lesson.step < state.level)}
    <h1>${lesson.title}</h1>
   </div>
   ${timer(`<div id="elapsed" role="timer" class="clock" ${prefs.clock ? '' : 'hidden'}></div>
      <div class="unit" id="remaining" ${prefs.clock ? '' : 'hidden'}>Remaining</div>
      <div id="no-time" ${prefs.clock ? 'hidden' : ''}><img src="./assets/mark.svg" width="54" alt=""></div>`)}
   <div class="words"><p id="cue" aria-live="polite" aria-atomic="true"></p></div>
   <div class="player-actions">
     ${btn('replay', 'Repeat current cue', 'rotate-ccw', 'round bare', 21)}
     ${btn('pause', 'Pause', 'pause', 'round pause', 24)}
     ${btn('clock', prefs.clock ? 'Hide timer' : 'Show timer', prefs.clock ? 'eye' : 'eye-off', 'round bare', 21)}
   </div>
   <div class="timebar"><div id="fill"></div></div>
  </main>`
  );
}
export function feedback(state) {
  const lesson = describe(state.pending),
    reviewing = lesson.step !== state.level || lesson.daily;
  const next = state.level + 1;
  const finished = next === steps;
  const message = lesson.daily
    ? 'Take a moment before returning to your day.'
    : reviewing
      ? 'Your place in the course is saved.'
      : finished
        ? 'Next, bring these skills together in your daily practice.'
        : lesson.light
          ? 'Next lesson · ' + describe(next).title
          : 'Next · Same skill, fewer reminders';
  return `<header>${brand}</header><main class="feedback">
   <div class="complete-icon">${renderDial()}${i('check', 46)}</div>
   <div class="eyeline">${state.log.length ? state.log[0].seconds / 60 + ' min complete' : 'Session complete'}<span></span>${lesson.title}</div>
   <h1>${reviewing ? 'Practice complete' : lesson.question}</h1>
   <p>${lesson.hint}</p>
   <div class="actions">
     <small>${message}</small>
     <button class="primary" data-act="ready">${reviewing ? 'Done' : finished ? 'Finish course' : lesson.light ? 'Yes, next lesson' : 'Yes, I’m ready'}${i('arrow-right', 19)}</button>
     ${reviewing ? '' : `<button class="flat" data-act="again">${i('rotate-ccw', 17)}Repeat this step</button>`}
     ${lesson.light && !reviewing ? '<button class="minor" data-act="support">Go back to full guidance</button>' : ''}
   </div></main>`;
}

export function sheet(title, body) {
  return `<section class="sheet"><div class="sheet-title"><h2 id="sheet-title">${title}</h2>${btn('close', 'Close', 'x', 'round bare')}</div>${body}</section>`;
}
const toggle = (key, label, on) =>
  `<button class="toggle" role="switch" aria-checked="${on}" data-act="toggle:${key}">${label}<span></span></button>`;
export function options(prefs, compact = false) {
  const { guide, voice, volume } = prefs;
  return sheet(
    compact ? 'Audio' : 'Settings',
    `
   <div class="controls">
     <div class="choices" role="group" aria-label="Guidance">${Object.entries(modes)
       .map(
         ([id, value]) =>
           `<button data-act="mode:${id}" aria-pressed="${guide === id}">${value}</button>`,
       )
       .join('')}</div>
     ${
       guide === 'voice'
         ? `<div class="row voices"><div class="choices" role="group" aria-label="Voice">${Object.entries(
             voiceNames,
           )
             .map(
               ([id, name]) =>
                 `<button data-act="voice:${id}" aria-pressed="${voice === id}">${name}</button>`,
             )
             .join('')}</div>
     ${btn('preview', 'Preview voice', 'play', 'round', 17)}</div>
     <p class="note">The cues use a synthesized voice. John’s original teaching is linked in the lesson notes.</p>`
         : guide === 'bells'
           ? '<p class="note">A bell at the start and end. Instructions stay on screen.</p>'
           : '<p class="note">Instructions stay on screen with all audio off.</p>'
     }
     ${guide !== 'silent' ? `<label class="volume"><span>Volume <output>${volume}%</output></span><input type="range" id="volume" value="${volume}" min="0" max="100"></label>` : ''}
     ${guide === 'voice' ? toggle('bells', 'Start and end bells', prefs.bells) : ''}
     ${compact ? '' : toggle('clock', 'Show remaining time', prefs.clock)}
   </div>
   ${compact ? '' : '<button class="menu-item" data-act="about">' + i('book-open', 18) + ' Lesson notes and sources ' + i('chevron-right', 16) + '</button>'}
   <button class="primary" data-act="close">Done</button>`,
  );
}
export function progress(state, lesson, tab = 'path') {
  const { level, log } = state,
    { minutes, sessions } = totals(log);
  const limit = Math.min(course.length - 1, Math.floor(level / 2));
  const trail = course
    .slice(0, limit + 1)
    .reverse()
    .map((l) => {
      const unlocked = l.index * 2,
        current = level < steps && l.index === limit;
      return `<div class="entry">
      <div class="entry-no">${current ? l.number : i('check', 17)}</div>
      <div><b>${l.title}</b><small>${current ? (level % 2 ? 'Practice · Fewer reminders' : 'Learn · Full guidance') : 'Lesson ' + l.number + ' · Completed'}</small></div>
      ${current ? (lesson.step === level ? '<span class="now">Current</span>' : '<button class="link" data-act="current">Return</button>') : `<button class="link" data-act="review:${unlocked}">Review</button>`}
    </div>`;
    })
    .join('');
  const entries = log
    .map(
      (item) =>
        `<div class="entry"><div><b>${titleFor(item)}</b><small>${new Date(item.date).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}</small></div><small>${Math.round(item.seconds / 60)} min</small></div>`,
    )
    .join('');
  const count = (n, name) => '<div><b>' + n + '</b> ' + name + (n === 1 ? '' : 's') + '</div>';
  return sheet(
    'Your progress',
    `<div class="stats">${count(sessions, 'Session')}${count(minutes, 'Minute')}${count(Math.floor(level / 2), 'Lesson')}</div>
 <div class="choices tabs"><button data-act="progress" aria-pressed="${tab === 'path'}">Lessons</button><button data-act="history" aria-pressed="${tab === 'history'}">History</button></div>
 ${
   tab === 'path'
     ? `
 <p>${level === steps ? 'You’ve completed the course. Keep practising any skill, at your own pace.' : 'Learn one skill, then practise it with fewer reminders. Move on whenever you feel ready.'}</p>
 ${trail}
 <button class="menu-item" data-act="about">${i('book-open', 18)} Lesson notes and sources ${i('chevron-right', 16)}</button>`
     : `
 ${entries || '<p>Completed sessions will appear here. Your first exercise is ready whenever you are.</p>'}
 <p class="note">Progress is saved in this browser only.</p>
 ${entries ? '<button class="minor" data-act="clear">Clear history</button>' : ''}`
 }`,
  );
}
export function about(lesson) {
  return sheet(
    'Lesson notes',
    `
    <div class="eyeline">${lesson.daily ? 'Course complete' : 'Lesson ' + lesson.number}</div>
    <h3>${lesson.title}</h3><p>${lesson.aim} ${lesson.hint}</p>
    ${link(lesson.source, 'Watch John teach this skill')}
    <hr>
    <h3>About the course</h3>
    <p>This is an independent adaptation of John Vervaeke’s meditation series. The twenty lessons break down his seated practice into smaller steps. The wording, pacing and synthesized guidance are original to this app.</p>
    <p>Choose as much time as you have. A longer session gives you more quiet time with the same skill. If you’re uncomfortable, open your eyes and take a break.</p>
    ${link('https://www.youtube.com/playlist?list=PLND1JCRq8VujAHvDA482SXF1cJTQrwlx3', 'Original series on YouTube')}
    <p class="note">An unofficial learning tool, built independently of John Vervaeke. Your history stays in this browser.</p>`,
  );
}
