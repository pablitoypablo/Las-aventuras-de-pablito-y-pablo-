import { HeroId, MusicTheme } from './types';

interface MusicPattern {
  tempoMs: number;
  wave: OscillatorType;
  bassWave: OscillatorType;
  notes: number[];
  bass: number[];
}

export type VoiceCue =
  | 'start'
  | 'kick'
  | 'box'
  | 'brother'
  | 'rainbow'
  | 'portal'
  | 'underwater'
  | 'boss'
  | 'rayito'
  | 'hurt'
  | 'victory';

const VOICE_LINES: Record<HeroId, Record<VoiceCue, string[]>> = {
  pablo: {
    start: ['¡Vamos Pablito, a la aventura!', '¡Nadie detiene a Pablo y Pablito!'],
    kick: ['¡Toma esta patada!', '¡Patada relámpago!'],
    box: ['¡Caja abierta!', '¡Vamos por el tesoro!'],
    brother: ['¡Te rescatamos, hermano!', '¡Uno más a salvo!'],
    rainbow: ['¡Arcoíris Coins para la tienda!'],
    portal: ['¡Al portal, Pablito!', '¡Cambio de mundo!'],
    underwater: ['¡A nadar entre las medusas brillantes!'],
    boss: ['¡Cuidado, ahí están la Rana y el Tiburón!', '¡Llegó el jefe gigante!'],
    rayito: ['¡Primer rayito conseguido!', '¡Otro rayito brillante!'],
    hurt: ['¡Au, cuidado con eso!'],
    victory: ['¡Lo logramos, Pablito! ¡Victoria total!'],
  },
  pablito: {
    start: ['¡Aquí va Pablito con mi galleta!', '¡Estoy listo, Pablo!'],
    kick: ['¡Patadita ninja!', '¡Toma eso!'],
    box: ['¡Sorpresa en la caja!', '¡Genial!'],
    brother: ['¡Hermanito libre!', '¡Yuju, te salvamos!'],
    rainbow: ['¡Brillan muchísimo estas monedas!'],
    portal: ['¡Yuju, viajando por el portal!'],
    underwater: ['¡Qué bonitas medusas brillantes!'],
    boss: ['¡Guau, un tiburón y una rana gigantes!'],
    rayito: ['¡Un rayito más para nosotros!'],
    hurt: ['¡Auch, eso dolió!'],
    victory: ['¡Somos los campeones, Pablo!'],
  },
};

const MUSIC_PATTERNS: Record<MusicTheme, MusicPattern> = {
  forest: {
    tempoMs: 210,
    wave: 'triangle',
    bassWave: 'sine',
    notes: [440, 523.25, 587.33, 659.25, 587.33, 523.25, 440, 392, 440, 523.25, 493.88, 392, 329.63, 392, 440, 0],
    bass: [220, 0, 220, 0, 174.61, 0, 196, 0, 220, 0, 196, 0, 164.81, 0, 220, 0],
  },
  mexico: {
    tempoMs: 155,
    wave: 'square',
    bassWave: 'triangle',
    notes: [523.25, 659.25, 783.99, 659.25, 523.25, 659.25, 783.99, 0, 698.46, 783.99, 880, 783.99, 698.46, 659.25, 587.33, 523.25],
    bass: [196, 293.66, 196, 293.66, 196, 293.66, 196, 0, 174.61, 261.63, 196, 293.66, 196, 246.94, 196, 130.81],
  },
  island: {
    tempoMs: 175,
    wave: 'sine',
    bassWave: 'triangle',
    notes: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25, 392],
    bass: [130.81, 0, 196, 130.81, 174.61, 0, 196, 0, 130.81, 0, 196, 130.81, 146.83, 0, 196, 0],
  },
  crystal: {
    tempoMs: 165,
    wave: 'triangle',
    bassWave: 'square',
    notes: [659.25, 493.88, 523.25, 587.33, 523.25, 493.88, 440, 440, 523.25, 659.25, 587.33, 523.25, 493.88, 523.25, 587.33, 659.25],
    bass: [164.81, 246.94, 164.81, 246.94, 146.83, 220, 146.83, 220, 130.81, 196, 164.81, 246.94, 146.83, 220, 164.81, 0],
  },
  future: {
    tempoMs: 150,
    wave: 'sawtooth',
    bassWave: 'sawtooth',
    notes: [659.25, 659.25, 698.46, 783.99, 783.99, 698.46, 659.25, 587.33, 523.25, 523.25, 587.33, 659.25, 659.25, 587.33, 587.33, 0],
    bass: [130.81, 130.81, 130.81, 130.81, 196, 196, 196, 196, 220, 220, 174.61, 174.61, 196, 196, 130.81, 0],
  },
  volcano: {
    tempoMs: 145,
    wave: 'sawtooth',
    bassWave: 'triangle',
    notes: [293.66, 329.63, 349.23, 392, 440, 349.23, 440, 0, 415.3, 329.63, 415.3, 0, 392, 311.13, 392, 0],
    bass: [146.83, 0, 220, 0, 146.83, 0, 220, 0, 130.81, 0, 196, 0, 116.54, 0, 174.61, 0],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.8;
  private voiceEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private currentTheme: MusicTheme | null = null;
  private specialLoopActive = false;
  private specialAudio: HTMLAudioElement | null = null;
  private lastVoiceMs = 0;
  private lastFootstepMs = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.001) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
    return this.ctx;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
    if (this.specialAudio) {
      this.specialAudio.volume = this.muted ? 0 : Math.min(1, this.volume * 0.9);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusicLoopOnly();
      if (this.specialAudio) {
        this.specialAudio.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else if (this.specialLoopActive) {
      this.startSpecialMusic(false);
    } else if (this.currentTheme) {
      this.startMusic(this.currentTheme);
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startMusic(theme: MusicTheme) {
    this.specialLoopActive = false;
    if (this.specialAudio) {
      this.specialAudio.pause();
      this.specialAudio.currentTime = 0;
    }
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

  // Real "One More Time" track extracted from the Rayman Legends video, with synth fallback
  public startSpecialMusic(restart = false) {
    this.currentTheme = null;
    this.specialLoopActive = true;
    this.stopMusicLoopOnly();
    if (typeof window === 'undefined') return;

    if (typeof Audio !== 'undefined') {
      if (!this.specialAudio) {
        this.specialAudio = new Audio('/assets/one_more_time.m4a');
        this.specialAudio.loop = true;
        this.specialAudio.preload = 'auto';
      }
      if (restart) {
        try {
          this.specialAudio.currentTime = 0;
        } catch {
          // ignore if metadata not loaded yet
        }
      }
      this.specialAudio.volume = this.muted ? 0 : Math.min(1, this.volume * 0.9);
      if (this.muted) return;

      this.specialAudio.play().catch(() => {
        if (this.specialLoopActive && !this.muted) {
          this.startSpecialSynthFallback();
        }
      });
      return;
    }

    if (!this.muted) {
      this.startSpecialSynthFallback();
    }
  }

  public pauseSpecialMusic() {
    this.stopMusicLoopOnly();
    if (this.specialAudio) {
      this.specialAudio.pause();
    }
  }

  private startSpecialSynthFallback() {
    this.stopMusicLoopOnly();
    const stepMs = 122;
    const chordRoots = [293.66, 293.66, 293.66, 293.66, 329.63, 329.63, 369.99, 369.99];
    const leadMelody = [587.33, 0, 739.99, 0, 880, 0, 739.99, 659.25, 587.33, 0, 659.25, 739.99, 0, 880, 987.77, 880];
    this.musicStep = 0;

    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const step = this.musicStep % 16;
      const bar = Math.floor(this.musicStep / 16) % chordRoots.length;
      this.musicStep += 1;

      if (step % 4 === 0) {
        this.playTone(130, 44, 0.11, 'sine', 0.14);
      }
      if (step % 4 === 2) {
        this.playNoise(0.035, 0.025, 4200);
      }
      const root = chordRoots[bar];
      if (step % 2 === 0) {
        const bassFreq = step % 4 === 2 ? root * 0.5 : root * 0.25;
        this.playTone(bassFreq, bassFreq * 0.99, 0.1, 'sawtooth', 0.045);
      }
      if (step === 0 || step === 6 || step === 12) {
        this.playTone(root, root, 0.18, 'triangle', 0.03);
        this.playTone(root * 1.25, root * 1.25, 0.18, 'triangle', 0.025);
        this.playTone(root * 1.5, root * 1.5, 0.18, 'sine', 0.025);
      }
      const lead = leadMelody[step];
      if (lead > 0) {
        this.playTone(lead, lead * 1.005, 0.14, 'square', 0.022);
      }
    }, stepMs);
  }

  private stopMusicLoopOnly() {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public stopMusic() {
    this.currentTheme = null;
    this.specialLoopActive = false;
    this.stopMusicLoopOnly();
    if (this.specialAudio) {
      this.specialAudio.pause();
      try {
        this.specialAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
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
    if (!ctx || !this.masterGain) return;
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
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, volume: number, highpassHz = 900) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpassHz;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }

  public footstep(running = true) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const minInterval = running ? 175 : 270;
    if (now - this.lastFootstepMs < minInterval) return;
    this.lastFootstepMs = now;
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(115 * jitter, 58, 0.045, 'triangle', 0.04);
    this.playNoise(0.03, 0.018, 650);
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
    this.playTone(260, 85, 0.12, 'square', 0.11);
    this.playTone(420, 160, 0.09, 'sawtooth', 0.075, 0.02);
    this.playNoise(0.09, 0.045, 700);
  }

  public portalWarp() {
    this.playTone(220, 880, 0.36, 'sine', 0.11);
    this.playTone(330, 1320, 0.32, 'triangle', 0.08, 0.06);
  }

  public waterSplash() {
    this.playNoise(0.18, 0.05, 500);
    this.playTone(380, 160, 0.18, 'sine', 0.09);
  }

  public lumCollect(step = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const freq = scale[step % scale.length];
    this.playTone(freq, freq * 1.12, 0.09, 'sine', 0.075);
  }

  public rayitoEarned(index: number) {
    const base = 523.25 + index * 110;
    this.playTone(base, base * 1.5, 0.18, 'triangle', 0.12);
    this.playTone(base * 1.5, base * 2, 0.25, 'sine', 0.1, 0.09);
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

  // Spanish dubbing ("doblaje") for Pablito and Pablo
  public speakCharacterLine(hero: HeroId, cue: VoiceCue, force = false) {
    if (this.muted || !this.voiceEnabled || this.volume <= 0.02) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && now - this.lastVoiceMs < 2400) return;
    this.lastVoiceMs = now;

    // Expressive voice chirp (works even without OS TTS voices)
    if (hero === 'pablito') {
      this.playTone(540, 740, 0.08, 'triangle', 0.06);
      this.playTone(720, 880, 0.07, 'sine', 0.05, 0.07);
    } else {
      this.playTone(280, 380, 0.09, 'triangle', 0.06);
      this.playTone(360, 430, 0.08, 'sine', 0.05, 0.07);
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pool = VOICE_LINES[hero][cue];
    if (!pool || pool.length === 0) return;
    const line = pool[Math.floor(Math.random() * pool.length)];

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(line);
      const voices = window.speechSynthesis.getVoices();
      const esVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('es-mx')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('es'));
      if (esVoice) utter.voice = esVoice;
      utter.lang = esVoice?.lang || 'es-MX';
      utter.volume = Math.min(1, this.volume);
      utter.pitch = hero === 'pablito' ? 1.45 : 0.96;
      utter.rate = hero === 'pablito' ? 1.18 : 1.1;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis restrictions
    }
  }
}

export const sound = new SoundEngine();
