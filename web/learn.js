import {
  planFor,
  instructionAt,
  cueAt,
  fmt,
  steps,
  sessions,
  setup,
  restAt,
  restOnResume,
} from './protocol.js';
import { currentLesson, readState, save, complete, key, clearHistory, restore } from './course-state.js';
import { routineSettings, additions, durations, cycle } from './routine.js';
import {
  routinePanel,
  home,
  player,
  feedback,
  when,
  sheet,
  options,
  progress,
  notes,
  about,
} from './screens.js';
import { icon } from './icons.js';
import { SessionSound } from './sound.js';
import { MediaSound } from './media.js';

const $ = (s) => document.querySelector(s);
const app = $('#app'),
  dialog = $('dialog'),
  notice = $('#notice');
// The shareable preview never writes to the course, even in a second tab.
const preview = location.pathname.endsWith('/daily.html');
let state = preview ? { ...restore({ level: steps, prefs: readState().prefs }), preview } : readState(),
  receipt = null,
  review = null,
  draft = null,
  mode = '',
  token,
  autoResume = false,
  session = null,
  inspection = null,
  lock,
  job,
  noticeTimer,
  storageWarning = false;
const Sound = window.AudioContext || window.webkitAudioContext ? SessionSound : MediaSound;
const audio = new Sound((reason) => {
  if (session?.start != null && session.plan.spoken) {
    // Losing an instruction with eyes closed can leave a learner waiting in silence.
    // Use the screen for this run and keep the saved voice preference for the next one.
    const alert = reason === 'missing' && audio.ctx?.state === 'running';
    audio.clear();
    session.audioFailed = true;
    session.plan = planFor(lesson(), playbackPrefs());
    if (alert) audio.preview(state.prefs, 'bell');
    tick(true);
  }
  if (!token) {
    toast('Audio is unavailable. The instructions are on screen.');
    token = true;
  }
});
function playbackPrefs() {
  return session?.audioFailed ? { ...state.prefs, guide: 'silent' } : state.prefs;
}
function toast(text) {
  notice.textContent = text;
  notice.classList.add('show');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.classList.remove('show'), 4200);
}
function persist() {
  if (preview) return;
  if (!save(state) && !storageWarning) {
    storageWarning = true;
    toast('Storage is unavailable. Keep this tab open to keep your place.');
  }
}
function lesson() {
  return currentLesson(state, review);
}
function render(focus) {
  const l = lesson();
  app.innerHTML = receipt ? feedback(state, receipt) : session ? player(state, l) : home(state, l);
  document.title =
    (receipt
      ? $('.feedback h1').textContent
      : (l.daily ? '' : 'Session ' + (l.step + 1) + ' · ') + l.title) +
    ' · Meditating with John Vervaeke';
  const heading = app.querySelector('h1');
  heading.tabIndex = -1;
  if (focus) heading.focus({ preventScroll: true });
  window.scrollTo(0, 0);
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
// Browsing has a separate cursor. The saved time always belongs to the sit.
function displayCue(plan, index, animate = false) {
  const { at } = plan.track[index];
  const instruction = instructionAt(plan, at);
  const resting =
    !inspection && plan.track[index].movement && (session.start === null || session.waitAt === index);
  const restart = $('[data-act="round"]');
  restart.hidden =
    !resting || (plan.track[index + 1]?.at ?? at) - at < 90 || !restOnResume(plan, elapsed(), index);
  $('#phase').textContent = resting ? 'Rest between movements' : instruction.title;
  $('#position').textContent = 'Instruction ' + (index + 1) + ' of ' + plan.track.length;
  $('[data-act="previous"]').disabled = index === 0;
  $('[data-act="next"]').disabled = index === plan.track.length - 1;
  const reading = !!plan.reading && at >= plan.reading.start;
  $('.playing').classList.toggle('reading', reading);
  $('#passage').hidden = !reading;
  if (reading) {
    const second = at >= plan.reading.change && !(at >= plan.reading.revisit && at < plan.reading.reply);
    $('#passage').textContent = plan.reading.pair[second ? 1 : 0];
  }
  $('#cue').textContent = resting ? restAt(plan, at) : instruction.text;
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('#cue').animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 480 });
}
function playerControls(plan) {
  const browsing = !!inspection,
    playing = session?.start != null,
    clock = state.prefs.clock;
  const btn = $('[data-act="pause"]'),
    hide = $('[data-act="clock"]');
  $('.playing').classList.toggle('paused', !playing);
  $('.playing').classList.toggle('inspecting', browsing);
  $('#review-label').hidden = !browsing;
  $('#lesson-label').hidden = browsing;
  btn.hidden = hide.hidden = browsing;
  btn.innerHTML = icon(playing ? 'pause' : 'play', 24);
  btn.title = playing ? 'Pause' : 'Resume';
  btn.setAttribute('aria-label', btn.title);
  hide.title = clock ? 'Hide timer' : 'Show timer';
  hide.setAttribute('aria-label', hide.title);
  hide.setAttribute('aria-pressed', String(clock));
  $('#elapsed').hidden = browsing || !clock;
  $('#remaining').hidden = browsing || (playing && !clock);
  $('#remaining').textContent = playing ? 'Remaining' : 'Paused';
  $('#no-time').hidden = browsing || clock;
  $('.cue-unit').hidden = $('#cue-time').hidden = !browsing;
  const replay = $('[data-act="replay"]');
  replay.hidden = !plan.spoken;
  replay.title = browsing ? 'Hear instruction' : 'Repeat current instruction';
  replay.setAttribute('aria-label', replay.title);
  replay.innerHTML = browsing ? icon('audio-lines', 22) : icon('rotate-ccw', 21);
  $('#return').hidden = !browsing;
  if (browsing && session) {
    const remaining = fmt(Math.ceil(plan.total - session.offset));
    $('#return').innerHTML =
      icon('play', 17) + 'Resume' + (clock ? ' · ' + remaining + ' left' : ' session');
  }
  const orientation = $('#orientation');
  orientation.hidden = browsing || (playing && !session.audioFailed);
  if (!orientation.hidden) {
    orientation.textContent = session.audioFailed
      ? 'Audio unavailable. Keep your eyes open and follow the screen.'
      : setup(plan, session.offset);
  }
}
function inspect(index, shared = null) {
  const plan = inspection?.plan ?? session?.plan ?? planFor(shared ?? lesson(), state.prefs);
  if (index < 0 || index >= plan.track.length) return;
  if (!inspection) {
    if (session) {
      pause();
      if (!session) return;
    } else {
      app.innerHTML = player(state, shared ?? lesson(), true);
      if (shared)
        document.title = shared.title + ' · Instruction review · Meditating with John Vervaeke';
      window.scrollTo(0, 0);
      if (location.hash !== '#instructions') history.pushState(null, '', '#instructions');
    }
  }
  notice.classList.remove('show');
  audio.clear();
  inspection ??= { plan };
  inspection.index = index;
  playerControls(plan);
  displayCue(plan, index);
  $('#cue-time').textContent = fmt(plan.track[index].at);
  $('#fill').style.transform = 'scaleX(' + (index + 1) / plan.track.length + ')';
  if (index === 0) $('[data-act="next"]').focus({ preventScroll: true });
  if (index === plan.track.length - 1) $('[data-act="previous"]').focus({ preventScroll: true });
}
function stopInspect(play = false) {
  if (!inspection) return;
  if (inspection.refresh) {
    state = readState();
    review = null;
  }
  inspection = null;
  audio.clear();
  if (session) {
    if (play) {
      resume();
      if (session) toast(setup(session.plan, session.offset));
    } else tick(true);
    $('[data-act="pause"]')?.focus({ preventScroll: true });
  } else {
    if (location.hash === '#instructions')
      history.replaceState(null, '', location.pathname + location.search);
    render(false);
    $('[data-act="inspect"]').focus({ preventScroll: true });
  }
}
function tick(force = false) {
  if (!session || inspection) return;
  const t = elapsed(),
    plan = session.plan,
    playing = session.start !== null;
  if (t >= plan.total) {
    finish();
    return;
  }
  if (playing && performance.now() - session.lastSaved > 2500) checkpoint();
  if (playing && !session.audioFailed) {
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
  const cue = cueAt(plan, t);
  $('#elapsed').textContent = fmt(plan.total - seconds);
  if (force) playerControls(plan);
  $('#fill').style.transform = 'scaleX(' + t / plan.total + ')';
  if (force || cue !== session.cue) {
    session.cue = cue;
    if (playing) $('[data-act="replay"]').hidden = !plan.spoken || session.waitAt === cue;
    displayCue(plan, cue, !force);
  }
}
function resume() {
  if (!session || inspection || session.start !== null) return;
  notice.classList.remove('show');
  session.waitAt = restOnResume(session.plan, session.offset)
    ? cueAt(session.plan, session.offset)
    : null;
  session.start = performance.now();
  audio.start(session.plan, playbackPrefs(), session.offset, true);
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
  if (session || inspection || receipt) return;
  token = false;
  const active = state.active ?? { step: lesson().step, elapsed: 0, minutes: lesson().minutes };
  state.active = active;
  persist();
  session = {
    start: null,
    offset: active.elapsed,
    plan: planFor(lesson(), state.prefs),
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
  inspection = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (location.hash === '#session') history.replaceState(null, '', location.pathname + location.search);
}
function finish() {
  audio.complete(playbackPrefs());
  receipt = complete(state);
  review = null;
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
    if (state.active?.step === state.level) state.routine.short = false;
    state.active = null;
    state.previous = null;
    persist();
  }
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
  const changedOptions = mode === 'settings';
  dialog.close();
  dialog.replaceChildren();
  mode = '';
  draft = null;
  audio.clear();
  if (session) {
    const hadVoice = session.plan.spoken;
    if (changedOptions) session.audioFailed = false;
    session.plan = planFor(lesson(), playbackPrefs());
    if (inspection) {
      inspection.plan = session.plan;
      inspect(inspection.index);
    } else if (autoResume && continuePlaying) {
      resume();
      if (session && hadVoice !== session.plan.spoken) toast(setup(session.plan, session.offset));
    } else tick(true);
  } else if ($('.home') && continuePlaying) {
    const focused = document.activeElement?.dataset.act;
    render(false);
    if (focused) $('[data-act="' + focused + '"]')?.focus({ preventScroll: true });
  }
  autoResume = false;
}
function showOptions(focus) {
  show('settings', options(state.prefs, !state.active && lesson().daily), focus);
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
function refreshRoutine(action) {
  const open = [...dialog.querySelectorAll('details[open]')].map((d) => d.id);
  const scroll = dialog.scrollTop;
  show('routine', routinePanel(draft), action);
  for (const id of open) document.getElementById(id).open = true;
  dialog.scrollTop = scroll;
  dialog.querySelector('[data-act="' + action + '"]')?.focus({ preventScroll: true });
}
function applyRoutine(next) {
  state.routine = routineSettings(next);
  persist();
  close(false);
  render(true);
}
function act(action, el) {
  const [a, arg] = action.split(':');
  const p = state.prefs;
  switch (a) {
    case 'browse':
      if (!preview || state.active || receipt) return;
      state.routine.count =
        (state.routine.count + (arg === 'next' ? 1 : -1) + cycle.length) % cycle.length;
      state.routine.short = false;
      render(false);
      document.querySelector('[data-act="' + action + '"]').focus({ preventScroll: true });
      break;
    case 'inspect':
      inspect(0);
      break;
    case 'previous':
    case 'next':
      inspect((inspection?.index ?? session.cue) + (a === 'next' ? 1 : -1));
      break;
    case 'back':
      stopInspect(true);
      break;
    case 'start':
      start();
      break;
    case 'routine':
      if (state.active || receipt || !lesson().daily) return;
      draft = routineSettings(state.routine);
      show('routine', routinePanel(draft), 'duration:' + draft.minutes);
      break;
    case 'duration':
      if (!draft || !durations.includes(Number(arg))) return;
      draft.minutes = Number(arg);
      refreshRoutine(action);
      break;
    case 'add':
      if (!draft || !additions.some((a) => a.id === arg)) return;
      draft.additions = draft.additions.includes(arg)
        ? draft.additions.filter((id) => id !== arg)
        : [...draft.additions, arg];
      refreshRoutine(action);
      break;
    case 'apply':
      if (draft) applyRoutine({ ...draft, short: false });
      break;
    case 'short':
      if (draft) applyRoutine({ ...state.routine, short: !state.routine.short });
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
          'Finish or discard your paused session before choosing another session.',
          [['close', 'Got it']],
        );
        break;
      }
      review = a === 'current' ? null : Number(arg);
      close();
      render(true);
      break;
    case 'notes':
      show('notes', notes(lesson(), !!state.active, playbackPrefs()));
      break;
    case 'about':
      show('about', about(lesson()));
      break;
    case 'settings':
      if (inspection) audio.clear();
      showOptions();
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
      showOptions(action);
      if (a === 'voice') audio.preview(p, 'voice');
      break;
    case 'toggle':
      if (draft && ['overlap', 'sparse'].includes(arg)) {
        draft[arg] = !draft[arg];
        el.setAttribute('aria-checked', String(draft[arg]));
        break;
      }
      p[arg] = !p[arg];
      persist();
      el.setAttribute('aria-checked', String(p[arg]));
      if (arg === 'bells' && p.bells) audio.preview(p, 'bell');
      break;
    case 'round': {
      if (!session || inspection) return;
      const { plan } = session,
        t = elapsed();
      const i = cueAt(plan, t),
        start = plan.track[i].at;
      if (!restOnResume(plan, t, i) || (plan.track[i + 1]?.at ?? start) - start < 90) return;
      pause();
      session.offset = start;
      checkpoint();
      resume();
      $('[data-act="pause"]').focus({ preventScroll: true });
      break;
    }
    case 'pause':
      if (session.start === null) resume();
      else pause();
      break;
    case 'replay':
      if (inspection) {
        audio.preview(p, 'voice', inspection.plan.track[inspection.index].key);
      } else if (session) {
        // Replay pauses the clock. Rewind only the audio, never the recorded time.
        const cue = session.plan.track[session.cue];
        if (cue.movement) {
          // Pausing shows where to rest. Show the full movement in review
          // while the matching recording plays.
          inspect(session.cue);
          if (inspection) audio.preview(p, 'voice', cue.key);
          break;
        }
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
      if (preview) {
        ask('end', 'End the preview?', 'This preview leaves your course and history untouched.', [
          ['close', 'Keep practising'],
          ['discard-now', 'End preview session'],
        ]);
        break;
      }
      ask('end', 'End this session?', 'Save your place to come back later.', [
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
      receipt = null;
      render(true);
      break;
    case 'clear':
      ask(
        'clear',
        'Clear history?',
        'This removes past sessions from this browser. You’ll keep your place in the course.',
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
  if (e.target.id === 'volume') {
    state.prefs.volume = Number(e.target.value);
    $('label.volume output').textContent = e.target.value + '%';
    audio.setLevels(state.prefs);
    persist();
  }
});
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
  if (session || inspection) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      act(e.key === 'ArrowLeft' ? 'previous' : 'next');
      return;
    }
    if (inspection) {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        e.preventDefault();
        stopInspect();
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        inspect(e.key === 'Home' ? 0 : inspection.plan.track.length - 1);
      }
      return;
    }
    if (e.key === 'Escape' && !document.fullscreenElement) {
      e.preventDefault();
      act('end');
    }
    if (e.key === ' ' && (!e.target.closest('button') || e.target.closest('[data-act="pause"]'))) {
      e.preventDefault();
      act('pause');
    }
  } else if ($('.home')) {
    if (e.key === 'Enter' && !e.target.closest('button')) {
      e.preventDefault();
      start();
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
// Switching back to yesterday's tab should show the same next session as
// opening a fresh tab. Never interrupt a timer, preview or dialog.
function refreshDay() {
  if (document.hidden || session || inspection || dialog.open || preview) return;
  const last = state.log[0];
  if (!last) return;
  if (receipt && new Date(last.date).toDateString() !== new Date().toDateString()) {
    receipt = null;
    render(false);
  }
  const date = $('.previous-stop time');
  if (date) date.textContent = when(last.date);
}
window.addEventListener('pageshow', refreshDay);
window.addEventListener('focus', refreshDay);
document.addEventListener('visibilitychange', () => {
  refreshDay();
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
  else if (inspection) {
    close(false);
    stopInspect();
  } else if (location.hash === '#instructions' && !dialog.open) inspect(0);
  else close();
});
window.addEventListener('storage', (e) => {
  if (preview || e.key !== key || !e.newValue) return;
  // An untimed review is read-only. Keep it open across another tab's regular
  // checkpoints and pick up that tab's current place when review closes.
  if (inspection && !session) {
    inspection.refresh = true;
    return;
  }
  // When a second tab takes over, keep its newer checkpoint.
  if (inspection) stopInspect();
  if (session) {
    audio.clear();
    exit();
  }
  if (dialog.open) close(false);
  state = readState();
  receipt = null;
  review = null;
  render();
});
// Older offline releases can still serve a cached course page. The direct
// review link enters the same untimed view without starting a second session.
if (location.pathname.endsWith('/review.html'))
  history.replaceState(null, '', './course.html#instructions');
render();
// A link to a demonstration can look ahead without selecting a lesson,
// starting a timer or replacing an unfinished practice.
const query = new URLSearchParams(location.search);
const shared =
  location.pathname.endsWith('/start.html') &&
  query.has('review') &&
  sessions.find((l) => !l.light && l.key === query.get('review'));
if (shared) {
  history.replaceState(null, '', './start.html#instructions');
  const index = planFor(shared, state.prefs).track.findIndex((c) => c.key === query.get('cue'));
  inspect(Math.max(0, index), shared);
} else if (location.hash === '#instructions') inspect(0);
else if (location.hash === '#session')
  history.replaceState(null, '', location.pathname + location.search);
if (
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || location.hostname === 'localhost')
) {
  // The page can start immediately. Download the offline voices in the background.
  const warm = () => navigator.serviceWorker.controller?.postMessage('cache-audio');
  navigator.serviceWorker.addEventListener('controllerchange', warm);
  window.addEventListener('online', warm);
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then(() => navigator.serviceWorker.ready)
    .then(warm)
    .catch(() => toast('Offline playback is unavailable. Please stay online.'));
}
