import { icon as i } from './icons.js';
import { art } from './art.js';
import {
  practices,
  describe,
  source,
  lessons,
  extras,
  makePlan,
  cycle,
  guideNames,
  soundNames,
  duration,
  clock,
} from './protocol.js';

export const voices = { willow: 'Willow', cedar: 'Cedar' };
export const readSteps = [
  [
    'Read aloud',
    'Choose a short poem you care about. Read it aloud slowly. As if someone were reading to you, notice what catches your attention.',
  ],
  [
    'Feel the words',
    'Repeat the phrase that stood out. What emotion or association comes up? Imagine enacting its image with your whole body.',
  ],
  [
    'Inhabit the perspective',
    'What would it be like to live from this point of view? Picture bringing it to an ordinary encounter today.',
  ],
  ['Listen for a response', 'What becomes visible about the world? What change might this ask of you?'],
];
export const promises = [
  'Care for life',
  'Use things wisely',
  'Speak with care',
  'Bring care to intimacy',
  'Seek clarity, even in altered states',
];
const playlist = 'https://www.youtube.com/playlist?list=PLND1JCRq8VujAHvDA482SXF1cJTQrwlx3';
export const ext = (url, label, cl = 'text-link') =>
  `<a class="${cl}" href="${url}" target="_blank" rel="noopener noreferrer">${label}${i('arrow-up-right', 16)}</a>`;
const brand = `<a class="brand" href="#practice"><img src="./assets/lotus.svg" width="45" height="42" alt=""><span>Meditating <span>with John Vervaeke</span></span></a>`;
export const control = (action, glyph, label, cls = '', size = 20) =>
  `<button type="button" class="icon-btn ${cls}" data-act="${action}" title="${label}" aria-label="${label}">${i(glyph, size)}</button>`;
const choice = (action, label, checked, cls = '') =>
  `<button class="option ${cls}" data-act="${action}" aria-pressed="${checked}">${label}${checked ? i('check', 18) : ''}</button>`;
const toggle = (key, caption, detail, on) =>
  `<button class="toggle-row" role="switch" aria-checked="${!!on}" data-act="toggle:${key}"><span>${caption}<small>${detail}</small></span><b class="toggle" aria-hidden="true"></b></button>`;
export function shell(page, content) {
  const nav = [
    ['practice', 'Practice', 'flower-2'],
    ['library', 'Library', 'book-open'],
    ['history', 'History', 'history'],
  ];
  return `<a class="skip" href="#main">Skip to content</a><header class="site-head"><div class="wrap head-wrap">${brand}
   <nav aria-label="Main">${nav.map(([id, name, glyph]) => `<a href="#${id}" ${page === id ? 'aria-current="page"' : ''}>${i(glyph, 18)}${name}</a>`).join('')}</nav>
   ${control('settings', 'settings', 'Settings', 'settings-button', 21)}</div></header>
  <main class="wrap ${page}" tabindex="-1" id="main">${content}</main>
  <footer class="wrap"><span>Independent practice companion to ${ext(playlist, 'John Vervaeke’s series')}</span><button class="text-link" data-act="about">About this app ${i('info', 15)}</button></footer>`;
}
const settingsButton = (
  id,
  label,
  ico,
  value,
) => `<div class="session-setting"><div class="cap">${i(ico, 17)}${label}</div>
 <button class="choice-btn" data-act="${id}" aria-label="${label}, ${value}" aria-haspopup="dialog">${value}${i('chevron-down', 17)}</button></div>`;

export function home(prefs, saved) {
  const { practice: id, minutes, guide, ambience } = prefs;
  const plan = makePlan(prefs),
    p = practices[id],
    free = id === 'timer';
  const points = [5, 10, 15, 20, 30];
  const guided = free
    ? guide === 'silent' || (guide === 'voice' && !prefs.bells)
      ? 'No cues'
      : 'Bells only'
    : guideNames[guide];
  return shell(
    'practice',
    `
 ${saved ? `<div class="resume-strip">${i('history')}<span>Paused · <b>${practices[saved.prefs.practice].title}</b> · ${clock(Math.ceil(makePlan(saved.prefs).total - saved.elapsed))} left</span><button class="primary small" data-act="continue">${i('play', 14)}Resume</button>${control('discard', 'x', 'Discard paused session')}</div>` : ''}
 <section class="composer" aria-label="Plan a meditation">
   <div class="hero">
    <div class="hero-copy">
     <div class="eyebrow">${i('sunrise', 21)} ${free ? 'Self-led timer' : 'Today’s practice'}</div>
     <h1>${p.title}</h1>
     <p>${p.intro}</p>
     <div class="hero-actions">
      <button class="primary" data-act="start" aria-label="Begin session, ${p.title}, ${plan.total / 60} minutes">${i('play', 18)}Begin session</button>
      <button class="secondary" data-act="choose" aria-haspopup="dialog">${i('arrow-left-right', 17)}Change practice</button>
     </div>
    </div>
   </div>
   <div class="settings-row">
    <div class="session-setting length">
     <div class="cap">${i('clock-3', 17)}${plan.total === minutes * 60 ? 'Duration' : 'Seated time'} <span class="sr-only">in minutes</span></div>
     <div class="times" role="group" aria-label="Duration in minutes">${points.map((n) => `<button data-act="minutes:${n}" aria-pressed="${n === minutes}" aria-label="${n} minutes">${n}<span> min</span></button>`).join('')}
      <button data-act="duration" aria-label="Custom duration, ${minutes} minutes" title="Custom duration" aria-pressed="${!points.includes(minutes)}">${points.includes(minutes) ? i('ellipsis', 19) : minutes + ' min'}</button>
     </div>
    </div>
    ${settingsButton('guidance', 'Guidance', 'audio-lines', guided)}
    ${settingsButton('sounds', 'Soundscape', 'headphones', soundNames[ambience])}
   </div>
 </section>
 <section class="sequence" aria-labelledby="flow-heading">
   <div class="section-title"><h2 id="flow-heading">Session flow</h2><span id="total" aria-live="polite">${plan.total / 60} min</span>
   ${free ? '' : `<button class="text-link custom" data-act="customize">${i('sliders-horizontal', 17)}Customize</button>`}</div>
   ${
     free
       ? `<button class="free-row" data-act="info:timer">${art('bell', 65)}<span><b>Open timer</b><small>One uninterrupted sit, without spoken guidance.</small></span>${i('circle-help', 19)}</button>`
       : `<ol class="phases ${plan.phases.length > 6 ? 'extended' : ''}">${plan.phases.map((s) => `<li><button data-act="info:${s.id}" aria-label="${s.name}, ${duration(s.seconds)}. View instructions">${art(s.art, 78)}<b>${s.name}</b><small>${duration(s.seconds)}</small></button></li>`).join('')}</ol>`
   }
 </section>`,
  );
}
export function library(filter) {
  const tabs = ['All lessons', 'Foundations', 'Contemplation', 'Movement'];
  const content = lessons
    .map(([day, name, _, t, description], index) => {
      const category = [55, 65, 82, 84, 85, 91].includes(day)
        ? 3
        : [11, 16, 36, 45, 74].includes(day)
          ? 2
          : 1;
      if (filter && filter !== category) return '';
      return `<a class="lesson" href="${source(day, true)}" target="_blank" rel="noopener noreferrer"><span class="num">${String(index + 1).padStart(2, '0')}</span><span><b>${name}</b><small>${description}</small></span>${i('arrow-up-right', 17)}</a>`;
    })
    .join('');
  return shell(
    'library',
    `<div class="intro"><h1>Practice library</h1><p>Explore a practice, or watch the original lessons with John Vervaeke.</p></div>
 <div class="practice-grid">${Object.entries(practices)
   .slice(0, 4)
   .map(
     ([id, p]) => `
  <button class="practice-card" data-act="info:${id}">${art(p.symbol, 66)}<strong>${p.title}</strong><small>${p.subtitle}</small>${i('arrow-right', 18)}</button>`,
   )
   .join('')}</div>
 <div class="section-title"><h2>Original lessons</h2><span>18 videos</span>${ext(playlist, 'YouTube playlist', 'text-link custom')}</div>
 <div class="filters" role="group" aria-label="Lesson category">${tabs.map((t, j) => `<button aria-pressed="${filter === j}" data-act="filter:${j}">${t}</button>`).join('')}</div>
 <div class="lessons">${content}</div>`,
  );
}
const dayKey = (t) => new Date(t).toDateString();
export function historyPage(items) {
  const days = Array.from({ length: 7 }, (_, j) => {
    const d = new Date();
    d.setDate(d.getDate() + j - 6);
    return d;
  });
  const week = days.map((day) =>
    items.filter((h) => dayKey(h.when) === dayKey(day)).reduce((sum, h) => sum + h.seconds, 0),
  );
  return shell(
    'history',
    `<div class="intro"><h1>Practice history</h1><p>Saved in this browser only.</p></div>
 <section class="summary"><div><div class="cap">Last seven days</div><strong>${Math.round(week.reduce((n, t) => n + t, 0) / 60)} <span>min</span></strong></div>
 <div class="week">${days.map((date, j) => `<div><small>${date.toLocaleDateString('en', { weekday: 'short' })}</small><span class="${week[j] ? 'done' : ''}">${week[j] ? i('check', 18) : date.getDate()}</span><small>${week[j] ? Math.round(week[j] / 60) + 'm' : '–'}</small></div>`).join('')}</div></section>
 <div class="section-title"><h2>Completed sessions</h2><span>${items.length}</span>${items.length ? '<button class="text-link custom" data-act="clear">Clear history</button>' : ''}</div>
 ${
   !items.length
     ? `<div class="empty">${art('sun', 78)}<h3>Your first sit starts here</h3><p>Finish a session to see it here and repeat it any time.</p><a class="primary small" href="#practice">Choose a practice ${i('arrow-right', 16)}</a></div>`
     : items
         .map(
           (h, j) =>
             `<div class="history-row">${art(practices[h.prefs.practice].symbol, 50)}<div><b>${practices[h.prefs.practice].title}</b><small>${new Date(h.when).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}</small></div><span>${duration(h.seconds)}</span><button class="text-link" data-act="repeat:${j}">${i('rotate-ccw', 16)}Repeat</button></div>`,
         )
         .join('')
 }`,
  );
}

export function session(prefs, plan) {
  return `<main class="player" id="main">
  <div class="player-top">
    <button class="exit" data-act="leave">${i('x', 19)} End session</button>
    <div class="player-id">${practices[prefs.practice].title} <span>· ${plan.total / 60} min</span></div>
    <div class="player-tools">
      ${control('audio', 'volume-2', 'Session audio')}
      ${control('clock', prefs.clock ? 'eye' : 'eye-off', prefs.clock ? 'Hide timer' : 'Show timer')}
      ${document.fullscreenEnabled ? control('fullscreen', 'maximize', 'Full screen') : ''}
    </div>
  </div>
  <div class="player-content">
    <div class="dial ${prefs.clock ? '' : 'hide-clock'}">
     <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95"/><circle id="progress" cx="100" cy="100" r="95" pathLength="1" stroke-dasharray="1"/></svg>
     <div id="clock-value" role="timer"></div>
     <div id="clock-label">Remaining</div><div class="clock-art"></div>
    </div>
    <div class="eyebrow" id="phase-num"></div>
    <h1 id="phase-name" tabindex="-1"></h1>
    <div class="cue-space"><p id="prompt" aria-live="polite"></p></div>
    <div class="transport">${control('previous', 'skip-back', 'Previous stage', 'skip-btn', 23)}${control('pause', 'pause', 'Pause', 'primary pause', 26)}${control('next', 'skip-forward', 'Next stage', 'skip-btn', 23)}</div>
  </div>
  <div class="player-bottom">
   <div class="progress-track" aria-label="Session stages">${plan.phases.map((s, index) => `<button style="flex:${s.seconds}" data-act="jump:${index}" title="${s.name} · ${duration(s.seconds)}" aria-label="Jump to ${s.name}"><span></span></button>`).join('')}</div>
   <div class="stage-status"><span id="current-time"></span><span id="next-step"></span></div>
  </div>
 </main>`;
}
export function completion(h, reading = -1, pass = 0) {
  const p = practices[h.prefs.practice];
  const [heading, body] = readSteps[reading] || [];
  const next = pass ? 'Finish reading' : 'Continue with prose';
  return `<main id="main" class="close-screen"><section class="closing">
 ${art(reading === -1 ? 'sun' : 'leaf', 86)}
 <div class="eyebrow">${reading === -1 ? p.title + ' · ' + duration(h.seconds) : 'Lectio divina · ' + (pass ? 'Prose' : 'Poetry') + ' · ' + (reading + 1) + ' of 4'}</div>
 <h1>${reading === -1 ? 'Session complete' : heading}</h1>
 ${
   reading === -1
     ? `
 <p>What would you like to bring into your day?</p>
 <div class="promises">${promises.map((s, j) => `<button aria-pressed="false" data-act="promise:${j}">${s}</button>`).join('')}</div>
 <div class="end-actions"><button class="primary" data-act="done">Finish ${i('check', 18)}</button><button class="secondary" data-act="reading">${i('book-open', 18)}Contemplative reading</button></div>`
     : `<p>${pass && reading === 0 ? 'Now take a short prose passage. Read it aloud slowly. Notice which words connect with the poem.' : body}${pass && reading === 3 ? ' Let the two texts speak to each other.' : ''}</p>
 <div class="end-actions"><button class="primary" data-act="read-next">${reading === 3 ? next : 'Continue'}${i('arrow-right', 17)}</button><button class="text-link" data-act="done">Finish</button></div>`
 }
 </section></main>`;
}

export function panel(title, content, style = '') {
  return `<div class="panel-inner ${style}"><div class="panel-head"><h2 id="panel-title">${title}</h2>${control('close', 'x', 'Close')}</div>${content}</div>`;
}
export function settings(prefs, live = false) {
  const volume = (label, key) =>
    `<label class="volume"><span>${label} <output>${prefs[key]}%</output></span><input aria-label="${label}" type="range" data-level="${key}" value="${prefs[key]}" min="0" max="100"></label>`;
  return panel(
    live ? 'Session audio' : 'Settings',
    `
 ${
   live
     ? `<div class="audio-shortcuts"><button class="choice-btn" data-act="guidance">${i('audio-lines', 17)} ${prefs.practice === 'timer' ? 'Timer cues' : guideNames[prefs.guide]}${i('chevron-down', 16)}</button>
 <button class="choice-btn" data-act="sounds">${i('headphones', 17)} ${soundNames[prefs.ambience]}${i('chevron-down', 16)}</button></div>`
     : ''
 }
 <div class="cap">Guiding voice</div>
 <div class="voice-options">${Object.entries(voices)
   .map(([id, v]) => choice('voice:' + id, v, prefs.voice === id))
   .join('')}${control('preview', 'play', 'Preview voice', 'preview')}</div>
 <p class="hint">These are synthesized voices reading original practice cues. John’s recordings are in the Library.</p>
 ${volume('Voice and bells', 'volume')}${volume('Soundscape', 'environment')}
 ${toggle('bells', 'Opening & closing bells', 'Play a soft bell in guided mode.', prefs.bells)}
 ${live ? '' : toggle('clock', 'Show countdown', 'Display time remaining during practice.', prefs.clock) + toggle('auto', 'Suggest the next practice', 'After completion, follow the seven-session cycle.', prefs.auto)}
 ${live ? '' : '<button class="text-link" data-act="about">About the cycle and this app ' + i('chevron-right', 15) + '</button>'}
 <button class="primary full" data-act="close">Done</button>`,
  );
}
export function menu(type, prefs, arg, added = prefs.extras) {
  const current = prefs.practice;
  switch (type) {
    case 'choose':
      return panel(
        'Choose your practice',
        `<div class="practice-list">${Object.entries(practices)
          .map(([id, p]) =>
            choice(
              'practice:' + id,
              art(p.symbol, 53) + '<span><b>' + p.title + '</b><small>' + p.subtitle + '</small></span>',
              id === current,
            ),
          )
          .join('')}</div>`,
      );
    case 'info': {
      const s = describe(arg);
      return panel(
        s.name,
        `<div class="explainer">${art(s.art, 76)}<p>${s.description}</p>${s.more ? '<p>' + s.more + '</p>' : ''}</div>
   ${ext(source(s.day), 'Watch John’s lesson', 'text-link watch')}
   <button class="primary full" data-act="${practices[arg] ? 'practice:' + arg : 'close'}">${practices[arg] ? 'Practise ' + s.name : 'Got it'}</button>`,
      );
    }
    case 'customize': {
      const total = makePlan({ ...prefs, extras: added }).total / 60;
      return panel(
        'Customize session',
        `<p>Add to your ${prefs.minutes}-minute seated practice. Movement comes first. Chanting follows the Core Four.</p>
  ${Object.entries(extras)
    .map(([id, n]) =>
      toggle(
        id,
        describe(id).name + ' · +' + n + ' min',
        {
          walk: 'Slow Tai Chi steps',
          standing: 'Gentle standing movements',
          seated: 'Transition into stillness',
          chant: 'Alternate Om and One',
        }[id],
        added.includes(id),
      ),
    )
    .join('')}
  <p class="hint">New to the movements? Watch the demonstrations in the Library before you begin. Use a clear space and keep your eyes open while moving.</p>
  <button class="primary full" data-act="apply">Save session · ${total} min</button>`,
      );
    }
    case 'duration':
      return panel(
        'Seated duration',
        `<form id="custom-time"><div class="number-field">${control('minus', 'minus', 'Decrease duration')}<label><input aria-label="Minutes" inputmode="numeric" type="number" name="minutes" value="${prefs.minutes}" required min="5" max="120" step="1"> min</label>${control('plus', 'plus', 'Increase duration')}</div><p class="hint center-text">Choose between 5 and 120 minutes.</p><button class="primary full" type="submit">Set duration</button></form>`,
      );
    case 'guidance':
      return panel(
        'Guidance',
        `<div class="practice-list">${Object.entries(guideNames)
          .filter(([id]) => id !== 'voice' || current !== 'timer')
          .map(([id, name]) =>
            choice(
              'guide:' + id,
              i({ voice: 'audio-lines', bells: 'bell', silent: 'bell-off' }[id], 22) +
                `<span><b>${name}</b><small>${{ voice: 'Spoken cues with room for silence', bells: current === 'timer' ? 'Bells at the start and end' : 'Bells at each stage and at the end', silent: 'On-screen prompts only' }[id]}</small></span>`,
              (current === 'timer' && prefs.guide === 'voice'
                ? prefs.bells
                  ? 'bells'
                  : 'silent'
                : prefs.guide) === id,
            ),
          )
          .join('')}</div>
 <button class="text-link" data-act="settings">Voice and volume ${i('chevron-right', 15)}</button>`,
      );
    case 'sounds':
      return panel(
        'Soundscape',
        `<div class="practice-list">${Object.entries(soundNames)
          .map(([id, txt]) =>
            choice(
              'ambience:' + id,
              i({ off: 'volume-x', ocean: 'waves', haze: 'wind', rain: 'cloud-rain' }[id], 21) + txt,
              id === prefs.ambience,
            ),
          )
          .join(
            '',
          )}</div><button class="text-link" data-act="settings">Adjust volume ${i('chevron-right', 15)}</button>`,
      );
    case 'about':
      return panel(
        'About this app',
        `<p>An independent companion to <em>Meditating with John Vervaeke</em>. The timing, adapted exercises and synthesized guidance are original to this app. It is unaffiliated with John Vervaeke.</p>
 <h3>The practice cycle</h3><p>${cycle.map((id) => practices[id].title).join(' · ')}.</p>
 <p>Each completed sit moves the suggestion forward. You can choose any practice or turn the cycle off in Settings. For discomfort, open your eyes, feel the seat beneath you and pause if needed.</p>
 <h3>Your data</h3><p>Session history, settings and a paused session stay in this browser. No account or analytics. Clearing site data removes them. Lesson links open YouTube.</p>
 ${ext(playlist, 'Original series')}`,
      );
  }
}
