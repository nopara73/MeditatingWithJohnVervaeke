import { cues } from './cues.js';
import { icon as i } from './icons.js';
import { renderDial } from './dial.js';
import { totals, titleFor, currentLesson } from './course-state.js';
import { source } from './curriculum.js';
import { cycle, additions, durations, dailyLesson } from './routine.js';
import {
  planFor,
  instructionAt,
  setup,
  restAt,
  restOnResume,
  describe,
  course,
  voiceNames,
  modes,
  steps,
  fmt,
} from './protocol.js';

const btn = (act, title, glyph, style = 'round', size = 20) =>
  `<button type="button" class="${style}" data-act="${act}" aria-label="${title}" title="${title}">${i(glyph, size)}</button>`;
const link = (url, text) =>
  `<a href="${url}" rel="noopener noreferrer" target="_blank" class="link">${text}${i('arrow-up-right', 16)}</a>`;
const label = (lesson, review) =>
  lesson.daily
    ? `<div class="eyeline">${dailyLabel(lesson)}</div>`
    : `<div class="eyeline">Lesson ${lesson.number}<span></span>${review ? 'Review' : lesson.stage}</div>`;
const brand = `<button class="brand" data-act="about" aria-label="About Meditating with John Vervaeke">
  <img src="./assets/mark.svg" alt="" width="39" height="37">
  <span>Meditating <span>with John Vervaeke</span></span>
</button>`;
function header(live = false, preview = false, daily = false) {
  const label = daily ? 'Practice guide' : 'Lesson guide';
  return `<header>${live ? `<button class="flat" data-act="end">${i('x', 20)}End session</button>` : brand}
 <nav>${
   live
     ? `${document.fullscreenEnabled ? btn('fullscreen', 'Full screen', 'maximize', 'round bare') : ''}`
     : `
 <button class="flat notes" data-act="notes" aria-label="${label}">${i('book-open', 18)}<span>${label}</span></button>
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
function dailyLabel(l) {
  if (l.previous) return 'Saved practice';
  return l.short
    ? 'Short practice'
    : 'Daily practice<span></span>' + (l.day + 1) + ' of ' + cycle.length;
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
function milestones(l) {
  return `<ol class="passes" aria-label="Parts of this lesson">
    <li ${l.light ? 'class="done"' : 'aria-current="step"'}><span>${l.light ? i('check', 14) : 1}</span>Learn</li>
    <li ${l.light ? 'aria-current="step"' : ''}><span>2</span>Practice</li>
 </ol>`;
}
// Show the first physical task before a mixed routine. The seated goal
// belongs in the guide until the learner has returned to the chair.
const preparation = {
  walkStart:
    'Clear a level path for three small steps. Stand beside your chair facing the path, arms loose at your sides.',
  standStart: 'Stand beside your chair with your feet hip width apart. Let your arms hang loosely.',
  sitMove:
    'Sit back in your chair with your feet flat. Rest both hands on your thighs between movements.',
  toneStart:
    'Sit back in your chair, feet flat and hands resting on your thighs. Wait for the cue to sing.',
};
export function home(state, l) {
  const { prefs, active } = state;
  const reviewing = l.step < state.level;
  const remaining = active ? Math.ceil(l.minutes * 60 - active.elapsed) : 0;
  const plan = planFor(l, prefs);
  const resume = active ? instructionAt(plan, active.elapsed) : null;
  const waiting = active && restOnResume(plan, active.elapsed);
  const prep = preparation[plan.track[0].key];
  const aim = waiting
    ? 'Rest until the next instruction.'
    : resume?.key === 'settle'
      ? 'Breathe naturally. Let your shoulders soften.'
      : (resume?.text ?? prep ?? l.aim);
  const restorePosition =
    active &&
    active.elapsed < plan.sitEnd &&
    !['arrive', 'sitDown', 'standStart', 'walkStart', 'sitMove', 'toneStart'].includes(resume.key);
  const subtitle = active ? 'Paused' : reviewing ? 'Review' : l.chapter;
  const action = active
    ? 'Resume session'
    : reviewing
      ? 'Start review'
      : prep
        ? 'Start with ' + plan.sections[0].title.toLowerCase()
        : l.daily || l.light
          ? 'Start practice'
          : 'Start lesson';
  const back =
    state.level === steps ? 'daily practice' : state.level % 2 ? 'practice' : 'current lesson';
  return (
    header(false, state.preview, l.daily) +
    `<main class="home">
  <div class="intro">
    ${
      state.preview && !active
        ? dailyPreview(l)
        : `<div class="eyeline">${active && l.daily ? 'Paused' : l.daily ? dailyLabel(l) : 'Lesson ' + l.number + ' of ' + course.length + '<span></span>' + subtitle}</div>`
    }
    <h1>${waiting ? 'Rest between movements' : (resume?.title ?? l.title)}</h1>
    ${restorePosition ? `<p class="rest">${restAt(plan, active.elapsed)}</p>` : ''}
    <p class="aim">${aim}</p>
    <p class="setup">${setup(plan, active?.elapsed)}</p>
  </div>
  <section class="instrument" aria-label="Session duration">
   ${timer(active ? `<strong class="clock">${fmt(remaining)}</strong><div class="unit">Remaining</div>` : `<strong class="value" id="amount">${l.minutes}</strong><div class="unit">Minutes</div>`)}
   ${l.daily && !active ? dailyOptions(l) : !l.daily && !reviewing && !active ? milestones(l) : ''}
  </section>
  <div class="actions">
    <button class="primary" data-act="start">${i('play', 19)}${action}</button>
    <div class="secondary">
      ${guide(prefs, l.light || l.sparse)}
      <button class="flat inspect" data-act="inspect">${i('list', 17)}Review instructions</button>
    </div>
    ${active ? '<button class="flat muted" data-act="discard">Discard paused session</button>' : reviewing ? '<button class="flat muted" data-act="current">Return to ' + back + '</button>' : ''}
  </div>
 </main>`
  );
}
export function player(state, lesson, reviewOnly = false) {
  const { prefs } = state;
  const back = lesson.daily ? 'Back to practice' : 'Back to lesson';
  return (
    (reviewOnly
      ? `<header>${brand}${btn('back', 'Close review', 'x', 'round bare')}</header>`
      : header(true)) +
    `<main class="playing">
   <div class="intro">
    <div id="lesson-label">${label(lesson, lesson.step < state.level)}</div>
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
   </div>
   <div class="player-actions">
     ${btn('replay', 'Repeat current instruction', 'rotate-ccw', 'round bare', 21)}
     ${btn('pause', 'Pause', 'pause', 'round pause', 24)}
     ${btn('clock', prefs.clock ? 'Hide timer' : 'Show timer', 'timer', 'round bare', 21)}
     <button class="primary" data-act="back" id="return" hidden>${back}</button>
   </div>
   <div class="timebar"><div id="fill"></div></div>
  </main>`
  );
}
export function feedback(state) {
  const l = currentLesson(state),
    reviewing = l.step !== state.level;
  const finished = state.level === steps - 1;
  const next = reviewing || l.daily ? null : describe(state.level + 1);
  const nextDay = l.daily
    ? dailyLesson({
        ...state.routine,
        short: false,
        count: state.routine.count + (l.short || l.previous ? 0 : 1),
      })
    : null;
  const checkLength =
    !state.preview &&
    l.daily &&
    !l.previous &&
    !l.short &&
    state.routine.count === cycle.length - 1 &&
    l.sit === 15;
  const message = l.daily
    ? 'Next · ' + nextDay.title + (checkLength ? '' : ' · ' + nextDay.minutes + ' min')
    : reviewing
      ? 'Your place in the course is saved.'
      : finished
        ? 'Next · 15 min · Your first rotation of seven sits'
        : l.light
          ? 'Next · ' + next.title + ' · ' + next.minutes + ' min'
          : 'Same exercise with fewer cues · ' + l.minutes + ' min';
  const action = checkLength
    ? 'Keep 15-minute sits'
    : reviewing || l.daily
      ? 'Done'
      : finished
        ? 'Begin daily practice'
        : l.light
          ? 'Continue to lesson ' + next.number
          : 'Continue to practice';
  const completed = state.log[0]?.seconds;
  const question = checkLength
    ? 'How did 15 minutes feel?'
    : reviewing || l.daily
      ? 'Practice complete'
      : l.question;
  const hint = checkLength
    ? 'You’ve finished your first rotation. If 15 minutes feels easy, try five more. You can adjust the length any time.'
    : l.previous
      ? 'Your next session follows the updated course.'
      : finished && !reviewing
        ? 'Your daily practice will alternate between observing thoughts, caring for others and combining the two. The seventh sit returns to a question.'
        : l.hint;
  return `<header>${brand}</header><main class="feedback">
   <div class="complete-icon">${renderDial()}${i('check', 46)}</div>
   <div class="eyeline">${completed && completed % 60 === 0 ? completed / 60 + ' min complete' : 'Session complete'}<span></span>${l.title}</div>
   <h1>${question}</h1>
   <p>${hint}</p>
   <div class="actions">
     <small>${message}</small>
     <button class="primary" data-act="ready">${action}${i('arrow-right', 19)}</button>
     ${checkLength ? '<button class="flat" data-act="longer">Try 20-minute sits</button>' : ''}
     ${reviewing || l.short || l.previous ? '' : `<button class="flat" data-act="again">${i('rotate-ccw', 17)}${l.daily ? 'Keep this practice for next time' : 'Repeat this step'}</button>`}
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
           ? '<p class="note">A bell at the start and end. Keep your eyes open to follow the words on screen.</p>'
           : '<p class="note">All audio is off. Keep your eyes open to follow the words on screen.</p>'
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
      <div class="entry-no">${current ? l.number : state.added.includes(l.key) ? '+' : i('check', 17)}</div>
      <div><b>${l.title}</b><small>${current ? (level % 2 ? 'Practice' : 'Learn') : state.added.includes(l.key) ? 'New in this course' : 'Lesson ' + l.number} · ${l.minutes} min</small></div>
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
    `<div class="stats">${count(sessions, 'Session')}${count(minutes, 'Minute')}<div><b>${Math.floor(level / 2) - state.added.length}</b> Lessons done</div></div>
 <div class="choices tabs"><button data-act="progress" aria-pressed="${tab === 'path'}">Lessons</button><button data-act="history" aria-pressed="${tab === 'history'}">History</button></div>
 ${
   tab === 'path'
     ? `
 <p>${level === steps ? 'Your seated course is complete. Review any skill here.' : 'Lesson ' + (limit + 1) + ' of ' + course.length + ' · ' + course[limit].chapter}</p>
 ${level === steps ? `<details><summary>Seven-session rotation ${i('chevron-down', 16)}</summary>${rotation(state.routine)}</details>` : courseOutline(level)}
 ${state.added.length ? '<p class="note">Your place is saved. A plus marks new lessons you can revisit.</p>' : ''}
 ${trail}
 <button class="menu-item" data-act="notes">${i('book-open', 18)} Lesson guide and sources ${i('chevron-right', 16)}</button>`
     : `
 ${entries || '<p>Completed sessions will appear here. Your first exercise is ready whenever you are.</p>'}
 <p class="note">Progress is saved in this browser only.</p>
 ${entries ? '<button class="minor" data-act="clear">Clear history</button>' : ''}`
 }`,
  );
}
function courseOutline(level) {
  const chapters = [...new Set(course.map((l) => l.chapter))];
  return `<details><summary>Where this leads ${i('chevron-down', 16)}</summary>
    <ol class="pathway">${chapters
      .map((title) => {
        const group = course.filter((l) => l.chapter === title);
        const first = group[0],
          last = group.at(-1);
        const here = first.index * 2 <= level && (last.index + 1) * 2 > level;
        return `<li ${here ? 'aria-current="step"' : ''}><span>${first.number}–${last.number}</span>${title}<small>${first.minutes}–${last.minutes} min</small></li>`;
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
      <p class="note">The first four come before the sit. The reading comes afterwards. Finish each arm movement by lowering your hands, then rest.</p>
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
  const prep = preparation[plan.track[0].key];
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
    l.daily ? 'Practice guide' : 'Lesson guide',
    `
   <div class="eyeline">${l.daily ? dailyLabel(l) : 'Lesson ' + l.number + ' · ' + l.stage} · ${l.minutes} min</div>
   <h3>${l.title}</h3><p>${l.aim}</p>
   <p>${l.why}</p>
   <div class="lesson-prep">
     ${
       prep
         ? `<h3>Start with ${plan.sections[0].title.toLowerCase()}</h3>
       <p>${prep} ${setup(plan)}</p>
       <h3>When the seated practice begins</h3>`
         : '<h3>Getting ready</h3>'
     }
     <p>${setup(plan, plan.sitStart - 1)}</p>
     ${l.key !== 'breath' ? `<p>${cues.arrive}</p>` : ''}
     <p>Let your thighs carry the weight of your hands. If you feel yourself bracing, shift a little and settle back into the chair.</p>
     <p>Rest after each movement. Between breathing cues, keep following the last instruction. If you lose your place, feel your belly move with each breath until the next cue.</p>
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
       : '<p>' +
         (l.light
           ? 'Practice follows the same timing with fewer prompts. Repeat it or revisit the first part.'
           : 'Learn the skill first, then practise it with fewer prompts when you’re ready.') +
         '</p>'
   }
   ${l.light && !busy ? `<button class="menu-item" data-act="review:${l.step - 1}">${i('rotate-ccw', 18)} Review with full guidance</button>` : ''}
   <button class="menu-item" data-act="about">${i('book-open', 18)} About this course ${i('chevron-right', 16)}</button>`,
  );
}
export function about(lesson) {
  return sheet(
    'About the course',
    `
    <h3>Meditating with John Vervaeke</h3>
    <p>This independent adaptation starts with a two-minute exercise. Across ${course.length} lessons, you’ll learn a familiar way to settle, then practise observation, care for others and moving between them.</p>
    <p>After the lessons, a rotation of seven sits begins at 15 minutes. You can add time, movement, two sung notes and reading. The schedule follows your progress, so you can always pick up where you left off.</p>
    <p>For the seated practice, your hands rest on your thighs. You follow the movement of your belly as you breathe. We use a chair with a backrest for support.</p>
    <p>The timing, short readings and movement sequences are adaptations. Willow and Cedar are synthetic voices.</p>
    ${link(source([1, 470]), 'John on resting your hands')}
    ${link(source([1, 923]), 'John on following the breath')}
    ${link(source([1, 1224]), 'John closes his eyes for the sit')}
    ${link(lesson.source, 'Watch the current lesson')}
    ${link(source([1, 2214]), 'How long to sit')}
    ${link(source([5, 1287]), 'When to add time')}
    ${link(source([74, 1702]), 'Choosing a routine')}
    ${link('https://www.youtube.com/playlist?list=PLND1JCRq8VujAHvDA482SXF1cJTQrwlx3', 'Original series on YouTube')}
    <p class="note">If you feel uncomfortable, pause and take a break. Your history stays in this browser.</p>`,
  );
}
