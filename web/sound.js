// Audio runs locally. The browser clock can schedule cues even if rendering is throttled.
export class SessionSound {
  constructor(onError) {
    this.report = onError;
    this.cache = new Map();
    this.epoch = 0;
    this.bed = null;
    this.scheduled = new Set();
  }
  unlock() {
    try {
      if (!this.ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        const ctx = (this.ctx = new Audio());
        this.voice = ctx.createGain();
        this.environment = ctx.createGain();
        this.voice.connect(ctx.destination);
        this.environment.connect(ctx.destination);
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
    this.environment.gain.setTargetAtTime(prefs.environment / 100, this.ctx.currentTime, 0.08);
  }
  load(voice, key) {
    const url = './audio/' + voice + '/' + key + '.mp3';
    if (!this.cache.has(url)) {
      const request = fetch(url)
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
    if (!this.ctx) return;
    const stop = this.ctx.currentTime;
    for (const group of [this.bed, this.bus]) {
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
    this.bed = null;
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
  texture(type) {
    if (type === 'off') return;
    const ctx = this.ctx;
    const bed = (this.bed = this.group(this.environment));
    const out = bed.output;
    const now = ctx.currentTime;
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(1, now + 1.8);
    if (type === 'haze') {
      for (const [frequency, value] of [
        [110, 0.055],
        [110.23, 0.044],
        [165, 0.029],
        [220, 0.021],
        [329.6, 0.011],
      ]) {
        const tone = ctx.createOscillator(),
          gain = ctx.createGain();
        tone.frequency.value = frequency;
        gain.gain.value = value;
        tone.connect(gain).connect(out);
        tone.start();
        bed.sources.push(tone);
      }
      return;
    }
    if (!this.noise) {
      const noise = (this.noise = ctx.createBuffer(2, ctx.sampleRate * 8, ctx.sampleRate));
      for (let ch = 0; ch < 2; ch++) {
        let slide = 0;
        const data = noise.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          slide = 0.93 * slide + 0.12 * (Math.random() * 2 - 1);
          data[i] = slide;
        }
      }
    }
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = 'lowpass';
    filter.Q.value = 0.15;
    filter.frequency.value = type === 'ocean' ? 620 : 6000;
    gain.gain.value = type === 'ocean' ? 0.55 : 0.38;
    source.connect(filter).connect(gain).connect(out);
    source.start();
    bed.sources.push(source);
    if (type === 'ocean') {
      for (const [rate, level] of [
        [0.092, 0.31],
        [0.057, 0.18],
      ]) {
        const lfo = ctx.createOscillator(),
          depth = ctx.createGain();
        depth.gain.value = level;
        lfo.frequency.value = rate;
        lfo.connect(depth).connect(gain.gain);
        lfo.start();
        bed.sources.push(lfo);
      }
    }
  }
  async speak(voice, key, at, cutoff, replay = false) {
    const stamp = this.epoch;
    const audio = await this.load(voice, key);
    if (stamp !== this.epoch) return;
    if (!audio) {
      this.report('missing');
      return;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = audio;
    source.connect(this.bus.output);
    const start = Math.max(at, this.ctx.currentTime);
    const offset = replay ? Math.max(0, start - at) : 0;
    if (offset >= audio.duration || start >= cutoff) return;
    source.start(start, offset);
    source.stop(cutoff);
    this.bus.sources.push(source);
  }
  preview(prefs, kind) {
    if (!this.unlock()) return;
    this.clear();
    this.setLevels(prefs);
    this.bus = this.group(this.voice);
    const at = this.ctx.currentTime;
    if (kind === 'voice') this.speak(prefs.voice, 'focus', at, at + 15);
    else if (kind === 'bell') this.bell(at);
    else this.texture(prefs.ambience);
    const stamp = this.epoch;
    setTimeout(
      () => {
        if (stamp === this.epoch) this.clear();
      },
      kind === 'voice' ? 11500 : 6000,
    );
  }
  start(plan, prefs, elapsed, replay = false) {
    this.clear();
    if (!this.unlock()) return;
    this.setLevels(prefs);
    this.bus = this.group(this.voice);
    this.base = this.ctx.currentTime - elapsed;
    this.total = plan.total;
    this.texture(prefs.ambience);
    if (this.bed) {
      const gain = this.bed.output.gain;
      const finish = this.base + this.total;
      if (finish - this.ctx.currentTime > 5) {
        gain.setValueAtTime(1, finish - 2);
        gain.linearRampToValueAtTime(0, finish);
      }
    }
    this.schedule(plan, prefs, elapsed, replay);
  }
  schedule(plan, prefs, elapsed, replay = false) {
    if (!this.bus) return;
    const now = this.ctx.currentTime;
    const voice = prefs.guide === 'voice' && prefs.practice !== 'timer';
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
    plan.track.forEach(({ key, at }, i) => {
      const start = at + (at === 0 && ring ? 1.25 : 0.12);
      const end = (plan.track[i + 1]?.at ?? plan.total) - 0.25;
      if (start > elapsed + 95 || elapsed >= end || (!replay && start < elapsed - 1.5)) return;
      once('c' + i, () =>
        this.speak(prefs.voice, key, this.base + start, this.base + end, replay && elapsed > start),
      );
    });
  }
  complete(prefs) {
    if (!this.ctx) return;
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
