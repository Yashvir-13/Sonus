import { describe, it, expect } from 'vitest'
import {
  generateKarplusStrongBuffer,
  PracticeAudioEngine,
} from '../practice-audio-engine'

function computeWindowRms(samples: Float32Array, startSec: number, endSec: number, sr: number): number {
  const s = Math.max(0, Math.floor(startSec * sr))
  const e = Math.min(samples.length, Math.floor(endSec * sr))
  if (e <= s) return 0
  let sumSq = 0
  for (let i = s; i < e; i++) {
    const v = samples[i] ?? 0
    sumSq += v * v
  }
  return Math.sqrt(sumSq / (e - s))
}

describe('Karplus-Strong Treble Presence & Expressive Strum Audit', () => {
  const sr = 44100

  it('maintains clear treble 3rd energy (F#4 / F4) relative to open bass string (D3) while preserving E2 >= 3x E5 tail', () => {
    const d3 = generateKarplusStrongBuffer(146.83, 2.0, sr, 0.7)
    const fSharp4 = generateKarplusStrongBuffer(369.99, 2.0, sr, 0.7)
    const f4 = generateKarplusStrongBuffer(349.23, 2.0, sr, 0.7)

    // Over the perceptive chord bloom window (0.15s - 0.65s), top-string F#4/F4 must retain >= 35% of D3 RMS
    const d3BloomRms = computeWindowRms(d3, 0.15, 0.65, sr)
    const fSharp4BloomRms = computeWindowRms(fSharp4, 0.15, 0.65, sr)
    const f4BloomRms = computeWindowRms(f4, 0.15, 0.65, sr)

    expect(fSharp4BloomRms).toBeGreaterThanOrEqual(d3BloomRms * 0.35)
    expect(f4BloomRms).toBeGreaterThanOrEqual(d3BloomRms * 0.35)

    // Strictly preserve bass-vs-treble physics decay invariant (E2 tail >= 3.0x E5 tail)
    const e2 = generateKarplusStrongBuffer(82.41, 2.0, sr, 0.7)
    const e5 = generateKarplusStrongBuffer(659.25, 2.0, sr, 0.7)
    const e2Tail = computeWindowRms(e2, 0.8, 1.2, sr)
    const e5Tail = computeWindowRms(e5, 0.8, 1.2, sr)
    expect(e2Tail).toBeGreaterThanOrEqual(e5Tail * 3.0)
  })

  it('supports custom sweepStepSec in playGuitarStrum so educational chord strums clearly separate top-string 3rds', () => {
    const startTimes: number[] = []
    class MockContext {
      currentTime = 1.0
      sampleRate = 44100
      state = 'running'
      destination = {}
      createGain() {
        return {
          gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, cancelScheduledValues: () => {}, value: 1 },
          connect: () => {},
        }
      }
      createBiquadFilter() {
        return {
          type: 'lowpass',
          frequency: { value: 2200, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
          Q: { value: 0.7, setValueAtTime: () => {} },
          gain: { value: 0, setValueAtTime: () => {} },
          connect: () => {},
        }
      }
      createDynamicsCompressor() {
        return {
          threshold: { value: -12, setValueAtTime: () => {} },
          knee: { value: 10, setValueAtTime: () => {} },
          ratio: { value: 3, setValueAtTime: () => {} },
          attack: { value: 0.005, setValueAtTime: () => {} },
          release: { value: 0.1, setValueAtTime: () => {} },
          connect: () => {},
        }
      }
      createBuffer(channels: number, length: number, sampleRate = 44100) {
        const ch = Array.from({ length: channels }, () => new Float32Array(length))
        return {
          numberOfChannels: channels,
          length,
          sampleRate,
          duration: length / sampleRate,
          getChannelData: (i: number) => ch[i]!,
        }
      }
      createBufferSource() {
        return {
          buffer: null,
          connect: () => {},
          start: (when?: number) => {
            if (typeof when === 'number') startTimes.push(when)
          },
          stop: () => {},
          disconnect: () => {},
        }
      }
      close() {
        return Promise.resolve()
      }
    }

    const prevGlobalCtx = (globalThis as Record<string, unknown>).AudioContext
    const prevWinCtx = (window as unknown as Record<string, unknown>).AudioContext
    ;(globalThis as Record<string, unknown>).AudioContext = MockContext
    ;(window as unknown as Record<string, unknown>).AudioContext = MockContext
    try {
      const engine = new PracticeAudioEngine()
      engine.playGuitarStrum([50, 57, 62, 66], 'down', true, 2.0, 2.0, 0.035)
      expect(startTimes).toHaveLength(4)
      expect(startTimes[0]).toBeCloseTo(2.0, 4)
      expect(startTimes[1]).toBeCloseTo(2.035, 4)
      expect(startTimes[2]).toBeCloseTo(2.07, 4)
      expect(startTimes[3]).toBeCloseTo(2.105, 4)
      engine.dispose()
    } finally {
      ;(globalThis as Record<string, unknown>).AudioContext = prevGlobalCtx
      ;(window as unknown as Record<string, unknown>).AudioContext = prevWinCtx
    }
  })
})
