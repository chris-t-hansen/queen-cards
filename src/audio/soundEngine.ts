import { SoundMode } from '../ui/chrome';
import { noteToFreq, QUEEN_TRACKS, TrackId } from './tracks';

/**
 * Pure Web Audio API retro 1989 PC Speaker & AdLib-style sound + music synthesizer.
 * Zero external audio assets — 100% Google AI Studio compatible.
 */
class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private mode: SoundMode = 'adlib';
  private musicEnabled = true;

  private currentTrackId: TrackId | null = null;
  private stepIdx = 0;
  private musicTimer: number | null = null;

  setMode(mode: SoundMode): void {
    this.mode = mode;
    if (mode === 'off') {
      this.stopMusicTimer();
    } else if (this.musicEnabled && this.currentTrackId) {
      this.startMusicTimer();
    }
  }

  getMode(): SoundMode {
    return this.mode;
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusicTimer();
    } else if (this.mode !== 'off' && this.currentTrackId) {
      this.startMusicTimer();
    }
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  /**
   * Call on any user gesture to unlock Web Audio and kick off the active Queen soundtrack!
   */
  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && this.musicEnabled && this.mode !== 'off' && this.currentTrackId && !this.musicTimer) {
      this.startMusicTimer();
    }
  }

  /**
   * Switch background music to the specified Queen track (loops seamlessly).
   */
  playTrack(trackId: TrackId): void {
    if (this.currentTrackId === trackId) {
      if (this.musicEnabled && this.mode !== 'off' && !this.musicTimer) {
        this.startMusicTimer();
      }
      return;
    }
    this.currentTrackId = trackId;
    this.stepIdx = 0;
    this.stopMusicTimer();
    if (this.musicEnabled && this.mode !== 'off') {
      this.startMusicTimer();
    }
  }

  stopTrack(): void {
    this.currentTrackId = null;
    this.stopMusicTimer();
  }

  private stopMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startMusicTimer(): void {
    this.stopMusicTimer();
    if (!this.currentTrackId) return;
    const track = QUEEN_TRACKS[this.currentTrackId];
    if (!track) return;

    this.playMusicStep();
    this.musicTimer = window.setInterval(() => {
      this.playMusicStep();
    }, track.stepMs);
  }

  private playMusicStep(): void {
    if (!this.musicEnabled || this.mode === 'off' || !this.currentTrackId) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const track = QUEEN_TRACKS[this.currentTrackId];
    const step = track.steps[this.stepIdx % track.steps.length];
    this.stepIdx = (this.stepIdx + 1) % track.steps.length;

    const stepSec = track.stepMs / 1000;

    // 1. Lead melody (plays in both AdLib and PC Speaker modes!)
    const leadFreq = noteToFreq(step.lead);
    if (leadFreq) {
      const dur = stepSec * (step.leadDur ?? 1) * 0.92;
      if (this.mode === 'pcspeaker') {
        this.playTone(leadFreq, dur, 0, 0.045, 'square');
      } else {
        this.playTone(leadFreq, dur, 0, 0.042, 'triangle');
      }
    }

    // PC Speaker is authentically 1-channel monophonic!
    if (this.mode !== 'adlib') return;

    // 2. AdLib Bass voice
    const bassFreq = noteToFreq(step.bass);
    if (bassFreq) {
      this.playTone(bassFreq, stepSec * 0.9, 0, 0.045, 'sawtooth');
    }

    // 3. AdLib Harmony pad/chord tone
    const harmFreq = noteToFreq(step.harm);
    if (harmFreq) {
      this.playTone(harmFreq, stepSec * 0.85, 0, 0.022, 'triangle');
    }

    // 4. Retro percussion
    if (step.drum === 'K') {
      this.playKick(0.055);
    } else if (step.drum === 'S') {
      this.playNoiseBurst(0.075, 0, 0.038);
    } else if (step.drum === 'H') {
      this.playNoiseBurst(0.025, 0, 0.015);
    }
  }

  private playKick(gainVal: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  private ensureContext(): AudioContext | null {
    if (this.mode === 'off') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    delay = 0,
    gainVal = 0.09,
    waveOverride?: OscillatorType
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveOverride ?? (this.mode === 'pcspeaker' ? 'square' : 'triangle');
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);

    if (this.mode === 'adlib' && !waveOverride) {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(freq * 2, now);
      g2.gain.setValueAtTime(gainVal * 0.2, now);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.8);
      osc2.connect(g2);
      g2.connect(ctx.destination);
      osc2.start(now);
      osc2.stop(now + duration + 0.02);
    }
  }

  private playNoiseBurst(duration: number, delay = 0, gainVal = 0.07): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  playClick(): void {
    this.playTone(880, 0.035, 0, 0.06, 'square');
  }

  playCardDeal(): void {
    this.playNoiseBurst(0.04, 0, 0.05);
    this.playTone(320, 0.04, 0, 0.04, 'triangle');
  }

  playCardFlip(): void {
    this.playTone(520, 0.04, 0, 0.06);
    this.playTone(680, 0.045, 0.03, 0.05);
  }

  playPegClick(): void {
    this.playTone(760, 0.03, 0, 0.07, 'square');
    this.playTone(1040, 0.03, 0.025, 0.05, 'triangle');
  }

  playError(): void {
    this.playTone(170, 0.12, 0, 0.08, 'square');
    this.playTone(130, 0.16, 0.11, 0.08, 'square');
  }

  playStompClap(): void {
    this.playTone(95, 0.09, 0, 0.12, 'triangle');
    this.playTone(95, 0.09, 0.16, 0.12, 'triangle');
    this.playNoiseBurst(0.11, 0.34, 0.11);
  }

  playSplashFanfare(): void {
    const notes: Array<[number, number, number]> = [
      [261.63, 0.12, 0.0],
      [329.63, 0.12, 0.11],
      [392.0, 0.12, 0.22],
      [523.25, 0.24, 0.33],
    ];
    for (const [f, dur, d] of notes) {
      this.playTone(f, dur, d, 0.07);
    }
  }

  playWinFanfare(): void {
    const notes: Array<[number, number, number]> = [
      [349.23, 0.18, 0.0],
      [329.63, 0.14, 0.2],
      [349.23, 0.14, 0.36],
      [329.63, 0.2, 0.52],
      [261.63, 0.2, 0.74],
      [392.0, 0.4, 0.96],
    ];
    for (const [f, dur, d] of notes) {
      this.playTone(f, dur, d, 0.09);
    }
  }

  playRobbieSting(): void {
    this.playTone(311.13, 0.18, 0, 0.08, 'sawtooth');
    this.playTone(293.66, 0.18, 0.2, 0.08, 'sawtooth');
    this.playTone(277.18, 0.18, 0.4, 0.08, 'sawtooth');
    this.playTone(261.63, 0.36, 0.6, 0.09, 'sawtooth');
  }
}

export const soundEngine = new RetroSoundEngine();
