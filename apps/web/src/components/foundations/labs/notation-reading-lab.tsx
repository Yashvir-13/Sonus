import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { PracticeAudioEngine } from '@/lib/audio/practice-audio-engine'
import { GrandStaffDiagram } from '@/components/practice/grand-staff-diagram'
import { PianoKeyboardDiagram } from '@/components/practice/piano-keyboard-diagram'
import { GuitarFretboardDiagram, formatFretOrdinal } from '@/components/practice/guitar-fretboard-diagram'
import { resolveChordVoicing } from '@/lib/music/chord-voicings'
import {
  GUITAR_OPEN_STRINGS,
  midiToScientificPitch,
  renderSingleTabMeasureSvg,
} from '@/lib/foundations/music-facts'
import { playGuitarPitch, playPianoPitch, useIsDarkTheme } from './lab-shared'
import { Volume2 } from 'lucide-react'

type LandmarkNote = {
  pitch: string
  midi: number
  hand: 'lh' | 'rh'
  clef: 'treble' | 'bass'
  groupLabel: string
}

const GRAND_STAFF_LANDMARKS: LandmarkNote[] = [
  { pitch: 'C4', midi: 60, hand: 'rh', clef: 'treble', groupLabel: 'Middle C Ledger Line' },
  { pitch: 'F4', midi: 65, hand: 'rh', clef: 'treble', groupLabel: 'Treble Spaces (F–A–C–E)' },
  { pitch: 'A4', midi: 69, hand: 'rh', clef: 'treble', groupLabel: 'Treble Spaces (F–A–C–E)' },
  { pitch: 'C5', midi: 72, hand: 'rh', clef: 'treble', groupLabel: 'Treble Spaces (F–A–C–E)' },
  { pitch: 'E5', midi: 76, hand: 'rh', clef: 'treble', groupLabel: 'Treble Spaces (F–A–C–E)' },
  { pitch: 'G3', midi: 55, hand: 'lh', clef: 'bass', groupLabel: 'Bass Spaces (A–C–E–G)' },
  { pitch: 'E3', midi: 52, hand: 'lh', clef: 'bass', groupLabel: 'Bass Spaces (A–C–E–G)' },
  { pitch: 'C3', midi: 48, hand: 'lh', clef: 'bass', groupLabel: 'Bass Spaces (A–C–E–G)' },
  { pitch: 'A2', midi: 45, hand: 'lh', clef: 'bass', groupLabel: 'Bass Spaces (A–C–E–G)' },
]

export function GrandStaffReadingLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const [selectedMidi, setSelectedMidi] = useState<number>(60)

  const selectedLandmark = useMemo(() => {
    const exact = GRAND_STAFF_LANDMARKS.find((l) => l.midi === selectedMidi)
    if (exact) return exact
    const pitch = midiToScientificPitch(selectedMidi, false)
    const hand = selectedMidi < 60 ? 'lh' : 'rh'
    return {
      pitch,
      midi: selectedMidi,
      hand,
      clef: hand === 'lh' ? 'bass' : 'treble',
      groupLabel: hand === 'lh' ? 'Bass Clef (Left Hand)' : 'Treble Clef (Right Hand)',
    } satisfies LandmarkNote
  }, [selectedMidi])

  const selectNote = (midi: number) => {
    setSelectedMidi(midi)
    playPianoPitch(getAudio(), midi)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="text-zinc-600 dark:text-zinc-400">
            Selected Landmark:{' '}
            <strong className="text-zinc-950 dark:text-zinc-100">{selectedLandmark.pitch}</strong>
          </span>
          <span className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
            {selectedLandmark.groupLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-5 flex justify-center bg-[#F8F8F6] dark:bg-[#09090B] rounded-xl p-2 border border-zinc-200 dark:border-zinc-800">
            <GrandStaffDiagram
              lhPitches={selectedLandmark.hand === 'lh' ? [selectedLandmark.midi] : []}
              rhPitches={selectedLandmark.hand === 'rh' ? [selectedLandmark.midi] : []}
              showLabels={true}
              showHandLegend={true}
              className="w-full max-w-[260px]"
            />
          </div>

          <div className="md:col-span-7 space-y-2.5">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold">
              Click a Landmark Note or Any Piano Key
            </span>
            <div className="flex flex-wrap gap-1.5">
              {GRAND_STAFF_LANDMARKS.map((lm) => {
                const isActive = lm.midi === selectedMidi
                return (
                  <button
                    key={lm.pitch}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => selectNote(lm.midi)}
                    className={`px-2.5 py-1 rounded-md font-mono text-xs border transition-colors ${
                      isActive
                        ? lm.hand === 'lh'
                          ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100 font-bold'
                          : 'border-emerald-500 bg-emerald-500/20 text-zinc-950 dark:text-emerald-100 font-bold'
                        : 'border-zinc-200 dark:border-zinc-800 bg-[#F8F8F6] dark:bg-[#18181C] text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                    }`}
                  >
                    {lm.pitch}
                  </button>
                )
              })}
            </div>

            <div className="pt-1">
              <PianoKeyboardDiagram
                startMidi={43}
                endMidi={77}
                lhPitches={selectedLandmark.hand === 'lh' ? [selectedLandmark.midi] : []}
                rhPitches={selectedLandmark.hand === 'rh' ? [selectedLandmark.midi] : []}
                onKeyClick={selectNote}
                showLabels={true}
                showOctaveMarkers={true}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const DEMO_CHORDS = ['Em', 'C', 'D'] as const

export function ChordBoxAndTabLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const isDark = useIsDarkTheme()
  const [chordName, setChordName] = useState<(typeof DEMO_CHORDS)[number]>('C')
  const [selectedStringIdx, setSelectedStringIdx] = useState<number | null>(null)
  const [statusNote, setStatusNote] = useState<string>('Select a chord or click individual strings to inspect O / X / fret numbers.')
  const tabRef = useRef<HTMLDivElement | null>(null)

  const voicing = useMemo(() => resolveChordVoicing(chordName), [chordName])

  useEffect(() => {
    if (!tabRef.current) return
    try {
      renderSingleTabMeasureSvg(tabRef.current, voicing.guitarTab.frets, isDark, selectedStringIdx)
    } catch {
      // Headless DOM test fallback
    }
  }, [voicing, isDark, selectedStringIdx])

  const handleStringInspect = (stringIdx: number) => {
    setSelectedStringIdx(stringIdx)
    const openSpec = GUITAR_OPEN_STRINGS[stringIdx]!
    const ordinal = formatFretOrdinal(openSpec.stringNum)
    const fret = voicing.guitarTab.frets[stringIdx]
    const finger = voicing.guitarTab.fingers?.[stringIdx]

    if (fret === null || fret < 0) {
      setStatusNote(
        `${ordinal} string (${openSpec.pitch}) is marked X (Muted) — do not strum or pick it in ${chordName}.`
      )
      return
    }

    const playedMidi = openSpec.midi + fret
    const playedPitch = midiToScientificPitch(playedMidi, false)
    playGuitarPitch(getAudio(), playedMidi)

    if (fret === 0) {
      setStatusNote(
        `${ordinal} string (${openSpec.pitch}) is marked O (Open) — rings freely at fret 0 (${playedPitch}).`
      )
    } else {
      setStatusNote(
        `${ordinal} string pressed at Fret ${fret} (Finger ${finger ?? '?'}) → sounds ${playedPitch}.`
      )
    }
  }

  const fretPattern = voicing.guitarTab.frets.map((f) => (f === null ? 'x' : String(f))).join('-')

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-xs">
          {DEMO_CHORDS.map((ch) => {
            const active = chordName === ch
            return (
              <button
                key={ch}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setChordName(ch)
                  setSelectedStringIdx(null)
                  const nextVoicing = resolveChordVoicing(ch)
                  const nextFrets = nextVoicing.guitarTab.frets.map((f) => (f === null ? 'x' : String(f))).join('-')
                  setStatusNote(`Loaded ${ch} (Frets: ${nextFrets} · Fingers: ${nextVoicing.guitarTab.fingering}) — click Strum or inspect strings.`)
                  const audio = getAudio()
                  audio.unlock()
                  audio.stopAllSounds()
                  audio.playGuitarStrum(nextVoicing.expectedPitches, 'down', true, 1.8, undefined, 0.032)
                }}
                className={`px-3 py-1.5 rounded-lg border font-bold ${
                  active
                    ? 'border-amber-500 bg-amber-500/20 text-zinc-950 dark:text-amber-100'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                }`}
              >
                {ch} Chord
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            const audio = getAudio()
            audio.unlock()
            audio.stopAllSounds()
            audio.playGuitarStrum(voicing.expectedPitches, 'down', true, 2.0, undefined, 0.032)
          }}
          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-mono text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <Volume2 className="size-3.5" aria-hidden="true" />
          <span>Strum {chordName}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 p-3 flex flex-col items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold">
            Vertical Chord Box (Low E → High e)
          </span>
          <GuitarFretboardDiagram
            chordName={chordName}
            guitarTab={voicing.guitarTab}
            showFingerLabels={true}
          />
          <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
            Frets: <strong className="text-zinc-900 dark:text-zinc-100">{fretPattern}</strong> · Fingers:{' '}
            <strong className="text-zinc-900 dark:text-zinc-100">{voicing.guitarTab.fingering}</strong>
          </span>
        </div>

        <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 p-3 flex flex-col items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold">
            6-Line TAB (High e Top · Low E Bottom)
          </span>
          <div ref={tabRef} className="w-[236px] h-[136px] flex items-center justify-center overflow-hidden" />
          <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
            Numbers show exact frets; <strong className="text-zinc-900 dark:text-zinc-100">0</strong> = open
          </span>
        </div>
      </div>

      {/* String-by-String Decoder */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {GUITAR_OPEN_STRINGS.map((strSpec, idx) => {
          const fret = voicing.guitarTab.frets[idx]
          const isMuted = fret === null || fret < 0
          const isSelected = selectedStringIdx === idx
          return (
            <button
              key={strSpec.stringNum}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleStringInspect(idx)}
              className={`py-2 px-1.5 rounded-lg border text-center font-mono text-xs transition-colors ${
                isSelected
                  ? 'border-amber-500 bg-amber-500/15 text-zinc-950 dark:text-amber-100'
                  : 'border-zinc-200 dark:border-zinc-800 bg-[#F8F8F6] dark:bg-[#18181C] text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
              }`}
            >
              <span className="block text-[10px] text-zinc-500">{formatFretOrdinal(strSpec.stringNum)} ({strSpec.noteLetter})</span>
              <span className={`block font-bold ${isMuted ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                {isMuted ? 'X (Mute)' : fret === 0 ? 'O (0)' : `Fret ${fret}`}
              </span>
            </button>
          )
        })}
      </div>

      <p className="text-xs font-mono text-zinc-700 dark:text-zinc-300">{statusNote}</p>
    </div>
  )
}
