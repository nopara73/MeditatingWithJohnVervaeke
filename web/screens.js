import { cues } from './cues.js';
import { icon as i } from './icons.js';
import { renderDial } from './dial.js';
import { totals, titleFor, currentLesson, nextStep } from './course-state.js';
import { source } from './curriculum.js';
import { cycle, additions, durations, dailyLesson } from './routine.js';
import {
  planFor,
  instructionAt,
  setup,
  restAt,
  restOnResume,
  describe,
  sessions as courseSessions,
  voiceNames,
  modes,
  steps,
  fmt,
} from './protocol.js';

const btn = (act, title, glyph, style = 'round', size = 20) =>
  `<button type="button" class="${style}" data-act="${act}" aria-label="${title}" title="${title}">${i(glyph, size)}</button>`;
const link = (url, text) =>
  `<a href="${url}" rel="noopener noreferrer" target="_blank" class="link">${text}${i('arrow-up-right', 16)}</a>`;
const sessionName = (l) =>
  l.classic != null && !l.daily
    ? 'Earlier session ' + (l.classic + 1)
    : l.daily
      ? l.short
        ? 'Short practice'
        : l.previous
          ? 'Saved practice'
          : 'Daily practice ' + (l.day + 1)
      : 'Session ' + (l.step + 1);
const positionLabel = (l) =>
  sessionName(l) +
  (l.classic != null || l.short || (l.daily && l.previous)
    ? ''
    : ' of ' + (l.daily ? cycle.length : steps));
const label = (l, review) =>
  `<div class="eyeline">${review ? 'Repeat<span></span>' : ''}${positionLabel(l)}${l.guidance && !review && !l.previous ? '<span></span>' + l.guidance : ''}</div>`;
const brand = `<button class="brand" data-act="about" aria-label="About Meditating with John Vervaeke">
  <img src="./assets/mark.svg" alt="" width="39" height="37">
  <span>Meditating <span>with John Vervaeke</span></span>
</button>`;
function header(live = false, preview = false) {
  return `<header>${live ? `<button class="flat" data-act="end">${i('x', 20)}End session</button>` : brand}
 <nav>${
   live
     ? `${document.fullscreenEnabled ? btn('fullscreen', 'Full screen', 'maximize', 'round bare') : ''}`
     : `
 ${
   preview
     ? '<a class="flat" href="./course.html">Course ' + i('arrow-right', 16) + '</a>'
     : '<button class="flat progress" data-act="progress" aria-label="Progress">' +
       i('chart-no-axes-column', 19) +
       '<span>Progress</span></button>'
 }`
 }
 ${btn('settings', 'Settings', 'settings', 'round bare', 21)}</nav></header>`;
}
function timer(content) {
  return `<div class="dial">${renderDial()}<div class="middle">${content}</div></div>`;
}
function dailyOptions(l) {
  const more = l.enabled?.length
    ? l.sit + ' min sit + ' + (l.minutes - l.sit) + ' min extra'
    : 'Edit routine';
  return `<button class="routine-link" data-act="routine">
    ${l.short ? 'Just this once' : more}${i('chevron-down', 16)}
  </button>`;
}
function dailyPreview(l) {
  return `<div class="browse" aria-live="polite">
    ${btn('browse:previous', 'Previous practice', 'chevron-right', 'round bare', 17)}
    <div class="eyeline">Preview<span></span>${l.short ? 'Short sit' : l.day + 1 + ' of ' + cycle.length}</div>
    ${btn('browse:next', 'Next practice', 'chevron-right', 'round bare', 17)}
  </div>`;
}
// Show the first physical task before a mixed routine. The seated goal
// belongs in the guide until the learner has returned to the chair.
const preparation = {
  walkStart:
    'Clear a level path for three small steps. Stand beside your chair facing the path, arms loose at your sides.',
  standStart: 'Stand beside your chair with your feet shoulder width apart. Let your arms hang loosely.',
  sitMove: 'Sit upright with your feet flat. Rest both hands on your thighs between movements.',
  toneStart: 'Sit upright, feet flat and hands resting on your thighs. Wait for the cue to sing.',
};
// Use calendar days on this device. Elapsed hours give the wrong answer
// after midnight and across daylight-saving changes.
export function when(time, now = Date.now()) {
  const date = new Date(time);
  const day = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const ago = day(new Date(now)) - day(date);
  if (ago === 0) return 'Today';
  if (ago === 86400000) return 'Yesterday';
  return date.toLocaleDateString('en', {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== new Date(now).getFullYear() ? { year: 'numeric' } : {}),
  });
}
function timeSpent(seconds) {
  return seconds % 60 === 0 ? seconds / 60 + ' min' : fmt(seconds);
}
function entryLabel(item) {
  if (item.classic != null && item.step === null) return 'Earlier session ' + (item.classic + 1);
  if (item.step === null) return 'Earlier practice';
  if (item.step === steps)
    return item.short
      ? 'Short practice'
      : Number.isInteger(item.day) && cycle[item.day]
        ? 'Daily practice ' + (item.day + 1)
        : 'Daily practice';
  return 'Session ' + (item.step + 1) + (item.review ? ' repeat' : '');
}
function previousRow(item, now) {
  return `<div class="stop previous-stop">
    <div class="node"><span>${i('check', 20)}</span></div>
    <div class="stop-text">
      <strong>${item.review && Number.isInteger(item.step) && item.step < steps ? 'Session ' + (item.step + 1) + ' repeated' : entryLabel(item) + ' complete'}</strong>
      <div><time datetime="${new Date(item.date).toISOString()}">${when(item.date, now)}</time> · ${titleFor(item)} · ${timeSpent(item.seconds)}</div>
    </div>
  </div>`;
}
function following(l, state) {
  if (
    !l.daily &&
    l.classic == null &&
    state.added.length &&
    state.level < steps &&
    (l.step === state.level || state.added.includes(l.step))
  )
    return describe(
      state.added.find((n) => n !== l.step) ?? (l.step === state.level ? state.level + 1 : state.level),
      state.routine,
    );
  if ((l.classic != null && !l.daily) || l.step < state.level || (l.daily && l.previous))
    return currentLesson({ ...state, active: null, previous: null });
  if (!l.daily) return describe(l.step + 1, state.routine);
  return describe(steps, {
    ...state.routine,
    short: false,
    count: state.routine.count + (l.short ? 0 : 1),
  });
}
function nextRow(next, back = false) {
  return `<div class="stop next-stop">
    <div class="node"><span>${back ? i('arrow-right', 18) : next.daily ? next.day + 1 : next.step + 1}</span></div>
    <div class="stop-text"><strong>${back ? 'Return to' : 'Coming up'} · ${sessionName(next)}</strong>
    <div>${next.title} · ${next.minutes} min</div></div>
  </div>`;
}
function practiceSummary(l) {
  return 'Same exercise as session ' + l.step + '. ' + l.practiceAim;
}
export function home(state, l, now = Date.now()) {
  const { prefs, active } = state;
  const reviewing = l.step < state.level && l.step !== nextStep(state);
  const filling = state.added.includes(l.step) && !l.daily && l.classic == null;
  const repeating = reviewing && !filling;
  const remaining = active ? Math.ceil(l.minutes * 60 - active.elapsed) : 0;
  const plan = planFor(l, prefs);
  const resume = active ? instructionAt(plan, active.elapsed) : null;
  const waiting = active && restOnResume(plan, active.elapsed);
  const first = plan.track[0].key;
  const extendedWalk = plan.track.some((c) => c.key === 'walkSpace');
  const prep = extendedWalk
    ? 'Clear a level path for four short steps with room to turn. Stand beside your chair, facing the path.'
    : preparation[first];
  const task = l.light && !l.previous ? practiceSummary(l) : l.aim;
  const aim = waiting
    ? 'Rest until the next instruction.'
    : resume?.key === 'settle'
      ? 'Breathe naturally. Let your shoulders soften.'
      : (resume?.text ?? (l.daily && prep ? prep : task));
  const restorePosition =
    active &&
    active.elapsed < plan.sitEnd &&
    (waiting ||
      !['arrive', 'upright', 'sitDown', 'standStart', 'walkStart', 'sitMove', 'toneStart'].includes(
        resume.key,
      ));
  const action = active
    ? 'Resume'
    : repeating
      ? 'Repeat session ' + (l.step + 1)
      : state.preview
        ? 'Start preview'
        : l.daily
          ? 'Start practice'
          : 'Start session ' + (l.step + 1);
  const last = !state.preview && !reviewing && state.log[0];
  const next = following(l, state);
  const number = l.daily ? l.day + 1 : (l.classic ?? l.step) + 1;
  let orientation = setup(plan, active?.elapsed);
  if (!active && !l.daily) {
    if (first === 'walkStart') {
      const start = l.light ? 'Stand beside your chair. ' : '';
      orientation =
        start +
        (extendedWalk
          ? 'Clear a level path for four steps with room to turn. '
          : 'Clear a level path for three steps. ') +
        orientation;
    }
    if (first === 'standStart' && l.light) orientation = 'Stand beside your chair. ' + orientation;
    if (first === 'sitMove' && l.light) orientation = 'Sit upright in your chair. ' + orientation;
  }
  const demo =
    !active &&
    l.advanced &&
    !l.daily &&
    !l.light &&
    ['sitMove', 'standStart', 'walkStart'].includes(first) &&
    l.enabled.length === 1;
  const repeat = !l.daily && last?.step === l.step;
  const detail = active
    ? repeating
      ? 'Repeat paused'
      : 'Paused'
    : repeating || repeat
      ? 'Repeat'
      : !l.daily && l.step > 0
        ? (l.guidance ?? 'New skill')
        : '';
  const caption =
    state.preview && !active
      ? dailyPreview(l)
      : `<div class="eyeline">${positionLabel(l)}${detail ? '<span></span>' + detail : ''}</div>`;
  return (
    header(false, state.preview) +
    `<main class="home">
     ${last ? previousRow(last, now) : ''}
     <section class="stop present" aria-current="step">
       <div class="node" aria-hidden="true">${timer(l.short || (l.previous && l.daily) ? i('timer', 42) : '<strong class="value">' + number + '</strong>')}</div>
       <div class="intro">
         ${caption}
         <h1>${l.title}</h1>
         ${restorePosition ? `<p class="rest">${restAt(plan, active.elapsed)}</p>` : ''}
         <p class="aim">${aim}</p>
         ${filling && !active ? '<p class="setup">Added to the course. Your earlier sessions still count.</p>' : ''}
         <p class="setup">${orientation}${demo ? ' ' + link(l.source, 'Watch John demonstrate') : ''}</p>
         <div class="actions">
           <button class="primary" data-act="start">${i('play', 18)}${action}<span class="duration">${active ? fmt(remaining) + ' left' : '<span id="amount">' + l.minutes + '</span> min'}</span></button>
           <button class="flat inspect" data-act="inspect">${i('list', 17)}Review instructions</button>
         </div>
         ${!active && l.daily && state.added.length ? '<button class="minor" data-act="review:' + state.added[0] + '">New in the course · ' + describe(state.added[0]).title + '</button>' : ''}
         ${active ? '<button class="minor" data-act="discard">Discard paused session</button>' : reviewing ? '<button class="minor" data-act="current">Back to ' + sessionName(next).toLowerCase() + '</button>' : l.daily && (state.preview || l.short) ? dailyOptions(l) : ''}
       </div>
     </section>
     ${!state.preview ? nextRow(next, reviewing) : ''}
    </main>`
  );
}
export function player(state, lesson, reviewOnly = false) {
  const { prefs } = state;
  return (
    (reviewOnly
      ? `<header>${brand}${btn('back', 'Close review', 'x', 'round bare')}</header>`
      : header(true)) +
    `<main class="playing">
   <div class="intro">
    <div id="lesson-label">${label(lesson, lesson.step < state.level && !state.added.includes(lesson.step))}</div>
    <div id="review-label" class="eyeline" hidden>Instruction review<span></span>${reviewOnly ? 'Untimed' : 'Session paused'}</div>
    <h1 id="phase">${lesson.title}</h1>
   </div>
   <div class="focus-area">
   ${timer(`<div id="elapsed" role="timer" class="clock"></div>
      <div class="unit" id="remaining">Remaining</div>
      <div id="no-time" hidden><img src="./assets/mark.svg" width="54" alt=""></div>
      <div id="cue-time" class="clock" hidden></div>
      <div class="unit cue-unit" hidden>Cue time</div>`)}
    <div id="passage" hidden></div>
   </div>
   <div class="stepper" role="group" aria-label="Review instructions">
     ${btn('previous', 'Previous instruction', 'chevron-right', 'round', 19)}
     <span id="position"></span>
     ${btn('next', 'Next instruction', 'chevron-right', 'round', 19)}
   </div>
   <div class="words" aria-live="polite" aria-atomic="true">
     <p id="cue"></p>
     <p id="orientation" hidden></p>
     <button class="link" data-act="round" hidden>Restart this round</button>
   </div>
   <div class="player-actions">
     ${btn('replay', 'Repeat current instruction', 'rotate-ccw', 'round bare', 21)}
     ${btn('pause', 'Pause', 'pause', 'round pause', 24)}
     ${btn('clock', prefs.clock ? 'Hide timer' : 'Show timer', 'timer', 'round bare', 21)}
     <button class="primary" data-act="back" id="return" hidden>Back to session</button>
   </div>
   <div class="timebar"><div id="fill"></div></div>
  </main>`
  );
}
function courseMeter(state) {
  const done = state.level - state.added.length;
  return `<div class="meter">
    <div>Course progress<strong>${done} of ${steps} complete</strong></div>
    <div class="track" role="progressbar" aria-label="Course sessions complete" aria-valuemin="0" aria-valuemax="${steps}" aria-valuenow="${done}">
      <span style="width:${(100 * done) / steps}%"></span>
    </div>
  </div>`;
}
export function feedback(state, { lesson: l, review }) {
  const next = currentLesson(state);
  const courseEnd = !review && !l.daily && state.level === steps && !state.added.length;
  const rotationEnd = l.daily && !l.short && !l.previous && state.routine.count % cycle.length === 0;
  const title = state.preview
    ? 'Preview complete'
    : review
      ? sessionName(l) + ' repeated'
      : courseEnd
        ? 'Course complete'
        : rotationEnd
          ? 'Seven practices complete'
          : l.daily
            ? 'Practice complete'
            : sessionName(l) + ' complete';
  const nextName =
    sessionName(next) + (next.daily || review ? '' : ' · ' + (next.guidance ?? 'New skill'));
  return `<header>${brand}</header><main class="feedback">
    <div class="complete-icon">${renderDial()}${i('check', 50)}</div>
    <h1>${title}</h1>
    <p>${l.title} · ${l.minutes} min</p>
    ${l.daily || review ? '' : courseMeter(state)}
    <div class="upcoming">
      <strong>${review ? 'Return to' : 'Next'} · ${nextName}</strong>
      <div>${next.title} · ${next.minutes} min</div>
    </div>
    <button class="primary" data-act="ready">Done</button>
  </main>`;
}

export function sheet(title, body) {
  return `<section class="sheet"><div class="sheet-title"><h2 id="sheet-title">${title}</h2>${btn('close', 'Close', 'x', 'round bare')}</div>${body}</section>`;
}
const toggle = (key, label, on) =>
  `<button class="toggle" role="switch" aria-checked="${on}" data-act="toggle:${key}">${label}<span></span></button>`;
export function options(prefs, routine = false) {
  const { guide, voice, volume } = prefs;
  return sheet(
    'Settings',
    `
   ${routine ? '<button class="menu-item" data-act="routine">' + i('timer', 18) + ' Edit daily routine ' + i('chevron-right', 16) + '</button>' : ''}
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
     <p class="note">Willow and Cedar are synthesized voices.</p>`
         : guide === 'bells'
           ? '<p class="note">A bell at the start and end. Keep your eyes open to follow the words on screen.</p>'
           : '<p class="note">All audio is off. Keep your eyes open to follow the words on screen.</p>'
     }
     ${guide !== 'silent' ? `<label class="volume"><span>Volume <output>${volume}%</output></span><input type="range" id="volume" value="${volume}" min="0" max="100"></label>` : ''}
     ${guide === 'voice' ? toggle('bells', 'Start and end bells', prefs.bells) : ''}
     ${toggle('clock', 'Show remaining time', prefs.clock)}
   </div>
   <button class="menu-item" data-act="notes">${i('book-open', 18)} Session guide and sources ${i('chevron-right', 16)}</button>
   <button class="primary" data-act="close">Done</button>`,
  );
}
export function progress(state, lesson, tab = 'path') {
  const { level, log } = state,
    { minutes, sessions } = totals(log);
  const days = new Set(log.map((item) => new Date(item.date).toDateString())).size;
  const path = [];
  const index = nextStep(state);
  const current =
    lesson.step === index && lesson.classic == null ? lesson : describe(index, state.routine);
  const onCourse = lesson.step === index;
  const status = state.active?.step === index && lesson.classic == null ? 'Paused' : 'Up next';
  path.push(`<div class="entry current">
      <div class="entry-no">${current.daily ? i('play', 16) : index + 1}</div>
      <div><b>${current.title}</b><small>${sessionName(current)} · ${current.minutes} min</small></div>
      ${onCourse || state.active ? `<span class="now">${status}</span>` : '<button class="link" data-act="current">Return</button>'}</div>`);
  for (let n = level - 1; n >= 0; n--) {
    if (n === index) continue;
    const l = describe(n);
    const added = state.added.includes(n);
    path.push(`<div class="entry">
      <div class="entry-no">${added ? '+' : i('check', 17)}</div>
      <div><b>${l.title}</b><small>${sessionName(l)} · ${l.minutes} min${added ? ' · New' : ''}</small></div>
      ${state.active ? '' : `<button class="link" data-act="review:${n}" aria-label="${added ? 'Open' : 'Repeat'} session ${n + 1}">${added ? 'Open' : 'Repeat'}</button>`}
    </div>`);
  }
  const entries = log
    .map(
      (item) => `<div class="entry">
    <div><b>${titleFor(item)}</b><small>${entryLabel(item)} · ${new Date(item.date).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}</small></div><small>${timeSpent(item.seconds)}</small>
  </div>`,
    )
    .join('');
  const count = (n, name) => '<div><b>' + n + '</b> ' + name + (n === 1 ? '' : 's') + '</div>';
  return sheet(
    'Your progress',
    `
    <div class="stats">${count(sessions, 'Session')}${count(minutes, 'Minute')}${count(days, 'Day')}</div>
    ${courseMeter(state)}
    <div class="choices tabs">
      <button data-act="progress" aria-pressed="${tab === 'path'}">Course</button>
      <button data-act="history" aria-pressed="${tab === 'history'}">History</button>
    </div>
    ${
      tab === 'path'
        ? `
      ${state.added.length ? '<p class="note">A plus marks new sessions. Earlier completions still count.</p>' : ''}
      ${path.join('')}
      ${level === steps ? `<details><summary>Daily practice ${i('chevron-down', 16)}</summary>${rotation(state.routine)}</details>` : courseOutline(index)}
      `
        : `
      ${entries || '<p>Completed sessions will appear here.</p>'}
      <p class="note">History is saved in this browser.</p>
      ${entries ? '<button class="minor" data-act="clear">Clear history</button>' : ''}`
    }
  `,
  );
}
function range(group) {
  const times = group.map((l) => l.minutes);
  const min = Math.min(...times),
    max = Math.max(...times);
  return (min === max ? min : min + '–' + max) + ' min';
}
function courseOutline(level) {
  const chapters = [...new Set(courseSessions.map((l) => l.chapter))];
  return `<details><summary>Course outline ${i('chevron-down', 16)}</summary>
    <ol class="pathway">${chapters
      .map((title) => {
        const group = courseSessions.filter((l) => l.chapter === title);
        const first = group[0],
          last = group.at(-1);
        const here = first.step <= level && level <= last.step;
        return `<li ${here ? 'aria-current="step"' : ''}><span>${first.step + 1}–${last.step + 1}</span>${title}<small>${range(group)}</small></li>`;
      })
      .join('')}</ol>
    <p>After the course, rotate through seven sessions at your own pace. Start with a 15-minute sit and add time when you’re ready.</p>
    ${link('./daily.html', 'Preview without changing progress')}
  </details>`;
}
function rotation(r) {
  const current = r.count % cycle.length;
  return `<ol class="pathway">${cycle
    .map(
      (item, index) =>
        `<li ${index === current ? 'aria-current="step"' : ''}>
      <span>${index < current ? i('check', 16) : index + 1}</span>
      ${r.overlap && item.key === 'combine' ? 'Hold both in view' : item.title}
      ${index === current ? '<small>Current</small>' : ''}
    </li>`,
    )
    .join('')}</ol>
    <p class="note">Each completed sit moves the rotation forward. Missed days never cost you a turn.</p>
    ${link(source([36, 1022]), 'John’s suggested rotation')}`;
}
function demos(a) {
  return `<p>${a.intro}</p>${a.demos.map(([day, at, label]) => link(source([day, at]), label)).join('')}`;
}
export function routinePanel(r) {
  const l = dailyLesson({ ...r, short: false });
  const extras = additions
    .map(
      (a) => `<div class="addition">
      <details id="info-${a.id}"><summary>${a.title} <small>+${a.minutes} min</small>${i('chevron-down', 16)}</summary>
        ${demos(a)}
      </details>
      <button class="toggle" aria-label="Include ${a.title}" role="switch" aria-checked="${r.additions.includes(a.id)}" data-act="add:${a.id}"><span></span></button>
    </div>`,
    )
    .join('');
  return sheet(
    'Your routine',
    `
    <div class="plan-head"><b>Seated practice</b><small>Minutes</small></div>
    <div class="choices" role="group" aria-label="Minutes per sit">
      ${durations.map((n) => `<button data-act="duration:${n}" aria-pressed="${r.minutes === n}">${n}</button>`).join('')}
    </div>
    <p class="note">Start with 15 minutes. When it feels easy, try five more. The extra time goes to the main exercise.</p>
    <button class="link short-link" data-act="short">${r.short ? 'Return to your usual routine' : 'Use 5 minutes just this once'}</button>
    <details id="rotation"><summary>Seven-session rotation ${i('chevron-down', 16)}</summary>${rotation(r)}</details>
    <details id="extras"><summary>Before and after your sit <small>${l.enabled.length || 'Optional'}</small>${i('chevron-down', 16)}</summary>
      <p class="note">Try one at a time. Open each exercise for instructions and John’s demonstrations. Place your screen by the chair before walking.</p>
      ${extras}
      <p class="note">Movement comes first. The notes follow the seated opening. Reading comes last. Finish each round at rest. Watch the linked demonstrations before trying unfamiliar turns.</p>
      ${link(source([82, 1848]), 'See the full order')}
    </details>
    <details id="fine"><summary>As practice gets easier ${i('chevron-down', 16)}</summary>
      ${toggle('sparse', 'Fewer reminders', r.sparse)}
      <p class="note">Keep the main instructions and leave more uninterrupted time between them.</p>
      ${toggle('overlap', 'Explore overlap', r.overlap)}
      <p class="note">Once switching feels natural, notice whether the wish for others stays with you as you breathe out and attend to the pause. The direction stays the same.</p>
      ${link(source([36, 881]), 'John on switching and overlap')}
    </details>
    <div class="routine-footer">
      <div class="breakdown" aria-live="polite">${l.minutes === l.sit ? 'Seated practice' : l.sit + ' min seated · ' + (l.minutes - l.sit) + ' min extra'}</div>
      <button class="primary" data-act="apply">Use ${l.minutes}-minute routine</button>
    </div>`,
  );
}
export function notes(l, busy, prefs) {
  const plan = planFor(l, prefs);
  const prep = plan.track.some((c) => c.key === 'walkSpace')
    ? 'Clear a level path for four short steps. Leave room to turn at both ends. Stand beside the chair.'
    : preparation[plan.track[0].key];
  const supported = plan.track[0].key === 'arrive';
  const sequence = plan.track
    .map((c) => `<li><time>${fmt(c.at)}</time><span>${c.text}</span></li>`)
    .join('');
  const sections =
    plan.sections.length > 1
      ? `<ol class="landmarks">${plan.sections
          .map(
            (s, n) =>
              `<li><span>${s.title}</span><small>${fmt((plan.sections[n + 1]?.start ?? plan.total) - s.start)}</small></li>`,
          )
          .join('')}</ol>`
      : '';
  return sheet(
    l.daily ? 'Practice guide' : 'Session guide',
    `
   <div class="eyeline">${positionLabel(l)} · ${l.minutes} min</div>
   <h3>${l.title}</h3><p>${l.light && !l.previous ? practiceSummary(l) : l.aim}</p>
   <p>${l.why}</p>
   <div class="lesson-prep">
     ${
       prep
         ? `<h3>Start with ${plan.sections[0].title.toLowerCase()}</h3>
       <p>${prep} ${setup(plan)}</p>
       <h3>When the seated practice begins</h3>`
         : '<h3>Getting ready</h3>'
     }
     ${supported ? (l.aim !== cues.arrive || l.light ? `<p>${cues.arrive}</p>` : '') : `<p>${cues.upright}</p>`}
     <p>${setup(plan, Math.max(0, plan.sitStart - 1))}</p>
     ${
       supported
         ? '<p>Let your thighs carry the weight of your hands. Let the backrest support you.</p>'
         : `<p>Keep the balance you find. If you need back support, finish centering first, then lean back just enough to ease the strain.</p>
          ${!plan.spoken ? '<p>The voice guides this exercise with eyes closed so you can find balance by feel. With text, keep looking softly at the screen.</p>' : ''}`
     }
     <p>${!l.daily && !l.previous ? l.hint : 'If you lose your place during movement, finish at rest. During the sit, follow one breath at the belly.'}</p>
   </div>
   ${sections}
   <details><summary>${i('audio-lines', 17)}Preview the prompts ${i('chevron-down', 17)}</summary>
     <ol class="script">${sequence}</ol></details>
   ${link(l.source, 'Watch John teach this skill')}
   ${l.enabled?.map((a) => `<details><summary>${a.title}${i('chevron-down', 16)}</summary>${demos(a)}</details>`).join('') || ''}
   <hr>
   ${
     l.daily
       ? !busy
         ? '<button class="menu-item" data-act="routine">Edit routine ' +
           i('chevron-right', 16) +
           '</button>'
         : ''
       : ''
   }
   <button class="menu-item" data-act="about">${i('book-open', 18)} About this course ${i('chevron-right', 16)}</button>`,
  );
}
export function about(lesson) {
  return sheet(
    'About the course',
    `
    <h3>Meditating with John Vervaeke</h3>
    <p>This independent adaptation starts with a two-minute exercise. The first three sessions follow the same breath exercise with fewer prompts each time. Each new skill has a guided session and a quieter one. Some sequences get a third sit with even fewer prompts.</p>
    <p>Each finished session saves your place. After session ${steps}, daily practice starts at 15 minutes.</p>
    <p>You’ll learn to balance, trace three paths down the body, widen attention and follow each breath. The later sessions build on those four skills.</p>
    <p>For the seated practice, your hands rest on your thighs. You follow the movement of your belly as you breathe. The first three sessions use the backrest. From session 4, find your balance and keep it as you sit.</p>
    <p>The timing, short readings and movement sequences are adaptations. Willow and Cedar are synthetic voices.</p>
    ${link(source([1, 606]), 'How to find and remember your balance')}
    ${link(source([1, 381]), 'When to use the backrest')}
    ${link(source([1, 470]), 'John on resting your hands')}
    ${link(source([1, 923]), 'John on following the breath')}
    ${link(source([1, 1224]), 'John closes his eyes for the sit')}
    ${link(lesson.source, 'Watch the current session')}
    ${link(source([1, 2214]), 'How long to sit')}
    ${link(source([5, 1287]), 'When to add time')}
    ${link(source([74, 1702]), 'Choosing a routine')}
    ${link('https://www.youtube.com/playlist?list=PLND1JCRq8VujAHvDA482SXF1cJTQrwlx3', 'Original series on YouTube')}
    <p class="note">If you feel uncomfortable, pause and take a break. Your history stays in this browser.</p>`,
  );
}
