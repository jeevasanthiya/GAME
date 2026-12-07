/**
 * Procedural Web Audio Synthesizer for G0407 - Magnetic Field
 * Generates sci-fi sound effects and an optional ambient synth soundtrack
 * with zero external audio dependencies.
 */
(function (MF) {
  class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.soundEnabled = true;
    this.musicEnabled = true;
    this._musicTimer = null;
    this._musicStep = 0;
    this._lastMoveSoundAt = 0;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.soundEnabled ? 0.75 : 0;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.soundEnabled && this.musicEnabled ? 0.24 : 0;
      this.musicGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  unlock() {
    if (this._ensureContext() && this.soundEnabled && this.musicEnabled) {
      this.startMusic();
    }
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = Boolean(enabled);
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(
        this.soundEnabled ? 0.75 : 0,
        this.ctx.currentTime,
        0.03
      );
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        this.soundEnabled && this.musicEnabled ? 0.24 : 0,
        this.ctx.currentTime,
        0.05
      );
    }
    if (this.soundEnabled && this.musicEnabled && this.ctx) {
      this.startMusic();
    } else if (!this.soundEnabled) {
      this.stopMusic();
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        this.soundEnabled && this.musicEnabled ? 0.24 : 0,
        this.ctx.currentTime,
        0.05
      );
    }
    if (this.soundEnabled && this.musicEnabled && this.ctx) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  _playTone({
    freq = 440,
    endFreq = null,
    type = 'sine',
    duration = 0.14,
    gain = 0.25,
    delay = 0,
    target = 'sfx',
  }) {
    if (!this.soundEnabled) return;
    if (!this._ensureContext()) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + Math.min(0.02, duration * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(target === 'music' ? this.musicGain : this.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._playTone({ freq: 680, endFreq: 920, type: 'triangle', duration: 0.06, gain: 0.18 });
  }

  playGeneratorToggle(active) {
    if (active) {
      this._playTone({ freq: 220, endFreq: 520, type: 'sine', duration: 0.18, gain: 0.24 });
      this._playTone({ freq: 440, endFreq: 760, type: 'triangle', duration: 0.14, gain: 0.12, delay: 0.03 });
    } else {
      this._playTone({ freq: 460, endFreq: 160, type: 'sine', duration: 0.16, gain: 0.2 });
    }
  }

  playPolaritySwitch(polarity) {
    if (polarity > 0) {
      this._playTone({ freq: 380, endFreq: 740, type: 'sine', duration: 0.14, gain: 0.22 });
    } else {
      this._playTone({ freq: 680, endFreq: 310, type: 'sawtooth', duration: 0.15, gain: 0.14 });
    }
  }

  playStrengthChange(level) {
    const freqs = [340, 500, 680];
    this._playTone({
      freq: freqs[(level - 1) % freqs.length] || 440,
      endFreq: (freqs[(level - 1) % freqs.length] || 440) * 1.18,
      type: 'triangle',
      duration: 0.09,
      gain: 0.18,
    });
  }

  playObjectMovePulse(speedRatio = 0.5) {
    const now = performance.now();
    if (now - this._lastMoveSoundAt < 260) return;
    this._lastMoveSoundAt = now;
    const freq = 140 + Math.min(1, speedRatio) * 180;
    this._playTone({ freq, endFreq: freq * 1.08, type: 'sine', duration: 0.11, gain: 0.05 });
  }

  playSwitchActivate() {
    this._playTone({ freq: 523.25, endFreq: 783.99, type: 'triangle', duration: 0.14, gain: 0.24 });
    this._playTone({ freq: 1046.5, type: 'sine', duration: 0.16, gain: 0.15, delay: 0.06 });
  }

  playGateOpen() {
    this._playTone({ freq: 190, endFreq: 380, type: 'sawtooth', duration: 0.22, gain: 0.1 });
  }

  playDelivery(step = 1) {
    const base = 523.25 * (1 + (step - 1) * 0.12);
    this._playTone({ freq: base, type: 'sine', duration: 0.14, gain: 0.26 });
    this._playTone({ freq: base * 1.25, type: 'triangle', duration: 0.16, gain: 0.22, delay: 0.07 });
    this._playTone({ freq: base * 1.5, type: 'sine', duration: 0.26, gain: 0.24, delay: 0.14 });
  }

  playRecharge() {
    this._playTone({ freq: 420, endFreq: 840, type: 'sine', duration: 0.2, gain: 0.2 });
    this._playTone({ freq: 630, endFreq: 1260, type: 'triangle', duration: 0.22, gain: 0.16, delay: 0.06 });
  }

  playHazardHit() {
    this._playTone({ freq: 240, endFreq: 75, type: 'sawtooth', duration: 0.28, gain: 0.22 });
    this._playTone({ freq: 160, endFreq: 55, type: 'square', duration: 0.24, gain: 0.12, delay: 0.04 });
  }

  playCoreUnlock() {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, idx) => {
      this._playTone({ freq: n, type: 'triangle', duration: 0.24, gain: 0.2, delay: idx * 0.07 });
    });
  }

  playLevelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._playTone({ freq: n, type: 'sine', duration: 0.25, gain: 0.24, delay: idx * 0.09 });
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this._playTone({
        freq: n,
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        duration: idx === notes.length - 1 ? 0.55 : 0.22,
        gain: 0.25,
        delay: idx * 0.1,
      });
    });
  }

  playGameOver() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this._playTone({ freq: n, type: 'sawtooth', duration: 0.24, gain: 0.14, delay: idx * 0.13 });
    });
  }

  playPortalWarp() {
    this._playTone({ freq: 280, endFreq: 960, type: 'sine', duration: 0.2, gain: 0.2 });
    this._playTone({ freq: 740, endFreq: 360, type: 'triangle', duration: 0.18, gain: 0.15, delay: 0.05 });
  }

  playBumperBounce() {
    this._playTone({ freq: 180, endFreq: 620, type: 'triangle', duration: 0.12, gain: 0.22 });
  }

  playFilterBlock() {
    this._playTone({ freq: 220, endFreq: 140, type: 'square', duration: 0.11, gain: 0.12 });
  }

  playHint() {
    this._playTone({ freq: 587.33, type: 'sine', duration: 0.12, gain: 0.18 });
    this._playTone({ freq: 880, type: 'triangle', duration: 0.18, gain: 0.16, delay: 0.06 });
  }

  playAchievement() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => {
      this._playTone({ freq: n, type: 'triangle', duration: 0.22, gain: 0.2, delay: idx * 0.07 });
    });
  }

  startMusic() {
    if (!this.soundEnabled || !this.musicEnabled) return;
    if (!this._ensureContext()) return;
    if (this._musicTimer !== null) return;

    // Gentle futuristic ambient progression in A minor / C major
    const arp = [220, 261.63, 329.63, 392, 329.63, 261.63, 246.94, 329.63, 196, 246.94, 293.66, 392, 174.61, 220, 261.63, 349.23];
    const bass = [110, 110, 98, 87.31];

    this._musicTimer = window.setInterval(() => {
      if (!this.soundEnabled || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      const note = arp[this._musicStep % arp.length];
      this._playTone({
        freq: note,
        type: 'sine',
        duration: 0.34,
        gain: 0.16,
        target: 'music',
      });

      if (this._musicStep % 4 === 0) {
        const bassNote = bass[Math.floor(this._musicStep / 4) % bass.length];
        this._playTone({
          freq: bassNote,
          type: 'triangle',
          duration: 1.1,
          gain: 0.2,
          target: 'music',
        });
      }
      this._musicStep += 1;
    }, 380);
  }

  stopMusic() {
    if (this._musicTimer !== null) {
      window.clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  destroy() {
    this.stopMusic();
    if (this.ctx && typeof this.ctx.close === 'function') {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
  }

  MF.AudioManager = AudioManager;
})((window.MF = window.MF || {}));
