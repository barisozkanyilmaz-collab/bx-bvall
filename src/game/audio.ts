class ArcadeAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('kinetik_dx_muted');
        if (saved === 'true') {
          this.muted = true;
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      localStorage.setItem('kinetik_dx_muted', String(mute));
    } catch {
      // Ignore storage errors
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay: number = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playPaddleHit(): void {
    this.playTone(260, 390, 0.075, 'triangle', 0.14);
  }

  public playWallHit(): void {
    this.playTone(180, 140, 0.045, 'sine', 0.08);
  }

  public playBrickBreak(combo: number): void {
    const base = 360 + Math.min(combo, 10) * 42;
    this.playTone(base, base * 1.35, 0.09, 'square', 0.08);
  }

  public playBrickArmorHit(): void {
    this.playTone(540, 420, 0.06, 'triangle', 0.11);
  }

  public playSteelClink(): void {
    this.playTone(880, 720, 0.055, 'sine', 0.09);
  }

  public playExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.playTone(130, 38, 0.28, 'sawtooth', 0.18);

    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playPowerUp(isHazard: boolean): void {
    if (isHazard) {
      this.playTone(300, 160, 0.16, 'sawtooth', 0.09);
      this.playTone(220, 120, 0.18, 'sawtooth', 0.08, 0.08);
    } else {
      this.playTone(440, 660, 0.09, 'triangle', 0.11, 0);
      this.playTone(660, 880, 0.12, 'triangle', 0.11, 0.07);
    }
  }

  public playLaser(): void {
    this.playTone(960, 320, 0.08, 'sawtooth', 0.06);
  }

  public playLifeLost(): void {
    this.playTone(340, 190, 0.16, 'sawtooth', 0.12, 0);
    this.playTone(210, 95, 0.28, 'sawtooth', 0.12, 0.14);
  }

  public playLevelClear(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.03, 0.15, 'triangle', 0.12, idx * 0.09);
    });
  }
}

export const arcadeAudio = new ArcadeAudioEngine();
