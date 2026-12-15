import { restOnResume } from './protocol.js';

// The build puts audio beside the versioned modules. A returning browser
// can never pair today's instruction with a cached recording of older words.
export const recording = (file) => new URL('./audio/' + file + '.mp3', import.meta.url).href;

// A simple fallback for browsers with HTML audio and no AudioContext.
export class MediaSound {
  constructor(onError) {
    this.report = onError;
    this.voice = new Audio();
    this.bell = new Audio(recording('bell'));
    this.clear();
  }
  setLevels(prefs) {
    this.bell.volume = this.voice.volume = prefs.volume / 100;
  }
  play(element, file) {
    element.src = recording(file);
    element.play().catch((e) => {
      if (e.name !== 'AbortError') this.report('audio');
    });
  }
  clear() {
    clearTimeout(this.delay);
    for (const player of [this.bell, this.voice]) player.pause();
    this.last = null;
    this.phase = null;
  }
  preview(prefs, kind, key = 'breathA') {
    this.clear();
    this.setLevels(prefs);
    if (kind === 'voice') this.play(this.voice, prefs.voice + '/' + key);
    else this.play(this.bell, 'bell');
  }
  start(plan, prefs, elapsed) {
    this.clear();
    this.setLevels(prefs);
    this.schedule(plan, prefs, elapsed);
  }
  schedule(plan, prefs, elapsed) {
    if (!prefs.volume || prefs.guide === 'silent') return;
    const phase = plan.phases.findLast((s) => s.start <= elapsed);
    if (phase !== this.phase) {
      this.phase = phase;
      if (
        elapsed - phase.start < 0.5 &&
        (prefs.guide === 'bells' || (prefs.guide === 'voice' && prefs.bells && phase.start === 0))
      )
        this.play(this.bell, 'bell');
    }
    if (prefs.guide !== 'voice') return;
    const index = plan.track.findLastIndex((s) => s.at <= elapsed);
    const cue = plan.track[index];
    if (cue && cue !== this.last) {
      this.last = cue;
      const remaining = (plan.track[index + 1]?.at ?? plan.total) - elapsed;
      if (restOnResume(plan, elapsed, index)) return;
      if (elapsed - cue.at < 1 || (elapsed - cue.at < 10 && remaining >= 13))
        this.play(this.voice, prefs.voice + '/' + cue.key);
    }
  }
  complete(prefs) {
    this.clear();
    if (!prefs.volume) return;
    if (prefs.guide === 'bells' || (prefs.guide === 'voice' && prefs.bells))
      this.play(this.bell, 'bell');
  }
}
