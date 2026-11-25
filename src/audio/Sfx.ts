/**
 * Synthesized sound effects (Web Audio). No audio files, no music.
 *
 * The AudioContext is created on the first key press or click (`unlock`), as browsers require a user
 * gesture before audio can start. Until then `play` does nothing.
 *
 * To use recorded sounds later, replace the body of `play` for a name with a buffer playback; the game
 * only calls `play(name)`.
 */
export type SfxName =
  | 'shoot'
  | 'shootSpread'
  | 'enemyShoot'
  | 'hit'
  | 'explode'
  | 'explodeBig'
  | 'playerDie'
  | 'dive'
  | 'powerup'
  | 'weaponUp'
  | 'extraLife'
  | 'shield'
  | 'shieldHit'
  | 'bomb'
  | 'levelStart'
  | 'levelClear'
  | 'bossWarning'
  | 'gameOver'
  | 'menuMove'
  | 'menuSelect';

interface ToneOptions {
  type: OscillatorType;
  from: number;
  to?: number;
  duration: number;
  gain: number;
  delay?: number;
  attack?: number;
}

interface NoiseOptions {
  duration: number;
  gain: number;
  filterFrom: number;
  filterTo?: number;
  delay?: number;
  type?: BiquadFilterType;
}

/** Minimum time between two plays of the same sound, ms (avoids stacking when many things happen). */
const THROTTLE_MS: Partial<Record<SfxName, number>> = {
  shoot: 60,
  shootSpread: 60,
  enemyShoot: 90,
  hit: 40,
  explode: 45,
  dive: 250,
  shieldHit: 80,
  menuMove: 40,
};

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private readonly lastPlayed = new Map<SfxName, number>();
  private muted = false;
  private volume = 0.35;

  /** Creates or resumes the AudioContext. Call from a user gesture (key press, click). */
  unlock(): void {
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext as typeof AudioContext | undefined;
        if (!Ctor) return;
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
        this.applyVolume();
        this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch (error) {
      console.warn('Audio is not available', error);
      this.ctx = null;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyVolume();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    this.applyVolume();
  }

  play(name: SfxName): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted || ctx.state !== 'running') return;
    const now = performance.now();
    const throttle = THROTTLE_MS[name] ?? 0;
    if (throttle > 0 && now - (this.lastPlayed.get(name) ?? -Infinity) < throttle) return;
    this.lastPlayed.set(name, now);

    switch (name) {
      case 'shoot':
        this.tone({ type: 'square', from: 1300, to: 500, duration: 0.07, gain: 0.08 });
        break;
      case 'shootSpread':
        this.tone({ type: 'sawtooth', from: 900, to: 300, duration: 0.09, gain: 0.07 });
        break;
      case 'enemyShoot':
        this.tone({ type: 'triangle', from: 520, to: 260, duration: 0.12, gain: 0.08 });
        break;
      case 'hit':
        this.tone({ type: 'square', from: 300, to: 180, duration: 0.05, gain: 0.07 });
        break;
      case 'explode':
        this.noise({ duration: 0.28, gain: 0.32, filterFrom: 2400, filterTo: 200 });
        this.tone({ type: 'sine', from: 160, to: 50, duration: 0.25, gain: 0.18 });
        break;
      case 'explodeBig':
        this.noise({ duration: 0.9, gain: 0.5, filterFrom: 1800, filterTo: 80 });
        this.tone({ type: 'sine', from: 120, to: 30, duration: 0.8, gain: 0.35 });
        break;
      case 'playerDie':
        this.noise({ duration: 1.1, gain: 0.5, filterFrom: 3000, filterTo: 100 });
        this.tone({ type: 'sawtooth', from: 440, to: 40, duration: 1, gain: 0.18 });
        break;
      case 'dive':
        this.tone({ type: 'sine', from: 1400, to: 500, duration: 0.45, gain: 0.05 });
        break;
      case 'powerup':
        this.arpeggio([660, 880, 1100], 0.06, 'triangle', 0.12);
        break;
      case 'weaponUp':
        this.arpeggio([523, 659, 784, 1046], 0.06, 'square', 0.08);
        break;
      case 'extraLife':
        this.arpeggio([784, 988, 1175, 1568, 1175, 1568], 0.08, 'triangle', 0.14);
        break;
      case 'shield':
        this.tone({ type: 'sine', from: 300, to: 900, duration: 0.35, gain: 0.14 });
        break;
      case 'shieldHit':
        this.tone({ type: 'sine', from: 900, to: 600, duration: 0.08, gain: 0.08 });
        break;
      case 'bomb':
        this.noise({ duration: 1.2, gain: 0.55, filterFrom: 600, filterTo: 60, type: 'lowpass' });
        this.tone({ type: 'sine', from: 90, to: 25, duration: 1.1, gain: 0.4 });
        break;
      case 'levelStart':
        this.arpeggio([392, 523, 659], 0.09, 'triangle', 0.12);
        break;
      case 'levelClear':
        this.arpeggio([523, 659, 784, 1046, 784, 1046], 0.09, 'square', 0.07);
        break;
      case 'bossWarning':
        for (let i = 0; i < 3; i++) {
          this.tone({ type: 'sawtooth', from: 220, to: 180, duration: 0.3, gain: 0.12, delay: i * 0.42 });
        }
        break;
      case 'gameOver':
        this.arpeggio([392, 330, 262, 196], 0.22, 'triangle', 0.16);
        break;
      case 'menuMove':
        this.tone({ type: 'square', from: 700, duration: 0.04, gain: 0.05 });
        break;
      case 'menuSelect':
        this.arpeggio([660, 990], 0.06, 'square', 0.07);
        break;
    }
  }

  private applyVolume(): void {
    if (this.master && this.ctx) {
      this.master.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  private arpeggio(notes: readonly number[], step: number, type: OscillatorType, gain: number): void {
    notes.forEach((freq, i) => this.tone({ type, from: freq, duration: step * 1.4, gain, delay: i * step }));
  }

  private tone(o: ToneOptions): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + (o.delay ?? 0);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = o.type;
    osc.frequency.setValueAtTime(o.from, t0);
    if (o.to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + o.duration);
    const attack = o.attack ?? 0.005;
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(o.gain, t0 + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + o.duration);
    osc.connect(amp).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + o.duration + 0.02);
  }

  private noise(o: NoiseOptions): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noiseBuffer) return;
    const t0 = ctx.currentTime + (o.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = o.type ?? 'lowpass';
    filter.frequency.setValueAtTime(o.filterFrom, t0);
    if (o.filterTo !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, o.filterTo), t0 + o.duration);
    }
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(o.gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + o.duration);
    src.connect(filter).connect(amp).connect(this.master);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + o.duration + 0.02);
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
}
