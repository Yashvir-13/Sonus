/**
 * Practice Audio Engine
 *
 * Lightweight, zero-dependency Web Audio synthesizer providing:
 * 1. High-precision Metronome click track (authentic wooden click downbeat/upbeat).
 * 2. Acoustic Guitar Physical Modeling (Karplus-Strong string synthesis, directional strum sweep, pluck transients).
 * 3. Acoustic Piano Multi-Partial Synthesis (inharmonic multi-partials, hammer strike attack, dual-stage decay, damper release).
 * 4. Granular Melody, Harmony, Arpeggio, and Strum scheduling with exact note lengths.
 * 5. Safe lifecycle management (browser gesture unlocking & cleanup).
 */

import { playDigitalClick, playWoodenClick, type WoodenClickOptions } from './metronome'

export { playDigitalClick, playWoodenClick, type WoodenClickOptions }

const NOTE_SEMITONES: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1,
  D: 2, 'D#': 3, Eb: 3,
  E: 4,
  F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8,
  A: 9, 'A#': 10, Bb: 10,
  B: 11,
}

export function parsePitchToMidi(pitch: string | number): number {
  if (typeof pitch === 'number') {
    return Math.round(pitch)
  }
  const match = pitch.trim().match(/^([A-Ga-g])([#bB]?)(-?\d+)$/)
  if (!match) return 60 // Middle C default
  const letter = match[1].toUpperCase()
  const accidental = match[2] ? match[2].toLowerCase() : ''
  const octave = parseInt(match[3], 10)
  const key = `${letter}${accidental}`
  const semitone = NOTE_SEMITONES[key] ?? NOTE_SEMITONES[letter] ?? 0
  return (octave + 1) * 12 + semitone
}

export function midiToFreq(midi: number, concertPitchHz = 440): number {
  return concertPitchHz * Math.pow(2, (midi - 69) / 12)
}

export const DEFAULT_CHORD_PITCHES: Record<string, number[]> = {
  C: [48, 52, 55, 60, 64],       // C3, E3, G3, C4, E4
  G: [43, 47, 50, 55, 59, 67],   // G2, B2, D3, G3, B3, G4
  D: [50, 57, 62, 66],           // D3, A3, D4, F#4
  A: [45, 52, 57, 61, 64],       // A2, E3, A3, C#4, E4
  E: [40, 47, 52, 56, 59, 64],   // E2, B2, E3, G#3, B3, E4
  Am: [45, 52, 57, 60, 64],      // A2, E3, A3, C4, E4
  Em: [40, 47, 52, 55, 59, 64],  // E2, B2, E3, G3, B3, E4
  Dm: [50, 57, 62, 65],          // D3, A3, D4, F4
  F: [41, 48, 53, 57, 60, 65],   // F2, C3, F3, A3, C4, F4
  Bm: [47, 54, 59, 62, 66],      // B2, F#3, B3, D4, F#4
  B7: [47, 51, 57, 59, 63],      // B2, D#3, A3, B3, D#4
  E7: [40, 47, 50, 56, 59, 64],  // E2, B2, D3, G#3, B3, E4
  D7: [50, 57, 60, 66],          // D3, A3, C4, F#4
  G7: [43, 47, 50, 53, 59, 67],  // G2, B2, D3, F3, B3, G4
  Am7: [45, 52, 55, 60, 64],     // A2, E3, G3, C4, E4
  Cmaj7: [48, 52, 55, 59, 64],   // C3, E3, G3, B3, E4
  Cm: [48, 51, 55, 60, 63],      // C3, Eb3, G3, C4, Eb4
  Fm: [41, 48, 53, 56, 60],      // F2, C3, F3, Ab3, C4
  Eb: [51, 55, 58, 63, 67],      // Eb3, G3, Bb3, Eb4, G4
  Ab: [44, 51, 56, 60, 63],      // Ab2, Eb3, Ab3, C4, Eb4
  Bb: [46, 53, 58, 62, 65],      // Bb2, F3, Bb3, D4, F4
  Bb7: [46, 53, 56, 58, 62],     // Bb2, F3, Ab3, Bb3, D4
  Gmaj7: [43, 50, 54, 59, 66],   // G2, D3, F#3, B3, F#4
  Dmaj7: [50, 57, 61, 66],       // D3, A3, C#4, F#4
  Gm: [43, 50, 55, 58, 62],      // G2, D3, G3, Bb3, D4
}

// ============================================================================
// Karplus-Strong Physical Modeling String Synthesizer
// ============================================================================

export interface KarplusStrongOptions {
  /** String decay damping factor alpha [0.990, 0.996]. Defaults to pitch-adaptive curve. */
  damping?: number
  /** Plectrum pluck smoothing factor [0..0.4]. Higher = softer finger, lower = sharp pick. */
  pluckSmoothing?: number
}

/**
 * Pure DSP synthesis of a vibrating string via the Karplus-Strong physical model.
 * Produces a normalized Float32Array suitable for loading into an AudioBuffer.
 *
 * @param pitchOrFreq Fundamental frequency of string in Hz or pitch string (e.g. 220, 82.4, "E2").
 * @param durationSec Duration of synthesized audio in seconds.
 * @param velocityOrSampleRate Velocity [0..1] or Sample Rate (Hz).
 * @param sampleRateOrVelocity Sample Rate (Hz) or Velocity [0..1].
 * @param options Optional overrides for damping and pluck sharpness.
 */
export function generateKarplusStrongBuffer(
  pitchOrFreq: number | string,
  durationSec = 1.2,
  velocityOrSampleRate?: number,
  sampleRateOrVelocity?: number,
  options?: KarplusStrongOptions
): Float32Array {
  let sampleRate = 44100
  let velocity = 0.7
  const opts = options

  if (typeof velocityOrSampleRate === 'number') {
    if (velocityOrSampleRate >= 1000) {
      sampleRate = velocityOrSampleRate
      if (typeof sampleRateOrVelocity === 'number') {
        velocity = sampleRateOrVelocity
      }
    } else {
      velocity = velocityOrSampleRate
      if (typeof sampleRateOrVelocity === 'number') {
        sampleRate = sampleRateOrVelocity
      }
    }
  }

  let freq = 440
  if (typeof pitchOrFreq === 'string') {
    freq = midiToFreq(parsePitchToMidi(pitchOrFreq))
  } else if (typeof pitchOrFreq === 'number') {
    freq = pitchOrFreq
  }

  const safeSampleRate = Math.max(8000, sampleRate)
  const safeFreq = Math.max(20, Math.min(safeSampleRate / 2.1, freq))
  const numSamples = Math.max(1, Math.floor(durationSec * safeSampleRate))
  const out = new Float32Array(numSamples)

  // 1. Exact fractional delay length = fs / f0 - 0.5
  // Half-sample delay (0.5) compensates for the 2-point averaging filter phase delay,
  // and linear fractional interpolation prevents +/-25 cent detuning on high frets.
  const exactDelay = Math.max(2.0, safeSampleRate / safeFreq - 0.5)
  const N = Math.max(2, Math.floor(exactDelay))
  const frac = exactDelay - N

  // 2. Frequency-calibrated damping alpha:
  //    Warm bass decay on wound strings (<= 180 Hz), balanced sustain on treble chord strings (200-450 Hz)
  //    so top-string 3rds (e.g. F#4/F4 in D/Dm) remain distinct beside open lower strings,
  //    and natural high-frequency damping above 450 Hz.
  const clampedFreq = Math.max(60, Math.min(1200, safeFreq))
  let defaultAlpha: number
  if (clampedFreq <= 180) {
    defaultAlpha = 0.9957 - 0.0005 * ((clampedFreq - 60) / 120)
  } else if (clampedFreq <= 450) {
    const t = Math.sin((Math.PI * (clampedFreq - 180)) / (450 - 180))
    defaultAlpha = 0.9952 + 0.0028 * t
  } else {
    defaultAlpha = Math.max(0.990, 0.9952 - 0.0022 * Math.min(1.0, (clampedFreq - 450) / 350))
  }
  const alpha = opts?.damping ?? Math.max(0.990, Math.min(0.9982, defaultAlpha))

  const pluckSmoothing = opts?.pluckSmoothing ?? 0.22

  // 3. Initial excitation: deterministic seeded excitation with physical windowing
  // Uses a fixed, deterministic pseudo-random seed per note frequency to eliminate random timbre
  // jitter so repeated plucks sound 100% identical and acoustic reference pitch is perfectly stable.
  let dcSum = 0
  // 31-bit LCG seeded deterministically by pitch/frequency
  let seed = (Math.round(safeFreq * 1000) ^ 0x4b5a) & 0x7fffffff
  if (seed === 0) seed = 1234567

  const initLen = Math.min(numSamples, N + 2)
  for (let i = 0; i < initLen; i++) {
    // Half-sine window eliminates edge boundary clicks
    const window = Math.sin((Math.PI * (i + 0.5)) / initLen)
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    const noise = ((seed / 0x7fffffff) * 2.0 - 1.0) * window
    out[i] = noise
    dcSum += noise
  }

  // Remove DC bias
  const dcMean = dcSum / initLen
  for (let i = 0; i < initLen; i++) {
    out[i] -= dcMean
  }

  // 1-pole plectrum filter for realistic pick stiffness
  let prevExc = out[0]
  for (let i = 1; i < initLen; i++) {
    out[i] = (1 - pluckSmoothing) * out[i] + pluckSmoothing * prevExc
    prevExc = out[i]
  }

  // 4. Feedback loop with fractional-delay linear interpolation
  // Higher harmonics decay exponentially faster than the fundamental.
  for (let n = initLen; n < numSamples; n++) {
    const p0 = out[n - N]
    const p1 = n - N - 1 >= 0 ? out[n - N - 1] : out[0]
    const p2 = n - N - 2 >= 0 ? out[n - N - 2] : p1
    const avg0 = 0.5 * (p0 + p1)
    const avg1 = 0.5 * (p1 + p2)
    out[n] = alpha * ((1 - frac) * avg0 + frac * avg1)
  }

  // 5. Smooth 10ms tail fade-out, velocity scaling, and soft headroom clamp
  const tailFade = Math.min(numSamples, Math.floor(0.01 * safeSampleRate))
  const gainScale = Math.min(0.9, velocity * 0.75)
  for (let i = 0; i < numSamples; i++) {
    const tailEnv = i >= numSamples - tailFade ? (numSamples - i) / tailFade : 1.0
    out[i] = Math.max(-1.0, Math.min(1.0, out[i] * gainScale * tailEnv))
  }

  return out
}

// ============================================================================
// Multi-Partial Additive Piano Synthesis with Hammer Strike & Dispersion
// ============================================================================

// Stiffness constants (inharmonicity)
export const INHARMONICITY_B_TREBLE_MID = 0.00015
export const INHARMONICITY_B_BASS = 0.00035

// Harmonics count (satisfies >= 5 requirement)
export const PIANO_HARMONICS_COUNT = 6

// Amplitude weights: A_k = 1 / (k^1.2)
export const PIANO_HARMONIC_WEIGHTS = [
  1.0,                     // k = 1 (Fundamental)
  1 / Math.pow(2, 1.2),    // k = 2 (~0.435)
  1 / Math.pow(3, 1.2),    // k = 3 (~0.268)
  1 / Math.pow(4, 1.2),    // k = 4 (~0.189)
  1 / Math.pow(5, 1.2),    // k = 5 (~0.145)
  1 / Math.pow(6, 1.2),    // k = 6 (~0.116)
]

/**
 * Pure DSP synthesis of a piano note using inharmonic multi-partial additive synthesis,
 * felt hammer strike attack transient, dual-stage decay, and smooth damper release.
 *
 * Supports flexible argument orders:
 * - (pitch, durationSec, velocity, isBass, sampleRate)
 * - (sampleRate, midi, durationSec, velocity, isBass)
 */
export function generatePianoNoteBuffer(
  pitchOrSampleRate: number | string,
  durationSecOrMidi: number | string = 1.0,
  velocityOrDurationSec = 0.7,
  isBassOrVelocity: boolean | number = false,
  sampleRateOrIsBass: number | boolean = 44100,
  concertPitchHz = 440
): Float32Array {
  let sampleRate = 44100
  let pitch: number | string = 60
  let durationSec = 1.0
  let velocity = 0.7
  let isBass = false

  if (typeof pitchOrSampleRate === 'number' && pitchOrSampleRate >= 8000) {
    // Called as (sampleRate, midi, durationSec, velocity, isBass)
    sampleRate = pitchOrSampleRate
    pitch =
      typeof durationSecOrMidi === 'number' || typeof durationSecOrMidi === 'string'
        ? durationSecOrMidi
        : 60
    durationSec = typeof velocityOrDurationSec === 'number' ? velocityOrDurationSec : 1.0
    velocity = typeof isBassOrVelocity === 'number' ? isBassOrVelocity : 0.7
    isBass = typeof sampleRateOrIsBass === 'boolean' ? sampleRateOrIsBass : false
  } else {
    // Called as (pitch, durationSec, velocity, isBass, sampleRate)
    pitch = pitchOrSampleRate
    durationSec = typeof durationSecOrMidi === 'number' ? durationSecOrMidi : 1.0
    velocity = typeof velocityOrDurationSec === 'number' ? velocityOrDurationSec : 0.7
    isBass = typeof isBassOrVelocity === 'boolean' ? isBassOrVelocity : false
    sampleRate = typeof sampleRateOrIsBass === 'number' ? sampleRateOrIsBass : 44100
  }

  let midi = 60
  let f0 = 261.63
  if (typeof pitch === 'string') {
    midi = parsePitchToMidi(pitch)
    f0 = midiToFreq(midi, concertPitchHz)
  } else if (typeof pitch === 'number') {
    if (pitch <= 127) {
      midi = Math.round(pitch)
      f0 = midiToFreq(midi, concertPitchHz)
    } else {
      f0 = pitch
      midi = Math.round(69 + 12 * Math.log2(pitch / concertPitchHz))
    }
  }

  const isBassNote = isBass || midi < 48
  const B = isBassNote ? INHARMONICITY_B_BASS : INHARMONICITY_B_TREBLE_MID

  const partialFreqs: number[] = []
  const partialAmps: number[] = []
  const partialDecays: number[] = []

  // Base decay tau_0 (seconds) scaled to note duration and pitch
  const pitchDamping = Math.max(0.6, 1.0 - (midi - 36) / 120)
  const tau0 = Math.max(0.6, durationSec * 0.75 * pitchDamping)

  let totalWeight = 0
  for (let k = 1; k <= PIANO_HARMONICS_COUNT; k++) {
    // Inharmonicity dispersion: f_k = k * f0 * sqrt(1 + B * k^2)
    const fk = k * f0 * Math.sqrt(1 + B * k * k)
    if (fk >= sampleRate * 0.48) break

    let ak = PIANO_HARMONIC_WEIGHTS[k - 1]
    if (isBassNote && k === 1) {
      ak *= 1.30 // Boost deep bass fundamental resonance
    }
    const tauK = tau0 / (1 + 0.4 * (k - 1))

    partialFreqs.push(fk)
    partialAmps.push(ak)
    partialDecays.push(tauK)
    totalWeight += ak
  }

  // Normalize partial amplitudes to avoid clipping
  const stringScale = (isBassNote ? 0.75 : 0.80) * Math.min(1.0, Math.max(0.1, velocity))
  const normFactor = totalWeight > 0 ? stringScale / totalWeight : 1.0
  for (let i = 0; i < partialAmps.length; i++) {
    partialAmps[i] *= normFactor
  }

  // Buffer allocation: note duration + 60ms damper release
  const releaseSec = 0.06
  const totalDuration = durationSec + releaseSec
  const totalSamples = Math.max(1, Math.floor(totalDuration * sampleRate))
  const buffer = new Float32Array(totalSamples)

  // Hammer strike attack transient (subtle 3ms felt thump)
  const hammerSec = 0.003
  const hammerSamples = Math.min(totalSamples, Math.floor(hammerSec * sampleRate))
  const hammerCutoffHz = 1400
  const hpBeta = 1.0 / (1.0 + (2.0 * Math.PI * hammerCutoffHz) / sampleRate)
  let prevNoise = 0
  let prevHpOutput = 0
  const hammerPeak = 0.035 * velocity
  let noiseSeed = (midi * 7919) % 65536

  // Sample computation loop with 8ms attack ramp and 60ms damper release
  const attackSec = 0.008
  const attackSamples = Math.max(1, Math.floor(attackSec * sampleRate))
  const sustainSamples = Math.floor(durationSec * sampleRate)
  const releaseSamples = Math.max(1, totalSamples - sustainSamples)

  for (let n = 0; n < totalSamples; n++) {
    const t = n / sampleRate

    // Multi-partial inharmonic summation with dual-stage decay
    let stringSample = 0
    for (let i = 0; i < partialFreqs.length; i++) {
      const fk = partialFreqs[i]
      const ak = partialAmps[i]
      const tauK = partialDecays[i]

      // Dual-stage exponential decay: 70% prompt sound + 30% aftersound
      const promptDecay = Math.exp(-t / tauK)
      const aftersoundDecay = Math.exp(-t / (tauK * 2.5))
      const env = 0.70 * promptDecay + 0.30 * aftersoundDecay

      const phase = (i * Math.PI) / 4
      stringSample += ak * env * Math.sin(2 * Math.PI * fk * t + phase)
    }

    // Global envelope: smooth sin^2 attack and cos^2 damper release to exact 0.0
    let globalEnv = 1.0
    if (n < attackSamples) {
      const attackPhase = (Math.PI / 2) * (n / attackSamples)
      globalEnv = Math.sin(attackPhase) * Math.sin(attackPhase)
    } else if (n >= sustainSamples) {
      const relIdx = n - sustainSamples
      const relPhase = (Math.PI / 2) * (relIdx / releaseSamples)
      globalEnv = Math.cos(relPhase) * Math.cos(relPhase)
    }

    let sampleVal = stringSample * globalEnv

    // Hammer strike transient (first 5ms)
    if (n < hammerSamples) {
      noiseSeed = (noiseSeed * 1103515245 + 12345) & 0x7fffffff
      const rawNoise = (noiseSeed / 0x7fffffff) * 2.0 - 1.0
      const hpNoise = hpBeta * (prevHpOutput + rawNoise - prevNoise)
      prevNoise = rawNoise
      prevHpOutput = hpNoise

      const hammerEnv = Math.exp(-t / 0.0015)
      // Transient respects attack envelope to guarantee clean start at 0.0
      const hammerAttack = n < attackSamples ? Math.sin((Math.PI / 2) * (n / attackSamples)) : 1.0
      sampleVal += hpNoise * hammerPeak * hammerEnv * hammerAttack
    }

    // Exact 0.0 at final sample
    if (n === totalSamples - 1) {
      buffer[n] = 0.0
    } else {
      buffer[n] = Math.max(-1.0, Math.min(1.0, sampleVal))
    }
  }

  return buffer
}

// ============================================================================
// Practice Audio Engine Class
// ============================================================================

export class PracticeAudioEngine {
  private ctx: AudioContext | null = null
  private isUnlocked = false
  private concertPitchHz = 440
  private metronomeSound: 'wooden' | 'digital' = 'wooden'
  private activeGains: Set<GainNode> = new Set()
  private activeSources: Set<AudioBufferSourceNode> = new Set()
  private activeScheduledSources: Set<{ stop: (when?: number) => void }> = new Set()
  private pluckBufferCache: Map<string, AudioBuffer> = new Map()
  private pianoBufferCache: Map<string, AudioBuffer> = new Map()
  private guitarStringCache: Map<string, AudioBuffer> = new Map()

  public setConcertPitchHz(hz: number): void {
    const safeHz = Number.isFinite(hz) && hz >= 380 && hz <= 480 ? hz : 440
    if (safeHz !== this.concertPitchHz) {
      this.concertPitchHz = safeHz
      this.pluckBufferCache.clear()
      this.pianoBufferCache.clear()
      this.guitarStringCache.clear()
    }
  }

  public getConcertPitchHz(): number {
    return this.concertPitchHz
  }

  public setMetronomeSound(sound: 'wooden' | 'digital'): void {
    this.metronomeSound = sound === 'digital' ? 'digital' : 'wooden'
  }

  private registerGain(gain: GainNode | null): GainNode | null {
    if (!gain) return null
    this.activeGains.add(gain)
    return gain
  }

  private registerSource(source: AudioBufferSourceNode): AudioBufferSourceNode {
    this.activeSources.add(source)
    try {
      source.addEventListener(
        'ended',
        () => {
          this.activeSources.delete(source)
        },
        { once: true }
      )
    } catch {
      // headless test mock fallback
    }
    return source
  }

  /**
   * Immediately silences and cleans up all actively sounding and scheduled audio nodes.
   * Uses a smooth 15ms gain fade to eliminate zero-crossing pops and clicks.
   */
  public stopAllSounds(): void {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    for (const gain of this.activeGains) {
      try {
        gain.gain.cancelScheduledValues(now)
        gain.gain.setValueAtTime(gain.gain.value, now)
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.015)
      } catch {
        // Gain already disconnected or ramp failed
      }
    }
    for (const src of this.activeSources) {
      try {
        src.stop(now + 0.02)
      } catch {
        // Source already ended or stopped
      }
    }
    for (const src of this.activeScheduledSources) {
      try {
        src.stop(now + 0.02)
      } catch {
        // Scheduled source already stopped
      }
    }
    this.activeGains.clear()
    this.activeSources.clear()
    this.activeScheduledSources.clear()
  }

  private resolveStartTime(ctx: AudioContext, explicitTime?: number): number {
    if (explicitTime !== undefined) {
      return Math.max(0, explicitTime)
    }
    // Leave a tiny 35ms runway when AudioContext is resuming from suspended state so Beat 1 isn't clipped
    return ctx.state === 'suspended' ? ctx.currentTime + 0.035 : ctx.currentTime
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtxClass) return null
      try {
        this.ctx = new AudioCtxClass()
      } catch {
        return null
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && this.isUnlocked) {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  public unlock(): void {
    this.isUnlocked = true
    const ctx = this.getContext()
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
  }

  public getCurrentTime(): number {
    return this.getContext()?.currentTime ?? 0
  }

  /**
   * Play an authentic wooden metronome click.
   * @param isDownbeat True for beat 1 of measure (higher pitch & distinct woodblock timbre).
   * @param time Optional audio timeline timestamp for lookahead scheduling.
   */
  public playClick(
    isDownbeat = false,
    time?: number,
    options?: Pick<WoodenClickOptions, 'gainScale' | 'cavityHz'>
  ): void {
    const ctx = this.getContext()
    if (!ctx) return
    const targetTime = this.resolveStartTime(ctx, time)
    const clickOptions: WoodenClickOptions = {
      isDownbeat,
      time: targetTime,
      gainScale: options?.gainScale,
      cavityHz: options?.cavityHz,
      onNodesCreated: (gains, sources) => {
        gains.forEach((g) => this.registerGain(g))
        sources.forEach((s) => this.activeScheduledSources.add(s))
      },
    }
    if (this.metronomeSound === 'digital') {
      playDigitalClick(ctx, clickOptions)
    } else {
      playWoodenClick(ctx, clickOptions)
    }
  }

  /**
   * Synthesize a single plucked guitar string using Karplus-Strong physical modeling.
   * @param pitch MIDI number or scientific pitch string (e.g. 60 or "E4").
   * @param durationSec Duration in seconds for string sustain.
   * @param velocity Relative volume scale [0..1].
   */
  public playGuitarPluck(
    pitch: string | number,
    durationSec = 1.2,
    velocity = 0.7,
    time?: number
  ): void {
    const ctx = this.getContext()
    if (!ctx) return

    try {
      const midi = parsePitchToMidi(pitch)
      const freq = midiToFreq(midi, this.concertPitchHz)
      const sampleRate = ctx.sampleRate || 44100
      const startTime = this.resolveStartTime(ctx, time)

      // Guard against incomplete test mocks in headless environments
      if (
        typeof ctx.createBuffer !== 'function' ||
        typeof ctx.createBufferSource !== 'function'
      ) {
        return
      }

      // Cache reference pluck AudioBuffers so repeated clicks are guaranteed to reuse
      // the exact same buffer and produce 100% deterministic acoustic reference sound.
      const cacheKey = `${pitch}_${freq.toFixed(2)}_${durationSec}_${sampleRate}_${velocity.toFixed(2)}_${this.concertPitchHz}`
      let audioBuffer = this.pluckBufferCache.get(cacheKey)
      if (!audioBuffer) {
        const samples = generateKarplusStrongBuffer(freq, durationSec, sampleRate, velocity)
        audioBuffer = ctx.createBuffer(1, samples.length, sampleRate)
        audioBuffer.getChannelData(0).set(samples)
        this.pluckBufferCache.set(cacheKey, audioBuffer)
      }

      const source = ctx.createBufferSource()
      this.registerSource(source)
      source.buffer = audioBuffer

      // Gain node for pluck volume
      const gainNode = typeof ctx.createGain === 'function' ? ctx.createGain() : null
      if (gainNode) {
        this.registerGain(gainNode)
        gainNode.gain.setValueAtTime(1.0, startTime)
      }

      // Acoustic body resonance filter (gentle acoustic warmth adapted to string fundamental)
      const bodyFilter = typeof ctx.createBiquadFilter === 'function' ? ctx.createBiquadFilter() : null
      if (bodyFilter) {
        bodyFilter.type = 'peaking'
        const resonanceFreq = Math.min(350, Math.max(70, freq))
        bodyFilter.frequency.setValueAtTime(resonanceFreq, startTime)
        bodyFilter.Q.setValueAtTime(1.0, startTime)
        bodyFilter.gain.setValueAtTime(1.5, startTime)
      }

      // High frequency rolloff simulating soundboard absorption
      const highFilter = typeof ctx.createBiquadFilter === 'function' ? ctx.createBiquadFilter() : null
      if (highFilter) {
        highFilter.type = 'lowpass'
        highFilter.frequency.setValueAtTime(Math.min(6000, Math.max(2500, freq * 6)), startTime)
      }

      let lastNode: any = source
      if (gainNode) {
        lastNode.connect(gainNode)
        lastNode = gainNode
      }
      if (bodyFilter) {
        lastNode.connect(bodyFilter)
        lastNode = bodyFilter
      }
      if (highFilter) {
        lastNode.connect(highFilter)
        lastNode = highFilter
      }
      lastNode.connect(ctx.destination)

      source.start(startTime)
    } catch {
      // AudioContext unavailable
    }
  }

  /**
   * Schedules individual fingerpicked or flatpicked guitar string notes across the measure.
   * Uses Karplus-Strong physical modeling with realistic string ringout.
   */
  public schedulePluckedNotes(
    notes: Array<{
      beatOffset: number
      string?: number
      fret?: number | string
      pitch: number | string
      duration?: number
      technique?: string
    }>,
    baseTime: number,
    secondsPerBeat: number
  ): void {
    notes.forEach((n) => {
      const targetTime = baseTime + n.beatOffset * secondsPerBeat
      const isMute = n.fret === 'x' || n.technique === 'mute'
      if (isMute) {
        this.playClick(false, targetTime)
        return
      }
      const durSec = Math.max(0.2, (n.duration ?? 1.0) * secondsPerBeat * 1.5)
      const isBass = (n.string ?? 1) >= 4
      const velocity = isBass ? 0.8 : 0.68
      this.playGuitarPluck(n.pitch, durSec, velocity, targetTime)
    })
  }

  /**
   * Synthesize a realistic guitar strum across multiple strings with directional sweep
   * and Karplus-Strong physical modeling on each string.
   *
   * @param pitches Array of MIDI numbers or pitch strings.
   * @param direction 'down' (low to high string sweep) or 'up' (high to low sweep).
   * @param isAccented Whether this strum has dynamic accent.
   * @param durationSec Total ringing duration in seconds.
   * @param time Scheduled AudioContext timestamp in seconds.
   * @param sweepStepSec Optional inter-string sweep stagger in seconds (e.g. 0.032s for educational strums).
   */
  public playGuitarStrum(
    pitches: (string | number)[],
    direction: 'down' | 'up' = 'down',
    isAccented = false,
    durationSec = 2.0,
    time?: number,
    sweepStepSec?: number
  ): void {
    const ctx = this.getContext()
    if (!ctx) return

    const parsedMidis = pitches.map(parsePitchToMidi).sort((a, b) => a - b)
    if (parsedMidis.length === 0) return

    try {
      const now = this.resolveStartTime(ctx, time)
      const sampleRate = ctx.sampleRate || 44100
      // Order strings based on strum direction
      const strumPitches = direction === 'down' ? parsedMidis : parsedMidis.toReversed()
      const sweepStep = sweepStepSec ?? (isAccented ? 0.004 : 0.006) // 4ms (accented) or 6ms (normal)
      const velocity = isAccented ? 0.85 : 0.65

      if (
        typeof ctx.createBuffer !== 'function' ||
        typeof ctx.createBufferSource !== 'function'
      ) {
        return
      }

      // Master gain node to prevent clipping across polyphonic strings (0.85 / sqrt(M))
      const masterGain = ctx.createGain()
      this.registerGain(masterGain)
      masterGain.gain.setValueAtTime(0.85 / Math.sqrt(strumPitches.length), now)

      // Shared acoustic guitar body resonance filter
      const bodyFilter = typeof ctx.createBiquadFilter === 'function' ? ctx.createBiquadFilter() : null
      if (bodyFilter) {
        bodyFilter.type = 'lowpass'
        bodyFilter.frequency.setValueAtTime(isAccented ? 4500 : 3500, now)
        bodyFilter.frequency.exponentialRampToValueAtTime(1200, now + durationSec)
        masterGain.connect(bodyFilter)
        bodyFilter.connect(ctx.destination)
      } else {
        masterGain.connect(ctx.destination)
      }

      strumPitches.forEach((midi, idx) => {
        const stringDelay = idx * sweepStep
        const noteStart = now + stringDelay
        const ringDuration = Math.max(0.2, durationSec - stringDelay)
        const freq = midiToFreq(midi, this.concertPitchHz)

        // Cache or synthesize physical string buffer to eliminate main-thread stutter
        const cacheKey = `${midi}_${ringDuration.toFixed(2)}_${velocity.toFixed(1)}_${sampleRate}_${this.concertPitchHz}`
        let audioBuffer = this.guitarStringCache.get(cacheKey)
        if (!audioBuffer) {
          const samples = generateKarplusStrongBuffer(freq, ringDuration, sampleRate, velocity)
          audioBuffer = ctx.createBuffer(1, samples.length, sampleRate)
          audioBuffer.getChannelData(0).set(samples)
          if (this.guitarStringCache.size < 512) {
            this.guitarStringCache.set(cacheKey, audioBuffer)
          }
        }

        const source = ctx.createBufferSource()
        this.registerSource(source)
        source.buffer = audioBuffer

        const stringGain = ctx.createGain()
        this.registerGain(stringGain)
        stringGain.gain.setValueAtTime(1.0, noteStart)

        source.connect(stringGain)
        stringGain.connect(masterGain)

        source.start(noteStart)
      })
    } catch {
      // AudioContext unavailable
    }
  }

  /**
   * Synthesize an acoustic piano note using inharmonic multi-partial additive synthesis,
   * felt hammer strike attack transient, dual-stage exponential decay, and smooth damper release.
   *
   * @param pitch MIDI number or scientific pitch string (e.g. 60 or "C4").
   * @param durationSec Note length in seconds until damper release.
   * @param velocity Dynamic touch velocity [0..1].
   * @param isBass Whether this is a deep bass note (enhances fundamental resonance).
   * @param time Scheduled AudioContext timestamp in seconds.
   */
  public playPianoNote(
    pitch: string | number,
    durationSec = 1.0,
    velocity = 0.7,
    isBass = false,
    time?: number
  ): void {
    const ctx = this.getContext()
    if (!ctx) return

    try {
      const now = this.resolveStartTime(ctx, time)
      const midi = parsePitchToMidi(pitch)
      const sampleRate = ctx.sampleRate || 44100

      // 1. Guard against incomplete test mocks in headless environments
      if (
        typeof ctx.createBuffer !== 'function' ||
        typeof ctx.createBufferSource !== 'function'
      ) {
        return
      }

      // 2. Cache-accelerated multi-partial inharmonic AudioBuffer lookup (O(1) memory pointer)
      const durKey = durationSec.toFixed(2)
      const velKey = velocity.toFixed(1)
      const cacheKey = `${midi}_${durKey}_${velKey}_${isBass ? '1' : '0'}_${sampleRate}_${this.concertPitchHz}`

      let audioBuffer = this.pianoBufferCache.get(cacheKey)
      if (!audioBuffer) {
        const pcmData = generatePianoNoteBuffer(
          midi,
          durationSec,
          velocity,
          isBass,
          sampleRate,
          this.concertPitchHz
        )
        audioBuffer = ctx.createBuffer(1, pcmData.length, sampleRate)
        const channelData = audioBuffer.getChannelData(0)
        channelData.set(pcmData)
        if (this.pianoBufferCache.size < 512) {
          this.pianoBufferCache.set(cacheKey, audioBuffer)
        }
      }

      // 3. Connect to AudioBufferSourceNode
      const source = ctx.createBufferSource()
      this.registerSource(source)
      source.buffer = audioBuffer

      // Gain node
      const noteGain = typeof ctx.createGain === 'function' ? ctx.createGain() : null
      if (noteGain) {
        this.registerGain(noteGain)
        noteGain.gain.setValueAtTime(1.0, now)
      }

      // 4. Subtle acoustic soundboard lowpass warmth filter
      const soundboardFilter = typeof ctx.createBiquadFilter === 'function' ? ctx.createBiquadFilter() : null
      if (soundboardFilter) {
        soundboardFilter.type = 'lowpass'
        soundboardFilter.frequency.setValueAtTime(isBass ? 1800 : 4200, now)
      }

      let lastNode: any = source
      if (noteGain) {
        lastNode.connect(noteGain)
        lastNode = noteGain
      }
      if (soundboardFilter) {
        lastNode.connect(soundboardFilter)
        lastNode = soundboardFilter
      }
      lastNode.connect(ctx.destination)

      source.start(now)
    } catch {
      // AudioContext unavailable or suspended
    }
  }

  /**
   * Synthesize a piano voicing separating left-hand bass notes and right-hand chord keys.
   */
  public playPianoVoicing(
    lhPitches: (string | number)[],
    rhPitches: (string | number)[],
    durationSec = 2.0,
    velocity = 0.7,
    time?: number
  ): void {
    lhPitches.forEach((p) => {
      this.playPianoNote(p, durationSec, velocity * 1.1, true, time)
    })
    rhPitches.forEach((p) => {
      this.playPianoNote(p, durationSec, velocity * 0.9, false, time)
    })
  }

  /**
   * Schedules a multi-event rhythmic guitar strumming pattern across the measure.
   */
  public scheduleStrumPattern(
    pitches: (string | number)[],
    strumEvents: Array<{ beatOffset: number; direction?: 'down' | 'up' | 'rest' | 'mute'; accent?: boolean }>,
    baseTime: number,
    secondsPerBeat: number,
    durationSec = 1.4
  ): void {
    strumEvents.forEach((evt) => {
      if (evt.direction === 'rest') return
      const targetTime = baseTime + evt.beatOffset * secondsPerBeat
      const isAccent = evt.accent ?? false
      const dir = evt.direction === 'up' ? 'up' : 'down'
      this.playGuitarStrum(pitches, dir, isAccent, durationSec, targetTime)
    })
  }

  /**
   * Schedules right-hand or polyphonic melodic note events across the measure.
   */
  public schedulePianoNotes(
    notes: Array<{ pitch: string | number; beatOffset: number; duration?: number; clef?: string }>,
    baseTime: number,
    secondsPerBeat: number,
    velocity = 0.75
  ): void {
    notes.forEach((n) => {
      const targetTime = baseTime + n.beatOffset * secondsPerBeat
      const dur = Math.max(0.15, (n.duration ?? 1.0) * secondsPerBeat * 0.95)
      const midi = typeof n.pitch === 'number' ? n.pitch : parsePitchToMidi(n.pitch)
      const isBass = n.clef === 'bass' || midi < 60
      const noteVel = isBass ? 0.85 : velocity
      this.playPianoNote(n.pitch, dur, noteVel, isBass, targetTime)
    })
  }

  /**
   * Schedules authentic piano accompaniment (e.g. 3/4 Boom-Chick-Chick or 4/4 ballads) across the measure.
   */
  public schedulePianoAccompaniment(
    lhPitches: (string | number)[],
    rhPitches: (string | number)[],
    beatsPerMeasure: number,
    baseTime: number,
    secondsPerBeat: number
  ): void {
    const safeLh = Array.isArray(lhPitches) ? lhPitches : []
    const safeRh = Array.isArray(rhPitches) ? rhPitches : []

    // Beat 1: Bass root
    safeLh.forEach((p) => {
      this.playPianoNote(p, secondsPerBeat * 1.8, 0.85, true, baseTime)
    })

    if (beatsPerMeasure === 3) {
      // 3/4 Waltz Boom-Chick-Chick: chords struck on beat 2 and beat 3
      for (let b = 1; b < 3; b++) {
        const chordTime = baseTime + b * secondsPerBeat
        safeRh.forEach((p) => {
          this.playPianoNote(p, secondsPerBeat * 0.85, 0.65, false, chordTime)
        })
      }
    } else {
      // 4/4 or other meter: accompaniment chords on subsequent beats
      for (let b = 1; b < beatsPerMeasure; b++) {
        const chordTime = baseTime + b * secondsPerBeat
        safeRh.forEach((p) => {
          this.playPianoNote(p, secondsPerBeat * 0.9, 0.6, false, chordTime)
        })
      }
    }
  }

  /**
   * Universal chord playback supporting guitar and piano models and exact measure durations.
   * @param chordName Name of chord (e.g. 'G', 'Am', 'D').
   * @param expectedPitches Optional array of MIDI numbers or pitch strings.
   * @param durationSec Duration in seconds (full duration of chord).
   * @param instrument 'guitar' or 'piano'.
   */
  public playChord(
    chordName: string,
    expectedPitches?: (string | number)[],
    durationSec = 2.0,
    instrument: 'guitar' | 'piano' = 'guitar',
    time?: number
  ): void {
    let pitches = expectedPitches
    if (!pitches || pitches.length === 0) {
      pitches = DEFAULT_CHORD_PITCHES[chordName] || [60, 64, 67]
    }

    if (instrument === 'guitar') {
      this.playGuitarStrum(pitches, 'down', true, durationSec, time)
    } else {
      // Split into bass (lowest pitch) and treble chord
      const sorted = pitches.map(parsePitchToMidi).sort((a, b) => a - b)
      const bass = sorted.slice(0, 1)
      const rh = sorted.slice(1)
      this.playPianoVoicing(bass, rh.length > 0 ? rh : bass, durationSec, 0.7, time)
    }
  }

  public dispose(): void {
    this.stopAllSounds()
    this.pluckBufferCache.clear()
    this.pianoBufferCache.clear()
    this.guitarStringCache.clear()
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {})
      this.ctx = null
    }
    this.isUnlocked = false
  }
}
