import { restOnResume } from './protocol.js';
import { recording } from './media.js';

// Audio runs locally. The browser clock can schedule cues even if rendering is throttled.
export class SessionSound {
  constructor(onError) {
    this.report = onError;
    this.cache = new Map();
    this.epoch = 0;
    this.scheduled = new Set();
  }
  unlock() {
    try {
      if (!this.ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        const ctx = (this.ctx = new Audio());
        this.voice = ctx.createGain();
        this.voice.connect(ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => this.report('audio'));
      return true;
    } catch {
      this.report('audio');
      return false;
    }
  }
  setLevels(prefs) {
    if (!this.ctx) return;
    this.voice.gain.setTargetAtTime(prefs.volume / 100, this.ctx.currentTime, 0.04);
  }
  load(voice, key) {
    const url = recording(voice + '/' + key);
    if (!this.cache.has(url)) {
      const request = fetch(url, { signal: AbortSignal.timeout(10000) })
        .then((res) => {
          if (!res.ok) throw new Error('No cue');
          return res.arrayBuffer();
        })
        .then((data) => this.ctx.decodeAudioData(data))
        .catch(() => {
          this.cache.delete(url);
          return null;
        });
      if (this.cache.size > 16) this.cache.delete(this.cache.keys().next().value);
      this.cache.set(url, request);
    }
    return this.cache.get(url);
  }
  clear() {
    ++this.epoch;
    this.scheduled.clear();
    this.returnCue = null;
    if (!this.ctx) return;
    const stop = this.ctx.currentTime;
    for (const group of [this.bus]) {
      if (!group) continue;
      group.output.gain.cancelScheduledValues(stop);
      group.output.gain.setTargetAtTime(0, stop, 0.025);
      for (const source of group.sources) {
        try {
          source.stop(stop + 0.16);
        } catch {}
      }
      setTimeout(() => group.output.disconnect(), 225);
    }
    this.bus = null;
  }
  group(destination) {
    const output = this.ctx.createGain();
    output.connect(destination);
    return { output, sources: [] };
  }
  bell(time, finish = false) {
    const ctx = this.ctx;
    for (const [freq, strength, tail] of [
      [392, 0.1, 5],
      [393, 0.062, 5],
      [790, 0.024, 3],
      [1188, 0.012, 2],
      [1970, 0.005, 1.6],
    ]) {
      const osc = ctx.createOscillator(),
        amp = ctx.createGain();
      osc.frequency.value = freq * (finish ? 0.89 : 1);
      amp.gain.setValueAtTime(0, time);
      amp.gain.linearRampToValueAtTime(strength, time + 0.017);
      amp.gain.exponentialRampToValueAtTime(0.00001, time + tail);
      osc.connect(amp).connect(this.bus.output);
      this.bus.sources.push(osc);
      osc.start(time);
      osc.stop(time + tail + 0.01);
    }
  }
  async speak(voice, key, at, cutoff, replay = false) {
    const stamp = this.epoch;
    const audio = await (this.returnCue?.key === key ? this.returnCue.clip : this.load(voice, key));
    // Verify that the way back is audible before asking for closed eyes.
    if (key === 'settle' && this.returnCue && !(await this.returnCue.clip)) {
      if (stamp === this.epoch) this.report('missing');
      return;
    }
    if (stamp !== this.epoch) return;
    if (!audio) {
      this.report('missing');
      return;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = audio;
    source.connect(this.bus.output);
    const start = Math.max(at, this.ctx.currentTime);
    // Restart an interrupted sentence from the beginning only if it fits.
    // Never resume on half a word, or cut off the instruction to lower the arms.
    if (replay && start - at >= audio.duration) return;
    if (start + audio.duration > cutoff) {
      if (!replay) this.report('missing');
      return;
    }
    source.start(start, 0);
    source.stop(cutoff);
    this.bus.sources.push(source);
  }
  preview(prefs, kind, key = 'breathA') {
    if (!this.unlock()) return;
    this.clear();
    this.setLevels(prefs);
    this.bus = this.group(this.voice);
    const at = this.ctx.currentTime;
    if (kind === 'voice') this.speak(prefs.voice, key, at, at + 15);
    else if (kind === 'bell') this.bell(at);

    const stamp = this.epoch;
    setTimeout(
      () => {
        if (stamp === this.epoch) this.clear();
      },
      kind === 'voice' ? 15000 : 6000,
    );
  }
  start(plan, prefs, elapsed, replay = false) {
    this.clear();
    if (prefs.guide === 'silent' || !prefs.volume || !this.unlock()) return;
    this.setLevels(prefs);
    this.bus = this.group(this.voice);
    this.base = this.ctx.currentTime - elapsed;
    this.total = plan.total;
    if (plan.spoken) {
      const end = plan.track.find((c) => c.key === 'leave' || c.key === 'readStart');
      if (end && elapsed < end.at)
        this.returnCue = { key: end.key, clip: this.load(prefs.voice, end.key) };
    }
    this.schedule(plan, prefs, elapsed, replay);
  }
  schedule(plan, prefs, elapsed, replay = false) {
    if (!this.bus) return;
    const now = this.ctx.currentTime;
    const voice = prefs.guide === 'voice';
    const ring = prefs.guide === 'bells' || (prefs.guide === 'voice' && prefs.bells);
    const once = (id, action) => {
      if (!this.scheduled.has(id)) {
        this.scheduled.add(id);
        action();
      }
    };
    if (ring) {
      for (const phase of plan.phases) {
        if (phase.start < elapsed - 0.05 || phase.start > elapsed + 95) continue;
        if (phase.start === 0 || !voice)
          once('b' + phase.start, () => this.bell(Math.max(now, this.base + phase.start)));
      }
      if (plan.total <= elapsed + 95)
        once('last', () => this.bell(Math.max(now, this.base + plan.total), true));
    }
    if (!voice) return;
    plan.track.forEach(({ key, at, movement }, i) => {
      const start = at + (at === 0 && ring ? 1.25 : 0.12);
      const next = plan.track[i + 1]?.at ?? plan.total;
      if (replay && elapsed >= at && restOnResume(plan, elapsed, i)) return;
      const end = next - 0.25;
      if (start > elapsed + 95 || elapsed >= end || (!replay && start < elapsed - 1.5)) return;
      once('c' + i, () =>
        this.speak(
          prefs.voice,
          key,
          this.base + start,
          this.base + end,
          !movement && replay && elapsed > start,
        ),
      );
    });
  }
  complete(prefs) {
    if (!this.ctx || !prefs.volume) return;
    const ring = prefs.guide === 'bells' || (prefs.guide === 'voice' && prefs.bells);
    if (ring && this.scheduled.has('last') && this.ctx.currentTime >= this.base + this.total - 0.5) {
      // Let the scheduled closing bell ring out, even after a background tab wakes.
      const stamp = this.epoch;
      setTimeout(() => {
        if (stamp === this.epoch) this.clear();
      }, 6000);
      return;
    }
    this.clear();
    if (ring) {
      this.bus = this.group(this.voice);
      this.bell(this.ctx.currentTime, true);
    }
  }
}
