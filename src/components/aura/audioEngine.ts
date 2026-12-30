import type { PhaseTrack } from "./types";

type AudioCtor = typeof AudioContext;

interface ChordPalette {
  roots: number[][];
}

// Warm ambient / lo-fi jazz chord voicings in Hz (major 7 / minor 9 / sus2).
const MAJOR_WARM: ChordPalette = {
  roots: [
    [130.81, 164.81, 196.0, 246.94], // Cmaj7
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [110.0, 164.81, 196.0, 246.94], // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
  ],
};

const MINOR_CALM: ChordPalette = {
  roots: [
    [110.0, 130.81, 164.81, 196.0], // Am7
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [130.81, 155.56, 196.0, 233.08], // Cm7 (gentle color)
    [164.81, 196.0, 246.94, 293.66], // Em7
  ],
};

const NOCTURNAL_SUS: ChordPalette = {
  roots: [
    [98.0, 146.83, 196.0, 220.0], // Gsus2
    [110.0, 164.81, 220.0, 246.94], // Asus2
    [87.31, 130.81, 174.61, 196.0], // Fsus2
    [130.81, 196.0, 246.94, 261.63], // Cmaj7(no3)
  ],
};

function selectChordPalette(track: PhaseTrack, isRecalibrated: boolean): ChordPalette {
  if (isRecalibrated || track.energy < 0.25) return NOCTURNAL_SUS;
  if (track.valence >= 0.56) return MAJOR_WARM;
  return MINOR_CALM;
}

function getSafeAudioContextCtor(): AudioCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    AudioContext?: AudioCtor;
    webkitAudioContext?: AudioCtor;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/**
 * SSR-safe Web Audio API procedural ambient/lo-fi chord-pad synthesizer.
 * Maps phase audio features (BPM, energy, valence, lyricalDensity, recalibration)
 * to filtered triangle + sine voices, a slow breathing LFO, and an optional muted pulse.
 */
export class AuraAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private padGains: GainNode[] = [];
  private chordTimer: number | null = null;
  private pulseTimer: number | null = null;

  private muted = false;
  private playing = false;
  private currentTrack: PhaseTrack | null = null;
  private currentRecalibrated = false;
  private chordStep = 0;

  private ensureGraph(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = getSafeAudioContextCtor();
    if (!Ctor) return null;

    try {
      const ctx = new Ctor();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 520;
      filter.Q.value = 0.7;

      const master = ctx.createGain();
      master.gain.value = 0.0001;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      filter.connect(master);
      master.connect(ctx.destination);

      // 4 warm chord voices (paired triangle & sine for organic texture).
      const padOscs: OscillatorNode[] = [];
      const padGains: GainNode[] = [];
      const freqs = NOCTURNAL_SUS.roots[0];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.value = f;
        osc.detune.value = idx === 1 ? -4 : idx === 2 ? 4 : 0;

        const vg = ctx.createGain();
        vg.gain.value = idx === 0 ? 0.28 : 0.18;

        osc.connect(vg);
        vg.connect(filter);
        osc.start();

        padOscs.push(osc);
        padGains.push(vg);
      });

      this.ctx = ctx;
      this.filter = filter;
      this.masterGain = master;
      this.lfo = lfo;
      this.lfoGain = lfoGain;
      this.padOscs = padOscs;
      this.padGains = padGains;
      return ctx;
    } catch {
      return null;
    }
  }

  private clearSchedulers(): void {
    if (typeof window === "undefined") return;
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.pulseTimer !== null) {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
  }

  private targetGainForTrack(track: PhaseTrack, isRecalibrated: boolean): number {
    if (this.muted || !this.playing) return 0.0001;
    const base = 0.065 + track.energy * 0.055;
    return isRecalibrated ? base * 0.78 : base;
  }

  private targetCutoffForTrack(track: PhaseTrack, isRecalibrated: boolean): number {
    const vocalLift =
      track.lyricalDensity === "none"
        ? 0
        : track.lyricalDensity === "low"
          ? 120
          : track.lyricalDensity === "medium"
            ? 260
            : 380;
    const raw = 290 + track.energy * 480 + track.valence * 210 + vocalLift;
    const calibrated = isRecalibrated ? raw * 0.68 : raw;
    return Math.max(240, Math.min(1450, calibrated));
  }

  private applyChord(palette: ChordPalette, rampSec = 1.6): void {
    const ctx = this.ctx;
    if (!ctx || !this.padOscs.length) return;
    const now = ctx.currentTime;
    const chord = palette.roots[this.chordStep % palette.roots.length];
    this.padOscs.forEach((osc, i) => {
      const freq = chord[i] ?? chord[0];
      osc.frequency.cancelScheduledValues(now);
      osc.frequency.setValueAtTime(Math.max(40, osc.frequency.value), now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + rampSec);
    });
  }

  private triggerSoftPulse(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.playing || this.muted || ctx.state !== "running") return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.16);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.26);
    } catch {
      // Ignore transient scheduling issues.
    }
  }

  private startSchedulers(track: PhaseTrack, isRecalibrated: boolean): void {
    this.clearSchedulers();
    if (typeof window === "undefined") return;

    const safeBpm = Math.max(48, Math.min(150, track.bpm || 72));
    const beatMs = (60 / safeBpm) * 1000;
    const palette = selectChordPalette(track, isRecalibrated);

    this.applyChord(palette, 1.2);
    const barMs = Math.max(3200, Math.min(8200, beatMs * 8));
    this.chordTimer = window.setInterval(() => {
      this.chordStep = (this.chordStep + 1) % palette.roots.length;
      this.applyChord(palette, 1.8);
    }, barMs);

    // Subtle muted kick/pulse only for higher-energy, non-recalibrated tracks.
    if (track.energy > 0.65 && !isRecalibrated) {
      const pulseInterval = Math.max(360, beatMs);
      this.pulseTimer = window.setInterval(() => {
        this.triggerSoftPulse();
      }, pulseInterval);
    }
  }

  public play(track: PhaseTrack, isRecalibrated = false): void {
    if (typeof window === "undefined") return;
    this.currentTrack = track;
    this.currentRecalibrated = isRecalibrated;
    this.playing = true;

    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || !this.filter) return;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {
        // Autoplay policy may keep context suspended until next user gesture.
      });
    }

    const now = ctx.currentTime;
    const targetGain = this.targetGainForTrack(track, isRecalibrated);
    const targetCutoff = this.targetCutoffForTrack(track, isRecalibrated);

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetGain, now, 0.28);

    this.filter.frequency.cancelScheduledValues(now);
    this.filter.frequency.setTargetAtTime(targetCutoff, now, 0.35);

    if (this.lfo && this.lfoGain) {
      const lfoHz = isRecalibrated ? 0.08 : 0.1 + track.energy * 0.12;
      this.lfo.frequency.setTargetAtTime(lfoHz, now, 0.4);
      this.lfoGain.gain.setTargetAtTime(isRecalibrated ? 60 : 85 + track.energy * 90, now, 0.4);
    }

    this.startSchedulers(track, isRecalibrated);
  }

  public updateTrack(track: PhaseTrack, isRecalibrated = false): void {
    if (typeof window === "undefined") return;
    this.currentTrack = track;
    this.currentRecalibrated = isRecalibrated;
    if (!this.playing) return;
    this.play(track, isRecalibrated);
  }

  public pause(): void {
    this.playing = false;
    this.clearSchedulers();
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.22);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    const target =
      this.playing && this.currentTrack
        ? this.targetGainForTrack(this.currentTrack, this.currentRecalibrated)
        : 0.0001;
    this.masterGain.gain.setTargetAtTime(target, now, 0.18);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public dispose(): void {
    this.playing = false;
    this.clearSchedulers();
    const ctx = this.ctx;
    this.ctx = null;
    this.masterGain = null;
    this.filter = null;
    this.lfo = null;
    this.lfoGain = null;
    this.padOscs = [];
    this.padGains = [];
    if (ctx) {
      ctx.close().catch(() => {
        // Ignore close errors on already-closed contexts.
      });
    }
  }
}

let singletonEngine: AuraAudioEngine | null = null;

export function getAudioEngine(): AuraAudioEngine {
  if (!singletonEngine) {
    singletonEngine = new AuraAudioEngine();
  }
  return singletonEngine;
}
