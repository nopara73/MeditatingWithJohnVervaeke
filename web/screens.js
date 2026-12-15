import { icon as i } from './icons.js';
import { renderDial } from './dial.js';
import { totals, titleFor } from './course-state.js';
import { makePlan, cueText, describe, course, voiceNames, modes, steps, fmt } from './protocol.js';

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
 <button class="flat notes" data-act="notes" aria-label="Lesson guide">${i('book-open', 18)}<span>Lesson guide</span></button>
 <button class="flat progress" data-act="progress" aria-label="Progress">${i('chart-no-axes-column', 19)}<span>Progress</span></button>`
 }
 ${btn('settings', 'Settings', 'settings', 'round bare', 21)}</nav></header>`;
}
export function guide(prefs, light) {
  const summary =
    prefs.guide !== 'silent' && prefs.volume === 0
      ? 'Muted'
      : prefs.guide === 'voice'
        ? voiceNames[prefs.voice] + (light ? ' · Fewer cues' : ' · Guided')
        : modes[prefs.guide];
  return `<button class="guide" data-act="audio" aria-label="Audio settings, ${summary}">
 ${i(prefs.volume === 0 ? 'volume-x' : prefs.guide === 'voice' ? 'audio-lines' : prefs.guide === 'bells' ? 'bell' : 'volume-x', 18)}
 ${summary}${i('chevron-down', 15)}</button>`;
}
function timer(content) {
  return `<div class="dial">${renderDial()}<div class="middle">${content}</div></div>`;
}
function milestones(l) {
  return `<ol class="passes" aria-label="Parts of this lesson">
    <li ${l.light ? 'class="done"' : 'aria-current="step"'}><span>${l.light ? i('check', 14) : 1}</span>Learn</li>
    <li ${l.light ? 'aria-current="step"' : ''}><span>2</span>Practice</li>
 </ol>`;
}
export function home(state, l) {
  const { prefs, active } = state;
  const reviewing = l.step < state.level;
  const remaining = active ? Math.ceil(l.minutes * 60 - active.elapsed) : 0;
  const subtitle = active ? 'Paused' : reviewing ? 'Review' : l.chapter;
  const action = active
    ? 'Resume session'
    : reviewing
      ? 'Start review'
      : l.daily || l.light
        ? 'Start practice'
        : 'Start lesson';
  const back =
    state.level === steps ? 'daily practice' : state.level % 2 ? 'practice' : 'current lesson';
  return (
    header() +
    `<main class="home">
  <div class="intro">
    <div class="eyeline">${l.daily ? (active ? 'Paused' : 'Course complete') : 'Lesson ' + l.number + '<span></span>' + subtitle}</div>
    <h1>${l.title}</h1>
    <p>${l.aim}</p>
  </div>
  <section class="instrument" aria-label="Session duration">
   ${timer(active ? `<strong class="clock">${fmt(remaining)}</strong><div class="unit">Remaining</div>` : `<strong class="value" id="amount">${l.minutes}</strong><div class="unit">Minutes</div>`)}
   ${!l.daily && !reviewing ? milestones(l) : ''}
  </section>
  <div class="actions">
    <button class="primary" data-act="start">${i('play', 19)}${action}</button>
    ${active ? '<button class="flat muted" data-act="discard">Discard paused session</button>' : reviewing ? '<button class="flat muted" data-act="current">Return to ' + back + '</button>' : guide(prefs, l.light)}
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
  const l = describe(state.pending),
    reviewing = l.step !== state.level;
  const finished = state.level === steps - 1;
  const next = reviewing || l.daily ? null : describe(state.level + 1);
  const message = l.daily
    ? 'Take a moment before returning to your day.'
    : reviewing
      ? 'Your place in the course is saved.'
      : finished
        ? 'Next · Daily practice'
        : l.light
          ? 'Next · ' + next.title + ' · ' + next.minutes + ' min'
          : 'Same exercise with fewer cues · ' + l.minutes + ' min';
  const action =
    reviewing || l.daily
      ? 'Done'
      : finished
        ? 'Finish course'
        : l.light
          ? 'Continue to lesson ' + next.number
          : 'Continue to practice';
  const completed = state.log[0]?.seconds;
  return `<header>${brand}</header><main class="feedback">
   <div class="complete-icon">${renderDial()}${i('check', 46)}</div>
   <div class="eyeline">${completed && completed % 60 === 0 ? completed / 60 + ' min complete' : 'Session complete'}<span></span>${l.title}</div>
   <h1>${reviewing || l.daily ? 'Practice complete' : l.question}</h1>
   <p>${l.hint}</p>
   <div class="actions">
     <small>${message}</small>
     <button class="primary" data-act="ready">${action}${i('arrow-right', 19)}</button>
     ${reviewing || l.daily ? '' : `<button class="flat" data-act="again">${i('rotate-ccw', 17)}Repeat this step</button>`}
     ${l.light && !reviewing ? '<button class="minor" data-act="support">Review with full guidance</button>' : ''}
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
     <p class="note">The cues use a synthesized voice. John’s original teaching is linked in the lesson guide.</p>`
         : guide === 'bells'
           ? '<p class="note">A bell at the start and end. Instructions stay on screen.</p>'
           : '<p class="note">Instructions stay on screen with all audio off.</p>'
     }
     ${guide !== 'silent' ? `<label class="volume"><span>Volume <output>${volume}%</output></span><input type="range" id="volume" value="${volume}" min="0" max="100"></label>` : ''}
     ${guide === 'voice' ? toggle('bells', 'Start and end bells', prefs.bells) : ''}
     ${compact ? '' : toggle('clock', 'Show remaining time', prefs.clock)}
   </div>
   ${compact ? '' : '<button class="menu-item" data-act="notes">' + i('book-open', 18) + ' Lesson guide and sources ' + i('chevron-right', 16) + '</button>'}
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
      <div><b>${l.title}</b><small>${current ? (level % 2 ? 'Practice · ' + l.minutes + ' min' : 'Learn · ' + l.minutes + ' min') : 'Lesson ' + l.number + ' · ' + l.minutes + ' min'}</small></div>
      ${current ? (lesson.step === level ? '<span class="now">Current</span>' : '<button class="link" data-act="current">Return</button>') : `<button class="link" data-act="review:${unlocked}">Review</button>`}
    </div>`;
    })
    .join('');
  const entries = log
    .map(
      (item) =>
        `<div class="entry"><div><b>${titleFor(item)}</b><small>${item.step === null ? '' : describe(item.step).stage + ' · '}${new Date(item.date).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}</small></div><small>${item.seconds % 60 === 0 ? item.seconds / 60 + ' min' : fmt(item.seconds)}</small></div>`,
    )
    .join('');
  const count = (n, name) => '<div><b>' + n + '</b> ' + name + (n === 1 ? '' : 's') + '</div>';
  return sheet(
    'Your progress',
    `<div class="stats">${count(sessions, 'Session')}${count(minutes, 'Minute')}<div><b>${Math.floor(level / 2)}</b> Lessons done</div></div>
 <div class="choices tabs"><button data-act="progress" aria-pressed="${tab === 'path'}">Lessons</button><button data-act="history" aria-pressed="${tab === 'history'}">History</button></div>
 ${
   tab === 'path'
     ? `
 <p>${level === steps ? 'You’ve completed the course. Keep practising any skill, at your own pace.' : 'Lesson ' + (limit + 1) + ' of ' + course.length + ' · ' + course[limit].chapter}</p>
 ${trail}
 <button class="menu-item" data-act="notes">${i('book-open', 18)} Lesson guide and sources ${i('chevron-right', 16)}</button>`
     : `
 ${entries || '<p>Completed sessions will appear here. Your first exercise is ready whenever you are.</p>'}
 <p class="note">Progress is saved in this browser only.</p>
 ${entries ? '<button class="minor" data-act="clear">Clear history</button>' : ''}`
 }`,
  );
}
export function notes(l, prefs, busy) {
  const plan = makePlan(l.step);
  const sequence = plan.track
    .map((c) => `<li><time>${fmt(c.at)}</time><span>${cueText(c, prefs)}</span></li>`)
    .join('');
  return sheet(
    'Lesson guide',
    `
   <div class="eyeline">${l.daily ? 'Daily practice' : 'Lesson ' + l.number + ' · ' + l.stage} · ${l.minutes} min</div>
   <h3>${l.title}</h3><p>${l.aim}</p>
   <p>${l.why}</p>
   <details><summary>${i('audio-lines', 17)}Preview the prompts ${i('chevron-down', 17)}</summary>
     <ol class="script">${sequence}</ol></details>
   ${link(l.source, 'Watch John teach this skill')}
   <hr>
   <p>${l.daily ? 'The daily session brings together skills from the course.' : l.light ? 'Practice follows the same timing with fewer prompts. You can repeat it or revisit the first part.' : 'Each lesson has two parts. Learn the skill first, then practice it with fewer prompts when you’re ready.'}</p>
   ${l.light && !busy ? `<button class="menu-item" data-act="review:${l.step - 1}">${i('rotate-ccw', 18)} Review with full guidance</button>` : ''}
   <button class="menu-item" data-act="about">${i('book-open', 18)} About this course ${i('chevron-right', 16)}</button>`,
  );
}
export function about(lesson) {
  return sheet(
    'About the course',
    `
    <h3>Meditating with John Vervaeke</h3>
    <p>This independent adaptation breaks John’s seated practice into twenty lessons. Each adds one skill, then gives you a chance to try it with less guidance.</p>
    <p>Sessions begin at two minutes and build to a ten-minute daily practice. The length fits the exercise. You can pause, repeat or return to a completed lesson at any time.</p>
    <p>The wording, pacing and two synthesized voices were created for this app. You can hear John in the original lessons.</p>
    ${link(lesson.source, 'Watch the current lesson')}
    ${link('https://www.youtube.com/playlist?list=PLND1JCRq8VujAHvDA482SXF1cJTQrwlx3', 'Original series on YouTube')}
    <p class="note">If you feel uncomfortable, open your eyes and take a break. Your history stays in this browser.</p>`,
  );
}
