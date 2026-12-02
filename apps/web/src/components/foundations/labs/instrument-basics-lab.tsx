import React, { useState } from 'react'
import type { PracticeAudioEngine } from '@/lib/audio/practice-audio-engine'
import { PianoKeyboardDiagram } from '@/components/practice/piano-keyboard-diagram'
import { formatFretOrdinal } from '@/components/practice/guitar-fretboard-diagram'
import {
  GUITAR_OPEN_STRINGS,
  PIANO_MIDDLE_C_MIDI,
  midiToScientificPitch,
  type OpenStringSpec,
} from '@/lib/foundations/music-facts'
import { playGuitarPitch, playPianoPitch } from './lab-shared'
import { Volume2 } from 'lucide-react'

type GuitarAnatomyPart = {
  id: string
  label: string
  detail: string
  cx: number
  cy: number
}

const GUITAR_PARTS: GuitarAnatomyPart[] = [
  {
    id: 'headstock',
    label: 'Headstock & Tuners',
    detail: 'Pegs adjust string tension to raise or lower pitch.',
    cx: 48,
    cy: 64,
  },
  {
    id: 'nut',
    label: 'Nut',
    detail: 'Grooved guide marking Fret 0 — open strings vibrate from here to the bridge.',
    cx: 96,
    cy: 64,
  },
  {
    id: 'frets',
    label: 'Frets & Neck',
    detail: 'Each metal fret shortens the string by 1 half step. Press just behind the wire.',
    cx: 174,
    cy: 64,
  },
  {
    id: 'soundhole',
    label: 'Soundhole',
    detail: 'Projects acoustic resonance; strum or pluck smoothly across this zone.',
    cx: 266,
    cy: 64,
  },
  {
    id: 'bridge',
    label: 'Bridge & Saddle',
    detail: 'Anchors strings to the top wood and transfers vibration into the body.',
    cx: 326,
    cy: 64,
  },
]

const PIANO_FINGERS = [
  { num: '1', name: 'Thumb' },
  { num: '2', name: 'Index' },
  { num: '3', name: 'Middle' },
  { num: '4', name: 'Ring' },
  { num: '5', name: 'Pinky' },
]

export function GuitarAnatomyLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const [selectedPartId, setSelectedPartId] = useState<string>('frets')
  const [activeString, setActiveString] = useState<OpenStringSpec>(GUITAR_OPEN_STRINGS[0]!)

  const activePart = GUITAR_PARTS.find((p) => p.id === selectedPartId) ?? GUITAR_PARTS[2]!

  const handlePluck = (spec: OpenStringSpec) => {
    setActiveString(spec)
    playGuitarPitch(getAudio(), spec.pitch)
  }

  return (
    <div className="space-y-4">
      {/* Compact SVG Acoustic Guitar Schematic */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
          <span className="uppercase tracking-wider font-bold text-zinc-600 dark:text-zinc-400">
            Acoustic Anatomy · Select a Part
          </span>
          <span className="text-amber-700 dark:text-amber-400 font-semibold">
            {activePart.label}
          </span>
        </div>

        <svg
          role="img"
          aria-label="Acoustic guitar side schematic showing headstock, nut, frets, soundhole, and bridge"
          viewBox="0 0 380 128"
          className="w-full max-w-lg mx-auto h-auto select-none"
        >
          {/* Body silhouette */}
          <path
            d="M214,32 C228,16 254,18 266,28 C278,36 286,20 314,18 C346,16 364,38 364,64 C364,90 346,112 314,110 C286,108 278,92 266,100 C254,110 228,112 214,96 Z"
            className="fill-[#F1F1EE] dark:fill-[#18181C] stroke-zinc-400 dark:stroke-zinc-600"
            strokeWidth="1.5"
          />
          {/* Soundhole */}
          <circle
            cx="266"
            cy="64"
            r="21"
            className="fill-zinc-900/85 dark:fill-black stroke-amber-600/60"
            strokeWidth="1.5"
          />
          {/* Bridge */}
          <rect
            x="320"
            y="45"
            width="10"
            height="38"
            rx="2"
            className="fill-zinc-700 dark:fill-zinc-400"
          />
          {/* Neck */}
          <rect
            x="96"
            y="50"
            width="136"
            height="28"
            rx="2"
            className="fill-[#E4E4E0] dark:fill-[#27272A] stroke-zinc-500"
            strokeWidth="1"
          />
          {/* Nut */}
          <rect x="93" y="49" width="5" height="30" rx="1" className="fill-amber-600 dark:fill-amber-400" />
          {/* Headstock */}
          <path
            d="M30,44 L93,50 L93,78 L30,84 C24,84 22,76 22,64 C22,52 24,44 30,44 Z"
            className="fill-[#E4E4E0] dark:fill-[#27272A] stroke-zinc-500"
            strokeWidth="1.2"
          />
          {/* Fret wires */}
          {[118, 138, 158, 178, 198, 218].map((fx) => (
            <line
              key={fx}
              x1={fx}
              y1="50"
              x2={fx}
              y2="78"
              className="stroke-zinc-400 dark:stroke-zinc-500"
              strokeWidth="1.2"
            />
          ))}
          {/* 6 Strings */}
          {[54, 58, 62, 66, 70, 74].map((sy, idx) => (
            <line
              key={sy}
              x1="44"
              y1={sy}
              x2="324"
              y2={sy}
              className={
                activeString.stringNum === 6 - idx
                  ? 'stroke-amber-500'
                  : 'stroke-zinc-500/70 dark:stroke-zinc-400/70'
              }
              strokeWidth={activeString.stringNum === 6 - idx ? 1.8 : 0.8 + (5 - idx) * 0.14}
            />
          ))}
          {/* Interactive Hotspots */}
          {GUITAR_PARTS.map((part) => {
            const isSelected = part.id === activePart.id
            return (
              <g key={part.id}>
                <circle
                  cx={part.cx}
                  cy={part.cy}
                  r={isSelected ? 10 : 7}
                  onClick={() => setSelectedPartId(part.id)}
                  className={`cursor-pointer transition-all ${
                    isSelected
                      ? 'fill-amber-500/30 stroke-amber-500'
                      : 'fill-zinc-900/15 dark:fill-white/15 stroke-zinc-500 hover:stroke-amber-500'
                  }`}
                  strokeWidth="1.5"
                />
                <circle
                  cx={part.cx}
                  cy={part.cy}
                  r="3"
                  className={`pointer-events-none ${
                    isSelected ? 'fill-amber-600 dark:fill-amber-400' : 'fill-zinc-700 dark:fill-zinc-300'
                  }`}
                />
              </g>
            )
          })}
        </svg>

        <div className="flex flex-wrap gap-1.5">
          {GUITAR_PARTS.map((part) => {
            const isSelected = part.id === activePart.id
            return (
              <button
                key={part.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedPartId(part.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                  isSelected
                    ? 'border-amber-500 bg-amber-500/15 text-zinc-950 dark:text-amber-200 font-bold'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                }`}
              >
                {part.label}
              </button>
            )
          })}
        </div>

        <p className="text-xs text-zinc-700 dark:text-zinc-300 border-t border-zinc-200 dark:border-zinc-800 pt-2">
          <strong className="font-mono text-amber-700 dark:text-amber-400">{activePart.label}:</strong>{' '}
          {activePart.detail}
        </p>
      </div>

      {/* 6 Open Strings Pluck Strip + Finger Legend */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="uppercase tracking-wider font-bold text-zinc-600 dark:text-zinc-400">
              Standard Open Strings (6th → 1st)
            </span>
            <span
              data-testid="lab-guitar-active-readout"
              className="tabular-nums font-bold text-amber-700 dark:text-amber-400"
            >
              {activeString.pitch} · {activeString.hz.toFixed(2)} Hz
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {GUITAR_OPEN_STRINGS.map((spec) => {
              const isCurrent = spec.stringNum === activeString.stringNum
              return (
                <button
                  key={spec.stringNum}
                  type="button"
                  data-testid={`lab-guitar-string-${spec.stringNum}`}
                  aria-pressed={isCurrent}
                  onClick={() => handlePluck(spec)}
                  className={`py-2 px-1.5 rounded-lg border text-center font-mono transition-colors ${
                    isCurrent
                      ? 'border-amber-500 bg-amber-500/15 text-zinc-950 dark:text-amber-100'
                      : 'border-zinc-200 dark:border-zinc-800 bg-[#F8F8F6] dark:bg-[#18181C] text-zinc-700 dark:text-zinc-300 hover:border-amber-500/60'
                  }`}
                >
                  <span className="block text-[10px] text-zinc-500">{formatFretOrdinal(spec.stringNum)}</span>
                  <span className="block text-sm font-bold">{spec.pitch}</span>
                  <span className="inline-flex items-center gap-0.5 text-[9px] text-amber-700 dark:text-amber-400 mt-0.5">
                    <Volume2 className="size-2.5" aria-hidden="true" />
                    Pluck
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="md:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 space-y-2">
          <span className="block text-[11px] font-mono uppercase tracking-wider font-bold text-zinc-600 dark:text-zinc-400">
            Fretting Hand Digits
          </span>
          <ul className="space-y-1 text-xs font-mono text-zinc-700 dark:text-zinc-300">
            <li><strong className="text-amber-600 dark:text-amber-400">1</strong> · Index</li>
            <li><strong className="text-amber-600 dark:text-amber-400">2</strong> · Middle</li>
            <li><strong className="text-amber-600 dark:text-amber-400">3</strong> · Ring</li>
            <li><strong className="text-amber-600 dark:text-amber-400">4</strong> · Pinky</li>
            <li><strong className="text-zinc-500">T</strong> · Thumb behind neck</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export function PianoGeographyLab({
  getAudio,
}: {
  getAudio: () => PracticeAudioEngine
}): React.JSX.Element {
  const [selectedMidi, setSelectedMidi] = useState<number>(PIANO_MIDDLE_C_MIDI)
  const [highlightGroups, setHighlightGroups] = useState<boolean>(true)

  const handleKeyClick = (midi: number) => {
    setSelectedMidi(midi)
    playPianoPitch(getAudio(), midi)
  }

  const hz = (440 * Math.pow(2, (selectedMidi - 69) / 12)).toFixed(2)
  const noteName = midiToScientificPitch(selectedMidi, false)
  const groupHighlightPitches = highlightGroups
    ? [49, 51, 61, 63, 54, 56, 58, 66, 68, 70]
    : []

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-mono">
            <span className="uppercase tracking-wider font-bold text-zinc-600 dark:text-zinc-400">
              Click Any Key ·{' '}
            </span>
            <span
              data-testid="lab-piano-active-readout"
              className="tabular-nums font-bold text-emerald-700 dark:text-emerald-400"
            >
              {noteName} ({hz} Hz){selectedMidi === PIANO_MIDDLE_C_MIDI ? ' — Middle C' : ''}
            </span>
          </div>

          <button
            type="button"
            aria-pressed={highlightGroups}
            onClick={() => setHighlightGroups((prev) => !prev)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors ${
              highlightGroups
                ? 'border-amber-500 bg-amber-500/15 text-zinc-950 dark:text-amber-200 font-bold'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {highlightGroups ? 'Showing 2 & 3 Black-Key Pattern' : 'Show 2 & 3 Black-Key Pattern'}
          </button>
        </div>

        <div className="py-1 flex justify-center">
          <PianoKeyboardDiagram
            startMidi={48}
            endMidi={72}
            lhPitches={selectedMidi < 60 ? [selectedMidi] : groupHighlightPitches.filter((m) => m < 60)}
            rhPitches={
              selectedMidi >= 60
                ? [selectedMidi]
                : highlightGroups
                  ? [61, 63, 66, 68, 70]
                  : []
            }
            onKeyClick={handleKeyClick}
            showLabels={true}
            showOctaveMarkers={true}
            className="w-full max-w-xl"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-600 dark:text-zinc-400 border-t border-zinc-200 dark:border-zinc-800 pt-2">
          <span>
            <strong className="text-amber-600 dark:text-amber-400">C3–B3</strong> Left Hand Zone
          </span>
          <span>
            <strong className="text-zinc-900 dark:text-zinc-100">Dot = Middle C (C4)</strong>
          </span>
          <span>
            <strong className="text-emerald-600 dark:text-emerald-400">C4–C5</strong> Right Hand Zone
          </span>
        </div>
      </div>

      {/* Symmetric Finger Numbering Legend */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-3">
        <span className="block text-[11px] font-mono uppercase tracking-wider font-bold text-zinc-600 dark:text-zinc-400 mb-2">
          Piano Finger Numbering (Identical for Left &amp; Right Hands)
        </span>
        <div className="grid grid-cols-5 gap-1.5 text-center font-mono">
          {PIANO_FINGERS.map((f) => (
            <div
              key={f.num}
              className="py-1.5 px-1 rounded-lg bg-[#F8F8F6] dark:bg-[#18181C] border border-zinc-200 dark:border-zinc-800"
            >
              <span className="block text-sm font-bold text-emerald-700 dark:text-emerald-400">
                {f.num}
              </span>
              <span className="block text-[10px] text-zinc-600 dark:text-zinc-400">{f.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
