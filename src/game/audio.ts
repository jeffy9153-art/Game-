/**
 * Procedural Web Audio horror soundscape & SFX synthesizer.
 * Zero external audio assets required; cleanly unlocks on first user gesture.
 */
export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private tensionGain: GainNode | null = null;
  private tensionOsc: OscillatorNode | null = null;
  private muted = false;
  private started = false;
  private cricketTimer: number | null = null;
  private dogTimer: number | null = null;

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.22;
      this.ambientGain.connect(this.masterGain);

      // Continuous low night wind bed via filtered noise
      this.startNightWind();

      // Continuous proximity tension drone (frequency & gain rise as Pocong approaches)
      this.tensionGain = this.ctx.createGain();
      this.tensionGain.gain.value = 0.0;
      this.tensionGain.connect(this.masterGain);

      this.tensionOsc = this.ctx.createOscillator();
      this.tensionOsc.type = 'sawtooth';
      this.tensionOsc.frequency.value = 46;
      const droneFilter = this.ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 180;
      this.tensionOsc.connect(droneFilter);
      droneFilter.connect(this.tensionGain);
      this.tensionOsc.start();

      // Periodic Indonesian night crickets & distant village dog bark
      this.scheduleCrickets();
      this.scheduleDistantDog();
      this.started = true;
    } catch {
      // Fail gracefully if browser blocks audio
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.85, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public updateTension(threatLevel: number, active: boolean): void {
    if (!this.ctx || !this.tensionGain || !this.tensionOsc) return;
    const t = this.ctx.currentTime;
    const targetGain = active ? threatLevel * threatLevel * 0.26 : 0;
    const targetFreq = 44 + threatLevel * 38;
    this.tensionGain.gain.setTargetAtTime(targetGain, t, 0.12);
    this.tensionOsc.frequency.setTargetAtTime(targetFreq, t, 0.15);

    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(active ? 0.24 : 0.08, t, 0.2);
    }
  }

  private startNightWind(): void {
    if (!this.ctx || !this.ambientGain) return;
    const length = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.02 * white) / 1.02;
      last = data[i];
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.35;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambientGain);
    src.start();
  }

  private scheduleCrickets(): void {
    if (this.cricketTimer) window.clearTimeout(this.cricketTimer);
    this.cricketTimer = window.setTimeout(() => {
      if (this.ctx && this.ctx.state === 'running' && this.ambientGain && !this.muted) {
        this.playCricketChirp();
      }
      this.scheduleCrickets();
    }, 900 + Math.random() * 1900);
  }

  private playCricketChirp(): void {
    if (!this.ctx || !this.ambientGain) return;
    const t = this.ctx.currentTime;
    const baseFreq = 3900 + Math.random() * 650;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, t + i * 0.075);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.075);
      g.gain.linearRampToValueAtTime(0.045, t + i * 0.075 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.075 + 0.06);
      osc.connect(g);
      g.connect(this.ambientGain);
      osc.start(t + i * 0.075);
      osc.stop(t + i * 0.075 + 0.07);
    }
  }

  private scheduleDistantDog(): void {
    if (this.dogTimer) window.clearTimeout(this.dogTimer);
    this.dogTimer = window.setTimeout(() => {
      if (this.ctx && this.ctx.state === 'running' && this.ambientGain && !this.muted) {
        this.playDistantHowl();
      }
      this.scheduleDistantDog();
    }, 9000 + Math.random() * 12000);
  }

  private playDistantHowl(): void {
    if (!this.ctx || !this.ambientGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.35);
    osc.frequency.exponentialRampToValueAtTime(195, t + 1.4);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.ambientGain);
    osc.start(t);
    osc.stop(t + 1.6);
  }

  public playFootstep(sprinting: boolean, inPothole: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    const osc = this.ctx.createOscillator();
    osc.type = inPothole ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime((inPothole ? 210 : 120) * pitchJitter, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.08);

    const g = this.ctx.createGain();
    const vol = sprinting ? 0.2 : 0.11;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (inPothole ? 0.14 : 0.09));

    const filter = this.ctx.createBiquadFilter();
    filter.type = inPothole ? 'bandpass' : 'lowpass';
    filter.frequency.value = inPothole ? 680 : 280;

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playPocongHopThud(distance: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const atten = Math.max(0.04, Math.min(1, 1 - distance / 34));
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.22);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45 * atten, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  public playFlashlightClick(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.035);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  public playTeleportWhoosh(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.45);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  public playJumpscareSting(heavy = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const dur = heavy ? 0.95 : 0.45;
    const freqs = heavy ? [185, 196, 622, 880, 1245] : [311, 466, 740];

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * (0.96 + Math.random() * 0.08), t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.7, t + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(heavy ? 0.16 : 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    // Sub-bass horror boom
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, t);
    sub.frequency.exponentialRampToValueAtTime(28, t + dur);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(heavy ? 0.52 : 0.25, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(t);
    sub.stop(t + dur + 0.04);
  }

  public playVictoryChord(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.09);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.09);
      g.gain.linearRampToValueAtTime(0.14, t + i * 0.09 + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + i * 0.09);
      osc.stop(t + 1.9);
    });
  }

  public playCoinChime(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const freqs = [784, 1046.5];
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + idx * 0.065);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, t + idx * 0.065);
      g.gain.linearRampToValueAtTime(0.14, t + idx * 0.065 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.065 + 0.25);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + idx * 0.065);
      osc.stop(t + idx * 0.065 + 0.27);
    });
  }

  public playRevivePulse(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(196, t);
    osc.frequency.exponentialRampToValueAtTime(523.25, t + 0.35);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.58);
  }

  public dispose(): void {
    if (this.cricketTimer) window.clearTimeout(this.cricketTimer);
    if (this.dogTimer) window.clearTimeout(this.dogTimer);
    if (this.started && this.ctx) {
      void this.ctx.close();
    }
    this.ctx = null;
  }
}
