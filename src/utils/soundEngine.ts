class BookSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public enabled = true;

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ruqyah_sound_enabled');
      if (saved !== null) {
        this.enabled = saved !== 'false';
      }
    }
  }

  public setEnabled(val: boolean) {
    this.enabled = val;
    if (typeof window !== 'undefined') {
      localStorage.setItem('ruqyah_sound_enabled', String(val));
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.6);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Warm pink-brown paper fiber noise
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public playPageFlip(direction: 'next' | 'prev' = 'next', isHeavyCover = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const duration = isHeavyCover ? 0.38 : 0.27;
    const variance = 0.92 + Math.random() * 0.16;

    // 1. Primary parchment leaf slide
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = (direction === 'next' ? 1.04 : 0.96) * variance;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.value = 1.35;
    const startFreq = isHeavyCover ? 420 : 680 * variance;
    const peakFreq = isHeavyCover ? 980 : 1550 * variance;
    bandpass.frequency.setValueAtTime(startFreq, now);
    bandpass.frequency.exponentialRampToValueAtTime(peakFreq, now + duration * 0.48);
    bandpass.frequency.exponentialRampToValueAtTime(startFreq * 0.78, now + duration);

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = isHeavyCover ? 180 : 320;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isHeavyCover ? 0.34 : 0.26, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.11, now + duration * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(highpass);
    highpass.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.1, duration);

    // 2. Subtle crisp paper edge settle
    const settleSrc = ctx.createBufferSource();
    settleSrc.buffer = this.noiseBuffer;
    const settleFilter = ctx.createBiquadFilter();
    settleFilter.type = 'bandpass';
    settleFilter.frequency.value = 2100 * variance;
    settleFilter.Q.value = 2.4;

    const settleGain = ctx.createGain();
    const settleTime = now + duration * 0.68;
    settleGain.gain.setValueAtTime(0.0001, settleTime);
    settleGain.gain.linearRampToValueAtTime(0.09, settleTime + 0.012);
    settleGain.gain.exponentialRampToValueAtTime(0.0001, settleTime + 0.065);

    settleSrc.connect(settleFilter);
    settleFilter.connect(settleGain);
    settleGain.connect(ctx.destination);
    settleSrc.start(settleTime, 0.2, 0.08);

    // 3. Leather binding resonance for cover
    if (isHeavyCover) {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(105, now + 0.02);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
      oscGain.gain.setValueAtTime(0.16, now + 0.02);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now + 0.02);
      osc.stop(now + 0.25);
    }

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(isHeavyCover ? 22 : 10);
    }
  }

  public playCounterTap() {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(16);
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm wooden misbaha bead click
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.032);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playCounterComplete() {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([25, 45, 65]);
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }
}

export const soundEngine = new BookSoundEngine();
