import type { BlockMaterialType } from '../core/types';

export type AudioClipKey =
  | 'sling_stretch_loop'
  | 'sling_release'
  | 'flight_wind_loop'
  | 'island_ambience_loop'
  | 'bird_launch_1'
  | 'power_sonic'
  | 'power_dash'
  | 'power_split'
  | 'power_bomb'
  | 'power_egg'
  | 'power_vortex'
  | 'spring_boing'
  | 'pig_oink'
  | 'pig_hit'
  | 'pig_pop'
  | 'wood_hit'
  | 'wood_break'
  | 'glass_hit'
  | 'glass_shatter'
  | 'stone_hit'
  | 'stone_break'
  | 'tnt_explode'
  | 'level_win';

export type AudioUiState = 'locked' | 'running' | 'muted';

/**
 * Spatial Web Audio manager:
 * - Pre-fetches raw WAV/OGG/MP3 bytes on startup (before AudioContext unlock)
 * - Unlocks cleanly on ANY pointerdown / click / keydown gesture
 * - Decodes buffers immediately once AudioContext is active (WAV-first, skips HTML fallbacks)
 * - Falls back to lightweight Web Audio synth if a clip is still decoding
 * - Supports 3D stereo panning, velocity-modulated flight wind, and island ambience
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private readonly rawBytes = new Map<AudioClipKey, ArrayBuffer>();
  private readonly buffers = new Map<AudioClipKey, AudioBuffer>();
  private noiseBuffer: AudioBuffer | null = null;
  private prefetchPromise: Promise<void> | null = null;
  private decodingStarted = false;

  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceGain: GainNode | null = null;

  private volume = 0.85;
  private muted = false;
  private lastStretchTime = 0;
  private lastHitTime = 0;
  private stateListener: ((state: AudioUiState) => void) | null = null;

  constructor() {
    this.prefetchPromise = this.prefetchManifestClips();
    this.bindGlobalUnlock();
  }

  public onStateChange(listener: (state: AudioUiState) => void): void {
    this.stateListener = listener;
    listener(this.getUiState());
  }

  public getUiState(): AudioUiState {
    if (this.muted) return 'muted';
    if (!this.ctx || this.ctx.state !== 'running') return 'locked';
    return 'running';
  }

  private emitState(): void {
    this.stateListener?.(this.getUiState());
  }

  private bindGlobalUnlock(): void {
    const handler = (): void => {
      this.unlock();
    };
    window.addEventListener('pointerdown', handler, { capture: true, passive: true });
    window.addEventListener('click', handler, { capture: true, passive: true });
    window.addEventListener('keydown', handler, { capture: true, passive: true });
  }

  private async prefetchManifestClips(): Promise<void> {
    const base = import.meta.env.BASE_URL;
    try {
      const res = await fetch(`${base}audio/manifest.json`);
      if (!res.ok) return;
      const data = (await res.json()) as { clips?: AudioClipKey[] };
      const available = data.clips ?? [];
      await Promise.all(available.map((k) => this.fetchRawClip(k)));
      if (this.ctx) {
        void this.decodeAllPrefetched();
      }
    } catch {
      // Fallback synth will still work
    }
  }

  private async fetchRawClip(key: AudioClipKey): Promise<void> {
    const base = import.meta.env.BASE_URL;
    for (const ext of ['wav', 'ogg', 'mp3']) {
      try {
        const res = await fetch(`${base}audio/${key}.${ext}`);
        if (!res.ok) continue;
        const ct = res.headers.get('content-type') ?? '';
        // Skip Vite SPA HTML fallback
        if (ct.includes('text/html')) continue;
        const arr = await res.arrayBuffer();
        if (arr.byteLength < 64) continue;
        this.rawBytes.set(key, arr);
        return;
      } catch {
        // Try next extension
      }
    }
  }

  private async decodeAllPrefetched(): Promise<void> {
    if (!this.ctx || this.decodingStarted) return;
    this.decodingStarted = true;
    if (this.prefetchPromise) {
      await this.prefetchPromise;
    }
    const entries = [...this.rawBytes.entries()];
    await Promise.all(
      entries.map(async ([key, arr]) => {
        if (!this.ctx || this.buffers.has(key)) return;
        try {
          const decoded = await this.ctx.decodeAudioData(arr.slice(0));
          this.buffers.set(key, decoded);
        } catch {
          // Ignore malformed audio file
        }
      }),
    );
    this.startIslandAmbience();
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.ctx.onstatechange = () => this.emitState();
      void this.decodeAllPrefetched();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.startIslandAmbience();
        this.emitState();
      });
    } else {
      this.emitState();
    }
  }

  public setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
  }

  public toggleMute(): boolean {
    this.unlock();
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
    this.emitState();
    return this.muted;
  }

  /** Plays a crisp confirmation chime when clicking Enable Sound */
  public playUnlockChime(): void {
    this.muted = false;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.value = this.volume;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t = now + i * 0.08;
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.24);
    });
    this.emitState();
  }

  private startIslandAmbience(): void {
    if (!this.ctx || !this.masterGain || this.ambienceSource) return;
    if (this.ctx.state !== 'running') return;
    const buf = this.buffers.get('island_ambience_loop');
    if (!buf) return;
    this.ambienceSource = this.ctx.createBufferSource();
    this.ambienceSource.buffer = buf;
    this.ambienceSource.loop = true;
    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.2;
    this.ambienceSource.connect(this.ambienceGain);
    this.ambienceGain.connect(this.masterGain);
    this.ambienceSource.start();
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private playBufferIfLoaded(
    key: AudioClipKey,
    gainVal = 0.8,
    rate = 1.0,
    worldX = 0,
  ): boolean {
    if (!this.ctx || !this.masterGain) return false;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const buf = this.buffers.get(key);
    if (!buf) return false;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;

    const g = this.ctx.createGain();
    g.gain.value = gainVal;
    src.connect(g);

    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, worldX / 12));
      g.connect(panner);
      panner.connect(this.masterGain);
    } else {
      g.connect(this.masterGain);
    }

    src.start();
    return true;
  }

  public playStretchTick(power: number): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (now - this.lastStretchTime < 0.08) return;
    this.lastStretchTime = now;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 115 + power * 140;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, now + 0.055);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playLaunch(pitchScale = 1.0): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const playedSling = this.playBufferIfLoaded('sling_release', 0.9, 0.96 + Math.random() * 0.08);
    this.playBufferIfLoaded('bird_launch_1', 0.8, pitchScale);
    if (playedSling) return;

    const now = this.ctx.currentTime;
    const twang = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    twang.type = 'sawtooth';
    twang.frequency.setValueAtTime(140, now);
    twang.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    twang.connect(g);
    g.connect(this.masterGain);
    twang.start(now);
    twang.stop(now + 0.19);
  }

  public updateFlightWind(speed: number, active: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    if (!active || speed < 1.5) {
      if (this.windGain) {
        this.windGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
      return;
    }

    if (!this.windSource) {
      const buf = this.buffers.get('flight_wind_loop') ?? this.noiseBuffer;
      if (!buf) return;
      this.windSource = this.ctx.createBufferSource();
      this.windSource.buffer = buf;
      this.windSource.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 480;
      this.windFilter.Q.value = 1.0;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0001;

      this.windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      this.windSource.start();
    }

    const norm = Math.min(1, speed / 34);
    this.windFilter?.frequency.setTargetAtTime(320 + norm * 1750, now, 0.06);
    this.windGain?.gain.setTargetAtTime(0.1 + norm * 0.42, now, 0.06);
  }

  public stopFlightWind(): void {
    this.updateFlightWind(0, false);
  }

  public playMaterialImpact(
    material: BlockMaterialType,
    broken: boolean,
    intensity: number,
    worldX = 0,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (!broken && now - this.lastHitTime < 0.045) return;
    this.lastHitTime = now;

    const clip: AudioClipKey =
      material === 'glass'
        ? broken
          ? 'glass_shatter'
          : 'glass_hit'
        : material === 'stone'
          ? broken
            ? 'stone_break'
            : 'stone_hit'
          : material === 'tnt'
            ? 'tnt_explode'
            : broken
              ? 'wood_break'
              : 'wood_hit';

    const gain = Math.min(0.95, 0.3 + intensity * 0.65);
    if (this.playBufferIfLoaded(clip, gain, 0.9 + Math.random() * 0.22, worldX)) return;

    // Fallback synth if buffer still decoding
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = material === 'glass' ? 'sine' : material === 'stone' ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(material === 'glass' ? 1900 : material === 'stone' ? 90 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(material === 'glass' ? 900 : 50, now + 0.14);
    g.gain.setValueAtTime(gain * 0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playExplosion(worldX = 0): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.playBufferIfLoaded('tnt_explode', 0.98, 0.94 + Math.random() * 0.12, worldX)) return;
    if (this.noiseBuffer) {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(60, now + 0.55);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.65, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.62);
    }
  }

  public playSpringBoing(worldX = 0): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.playBufferIfLoaded('spring_boing', 0.92, 0.96 + Math.random() * 0.08, worldX)) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.25);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playPigOink(worldX = 0): void {
    if (!this.ctx || !this.masterGain) return;
    this.playBufferIfLoaded('pig_oink', 0.48, 0.88 + Math.random() * 0.28, worldX);
  }

  public playPigHit(worldX = 0): void {
    if (!this.ctx || !this.masterGain) return;
    this.playBufferIfLoaded('pig_hit', 0.78, 0.92 + Math.random() * 0.18, worldX);
  }

  public playPigPop(worldX = 0): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.playBufferIfLoaded('pig_pop', 0.95, 0.95 + Math.random() * 0.12, worldX)) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.1);
    g.gain.setValueAtTime(0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playPower(kind: 'sonic' | 'dash' | 'split' | 'bomb' | 'egg' | 'vortex', worldX = 0): void {
    if (!this.ctx || !this.masterGain) return;
    const keyMap: Record<typeof kind, AudioClipKey> = {
      sonic: 'power_sonic',
      dash: 'power_dash',
      split: 'power_split',
      bomb: 'power_bomb',
      egg: 'power_egg',
      vortex: 'power_vortex',
    };
    if (this.playBufferIfLoaded(keyMap[kind], 0.95, 1.0, worldX)) return;
    if (kind === 'bomb') this.playExplosion(worldX);
  }

  public playVictory(): void {
    if (!this.ctx || !this.masterGain) return;
    this.playBufferIfLoaded('level_win', 0.88);
  }
}
