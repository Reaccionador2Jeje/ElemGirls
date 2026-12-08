// Procedural Web Audio API soundscape + Epic Open-World RPG SFX
const PAD_CHORDS = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0],  // Am7
  [174.61, 220.0, 261.63, 349.23], // Fmaj7
  [196.0, 246.94, 293.66, 392.0]   // G6
];

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('elemgirls-muted') === '1';
    const savedVol = Number(localStorage.getItem('elemgirls-volume'));
    this.volume = Number.isFinite(savedVol) ? Math.max(0, Math.min(1, savedVol)) : 0.75;
    this.musicEnabled = localStorage.getItem('elemgirls-music') !== '0';
    this.musicTimer = 0;
    this.chordIdx = 0;
  }

  ensureCtx() {
    if (this.muted || this.volume <= 0.01) return null;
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
    if (this.muted) this.stopMusicLoop();
    else if (this.musicEnabled) this.startMusicLoop();
    return this.muted;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    localStorage.setItem('elemgirls-muted', this.muted ? '1' : '0');
    if (this.muted) this.stopMusicLoop();
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
    localStorage.setItem('elemgirls-volume', String(this.volume));
    if (this.volume <= 0.01) this.stopMusicLoop();
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    localStorage.setItem('elemgirls-music', this.musicEnabled ? '1' : '0');
    if (this.musicEnabled && !this.muted) this.startMusicLoop();
    else this.stopMusicLoop();
  }

  startMusicLoop() {
    if (!this.musicEnabled || this.muted || this.volume <= 0.01 || this.musicTimer) return;
    this.playPadChord();
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || this.muted || this.volume <= 0.01) {
        this.stopMusicLoop();
        return;
      }
      this.playPadChord();
    }, 3800);
  }

  stopMusicLoop() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = 0;
    }
  }

  playPadChord() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const notes = PAD_CHORDS[this.chordIdx % PAD_CHORDS.length];
    this.chordIdx += 1;
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);
    filter.connect(ctx.destination);

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const peak = Math.max(0.0002, 0.013 * this.volume);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.9);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now);
      osc.stop(now + 3.7);
    });
  }

  tone(freq, duration = 0.14, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const scaledGain = Math.max(0.0002, gainVal * this.volume);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(scaledGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  menuSelect() {
    this.tone(620, 0.08, 'sine', 0.06, 0);
  }

  menuConfirm() {
    this.tone(523.25, 0.1, 'sine', 0.07, 0);
    this.tone(783.99, 0.18, 'triangle', 0.08, 0.07);
  }

  step(sprint = false) {
    this.tone(sprint ? 165 : 132, 0.04, 'triangle', sprint ? 0.024 : 0.016, 0);
  }

  land() {
    this.tone(110, 0.08, 'sine', 0.045, 0);
  }

  coin() {
    this.tone(880, 0.1, 'triangle', 0.08, 0);
    this.tone(1318.5, 0.16, 'sine', 0.08, 0.06);
  }

  hit(effective = false, isComboFinisher = false) {
    this.tone(effective ? 380 : 210, 0.08, 'sawtooth', 0.06, 0);
    this.tone(effective ? 720 : 145, 0.12, 'triangle', 0.075, 0.03);
    if (isComboFinisher) {
      this.tone(960, 0.16, 'sine', 0.08, 0.06);
    }
  }

  special() {
    this.tone(330, 0.14, 'sawtooth', 0.07, 0);
    this.tone(523.25, 0.16, 'triangle', 0.08, 0.05);
    this.tone(783.99, 0.18, 'triangle', 0.085, 0.11);
    this.tone(1046.5, 0.28, 'sine', 0.09, 0.17);
  }

  perfectDodge() {
    this.tone(740, 0.08, 'sine', 0.08, 0);
    this.tone(1174.66, 0.18, 'triangle', 0.09, 0.05);
  }

  bossAppear() {
    this.tone(110, 0.35, 'sawtooth', 0.07, 0);
    this.tone(146.83, 0.38, 'triangle', 0.07, 0.16);
    this.tone(164.81, 0.5, 'sawtooth', 0.08, 0.32);
  }

  chapterFanfare() {
    this.tone(392.0, 0.14, 'triangle', 0.08, 0);
    this.tone(523.25, 0.14, 'triangle', 0.09, 0.1);
    this.tone(659.25, 0.16, 'triangle', 0.09, 0.2);
    this.tone(783.99, 0.22, 'sine', 0.1, 0.3);
    this.tone(1046.5, 0.42, 'sine', 0.11, 0.42);
  }

  throwSphere() {
    this.tone(520, 0.08, 'sine', 0.07, 0);
    this.tone(780, 0.12, 'triangle', 0.07, 0.05);
  }

  sphereShake() {
    this.tone(310, 0.09, 'triangle', 0.06, 0);
    this.tone(240, 0.08, 'sine', 0.05, 0.06);
  }

  captureSuccess() {
    this.tone(523.25, 0.1, 'triangle', 0.09, 0);
    this.tone(659.25, 0.1, 'triangle', 0.09, 0.09);
    this.tone(783.99, 0.12, 'triangle', 0.1, 0.18);
    this.tone(1046.5, 0.34, 'sine', 0.12, 0.27);
  }

  craft() {
    this.tone(440, 0.08, 'triangle', 0.07, 0);
    this.tone(587.33, 0.1, 'triangle', 0.07, 0.07);
    this.tone(880, 0.18, 'sine', 0.08, 0.14);
  }

  heal() {
    this.tone(523.25, 0.12, 'sine', 0.07, 0);
    this.tone(659.25, 0.14, 'sine', 0.07, 0.08);
    this.tone(783.99, 0.22, 'sine', 0.08, 0.16);
  }

  action() {
    this.tone(523.25, 0.09, 'sine', 0.07, 0);
    this.tone(659.25, 0.13, 'triangle', 0.07, 0.05);
  }

  levelUp() {
    this.tone(523.25, 0.1, 'triangle', 0.08, 0);
    this.tone(659.25, 0.1, 'triangle', 0.08, 0.08);
    this.tone(783.99, 0.12, 'triangle', 0.09, 0.16);
    this.tone(1046.5, 0.3, 'sine', 0.11, 0.24);
  }

  achievement() {
    this.tone(587.33, 0.11, 'triangle', 0.08, 0);
    this.tone(739.99, 0.11, 'triangle', 0.08, 0.08);
    this.tone(880.0, 0.14, 'triangle', 0.09, 0.16);
    this.tone(1174.66, 0.34, 'sine', 0.11, 0.24);
  }

  adopt() {
    this.captureSuccess();
  }

  portal() {
    this.tone(330, 0.18, 'sine', 0.06, 0);
    this.tone(493.88, 0.2, 'sine', 0.06, 0.07);
    this.tone(739.99, 0.24, 'triangle', 0.06, 0.14);
  }

  jump() {
    this.tone(392, 0.08, 'sine', 0.06, 0);
    this.tone(587.33, 0.11, 'triangle', 0.06, 0.04);
  }

  dash() {
    this.tone(640, 0.07, 'triangle', 0.06, 0);
    this.tone(960, 0.12, 'sine', 0.07, 0.03);
  }

  shutter() {
    this.tone(1420, 0.03, 'triangle', 0.08, 0);
    this.tone(920, 0.05, 'sine', 0.06, 0.035);
  }

  error() {
    this.tone(220, 0.12, 'sawtooth', 0.04, 0);
    this.tone(185, 0.16, 'sawtooth', 0.04, 0.08);
  }
}

export const sfx = new SoundEngine();
