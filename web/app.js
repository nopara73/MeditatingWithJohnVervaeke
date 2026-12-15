import { makePlan, normalize, practices, cycle, timeAt, clock, duration } from './protocol.js';
import { icon } from './icons.js';
import { art } from './art.js';
import { home, library, historyPage, session, completion, settings, menu, panel } from './views.js';
import { SessionSound } from './sound.js';
import { MediaSound } from './media.js';

const $ = (s) => document.querySelector(s);
const app = $('#app'),
  dialog = $('#panel'),
  notice = $('#notice');
const prefix = 'mw-jv:v1:';
let persist = true,
  noticeId,
  lock;
function toast(text) {
  notice.textContent = text;
  notice.classList.add('show');
  clearTimeout(noticeId);
  noticeId = setTimeout(() => notice.classList.remove('show'), 4100);
}
function store(key, data) {
  try {
    if (data === null) localStorage.removeItem(prefix + key);
    else localStorage.setItem(prefix + key, JSON.stringify(data));
  } catch {
    if (persist) toast('Storage is unavailable. Progress will only last for this visit.');
    persist = false;
  }
}
function load(key) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key));
  } catch {
    return null;
  }
}
function getSaved() {
  const s = load('sit');
  if (!s || typeof s.id !== 'string' || !Number.isFinite(s.elapsed) || s.elapsed < 0) return null;
  const prefs = normalize(s.prefs);
  if (s.elapsed >= makePlan(prefs).total) return null;
  return { prefs, id: s.id, elapsed: s.elapsed, spent: Number.isFinite(s.spent) ? s.spent : s.elapsed };
}
function getHistory() {
  const items = load('history');
  return Array.isArray(items)
    ? items
        .filter((h) => h && Number.isFinite(h.when) && Number.isFinite(h.seconds) && h.seconds > 0)
        .map((h) => ({ ...h, prefs: normalize(h.prefs) }))
    : [];
}
let prefs = normalize(load('settings')),
  items = getHistory(),
  saved = getSaved();
let current = null,
  filter = 0,
  finished = null,
  reading = -1,
  pass = 0;
let draft = [],
  panelName = '',
  audioInterrupted = false,
  playingBeforePanel = false;
let page = 'practice',
  ticker,
  startedAt = 0,
  base = 0,
  paused = true,
  painted = {},
  lastSave = 0;

const Sound = window.AudioContext || window.webkitAudioContext ? SessionSound : MediaSound;
const sound = new Sound((code) => {
  if (audioInterrupted) return;
  audioInterrupted = true;
  toast(
    code === 'missing'
      ? 'Audio unavailable. Follow the prompts on screen.'
      : 'Audio is blocked. Enable sound in your browser.',
  );
});

function setPrefs(edit) {
  prefs = normalize({ ...prefs, ...edit });
  store('settings', prefs);
}
function render(focusAction) {
  if (current) return;
  if (finished) app.innerHTML = completion(finished, reading, pass);
  else
    app.innerHTML =
      page === 'library'
        ? library(filter)
        : page === 'history'
          ? historyPage(items)
          : home(prefs, saved);
  const name = finished ? 'Session complete' : page[0].toUpperCase() + page.slice(1);
  document.title = name + ' · Meditating with John Vervaeke';
  if (focusAction)
    app.querySelector('[data-act="' + CSS.escape(focusAction) + '"]')?.focus({ preventScroll: true });
}
function navigate(dest) {
  const hash = '#' + dest;
  if (location.hash !== hash) history.pushState(null, '', hash);
  page = dest;
  filter = 0;
  render();
  window.scrollTo(0, 0);
}
function route() {
  if (dialog.open) closePanel(false);
  if (current) exitPlayer(true);
  finished = null;
  page = ['#library', '#history'].includes(location.hash) ? location.hash.slice(1) : 'practice';
  render();
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', route);
function getElapsed() {
  return paused ? base : base + (Date.now() - startedAt) / 1000;
}
function checkpoint() {
  if (!current) return;
  saved = {
    prefs: current.prefs,
    id: current.id,
    elapsed: Math.min(current.plan.total - 0.01, Math.max(0, getElapsed())),
    spent: timeSpent(),
  };
  store('sit', saved);
  lastSave = Date.now();
}
async function stayAwake() {
  if (lock || paused || !current || document.hidden) return;
  try {
    const handle = await navigator.wakeLock?.request('screen');
    if (!handle) return;
    if (paused || !current) {
      handle.release();
      return;
    }
    lock = handle;
    lock.addEventListener('release', () => {
      if (lock === handle) lock = null;
    });
  } catch {
    /* The session clock also runs without screen wake support. */
  }
}
function release() {
  lock?.release().catch(() => {});
  lock = null;
}
function start(s = null) {
  const opts = s?.prefs ?? prefs;
  current = {
    prefs: opts,
    plan: makePlan(opts),
    id: s?.id ?? crypto.randomUUID(),
    spent: s?.spent ?? 0,
  };
  if (location.hash !== '#session') history.pushState(null, '', '#session');
  base = s?.elapsed ?? 0;
  app.innerHTML = session(opts, current.plan);
  window.scrollTo(0, 0);
  document.title = practices[opts.practice].title + ' · Meditating with John Vervaeke';
  painted = {};
  audioInterrupted = false;
  resume(true);
  checkpoint();
  ticker = setInterval(tick, 200);
}
function resume(replay = true) {
  if (!current) return;
  paused = false;
  startedAt = Date.now();
  sound.start(current.plan, current.prefs, base, replay);
  stayAwake();
  tick(true);
}
function timeSpent() {
  return current.spent + (paused ? 0 : Math.max(0, Math.min(getElapsed(), current.plan.total) - base));
}
function pause() {
  if (!current || paused) return;
  current.spent = timeSpent();
  base = Math.max(0, getElapsed());
  paused = true;
  sound.clear();
  release();
  checkpoint();
  tick(true);
}
function jump(n) {
  const phase = current?.plan.phases[n];
  if (!phase) return;
  current.spent = timeSpent();
  base = phase.start;
  if (!paused) resume();
  else tick(true);
  checkpoint();
}
function tick(force = false) {
  if (!current) return;
  const { plan, prefs: opts } = current;
  const t = Math.max(0, getElapsed());
  if (t >= plan.total) {
    complete();
    return;
  }
  if (!paused) {
    if (Date.now() - lastSave > 3500) checkpoint();
    if (
      sound.bus &&
      Math.abs(sound.ctx.currentTime - sound.base - t) > 2 &&
      sound.ctx.state === 'running'
    ) {
      sound.start(plan, opts, t, true);
    }
    sound.schedule(plan, opts, t);
  }
  const seconds = Math.floor(t);
  if (seconds === painted.seconds && !force) return;
  const { phase, cue, step, prompt } = timeAt(plan, t);
  const remain = Math.ceil(plan.total - t);
  $('#clock-value').textContent = clock(remain);
  $('#progress').style.strokeDashoffset = 1 - t / plan.total;
  $('#current-time').textContent = opts.clock
    ? clock(Math.ceil(step.start + step.seconds - t)) + ' in this stage'
    : step.name;
  if (force || painted.phase !== phase) {
    $('#phase-name').textContent = step.name;
    $('.clock-art').innerHTML = art(step.art, 95);
    $('#phase-num').innerHTML = paused
      ? 'Paused'
      : plan.phases.length === 1
        ? 'Self-led practice'
        : 'Stage ' + (phase + 1) + ' of ' + plan.phases.length;
    const next = plan.phases[phase + 1];
    $('#next-step').textContent = next ? 'Next · ' + next.name : 'Final stage';
    $('[data-act="previous"]').disabled = phase === 0;
    $('[data-act="next"]').disabled = !next;
    const change = $('[data-act="pause"]');
    change.title = paused ? 'Resume' : 'Pause';
    change.setAttribute('aria-label', change.title);
    change.innerHTML = icon(paused ? 'play' : 'pause', 26);
    $('.player').classList.toggle('paused', paused);
  }
  if (force || painted.cue !== cue) {
    $('#prompt').textContent = prompt?.text ?? '';
    if (!force && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('#prompt').animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 700 });
  }
  document.querySelectorAll('.progress-track span').forEach((el, j) => {
    const s = plan.phases[j];
    el.style.width = Math.max(0, Math.min(100, ((t - s.start) / s.seconds) * 100)) + '%';
  });
  painted = { seconds, phase, cue };
}

function exitPlayer(save, completed = false) {
  if (!current) return;
  if (save) checkpoint();
  else {
    saved = null;
    store('sit', null);
  }
  if (!completed) sound.clear();
  release();
  clearInterval(ticker);
  current = null;
  paused = true;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

function complete() {
  const { prefs: options, id, plan } = current;
  finished = { when: Date.now(), seconds: Math.max(1, Math.round(timeSpent())), prefs: options, id };
  reading = -1;
  pass = 0;
  if (persist) items = getHistory();
  if (!items.some((h) => h.id === id)) {
    items.unshift(finished);
    store('history', items);
    if (options.auto && options.practice !== 'timer') {
      const index = load('cycle');
      const picked =
        Number.isInteger(index) && cycle[index] === options.practice
          ? index
          : cycle.indexOf(options.practice);
      const next = (picked + 1) % cycle.length;
      store('cycle', next);
      setPrefs({ practice: cycle[next] });
    }
  }
  sound.complete(options);
  exitPlayer(false, true);
  history.replaceState(null, '', '#complete');
  render();
}
document.addEventListener('visibilitychange', () => {
  if (current) {
    if (document.hidden) checkpoint();
    else {
      stayAwake();
      tick(true);
    }
  }
});
window.addEventListener('pagehide', () => {
  if (current) pause();
});
window.addEventListener('storage', (event) => {
  if (current || finished || dialog.open || !event.key?.startsWith(prefix)) return;
  saved = getSaved();
  items = getHistory();
  prefs = normalize(load('settings'));
  render();
});

// Session options and dialogs
function show(html, kind, focus) {
  const open = dialog.open;
  if (!open && current) {
    playingBeforePanel = !paused;
    pause();
  }
  panelName = kind;
  dialog.innerHTML = html;
  if (!open) dialog.showModal();
  const target = focus ? dialog.querySelector('[data-act="' + CSS.escape(focus) + '"]') : null;
  (
    target ||
    dialog.querySelector('button[aria-pressed=true],input[name=minutes]') ||
    dialog.querySelector('button')
  )?.focus({ preventScroll: true });
}
function closePanel(keepGoing = true) {
  if (!dialog.open) return;
  sound.clear();
  dialog.close();
  panelName = '';
  if (current && keepGoing && playingBeforePanel) resume();
  playingBeforePanel = false;
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  closePanel();
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) closePanel();
});
dialog.addEventListener('input', (e) => {
  const key = e.target.dataset.level;
  if (!key) return;
  const value = Number(e.target.value);
  e.target.closest('label').querySelector('output').textContent = value + '%';
  setPrefs({ [key]: value });
  if (current) current.prefs = { ...current.prefs, [key]: value };
  sound.setLevels(current?.prefs ?? prefs);
});
dialog.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'custom-time')
    update({ minutes: Number(e.target.elements.minutes.value) }, 'duration');
});
function update(edit, focus) {
  setPrefs(edit);
  if (current) {
    current.prefs = normalize({ ...current.prefs, ...edit });
    checkpoint();
  }
  closePanel();
  render(focus);
}
function confirmAction(title, description, action, label) {
  show(
    panel(
      title,
      `<p>${description}</p><div class="options-stack"><button class="primary" data-act="${action}">${label}</button><button class="secondary" data-act="close">Cancel</button></div>`,
    ),
    'confirm',
  );
}
async function act(action, el) {
  const [a, arg] = action.split(':');
  const opts = current?.prefs ?? prefs;
  switch (a) {
    case 'start':
      if (saved)
        confirmAction(
          'Start a new session?',
          'Your paused session will be replaced. You can also cancel and resume it.',
          'replace',
          'Start new session',
        );
      else start();
      break;
    case 'replace':
      closePanel();
      start();
      break;
    case 'continue':
      if (saved) start(saved);
      break;
    case 'discard':
      confirmAction(
        'Discard this sit?',
        'The paused session will be removed from this browser.',
        'drop',
        'Discard session',
      );
      break;
    case 'drop':
      saved = null;
      store('sit', null);
      closePanel();
      render();
      break;
    case 'minutes':
      update({ minutes: Number(arg) }, action);
      break;
    case 'choose':
    case 'guidance':
    case 'sounds':
    case 'info':
    case 'duration':
    case 'about':
      show(menu(a, opts, arg), a);
      break;
    case 'plus':
    case 'minus': {
      const input = dialog.querySelector('input');
      if (a === 'plus') input.stepUp();
      else input.stepDown();
      break;
    }
    case 'practice':
      update({ practice: arg }, 'choose');
      if (page !== 'practice') navigate('practice');
      break;
    case 'guide':
      update({ guide: arg }, 'guidance');
      break;
    case 'ambience':
      update({ ambience: arg }, 'sounds');
      if (!current && arg !== 'off') {
        sound.preview(prefs, 'ambience');
        toast('Sound preview · 6 seconds');
      }
      break;
    case 'audio':
    case 'settings':
      show(settings(opts, !!current), 'settings');
      break;
    case 'voice':
      setPrefs({ voice: arg });
      if (current) current.prefs = { ...opts, voice: arg };
      show(settings(current?.prefs ?? prefs, !!current), 'settings', action);
      sound.preview(current?.prefs ?? prefs, 'voice');
      break;
    case 'preview':
      sound.preview(opts, 'voice');
      break;
    case 'customize':
      draft = [...prefs.extras];
      show(menu(a, prefs, null, draft), a);
      break;
    case 'toggle': {
      if (panelName === 'customize') {
        draft = draft.includes(arg) ? draft.filter((x) => x !== arg) : [...draft, arg];
        show(menu('customize', prefs, null, draft), 'customize', action);
      } else {
        const edit = { [arg]: !opts[arg] };
        setPrefs(edit);
        if (current) current.prefs = normalize({ ...opts, ...edit });
        el.setAttribute('aria-checked', String(edit[arg]));
        if (arg === 'bells' && edit.bells) sound.preview(current?.prefs ?? prefs, 'bell');
      }
      break;
    }
    case 'apply':
      update({ extras: draft }, 'customize');
      break;
    case 'filter':
      filter = Number(arg);
      render(action);
      break;
    case 'repeat':
      setPrefs(items[Number(arg)].prefs);
      navigate('practice');
      break;
    case 'clear':
      confirmAction(
        'Clear your history?',
        'All completed sessions will be deleted from this browser. Your preferences will stay the same.',
        'wipe',
        'Clear history',
      );
      break;
    case 'wipe':
      items = [];
      store('history', []);
      closePanel();
      render();
      break;
    case 'clock': {
      const next = !opts.clock;
      setPrefs({ clock: next });
      current.prefs = { ...opts, clock: next };
      $('.dial').classList.toggle('hide-clock', !next);
      el.innerHTML = icon(next ? 'eye' : 'eye-off');
      el.title = next ? 'Hide timer' : 'Show timer';
      el.setAttribute('aria-label', el.title);
      tick(true);
      break;
    }
    case 'fullscreen':
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
        else await document.exitFullscreen();
      } catch {
        toast('Full screen is unavailable in this window.');
      }
      break;
    case 'pause':
      paused ? resume() : pause();
      break;
    case 'jump':
      jump(Number(arg));
      break;
    case 'next':
      jump(painted.phase + 1);
      break;
    case 'previous':
      jump(painted.phase - 1);
      break;
    case 'leave':
      show(
        panel(
          'End this session?',
          `<p>${practices[opts.practice].title} · ${clock(Math.ceil(current.plan.total - getElapsed()))} remaining</p>
    <div class="options-stack"><button class="primary" data-act="close">${icon('play', 15)}Keep practising</button>
    <button class="secondary" data-act="save">Save for later</button><button class="text-link danger" data-act="quit">Discard session</button></div>`,
        ),
        'leave',
      );
      break;
    case 'quit':
    case 'save':
      closePanel(false);
      exitPlayer(a === 'save');
      history.replaceState(null, '', '#practice');
      navigate('practice');
      break;
    case 'promise': {
      const before = el.getAttribute('aria-pressed');
      document
        .querySelectorAll('.promises button')
        .forEach((btn) => btn.setAttribute('aria-pressed', 'false'));
      el.setAttribute('aria-pressed', String(before !== 'true'));
      break;
    }
    case 'reading':
      reading = 0;
      pass = 0;
      render();
      break;
    case 'read-next':
      if (reading === 3) {
        if (pass) return act('done');
        pass = 1;
        reading = 0;
      } else reading++;
      render();
      break;
    case 'done':
      finished = null;
      history.replaceState(null, '', '#practice');
      navigate('practice');
      break;
    case 'close':
      closePanel();
      break;
  }
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-act]');
  if (button && !button.disabled) act(button.dataset.act, button);
  const link = e.target.closest('a');
  if (link?.classList.contains('skip')) {
    e.preventDefault();
    $('#main')?.focus();
  }
});
document.addEventListener('fullscreenchange', () => {
  const button = $('[data-act="fullscreen"]');
  if (!button) return;
  button.innerHTML = icon(document.fullscreenElement ? 'minimize' : 'maximize');
  button.title = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  button.setAttribute('aria-label', button.title);
});
document.addEventListener('keydown', (e) => {
  if (!current || dialog.open || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  if (e.key === 'Escape' && !document.fullscreenElement) {
    e.preventDefault();
    act('leave');
  }
  if (e.key === ' ' && (!e.target.closest('button') || e.target.closest('[data-act="pause"]'))) {
    e.preventDefault();
    act('pause');
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    act(e.key === 'ArrowRight' ? 'next' : 'previous');
  }
});
route();
if (
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || location.hostname === 'localhost')
) {
  navigator.serviceWorker
    .register('./sw.js')
    .catch(() => toast('Offline storage is unavailable. Keep this tab online for voice cues.'));
}
