import { durations, clamp, startStep, describe, makePlan, cueAt, fmt } from './protocol.js';
import { readState, save, complete, respond, key, clearHistory } from './course-state.js';
import { home, player, feedback, sheet, options, progress, about, guide } from './screens.js';
import { icon } from './icons.js';
import { SessionSound } from './sound.js';
import { MediaSound } from './media.js';

const $ = (s) => document.querySelector(s);
const app = $('#app'),
  dialog = $('dialog'),
  notice = $('#notice');
let state = readState(),
  review = null,
  mode = '',
  token,
  autoResume = false,
  session = null,
  lock,
  job,
  noticeTimer,
  storageWarning = false;
const Sound = window.AudioContext || window.webkitAudioContext ? SessionSound : MediaSound;
const audio = new Sound(() => {
  if (!token) {
    toast('Audio is unavailable. The instructions are on screen.');
    token = true;
  }
});
function toast(text) {
  notice.textContent = text;
  notice.classList.add('show');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.classList.remove('show'), 4200);
}
function persist() {
  if (!save(state) && !storageWarning) {
    storageWarning = true;
    toast('Storage is unavailable. Keep this tab open to keep your place.');
  }
}
function lesson() {
  return describe(state.active?.step ?? state.pending ?? startStep(state.level, review));
}
function render(focus) {
  const l = lesson();
  app.innerHTML = state.pending !== null ? feedback(state) : session ? player(state, l) : home(state, l);
  document.title = l.title + ' · Meditating with John Vervaeke';
  if ($('#minutes')) updateTime();
  const heading = app.querySelector('h1');
  heading.tabIndex = -1;
  if (focus) heading.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function updateTime() {
  const index = durations.indexOf(state.prefs.minutes);
  const input = $('#minutes'),
    value = durations[index];
  input.value = index;
  input.setAttribute('aria-valuetext', value + (value === 1 ? ' minute' : ' minutes'));
  input.style.setProperty('--percent', (100 * index) / (durations.length - 1) + '%');
  $('#amount').textContent = value;
  $('#unit').textContent = value === 1 ? 'Minute' : 'Minutes';
  $('[data-act="less"]').disabled = index === 0;
  $('[data-act="more"]').disabled = index === durations.length - 1;
  document
    .querySelectorAll('.ticks button')
    .forEach((el, j) => el.setAttribute('aria-pressed', j === index));
}
function setTime(index) {
  if (!$('#minutes') || !Number.isInteger(index)) return;
  state.prefs.minutes = durations[clamp(index, 0, durations.length - 1)];
  updateTime();
  persist();
}
const elapsed = () =>
  session.start === null
    ? session.offset
    : session.offset + Math.max(0, (performance.now() - session.start) / 1000);
function checkpoint() {
  if (!session) return;
  state.active.elapsed = Math.min(session.plan.total - 0.01, elapsed());
  session.lastSaved = performance.now();
  persist();
}
async function wake() {
  if (lock || !session || session.start === null || document.hidden) return;
  try {
    const handle = await navigator.wakeLock?.request('screen');
    if (!handle) return;
    if (lock || !session || session.start === null) {
      handle.release();
      return;
    }
    lock = handle;
    handle.addEventListener('release', () => {
      if (handle === lock) lock = null;
    });
  } catch {}
}
function release() {
  lock?.release().catch(() => {});
  lock = null;
}
function tick(force = false) {
  if (!session) return;
  const t = elapsed(),
    plan = session.plan,
    playing = session.start !== null;
  if (t >= plan.total) {
    finish();
    return;
  }
  if (playing) {
    if (performance.now() - session.lastSaved > 2500) checkpoint();
    if (
      audio.bus &&
      audio.ctx.state === 'running' &&
      Math.abs(audio.ctx.currentTime - audio.base - t) > 2
    ) {
      audio.start(plan, state.prefs, t, true);
    }
    audio.schedule(plan, state.prefs, t);
  }
  const seconds = Math.floor(t);
  if (!force && session.lastSecond === seconds) return;
  session.lastSecond = seconds;
  const cue = cueAt(plan, t),
    p = state.prefs;
  $('#elapsed').textContent = fmt(plan.total - seconds);
  if (force) {
    const btn = $('[data-act="pause"]'),
      hide = $('[data-act="clock"]');
    btn.innerHTML = icon(playing ? 'pause' : 'play', 24);
    btn.title = playing ? 'Pause' : 'Resume';
    btn.setAttribute('aria-label', btn.title);
    hide.title = p.clock ? 'Hide timer' : 'Show timer';
    hide.setAttribute('aria-label', hide.title);
    hide.innerHTML = icon(p.clock ? 'eye' : 'eye-off', 21);
    $('#remaining').textContent = playing ? 'Remaining' : 'Paused';
    $('#remaining').hidden = $('#elapsed').hidden = !p.clock;
    $('#no-time').hidden = p.clock;
    $('.playing').classList.toggle('paused', !playing);
    $('[data-act="replay"]').hidden = p.guide !== 'voice';
  }
  $('#fill').style.transform = 'scaleX(' + t / plan.total + ')';
  if (cue !== session.cue) {
    session.cue = cue;
    $('#cue').textContent = plan.track[cue].text;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('#cue').animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 480 });
  }
}
function resume() {
  if (!session || session.start !== null) return;
  session.start = performance.now();
  audio.start(session.plan, state.prefs, session.offset, true);
  wake();
  tick(true);
}
function pause() {
  if (!session || session.start === null) return;
  session.offset = elapsed();
  session.start = null;
  release();
  audio.clear();
  checkpoint();
  tick(true);
}
function start() {
  if (session || state.pending !== null) return;
  token = false;
  const active = state.active ?? { step: lesson().step, elapsed: 0, minutes: state.prefs.minutes };
  state.active = active;
  persist();
  session = {
    start: null,
    offset: active.elapsed,
    plan: makePlan(active.step, active.minutes),
    lastSaved: performance.now(),
  };
  render(true);
  if (location.hash !== '#session') history.pushState(null, '', '#session');
  resume();
  job = setInterval(() => tick(), 200);
}
function exit() {
  clearInterval(job);
  release();
  session = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (location.hash === '#session') history.replaceState(null, '', location.pathname + location.search);
}
function finish() {
  audio.complete(state.prefs);
  complete(state);
  exit();
  persist();
  render(true);
}
function leave(discard) {
  close(false);
  pause();
  audio.clear();
  exit();
  if (discard) {
    state.active = null;
    persist();
  }
  render(true);
}
function advance(answer) {
  const prior = state.pending;
  if (prior === null) return;
  respond(state, answer);
  review = null;
  persist();
  render(true);
}
function show(kind, html, focus) {
  if (!dialog.open && session) {
    autoResume = session.start !== null;
    pause();
    if (!session) return;
  }
  mode = kind;
  dialog.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  (dialog.querySelector('[data-act="' + focus + '"]') || dialog.querySelector('button'))?.focus({
    preventScroll: true,
  });
}
function close(continuePlaying = true) {
  if (!dialog.open) return;
  dialog.close();
  dialog.replaceChildren();
  mode = '';
  audio.clear();
  if (session) {
    tick(true);
    if (autoResume && continuePlaying) resume();
  } else if ($('.guide')) {
    const guideButton = $('.guide');
    const focused = document.activeElement === guideButton;
    guideButton.outerHTML = guide(state.prefs, lesson().light);
    if (focused) $('.guide').focus({ preventScroll: true });
  }
  autoResume = false;
}
function showOptions(kind, focus) {
  show(kind, options(state.prefs, kind === 'audio'), focus);
}
function ask(kind, title, copy, buttons) {
  show(
    kind,
    sheet(
      title,
      '<p>' +
        copy +
        '</p><div class="confirm">' +
        buttons
          .map(
            ([id, txt], j) =>
              '<button class="' +
              (j === 0 ? 'primary' : id === 'discard-now' || id === 'erase' ? 'minor delete' : 'flat') +
              '" data-act="' +
              id +
              '">' +
              txt +
              '</button>',
          )
          .join('') +
        '</div>',
    ),
    buttons[0][0],
  );
}
function act(action, el) {
  const [a, arg] = action.split(':');
  const p = state.prefs;
  switch (a) {
    case 'less':
    case 'more':
      setTime(durations.indexOf(p.minutes) + (a === 'more' ? 1 : -1));
      break;
    case 'time':
      setTime(Number(arg));
      break;
    case 'start':
      start();
      break;
    case 'progress':
    case 'history':
      show(a, progress(state, lesson(), a === 'history' ? 'history' : 'path'));
      break;
    case 'current':
    case 'review':
      if (state.active) {
        ask(
          'busy',
          'Session paused',
          'Finish or discard your paused session before choosing a different lesson.',
          [['close', 'Got it']],
        );
        break;
      }
      review = a === 'current' ? null : Number(arg);
      close();
      render(true);
      break;
    case 'about':
      show('about', about(lesson()));
      break;
    case 'settings':
    case 'audio':
      showOptions(a);
      break;
    case 'preview':
      audio.preview(p, 'voice');
      break;
    case 'mode':
    case 'voice':
      audio.clear();
      if (a === 'mode') p.guide = arg;
      else p.voice = arg;
      persist();
      showOptions(mode, action);
      if (a === 'voice') audio.preview(p, 'voice');
      break;
    case 'toggle':
      p[arg] = !p[arg];
      persist();
      el.setAttribute('aria-checked', String(p[arg]));
      if (arg === 'bells' && p.bells) audio.preview(p, 'bell');
      break;
    case 'pause':
      if (session.start === null) resume();
      else pause();
      break;
    case 'replay':
      if (session) {
        // Replay pauses the clock. Rewind only the audio, never the recorded time.
        const cue = session.plan.track[session.cue];
        pause();
        if (!session) return;
        audio.preview(p, 'voice', cue.key);
        toast('Replaying the cue. Press play to continue.');
      }
      break;
    case 'clock':
      p.clock = !p.clock;
      persist();
      tick(true);
      break;
    case 'fullscreen':
      (document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      ).catch(() => toast('Full screen is unavailable.'));
      break;
    case 'end':
      ask('end', 'End this session?', 'You can pick up from here later. Your lesson stays the same.', [
        ['close', 'Keep practising'],
        ['save', 'Save for later'],
        ['discard-now', 'Discard session'],
      ]);
      break;
    case 'discard':
      ask('discard', 'Discard this session?', 'Your previous progress will stay the same.', [
        ['close', 'Keep session'],
        ['discard-now', 'Discard session'],
      ]);
      break;
    case 'discard-now':
      leave(true);
      break;
    case 'save':
      leave(false);
      break;
    case 'ready':
    case 'again':
    case 'support':
      advance(a);
      break;
    case 'clear':
      ask(
        'clear',
        'Clear history?',
        'This removes past sessions from this browser. You’ll keep your current lesson.',
        [
          ['close', 'Cancel'],
          ['erase', 'Clear history'],
        ],
      );
      break;
    case 'erase':
      clearHistory(state);
      persist();
      show('history', progress(state, lesson(), 'history'));
      break;
    case 'close':
      close();
      break;
  }
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  close();
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) close();
});
document.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-act]');
  if (button && !button.disabled) act(button.dataset.act, button);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'minutes') setTime(Number(e.target.value));
  if (e.target.id === 'volume') {
    state.prefs.volume = Number(e.target.value);
    $('label.volume output').textContent = e.target.value + '%';
    audio.setLevels(state.prefs);
    persist();
  }
});
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
  if (session) {
    if (e.key === 'Escape' && !document.fullscreenElement) {
      e.preventDefault();
      act('end');
    }
    if (e.key === ' ' && (!e.target.closest('button') || e.target.closest('[data-act="pause"]'))) {
      e.preventDefault();
      act('pause');
    }
  } else if ($('#minutes')) {
    if (e.key === 'Enter' && !e.target.closest('button')) {
      e.preventDefault();
      start();
    }
    if (['ArrowLeft', 'ArrowRight', '+', '-'].includes(e.key) && e.target.id !== 'minutes') {
      e.preventDefault();
      act(e.key === 'ArrowLeft' || e.key === '-' ? 'less' : 'more');
    }
  }
});
document.addEventListener('fullscreenchange', () => {
  const btn = $('[data-act="fullscreen"]');
  if (btn) {
    btn.innerHTML = icon(document.fullscreenElement ? 'minimize' : 'maximize', 20);
    btn.title = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
    btn.setAttribute('aria-label', btn.title);
  }
});
document.addEventListener('visibilitychange', () => {
  if (session) {
    if (document.hidden) checkpoint();
    else {
      tick(true);
      wake();
    }
  }
});
window.addEventListener('pagehide', () => {
  if (session) pause();
  audio.clear();
});
window.addEventListener('popstate', () => {
  if (session) leave(false);
  else close();
});
window.addEventListener('storage', (e) => {
  if (e.key !== key || !e.newValue) return;
  // When a second tab takes over, keep its newer checkpoint.
  if (session) {
    audio.clear();
    exit();
  }
  if (dialog.open) close(false);
  state = readState();
  review = null;
  render();
});
render();
if (
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || location.hostname === 'localhost')
) {
  navigator.serviceWorker
    .register('./sw.js')
    .catch(() => toast('Keep this tab online to hear the guide.'));
}
