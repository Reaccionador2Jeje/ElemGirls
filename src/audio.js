// Procedural Web Audio API sound effects (zero external audio files)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('elemgirls-muted') === '1';
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('elemgirls-muted', this.muted ? '1' : '0');
    return this.muted;
  }

  tone(freq, duration = 0.14, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  coin() {
    this.tone(880, 0.11, 'triangle', 0.09, 0);
    this.tone(1318.5, 0.18, 'sine', 0.09, 0.07);
  }

  action() {
    this.tone(523.25, 0.1, 'sine', 0.07, 0);
    this.tone(659.25, 0.14, 'triangle', 0.07, 0.06);
  }

  adopt() {
    this.tone(523.25, 0.12, 'triangle', 0.08, 0);
    this.tone(659.25, 0.12, 'triangle', 0.08, 0.08);
    this.tone(783.99, 0.14, 'triangle', 0.08, 0.16);
    this.tone(1046.5, 0.28, 'sine', 0.1, 0.24);
  }

  portal() {
    this.tone(330, 0.2, 'sine', 0.06, 0);
    this.tone(493.88, 0.22, 'sine', 0.06, 0.07);
    this.tone(739.99, 0.26, 'triangle', 0.06, 0.14);
  }

  jump() {
    this.tone(392, 0.08, 'sine', 0.06, 0);
    this.tone(587.33, 0.11, 'triangle', 0.06, 0.04);
  }

  dash() {
    this.tone(640, 0.07, 'triangle', 0.06, 0);
    this.tone(960, 0.12, 'sine', 0.07, 0.03);
  }

  error() {
    this.tone(220, 0.12, 'sawtooth', 0.04, 0);
    this.tone(185, 0.16, 'sawtooth', 0.04, 0.08);
  }
}

export const sfx = new SoundEngine();
