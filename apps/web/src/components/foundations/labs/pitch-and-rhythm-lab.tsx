import React, { useEffect, useRef, useState } from 'react'
import type { PracticeAudioEngine } from '@/lib/audio/practice-audio-engine'
import { PianoKeyboardDiagram } from '@/components/practice/piano-keyboard-diagram'
import {
  RHYTHM_FIGURES,
  getMeterSpec,
  midiToScientificPitch,
  renderRhythmFigureSvg,
  type RhythmFigureSpec,
} from '@/lib/foundations/music-facts'
import { playPianoPitch, useIsDarkTheme } from './lab-shared'
import { Play, Square, ArrowLeft, ArrowRight } from 'lucide-react'

const ENHARMONIC_PAIRS: Record<number, string> = {
  1: 'C#4 / Db4',
  3: 'D#4 / Eb4',
  6: 'F#4 / Gb4',
  8: 'G#4 / Ab4',
  10: 'A#4 / Bb4',
}

export function ChromaticStepsLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const [midi, setMidi] = useState<number>(60)
  const [stepKind, setStepKind] = useState<'half' | 'whole' | null>(null)

  const pc = ((midi % 12) + 12) % 12
  const enharmonic = ENHARMONIC_PAIRS[pc]
  const label = enharmonic ?? midiToScientificPitch(midi, false)
  const fretNum = midi - 60 // relative 0..12 frets from C4 (e.g. B string fret 1..13 or C4 ruler)

  const stepBy = (delta: number, kind: 'half' | 'whole') => {
    const next = Math.max(60, Math.min(72, midi + delta))
    setMidi(next)
    setStepKind(kind)
    playPianoPitch(getAudio(), next)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono text-xs">
            <span className="text-zinc-500 uppercase mr-2">Current Pitch:</span>
            <strong
              data-testid="lab-chromatic-readout"
              className="text-sm text-amber-700 dark:text-amber-400"
            >
              {label}
            </strong>
            {stepKind && (
              <span className="ml-2 text-[11px] text-zinc-500">
                ({stepKind === 'half' ? '1 half step = 1 fret' : '1 whole step = 2 frets'})
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => stepBy(-1, 'half')}
              disabled={midi <= 60}
              className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 hover:border-amber-500 disabled:opacity-40 flex items-center gap-1"
            >
              <ArrowLeft className="size-3" aria-hidden="true" />
              <span>-1 Half (b)</span>
            </button>
            <button
              type="button"
              data-testid="lab-step-half-up"
              onClick={() => stepBy(1, 'half')}
              disabled={midi >= 72}
              className="px-2.5 py-1 rounded-md border border-amber-500/70 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-200 font-bold disabled:opacity-40 flex items-center gap-1"
            >
              <span>+1 Half (#)</span>
              <ArrowRight className="size-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="lab-step-whole-up"
              onClick={() => stepBy(2, 'whole')}
              disabled={midi >= 71}
              className="px-2.5 py-1 rounded-md border border-emerald-500/70 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-bold disabled:opacity-40"
            >
              +1 Whole Step
            </button>
          </div>
        </div>

        <div className="flex justify-center py-1">
          <PianoKeyboardDiagram
            startMidi={60}
            endMidi={72}
            rhPitches={[midi]}
            onKeyClick={(clicked) => {
              setMidi(clicked)
              setStepKind(null)
              playPianoPitch(getAudio(), clicked)
            }}
            showLabels={true}
            showOctaveMarkers={true}
            className="w-full max-w-md"
          />
        </div>

        {/* Chromatic 12-Fret Equivalent Strip */}
        <div className="space-y-1">
          <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500">
            Equivalent Guitar Fret Distance (+0 to +12 Frets)
          </span>
          <div className="grid grid-cols-7 sm:grid-cols-13 gap-1">
            {Array.from({ length: 13 }, (_, offset) => {
              const target = 60 + offset
              const active = offset === fretNum
              return (
                <button
                  key={offset}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setMidi(target)
                    setStepKind(null)
                    playPianoPitch(getAudio(), target)
                  }}
                  className={`py-1.5 rounded text-[10px] font-mono tabular-nums border transition-colors ${
                    active
                      ? 'border-amber-500 bg-amber-500 text-zinc-950 font-bold'
                      : 'border-zinc-200 dark:border-zinc-800 bg-[#F8F8F6] dark:bg-[#18181C] text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                  }`}
                >
                  +{offset}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function dispatchMeterBeatClick(
  audio: PracticeAudioEngine,
  signature: '4/4' | '3/4' | '6/8',
  beatNum: number,
  scheduledTime?: number
): void {
  if (beatNum === 1) {
    audio.playClick(true, scheduledTime, { gainScale: 1.0 })
  } else if (signature === '6/8' && beatNum === 4) {
    audio.playClick(false, scheduledTime, { cavityHz: 980, gainScale: 0.72 })
  } else {
    audio.playClick(false, scheduledTime, { gainScale: 0.85 })
  }
}

export function RhythmMeterLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const [signature, setSignature] = useState<'4/4' | '3/4' | '6/8'>('4/4')
  const [bpm, setBpm] = useState<number>(80)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [activeBeat, setActiveBeat] = useState<number>(0)

  const meter = getMeterSpec(signature)
  const schedulerTimerRef = useRef<number | null>(null)
  const visualTimersRef = useRef<number[]>([])

  const clearTimers = () => {
    if (schedulerTimerRef.current !== null) {
      window.clearInterval(schedulerTimerRef.current)
      schedulerTimerRef.current = null
    }
    visualTimersRef.current.forEach((id) => window.clearTimeout(id))
    visualTimersRef.current = []
  }

  useEffect(() => {
    if (!isPlaying) {
      clearTimers()
      getAudio().stopAllSounds()
      return
    }

    const audio = getAudio()
    audio.unlock()
    audio.stopAllSounds()

    // In 6/8 compound duple, BPM governs the two dotted-quarter main pulses per bar (3 eighths per pulse).
    const stepSec = signature === '6/8' ? 60 / bpm / 3 : 60 / bpm
    const audioOrigin = audio.getCurrentTime()
    const perfOrigin = performance.now()
    let nextAudioTime = audioOrigin + 0.04
    let nextBeatNum = 1

    const scheduleLookahead = () => {
      const elapsedSec = Math.max(0, (performance.now() - perfOrigin) / 1000)
      const clockNow = Math.max(audio.getCurrentTime(), audioOrigin + elapsedSec)

      while (nextAudioTime <= clockNow + 0.12) {
        const beatToPlay = nextBeatNum
        const triggerAt = nextAudioTime
        dispatchMeterBeatClick(audio, signature, beatToPlay, triggerAt)

        const delayMs = Math.max(0, Math.round((triggerAt - clockNow) * 1000))
        const visualTimerId = window.setTimeout(() => {
          setActiveBeat(beatToPlay)
        }, delayMs)
        visualTimersRef.current.push(visualTimerId)

        nextAudioTime += stepSec
        nextBeatNum = nextBeatNum >= meter.beats ? 1 : nextBeatNum + 1
      }
    }

    scheduleLookahead()
    schedulerTimerRef.current = window.setInterval(scheduleLookahead, 25)

    return () => {
      clearTimers()
      audio.stopAllSounds()
    }
  }, [isPlaying, signature, bpm, meter.beats, getAudio])

  useEffect(() => {
    return () => {
      clearTimers()
    }
  }, [])

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 font-mono text-xs">
          {(['4/4', '3/4', '6/8'] as const).map((sig) => {
            const selected = signature === sig
            const testKey = sig.replace('/', '-')
            return (
              <button
                key={sig}
                type="button"
                data-testid={`lab-meter-${testKey}`}
                aria-pressed={selected}
                onClick={() => {
                  setSignature(sig)
                  setActiveBeat(0)
                }}
                className={`px-3 py-1.5 rounded-lg border font-bold ${
                  selected
                    ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                }`}
              >
                {sig}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-mono text-xs">
            <label htmlFor="foundations-bpm-slider" className="text-zinc-600 dark:text-zinc-400">
              Tempo:
            </label>
            <input
              id="foundations-bpm-slider"
              type="range"
              min={60}
              max={120}
              step={5}
              value={bpm}
              aria-valuetext={`${bpm} BPM`}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-24 accent-amber-500 cursor-pointer"
            />
            <span className="tabular-nums font-bold text-amber-700 dark:text-amber-400 w-16">
              {bpm} BPM
            </span>
          </div>

          <button
            type="button"
            data-testid="lab-meter-play-toggle"
            onClick={() => {
              setIsPlaying((prev) => {
                if (prev) setActiveBeat(0)
                return !prev
              })
            }}
            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-mono text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            {isPlaying ? (
              <>
                <Square className="size-3.5" aria-hidden="true" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="size-3.5" aria-hidden="true" />
                <span>Start Pulse</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Beat Grid Cells */}
      <div
        className={`grid gap-2 ${
          meter.beats === 6 ? 'grid-cols-6' : meter.beats === 3 ? 'grid-cols-3' : 'grid-cols-4'
        }`}
      >
        {meter.beatLabels.map((label, idx) => {
          const beatNum = idx + 1
          const isPrimary = beatNum === 1
          const isSecondaryAccent = signature === '6/8' && beatNum === 4
          const isLit = activeBeat === beatNum
          return (
            <button
              key={beatNum}
              type="button"
              data-testid={`lab-beat-cell-${beatNum}`}
              onClick={() => {
                const audio = getAudio()
                audio.unlock()
                dispatchMeterBeatClick(audio, signature, beatNum)
                setActiveBeat(beatNum)
              }}
              className={`py-3 rounded-xl border font-mono text-center transition-colors ${
                isLit
                  ? isPrimary
                    ? 'border-amber-500 bg-amber-500 text-zinc-950 font-bold'
                    : isSecondaryAccent
                      ? 'border-amber-400 bg-amber-400/30 text-zinc-950 dark:text-amber-100 font-bold'
                      : 'border-emerald-500 bg-emerald-500/25 text-zinc-950 dark:text-emerald-100 font-bold'
                  : isPrimary
                    ? 'border-amber-500/50 bg-amber-500/12 text-amber-800 dark:text-amber-300'
                    : isSecondaryAccent
                      ? 'border-amber-500/25 bg-amber-500/5 text-amber-700/80 dark:text-amber-400/80'
                      : 'border-zinc-200 dark:border-zinc-800 bg-[#F8F8F6] dark:bg-[#18181C] text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <span className="block text-sm font-bold tabular-nums">{label}</span>
              <span className="block text-[9px] uppercase tracking-wider mt-0.5">
                {isPrimary ? 'Accent' : isSecondaryAccent ? 'Pulse · 2' : 'Pulse'}
              </span>
            </button>
          )
        })}
      </div>

      <p className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
        <strong className="text-zinc-900 dark:text-zinc-100">{meter.subdivisionLabel}:</strong>{' '}
        {meter.feelDescription}
      </p>
    </div>
  )
}

function RhythmFigureCard({
  figure,
  isSelected,
  isDark,
  onSelect,
}: {
  figure: RhythmFigureSpec
  isSelected: boolean
  isDark: boolean
  onSelect: (fig: RhythmFigureSpec) => void
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    try {
      renderRhythmFigureSvg(containerRef.current, figure, isDark)
    } catch {
      // Headless DOM test fallback without SVG font metrics
    }
  }, [figure, isDark])

  return (
    <button
      type="button"
      data-testid={`lab-rhythm-card-${figure.id}`}
      aria-pressed={isSelected}
      onClick={() => onSelect(figure)}
      className={`p-2.5 rounded-xl text-left flex flex-col items-center gap-1.5 ${
        isSelected
          ? 'border-2 border-amber-500 bg-amber-500/15 shadow-xs'
          : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] hover:border-zinc-400'
      }`}
    >
      <div ref={containerRef} className="w-[136px] h-[108px] flex items-center justify-center overflow-hidden" />
      <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{figure.label}</span>
      <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 tabular-nums">
        {figure.countText}
      </span>
    </button>
  )
}

type SubdivisionState = 'sound' | 'hold' | 'rest'

type DurationBarPattern = {
  slots: [
    SubdivisionState,
    SubdivisionState,
    SubdivisionState,
    SubdivisionState,
    SubdivisionState,
    SubdivisionState,
    SubdivisionState,
    SubdivisionState,
  ]
  events: Array<{ startBeat: number; durBeats: number }>
  patternCaption: string
}

const SUBDIVISION_LABELS = ['1', '&', '2', '&', '3', '&', '4', '&'] as const

const DURATION_BAR_PATTERNS: Record<RhythmFigureSpec['id'], DurationBarPattern> = {
  whole: {
    slots: ['sound', 'hold', 'hold', 'hold', 'hold', 'hold', 'hold', 'hold'],
    events: [{ startBeat: 0, durBeats: 3.85 }],
    patternCaption: '1 sustained strike held across all 4 clicks (1 – 2 – 3 – 4).',
  },
  dotted_half: {
    slots: ['sound', 'hold', 'hold', 'hold', 'hold', 'hold', 'rest', 'rest'],
    events: [{ startBeat: 0, durBeats: 2.82 }],
    patternCaption: 'Sustains through Beats 1–2–3, then releases silently on Beat 4.',
  },
  half: {
    slots: ['sound', 'hold', 'hold', 'hold', 'sound', 'hold', 'hold', 'hold'],
    events: [
      { startBeat: 0, durBeats: 1.82 },
      { startBeat: 2, durBeats: 1.82 },
    ],
    patternCaption: 'Two 2-beat half notes per 4/4 bar (Beats 1–2, Beats 3–4).',
  },
  quarter: {
    slots: ['sound', 'hold', 'sound', 'hold', 'sound', 'hold', 'sound', 'hold'],
    events: [0, 1, 2, 3].map((startBeat) => ({ startBeat, durBeats: 0.78 })),
    patternCaption: 'Four steady quarter notes locked directly onto Beats 1, 2, 3, 4.',
  },
  eighth: {
    slots: ['sound', 'sound', 'sound', 'sound', 'sound', 'sound', 'sound', 'sound'],
    events: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((startBeat) => ({ startBeat, durBeats: 0.34 })),
    patternCaption: 'Eight crisp subdivisions (1 & 2 & 3 & 4 &) — two notes inside every beat.',
  },
  half_rest: {
    slots: ['sound', 'hold', 'rest', 'rest', 'rest', 'rest', 'sound', 'hold'],
    events: [
      { startBeat: 0, durBeats: 0.75 },
      { startBeat: 3, durBeats: 0.75 },
    ],
    patternCaption: 'Beat 1 note → 2 full silent clicks (Beats 2 & 3) → Beat 4 note.',
  },
  quarter_rest: {
    slots: ['sound', 'hold', 'rest', 'rest', 'sound', 'hold', 'sound', 'hold'],
    events: [
      { startBeat: 0, durBeats: 0.75 },
      { startBeat: 2, durBeats: 0.75 },
      { startBeat: 3, durBeats: 0.75 },
    ],
    patternCaption: 'Beat 1 note → 1 silent click (Beat 2) → Beats 3 & 4 notes.',
  },
}

export function NoteDurationsLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const isDark = useIsDarkTheme()
  const [selectedFigure, setSelectedFigure] = useState<RhythmFigureSpec>(RHYTHM_FIGURES[2]!)
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null)
  const timeoutIdsRef = useRef<number[]>([])

  const clearScheduled = () => {
    timeoutIdsRef.current.forEach((id) => window.clearTimeout(id))
    timeoutIdsRef.current = []
  }

  useEffect(() => () => clearScheduled(), [])

  const pattern = DURATION_BAR_PATTERNS[selectedFigure.id]

  const auditionFigure = (fig: RhythmFigureSpec) => {
    setSelectedFigure(fig)
    clearScheduled()
    const audio = getAudio()
    audio.unlock()
    audio.stopAllSounds()

    const beatSec = 0.65 // ~92 BPM clear reference count
    const leadSec = 0.045 // Hardware safety runway so Beat 1 & Note 1 stay locked
    const t0 = audio.getCurrentTime() + leadSec

    // Schedule 4 steady wooden reference beats directly on Web Audio timeline
    for (let b = 0; b < 4; b++) {
      audio.playClick(b === 0, t0 + b * beatSec, { gainScale: b === 0 ? 1.0 : 0.9 })
    }

    // Schedule pitched pattern notes locked onto the exact same t0 clock
    const figPattern = DURATION_BAR_PATTERNS[fig.id]
    for (const ev of figPattern.events) {
      audio.playPianoNote(
        67,
        Math.max(0.22, ev.durBeats * beatSec),
        0.8,
        false,
        t0 + ev.startBeat * beatSec
      )
    }

    // Visual 8-subdivision tracker synced to the bar
    for (let slot = 0; slot < 8; slot++) {
      const delayMs = Math.round((leadSec + slot * (beatSec / 2)) * 1000)
      const id = window.setTimeout(() => setActiveSlotIdx(slot), delayMs)
      timeoutIdsRef.current.push(id)
    }
    const endId = window.setTimeout(
      () => setActiveSlotIdx(null),
      Math.round((leadSec + 4 * beatSec) * 1000)
    )
    timeoutIdsRef.current.push(endId)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
        <span>Click any note or rest to hear it over 4 steady beats (4/4)</span>
        <div className="flex items-center gap-2">
          <span className="font-bold text-amber-700 dark:text-amber-400">
            Selected: {selectedFigure.label} ({selectedFigure.countText})
          </span>
          <button
            type="button"
            data-testid="lab-rhythm-replay"
            onClick={() => auditionFigure(selectedFigure)}
            className="px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/50 text-amber-800 dark:text-amber-300 font-bold flex items-center gap-1 transition-colors"
          >
            <Play className="size-3" aria-hidden="true" />
            <span>Replay Bar</span>
          </button>
        </div>
      </div>

      {/* Live 8-Slot Measure Timeline (1 & 2 & 3 & 4 &) */}
      <div
        data-testid="lab-duration-beat-monitor"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-2.5 space-y-1.5"
      >
        <div className="grid grid-cols-8 gap-1 font-mono text-[10px] text-center">
          {SUBDIVISION_LABELS.map((subLabel, idx) => {
            const state = pattern.slots[idx]!
            const isNow = activeSlotIdx === idx
            const isBeatHead = idx % 2 === 0
            return (
              <div
                key={`${subLabel}-${idx}`}
                className={`py-1.5 rounded-md border transition-colors ${
                  isNow
                    ? state === 'rest'
                      ? 'border-zinc-400 bg-zinc-200/80 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold'
                      : 'border-amber-500 bg-amber-500 text-zinc-950 font-bold'
                    : state === 'sound'
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300 font-bold'
                      : state === 'hold'
                        ? 'border-amber-500/25 bg-amber-500/5 text-amber-700/80 dark:text-amber-400/75'
                        : 'border-zinc-200 dark:border-zinc-800 bg-[#F8F8F6] dark:bg-[#09090B] text-zinc-400'
                }`}
              >
                <span className="block tabular-nums">{isBeatHead ? subLabel : '&'}</span>
                <span className="block text-[8px] uppercase tracking-wider opacity-85">
                  {state === 'sound' ? 'hit' : state === 'hold' ? 'hold' : 'rest'}
                </span>
              </div>
            )
          })}
        </div>
        <p className="text-[11px] font-mono text-zinc-500">{pattern.patternCaption}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {RHYTHM_FIGURES.map((fig) => (
          <RhythmFigureCard
            key={fig.id}
            figure={fig}
            isSelected={selectedFigure.id === fig.id}
            isDark={isDark}
            onSelect={auditionFigure}
          />
        ))}
      </div>
    </div>
  )
}
