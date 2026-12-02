import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Chord } from 'tonal'
import type { PracticeAudioEngine } from '@/lib/audio/practice-audio-engine'
import { PianoKeyboardDiagram } from '@/components/practice/piano-keyboard-diagram'
import { GuitarFretboardDiagram } from '@/components/practice/guitar-fretboard-diagram'
import { resolveChordVoicing } from '@/lib/music/chord-voicings'
import {
  FOUNDATIONS_INTERVAL_SEMITONES,
  getIntervalSpec,
  getScaleBreakdown,
} from '@/lib/foundations/music-facts'
import { Volume2, Play } from 'lucide-react'

function useSequencePlayer(getAudio: () => PracticeAudioEngine) {
  const timeoutsRef = useRef<number[]>([])

  const clear = () => {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id))
    timeoutsRef.current = []
  }

  useEffect(() => () => clear(), [])

  const playNotes = (midis: number[], stepMs = 300) => {
    clear()
    const audioEngine = getAudio()
    audioEngine.unlock()
    audioEngine.stopAllSounds()
    midis.forEach((m, idx) => {
      const id = window.setTimeout(() => {
        audioEngine.playPianoNote(m, 0.7, 0.78, m < 60)
      }, idx * stepMs)
      timeoutsRef.current.push(id)
    })
  }

  return { playNotes, clear }
}

const MAJOR_SCALE_KEYS = ['C', 'G', 'D', 'F'] as const

export function MajorScaleLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const [root, setRoot] = useState<(typeof MAJOR_SCALE_KEYS)[number]>('C')
  const { playNotes } = useSequencePlayer(getAudio)
  const scale = useMemo(() => getScaleBreakdown(root, 'major'), [root])

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-xs">
          {MAJOR_SCALE_KEYS.map((k) => {
            const active = root === k
            return (
              <button
                key={k}
                type="button"
                aria-pressed={active}
                onClick={() => setRoot(k)}
                className={`px-3 py-1.5 rounded-lg border font-bold transition-colors ${
                  active
                    ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                }`}
              >
                {k} Major
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => playNotes(scale.midis, 260)}
          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-mono text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <Play className="size-3.5" aria-hidden="true" />
          <span>Play {root} Major Scale</span>
        </button>
      </div>

      {/* Note + W/H Step Ladder */}
      <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
        {scale.notes.map((n, idx) => (
          <React.Fragment key={`${n}-${idx}`}>
            <span className="px-2.5 py-1 rounded-md bg-[#F8F8F6] dark:bg-[#18181C] border border-zinc-200 dark:border-zinc-800 font-bold text-zinc-900 dark:text-zinc-100">
              {n}
            </span>
            {scale.steps[idx] && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  scale.steps[idx] === 'H'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                    : 'text-zinc-500'
                }`}
              >
                {scale.steps[idx]}
              </span>
            )}
          </React.Fragment>
        ))}
        <span className="px-2.5 py-1 rounded-md bg-[#F8F8F6] dark:bg-[#18181C] border border-zinc-200 dark:border-zinc-800 font-bold text-emerald-700 dark:text-emerald-400">
          {root}
        </span>
      </div>

      <div className="flex justify-center">
        <PianoKeyboardDiagram
          startMidi={53}
          endMidi={79}
          preferFlats={root === 'F'}
          rhPitches={scale.midis}
          onKeyClick={(midi) => {
            const audio = getAudio()
            audio.unlock()
            audio.stopAllSounds()
            audio.playPianoNote(midi, 1.1, 0.78, false)
          }}
          showLabels={true}
          showOctaveMarkers={true}
          className="w-full"
        />
      </div>
    </div>
  )
}

export function MinorRelativeLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const [mode, setMode] = useState<'C_major' | 'C_minor' | 'A_minor'>('A_minor')
  const { playNotes } = useSequencePlayer(getAudio)

  const breakdown = useMemo(() => {
    if (mode === 'C_major') return getScaleBreakdown('C', 'major')
    if (mode === 'C_minor') return getScaleBreakdown('C', 'minor')
    return getScaleBreakdown('A', 'minor')
  }, [mode])

  const options = [
    { id: 'C_major' as const, label: 'C Major (Reference)', badge: '1 2 3 4 5 6 7' },
    { id: 'C_minor' as const, label: 'C Minor (Parallel)', badge: '1 2 b3 4 5 b6 b7' },
    { id: 'A_minor' as const, label: 'A Minor (Relative)', badge: 'Same keys as C Major' },
  ]

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
          {options.map((opt) => {
            const active = mode === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setMode(opt.id)
                  const next =
                    opt.id === 'C_major'
                      ? getScaleBreakdown('C', 'major')
                      : opt.id === 'C_minor'
                        ? getScaleBreakdown('C', 'minor')
                        : getScaleBreakdown('A', 'minor')
                  playNotes(next.midis, 250)
                }}
                className={`px-3 py-1.5 rounded-lg border font-bold transition-colors ${
                  active
                    ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => playNotes(breakdown.midis, 250)}
          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-mono text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <Play className="size-3.5" aria-hidden="true" />
          <span>Play Scale</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        <span className="text-zinc-500">Notes:</span>
        {breakdown.notes.map((n) => (
          <span
            key={n}
            className="px-2.5 py-1 rounded-md bg-[#F8F8F6] dark:bg-[#18181C] border border-zinc-200 dark:border-zinc-800 font-bold text-zinc-900 dark:text-zinc-100"
          >
            {n}
          </span>
        ))}
        <span className="ml-auto text-[11px] text-amber-700 dark:text-amber-400">
          {options.find((o) => o.id === mode)?.badge}
        </span>
      </div>

      <div className="flex justify-center">
        <PianoKeyboardDiagram
          startMidi={57}
          endMidi={76}
          preferFlats={mode === 'C_minor'}
          lhPitches={[breakdown.midis[0]!]}
          rhPitches={breakdown.midis.slice(1)}
          onKeyClick={(midi) => {
            const audio = getAudio()
            audio.unlock()
            audio.stopAllSounds()
            audio.playPianoNote(midi, 1.0, 0.78, midi < 60)
          }}
          showLabels={true}
          showOctaveMarkers={true}
          className="w-full"
        />
      </div>
    </div>
  )
}

export function IntervalsLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const [semitones, setSemitones] = useState<number>(4)
  const { playNotes } = useSequencePlayer(getAudio)
  const spec = getIntervalSpec(60, semitones)

  const playMelodic = (st: number) => {
    const s = getIntervalSpec(60, st)
    playNotes([60, s.targetMidi], 340)
  }

  const playHarmonic = () => {
    const audioEngine = getAudio()
    audioEngine.unlock()
    audioEngine.stopAllSounds()
    audioEngine.playPianoNote(60, 1.6, 0.75, false)
    if (spec.targetMidi !== 60) {
      audioEngine.playPianoNote(spec.targetMidi, 1.6, 0.75, false)
    }
  }

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap gap-1.5 font-mono text-xs">
        {FOUNDATIONS_INTERVAL_SEMITONES.map((st) => {
          const item = getIntervalSpec(60, st)
          const active = st === semitones
          return (
            <button
              key={st}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setSemitones(st)
                playMelodic(st)
              }}
              className={`px-2.5 py-1.5 rounded-lg border font-bold transition-colors ${
                active
                  ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
              }`}
            >
              {item.shortLabel} · {item.name}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F8F8F6] dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 px-3 py-2 font-mono text-xs">
        <div className="space-x-3">
          <span>
            <strong className="text-zinc-900 dark:text-zinc-100">{spec.rootPitch} → {spec.targetPitch}</strong>
          </span>
          <span className="text-amber-700 dark:text-amber-400 tabular-nums">
            {spec.semitones} half steps
          </span>
          <span className="text-emerald-700 dark:text-emerald-400">
            Formula token: <strong>{spec.formulaToken}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => playMelodic(semitones)}
            className="px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-[11px]"
          >
            Melodic (1 → 2)
          </button>
          <button
            type="button"
            onClick={playHarmonic}
            className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-[11px]"
          >
            Harmonic (Together)
          </button>
        </div>
      </div>

      <div className="flex justify-center">
        <PianoKeyboardDiagram
          startMidi={60}
          endMidi={72}
          preferFlats={semitones === 1 || semitones === 3}
          lhPitches={[60]}
          rhPitches={[spec.targetMidi]}
          showLabels={true}
          showOctaveMarkers={true}
          className="w-full max-w-md"
        />
      </div>
    </div>
  )
}

const TRIAD_ROOTS = ['C', 'G', 'D', 'A', 'E'] as const

export function TriadsLab({
  getAudio,
  instrumentFocus = 'both',
}: {
  getAudio: () => PracticeAudioEngine
  instrumentFocus?: 'both' | 'guitar' | 'piano'
}): React.JSX.Element {
  const [root, setRoot] = useState<(typeof TRIAD_ROOTS)[number]>('C')
  const [quality, setQuality] = useState<'major' | 'minor'>('major')
  const [instrumentOverride, setInstrumentOverride] = useState<{
    inst: 'piano' | 'guitar'
    forFocus: 'both' | 'guitar' | 'piano'
  } | null>(null)
  const auditionInstrument: 'piano' | 'guitar' =
    instrumentOverride?.forFocus === instrumentFocus
      ? instrumentOverride.inst
      : instrumentFocus === 'guitar'
        ? 'guitar'
        : 'piano'
  const arpeggioTimersRef = useRef<number[]>([])

  const clearArpeggioTimers = () => {
    arpeggioTimersRef.current.forEach((timerId) => window.clearTimeout(timerId))
    arpeggioTimersRef.current = []
  }

  useEffect(() => {
    return () => {
      clearArpeggioTimers()
    }
  }, [])

  const symbol = quality === 'major' ? root : `${root}m`
  const voicing = useMemo(() => resolveChordVoicing(symbol), [symbol])
  const tonalNotes = useMemo(() => {
    const notes = Chord.get(symbol).notes
    return notes.length > 0 ? notes : voicing.pitchSpelling.map((s) => s.note)
  }, [symbol, voicing.pitchSpelling])
  const formulaText = quality === 'major' ? '1 – 3 – 5' : '1 – b3 – 5'
  const guitarFretPattern = voicing.guitarTab.frets
    .map((f) => (f === null ? 'x' : String(f)))
    .join('-')

  const playInstrument = (inst: 'piano' | 'guitar', nextSymbol = symbol) => {
    clearArpeggioTimers()
    setInstrumentOverride({ inst, forFocus: instrumentFocus })
    const v = resolveChordVoicing(nextSymbol)
    const audioEngine = getAudio()
    audioEngine.unlock()
    audioEngine.stopAllSounds()
    if (inst === 'guitar') {
      audioEngine.playGuitarStrum(v.expectedPitches, 'down', true, 2.2, undefined, 0.036)
    } else {
      audioEngine.playPianoVoicing(v.pianoVoicing.lhPitches, v.pianoVoicing.rhPitches, 2.0)
    }
  }

  const arpeggiateGuitar = (nextSymbol = symbol) => {
    clearArpeggioTimers()
    setInstrumentOverride({ inst: 'guitar', forFocus: instrumentFocus })
    const v = resolveChordVoicing(nextSymbol)
    const audioEngine = getAudio()
    audioEngine.unlock()
    audioEngine.stopAllSounds()
    v.expectedPitches.forEach((midi, idx) => {
      const pluck = () => {
        audioEngine.playGuitarPluck(midi, 1.9, 0.85)
      }
      if (idx === 0) {
        pluck()
      } else {
        const timerId = window.setTimeout(pluck, idx * 250)
        arpeggioTimersRef.current.push(timerId)
      }
    })
  }

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
          {TRIAD_ROOTS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={root === r}
              onClick={() => {
                setRoot(r)
                playInstrument(auditionInstrument, quality === 'major' ? r : `${r}m`)
              }}
              className={`px-2.5 py-1.5 rounded-lg border font-bold transition-colors ${
                root === r
                  ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 font-mono text-xs">
          <button
            type="button"
            data-testid="lab-triad-major"
            aria-pressed={quality === 'major'}
            onClick={() => {
              setQuality('major')
              playInstrument(auditionInstrument, root)
            }}
            className={`px-3 py-1.5 rounded-lg border font-bold transition-colors ${
              quality === 'major'
                ? 'border-emerald-500 bg-emerald-500/15 text-zinc-950 dark:text-emerald-100'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Major (1–3–5)
          </button>
          <button
            type="button"
            data-testid="lab-triad-minor"
            aria-pressed={quality === 'minor'}
            onClick={() => {
              setQuality('minor')
              playInstrument(auditionInstrument, `${root}m`)
            }}
            className={`px-3 py-1.5 rounded-lg border font-bold transition-colors ${
              quality === 'minor'
                ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Minor (1–b3–5)
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono bg-[#F8F8F6] dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 px-3 py-2 rounded-lg">
        <span>
          Chord: <strong className="text-zinc-950 dark:text-zinc-100">{symbol}</strong>
        </span>
        <span data-testid="lab-triad-formula" className="text-amber-700 dark:text-amber-400 font-bold">
          Formula: {formulaText}
        </span>
        <span data-testid="lab-triad-tones" className="text-zinc-600 dark:text-zinc-400">
          Tones: {tonalNotes.join(' · ')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        <div
          className={`p-3 rounded-xl bg-[#F8F8F6] dark:bg-[#09090B] border flex flex-col items-center gap-2 transition-colors ${
            auditionInstrument === 'piano'
              ? 'border-emerald-500/70'
              : 'border-zinc-200 dark:border-zinc-800'
          }`}
        >
          <div className="w-full flex items-center justify-between text-[11px] font-mono">
            <span className="font-bold text-zinc-600 dark:text-zinc-400">PIANO VOICING</span>
            <button
              type="button"
              onClick={() => playInstrument('piano')}
              className="px-2 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1"
            >
              <Volume2 className="size-3" aria-hidden="true" />
              <span>Play Piano</span>
            </button>
          </div>
          <PianoKeyboardDiagram
            chordName={symbol}
            lhPitches={voicing.pianoVoicing.lhPitches}
            rhPitches={voicing.pianoVoicing.rhPitches}
            startMidi={43}
            endMidi={74}
            showLabels={true}
            className="w-full"
          />
        </div>

        <div
          className={`p-3 rounded-xl bg-[#F8F8F6] dark:bg-[#09090B] border flex flex-col items-center gap-2 transition-colors ${
            auditionInstrument === 'guitar'
              ? 'border-amber-500/70'
              : 'border-zinc-200 dark:border-zinc-800'
          }`}
        >
          <div className="w-full flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono">
            <span className="font-bold text-zinc-600 dark:text-zinc-400">GUITAR VOICING</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="lab-triad-arpeggiate"
                onClick={() => arpeggiateGuitar()}
                className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#121215] hover:border-amber-500/60 text-zinc-700 dark:text-zinc-300 font-bold flex items-center gap-1"
              >
                <Play className="size-3" aria-hidden="true" />
                <span>Arpeggiate</span>
              </button>
              <button
                type="button"
                onClick={() => playInstrument('guitar')}
                className="px-2 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 font-bold flex items-center gap-1"
              >
                <Volume2 className="size-3" aria-hidden="true" />
                <span>Strum Guitar</span>
              </button>
            </div>
          </div>
          <GuitarFretboardDiagram
            chordName={symbol}
            guitarTab={voicing.guitarTab}
            showFingerLabels={true}
          />
          <span className="text-[11px] font-mono text-zinc-500">
            Frets: <strong className="text-zinc-800 dark:text-zinc-200">{guitarFretPattern}</strong> · Fingers:{' '}
            <strong className="text-zinc-800 dark:text-zinc-200">{voicing.guitarTab.fingering}</strong>
          </span>
        </div>
      </div>
    </div>
  )
}

export function GuitarTransitionsLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const [pairId, setPairId] = useState<'em_am' | 'g_d_c'>('em_am')
  const [stepIdx, setStepIdx] = useState<number>(0)

  const sequence =
    pairId === 'em_am'
      ? [
          { name: 'Em', cue: 'Fingers 2 & 3 on D2 and A2 — compact open grip.' },
          { name: 'Am', cue: 'Drop the exact 2–3 pair down one string, add Finger 1 on B1.' },
        ]
      : [
          { name: 'G', cue: 'Ring finger (3) anchors on B string 3rd fret.' },
          { name: 'D', cue: 'Keep Ring finger (3) anchored on B string 3rd fret — pivot 1 & 2.' },
          { name: 'C', cue: 'Step Fingers 2 & 3 up to A3/D2, Finger 1 on B1.' },
        ]

  const current = sequence[stepIdx] ?? sequence[0]!
  const next = sequence[(stepIdx + 1) % sequence.length]!
  const currentVoicing = resolveChordVoicing(current.name)
  const nextVoicing = resolveChordVoicing(next.name)

  const previewChord = (name: string) => {
    const v = resolveChordVoicing(name)
    const audioEngine = getAudio()
    audioEngine.unlock()
    audioEngine.stopAllSounds()
    audioEngine.playGuitarStrum(v.expectedPitches, 'down', true, 1.8, undefined, 0.032)
  }

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-xs">
          <button
            type="button"
            aria-pressed={pairId === 'em_am'}
            onClick={() => {
              setPairId('em_am')
              setStepIdx(0)
            }}
            className={`px-3 py-1.5 rounded-lg border font-bold ${
              pairId === 'em_am'
                ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Em → Am (Same Shape)
          </button>
          <button
            type="button"
            aria-pressed={pairId === 'g_d_c'}
            onClick={() => {
              setPairId('g_d_c')
              setStepIdx(0)
            }}
            className={`px-3 py-1.5 rounded-lg border font-bold ${
              pairId === 'g_d_c'
                ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            G → D → C (Anchor Pivot)
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextStep = (stepIdx + 1) % sequence.length
            setStepIdx(nextStep)
            previewChord(sequence[nextStep]!.name)
          }}
          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-mono text-xs font-bold"
        >
          Advance Beat 1 → ({next.name})
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-3 rounded-xl border border-amber-500/60 bg-amber-500/5 flex flex-col items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-amber-700 dark:text-amber-400">
            Now Playing: {current.name}
          </span>
          <GuitarFretboardDiagram chordName={current.name} guitarTab={currentVoicing.guitarTab} showFingerLabels={true} />
          <p className="text-[11px] text-center text-zinc-700 dark:text-zinc-300">{current.cue}</p>
        </div>

        <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#F8F8F6] dark:bg-[#09090B] flex flex-col items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-zinc-500">
            Prepare Next: {next.name}
          </span>
          <GuitarFretboardDiagram chordName={next.name} guitarTab={nextVoicing.guitarTab} showFingerLabels={true} />
          <p className="text-[11px] text-center text-zinc-600 dark:text-zinc-400">{next.cue}</p>
        </div>
      </div>
    </div>
  )
}

export function PianoTransitionsLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const progression = ['C', 'G', 'Am', 'F'] as const
  const [idx, setIdx] = useState<number>(0)
  const current = progression[idx]!
  const voicing = resolveChordVoicing(current)

  const playStep = (nextIdx: number) => {
    setIdx(nextIdx)
    const chord = progression[nextIdx]!
    const v = resolveChordVoicing(chord)
    const audioEngine = getAudio()
    audioEngine.unlock()
    audioEngine.stopAllSounds()
    audioEngine.playPianoVoicing(v.pianoVoicing.lhPitches, v.pianoVoicing.rhPitches, 1.8)
  }

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-xs">
          {progression.map((ch, i) => (
            <button
              key={ch}
              type="button"
              aria-pressed={idx === i}
              onClick={() => playStep(i)}
              className={`px-3 py-1.5 rounded-lg border font-bold transition-colors ${
                idx === i
                  ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
              }`}
            >
              {i + 1}. {ch}
            </button>
          ))}
        </div>

        <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
          LH Root: <strong className="text-amber-600 dark:text-amber-400">{voicing.pianoVoicing.lhNotes.join(' ')}</strong> · RH Triad:{' '}
          <strong className="text-emerald-600 dark:text-emerald-400">{voicing.pianoVoicing.rhNotes.join(' ')}</strong>
        </span>
      </div>

      <div className="flex justify-center">
        <PianoKeyboardDiagram
          chordName={`${current} (LH + RH)`}
          lhPitches={voicing.pianoVoicing.lhPitches}
          rhPitches={voicing.pianoVoicing.rhPitches}
          startMidi={43}
          endMidi={72}
          showLabels={true}
          showOctaveMarkers={true}
          className="w-full"
        />
      </div>
    </div>
  )
}
