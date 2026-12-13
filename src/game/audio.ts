import { MusicTheme } from './types';

interface MusicPattern {
  tempoMs: number;
  wave: OscillatorType;
  bassWave: OscillatorType;
  notes: number[];
  bass: number[];
}

// Edited upbeat chiptune/synth arrangements of iconic melodies per world
const MUSIC_PATTERNS: Record<MusicTheme, MusicPattern> = {
  forest: {
    // Upbeat woodland folk-adventure motif
    tempoMs: 210,
    wave: 'triangle',
    bassWave: 'sine',
    notes: [440, 523.25, 587.33, 659.25, 587.33, 523.25, 440, 392, 440, 523.25, 493.88, 392, 329.63, 392, 440, 0],
    bass: [220, 0, 220, 0, 174.61, 0, 196, 0, 220, 0, 196, 0, 164.81, 0, 220, 0],
  },
  mexico: {
    // Festive Jarabe Tapatío / Fiesta Mexicana brass-marimba remix
    tempoMs: 155,
    wave: 'square',
    bassWave: 'triangle',
    notes: [523.25, 659.25, 783.99, 659.25, 523.25, 659.25, 783.99, 0, 698.46, 783.99, 880, 783.99, 698.46, 659.25, 587.33, 523.25],
    bass: [196, 293.66, 196, 293.66, 196, 293.66, 196, 0, 174.61, 261.63, 196, 293.66, 196, 246.94, 196, 130.81],
  },
  island: {
    // Sunny Caribbean Calypso steel-drum remix
    tempoMs: 175,
    wave: 'sine',
    bassWave: 'triangle',
    notes: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25, 392],
    bass: [130.81, 0, 196, 130.81, 174.61, 0, 196, 0, 130.81, 0, 196, 130.81, 146.83, 0, 196, 0],
  },
  crystal: {
    // Korobeiniki (Tetris) classic cavern synth remix
    tempoMs: 165,
    wave: 'triangle',
    bassWave: 'square',
    notes: [659.25, 493.88, 523.25, 587.33, 523.25, 493.88, 440, 440, 523.25, 659.25, 587.33, 523.25, 493.88, 523.25, 587.33, 659.25],
    bass: [164.81, 246.94, 164.81, 246.94, 146.83, 220, 146.83, 220, 130.81, 196, 164.81, 246.94, 146.83, 220, 164.81, 0],
  },
  future: {
    // Beethoven Ode to Joy / Cyber-Synthwave Future City remix
    tempoMs: 150,
    wave: 'sawtooth',
    bassWave: 'sawtooth',
    notes: [659.25, 659.25, 698.46, 783.99, 783.99, 698.46, 659.25, 587.33, 523.25, 523.25, 587.33, 659.25, 659.25, 587.33, 587.33, 0],
    bass: [130.81, 130.81, 130.81, 130.81, 196, 196, 196, 196, 220, 220, 174.61, 174.61, 196, 196, 130.81, 0],
  },
  volcano: {
    // Hall of the Mountain King dramatic boss-rush synth remix
    tempoMs: 145,
    wave: 'sawtooth',
    bassWave: 'triangle',
    notes: [293.66, 329.63, 349.23, 392, 440, 349.23, 440, 0, 415.3, 329.63, 415.3, 0, 392, 311.13, 392, 0],
    bass: [146.83, 0, 220, 0, 146.83, 0, 220, 0, 130.81, 0, 196, 0, 116.54, 0, 174.61, 0],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private currentTheme: MusicTheme | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusicLoopOnly();
    } else if (this.currentTheme) {
      this.startMusic(this.currentTheme);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startMusic(theme: MusicTheme) {
    this.currentTheme = theme;
    this.stopMusicLoopOnly();
    if (this.muted || typeof window === 'undefined') return;

    const pattern = MUSIC_PATTERNS[theme];
    this.musicStep = 0;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const idx = this.musicStep % pattern.notes.length;
      const note = pattern.notes[idx];
      const bass = pattern.bass[idx];
      this.musicStep += 1;

      if (note > 0) {
        this.playTone(note, note * 0.995, (pattern.tempoMs / 1000) * 0.85, pattern.wave, 0.032);
      }
      if (bass > 0) {
        this.playTone(bass, bass, (pattern.tempoMs / 1000) * 0.9, pattern.bassWave, 0.028);
      }
    }, pattern.tempoMs);
  }

  private stopMusicLoopOnly() {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public stopMusic() {
    this.currentTheme = null;
    this.stopMusicLoopOnly();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public jump(isPablito: boolean) {
    if (isPablito) {
      this.playTone(340, 680, 0.14, 'triangle', 0.11);
    } else {
      this.playTone(220, 460, 0.13, 'triangle', 0.11);
    }
  }

  public swordSlash() {
    this.playTone(520, 140, 0.11, 'sawtooth', 0.09);
    this.playTone(260, 90, 0.09, 'triangle', 0.07, 0.02);
  }

  public kick() {
    this.playTone(180, 68, 0.13, 'square', 0.12);
    this.playTone(360, 130, 0.08, 'triangle', 0.08);
  }

  public slingshot() {
    this.playTone(620, 320, 0.09, 'sine', 0.1);
    this.playTone(880, 440, 0.07, 'triangle', 0.06, 0.015);
  }

  public hitEnemy(heavy = false) {
    if (heavy) {
      this.playTone(170, 52, 0.18, 'square', 0.12);
      this.playTone(320, 110, 0.12, 'sawtooth', 0.08);
    } else {
      this.playTone(240, 90, 0.1, 'square', 0.09);
    }
  }

  public boxBreak() {
    this.playTone(260, 85, 0.12, 'square', 0.1);
    this.playTone(420, 160, 0.09, 'sawtooth', 0.07, 0.02);
  }

  public enemyDefeat() {
    this.playTone(280, 560, 0.11, 'triangle', 0.1);
    this.playTone(420, 840, 0.14, 'sine', 0.09, 0.06);
  }

  public hurt() {
    this.playTone(190, 65, 0.22, 'sawtooth', 0.13);
    this.playTone(130, 55, 0.24, 'square', 0.08, 0.03);
  }

  public coin(isGem = false) {
    if (isGem) {
      this.playTone(660, 990, 0.12, 'sine', 0.1);
      this.playTone(990, 1320, 0.18, 'triangle', 0.09, 0.07);
    } else {
      this.playTone(740, 1120, 0.1, 'sine', 0.08);
    }
  }

  public rainbowCoin(jackpot = false) {
    const notes = jackpot ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98] : [659.25, 880, 1174.66];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.04, 0.16, 'triangle', 0.11, idx * 0.055);
    });
  }

  public brotherSaved() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.15, 'sine', 0.11, idx * 0.07);
    });
  }

  public heal() {
    this.playTone(440, 660, 0.12, 'sine', 0.1);
    this.playTone(660, 880, 0.16, 'sine', 0.1, 0.08);
  }

  public switchHero() {
    this.playTone(390, 585, 0.09, 'triangle', 0.08);
  }

  public duoAttack() {
    this.playTone(330, 660, 0.16, 'triangle', 0.12);
    this.playTone(495, 990, 0.22, 'sawtooth', 0.09, 0.05);
    this.playTone(660, 1320, 0.28, 'sine', 0.11, 0.11);
  }

  public levelClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.22, 'triangle', 0.11, idx * 0.11);
    });
  }

  public gameOver() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.94, 0.26, 'sawtooth', 0.08, idx * 0.15);
    });
  }
}

export const sound = new SoundEngine();
