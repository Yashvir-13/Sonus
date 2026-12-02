import { Note, Scale } from 'tonal'
import {
  Accidental,
  BarlineType,
  Dot,
  Formatter,
  Renderer,
  Stave,
  StaveNote,
  TabNote,
  TabStave,
  Voice,
  type SVGContext,
} from 'vexflow/bravura'

export const PIANO_MIDDLE_C_MIDI = 60

export interface OpenStringSpec {
  stringNum: 6 | 5 | 4 | 3 | 2 | 1
  midi: number
  pitch: string
  noteLetter: string
  octave: number
  hz: number
  roleLabel: string
}

export const GUITAR_OPEN_STRINGS: OpenStringSpec[] = [
  { stringNum: 6, midi: 40, pitch: 'E2', noteLetter: 'E', octave: 2, hz: 82.41, roleLabel: '6th · Thickest (Low E)' },
  { stringNum: 5, midi: 45, pitch: 'A2', noteLetter: 'A', octave: 2, hz: 110.0, roleLabel: '5th · A String' },
  { stringNum: 4, midi: 50, pitch: 'D3', noteLetter: 'D', octave: 3, hz: 146.83, roleLabel: '4th · D String' },
  { stringNum: 3, midi: 55, pitch: 'G3', noteLetter: 'G', octave: 3, hz: 196.0, roleLabel: '3rd · G String' },
  { stringNum: 2, midi: 59, pitch: 'B3', noteLetter: 'B', octave: 3, hz: 246.94, roleLabel: '2nd · B String' },
  { stringNum: 1, midi: 64, pitch: 'E4', noteLetter: 'E', octave: 4, hz: 329.63, roleLabel: '1st · Thinnest (High e)' },
]

const SHARP_PITCH_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT_PITCH_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

export function midiToScientificPitch(midi: number, preferFlats = false): string {
  const pc = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  const table = preferFlats ? FLAT_PITCH_NAMES : SHARP_PITCH_NAMES
  return `${table[pc]}${octave}`
}

export interface ScaleBreakdown {
  root: string
  quality: 'major' | 'minor'
  notes: string[]
  steps: Array<'W' | 'H'>
  midis: number[]
}

const SCALE_SEMITONE_OFFSETS: Record<'major' | 'minor', number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11, 12],
  minor: [0, 2, 3, 5, 7, 8, 10, 12],
}

const SCALE_STEP_PATTERNS: Record<'major' | 'minor', Array<'W' | 'H'>> = {
  major: ['W', 'W', 'H', 'W', 'W', 'W', 'H'],
  minor: ['W', 'H', 'W', 'W', 'H', 'W', 'W'],
}

export function getScaleBreakdown(root: string, quality: 'major' | 'minor'): ScaleBreakdown {
  const tonalName = quality === 'major' ? `${root} major` : `${root} aeolian`
  const notes = Scale.get(tonalName).notes.map((n) => (n.includes('##') || n.includes('bb') ? Note.simplify(n) : n))
  const baseMidi = Note.midi(`${root}4`) ?? (root === 'A' ? 57 : 60)
  // Keep A minor nicely centered in C3..C5 octave range
  const normalizedBase = baseMidi > 67 ? baseMidi - 12 : baseMidi
  const midis = SCALE_SEMITONE_OFFSETS[quality].map((offset) => normalizedBase + offset)

  return {
    root,
    quality,
    notes,
    steps: SCALE_STEP_PATTERNS[quality],
    midis,
  }
}

export interface IntervalSpec {
  semitones: number
  shortLabel: string
  name: string
  formulaToken: string
  letterSpan: string
  targetMidi: number
  rootPitch: string
  targetPitch: string
}

const INTERVAL_CATALOG: Record<
  number,
  { shortLabel: string; name: string; formulaToken: string; letterSpan: string; preferFlat?: boolean }
> = {
  0: { shortLabel: 'P1', name: 'Unison', formulaToken: '1', letterSpan: '1st' },
  1: { shortLabel: 'm2', name: 'Minor 2nd', formulaToken: 'b2', letterSpan: '2nd', preferFlat: true },
  2: { shortLabel: 'M2', name: 'Major 2nd', formulaToken: '2', letterSpan: '2nd' },
  3: { shortLabel: 'm3', name: 'Minor 3rd', formulaToken: 'b3', letterSpan: '3rd', preferFlat: true },
  4: { shortLabel: 'M3', name: 'Major 3rd', formulaToken: '3', letterSpan: '3rd' },
  5: { shortLabel: 'P4', name: 'Perfect 4th', formulaToken: '4', letterSpan: '4th' },
  7: { shortLabel: 'P5', name: 'Perfect 5th', formulaToken: '5', letterSpan: '5th' },
  12: { shortLabel: 'P8', name: 'Octave', formulaToken: '8', letterSpan: '8th' },
}

export const FOUNDATIONS_INTERVAL_SEMITONES = [0, 1, 2, 3, 4, 5, 7, 12] as const

export function getIntervalSpec(rootMidi: number, semitones: number): IntervalSpec {
  const meta = INTERVAL_CATALOG[semitones] ?? INTERVAL_CATALOG[0]!
  const targetMidi = rootMidi + semitones
  return {
    semitones,
    shortLabel: meta.shortLabel,
    name: meta.name,
    formulaToken: meta.formulaToken,
    letterSpan: meta.letterSpan,
    targetMidi,
    rootPitch: midiToScientificPitch(rootMidi, false),
    targetPitch: midiToScientificPitch(targetMidi, Boolean(meta.preferFlat)),
  }
}

export interface MeterSpec {
  signature: '4/4' | '3/4' | '6/8'
  beats: number
  accentBeats: number[]
  beatLabels: string[]
  subdivisionLabel: string
  feelDescription: string
}

export function getMeterSpec(signature: '4/4' | '3/4' | '6/8'): MeterSpec {
  if (signature === '3/4') {
    return {
      signature: '3/4',
      beats: 3,
      accentBeats: [1],
      beatLabels: ['1', '2', '3'],
      subdivisionLabel: 'Simple triple (3 quarter-note beats per bar)',
      feelDescription: 'Strong Beat 1 downbeat followed by two lighter pulses (Waltz feel).',
    }
  }
  if (signature === '6/8') {
    return {
      signature: '6/8',
      beats: 6,
      accentBeats: [1, 4],
      beatLabels: ['1', '2', '3', '4', '5', '6'],
      subdivisionLabel: 'Compound duple (2 main pulses of 3 eighth notes)',
      feelDescription: 'Accents on Beats 1 and 4 create a rolling two-step swing.',
    }
  }
  return {
    signature: '4/4',
    beats: 4,
    accentBeats: [1],
    beatLabels: ['1', '2', '3', '4'],
    subdivisionLabel: 'Simple quadruple (4 quarter-note beats per bar)',
    feelDescription: 'Common time: four steady quarter-note beats anchored on Beat 1.',
  }
}

export interface RhythmFigureSpec {
  id: 'whole' | 'dotted_half' | 'half' | 'quarter' | 'eighth' | 'quarter_rest' | 'half_rest'
  label: string
  beats: number
  isRest: boolean
  vexDuration: string
  dotted?: boolean
  countText: string
}

export const RHYTHM_FIGURES: RhythmFigureSpec[] = [
  { id: 'whole', label: 'Whole Note', beats: 4, isRest: false, vexDuration: 'w', countText: '1 – 2 – 3 – 4' },
  { id: 'dotted_half', label: 'Dotted Half', beats: 3, isRest: false, vexDuration: 'h', dotted: true, countText: '1 – 2 – 3' },
  { id: 'half', label: 'Half Note', beats: 2, isRest: false, vexDuration: 'h', countText: '1 – 2' },
  { id: 'quarter', label: 'Quarter Note', beats: 1, isRest: false, vexDuration: 'q', countText: '1 beat' },
  { id: 'eighth', label: 'Eighth Note', beats: 0.5, isRest: false, vexDuration: '8', countText: '½ beat (1 &)' },
  { id: 'half_rest', label: 'Half Rest', beats: 2, isRest: true, vexDuration: 'hr', countText: '2 beats silence' },
  { id: 'quarter_rest', label: 'Quarter Rest', beats: 1, isRest: true, vexDuration: 'qr', countText: '1 beat silence' },
]

/**
 * Renders a crisp single VexFlow notation figure (note or rest) inside a container.
 */
export function renderRhythmFigureSvg(
  container: HTMLElement,
  figure: RhythmFigureSpec,
  isDark: boolean
): void {
  container.replaceChildren()
  const ink = isDark ? '#F4F4F5' : '#18181B'
  const line = isDark ? '#52525B' : '#A1A1AA'
  const surfaceBg = isDark ? '#121215' : '#FFFFFF'

  const renderer = new Renderer(container as HTMLDivElement, Renderer.Backends.SVG)
  renderer.resize(136, 108)
  const ctx = renderer.getContext() as SVGContext
  ctx.backgroundFillStyle = surfaceBg
  ctx.setFillStyle(ink)
  ctx.setStrokeStyle(ink)

  const stave = new Stave(8, 12, 118)
  stave.setStyle({ strokeStyle: line, fillStyle: ink })
  stave.addClef('treble')
  stave.setContext(ctx).draw()

  const note = new StaveNote({
    keys: [figure.isRest ? 'b/4' : 'g/4'],
    duration: figure.vexDuration,
  })
  note.setStyle({ fillStyle: ink, strokeStyle: ink })
  note.setStemStyle({ strokeStyle: ink, fillStyle: ink })
  note.setFlagStyle({ strokeStyle: ink, fillStyle: ink })

  if (figure.dotted) {
    Dot.buildAndAttach([note], { all: true })
  }

  const voice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(Voice.Mode.SOFT)
  voice.addTickables([note])
  new Formatter().joinVoices([voice]).format([voice], 54)
  voice.draw(ctx, stave)
}

/**
 * Renders a single-bar 6-line VexFlow TabStave for a chord voicing so beginners
 * see the exact link between chord boxes and 6-line TAB numbers.
 */
export function renderSingleTabMeasureSvg(
  container: HTMLElement,
  frets: Array<number | null>,
  isDark: boolean,
  activeStringIdx?: number | null
): void {
  container.replaceChildren()
  const ink = isDark ? '#F4F4F5' : '#18181B'
  const line = isDark ? '#52525B' : '#A1A1AA'
  const accent = isDark ? '#F59E0B' : '#D97706'
  const surfaceBg = isDark ? '#09090B' : '#F8F8F6'

  const renderer = new Renderer(container as HTMLDivElement, Renderer.Backends.SVG)
  renderer.resize(236, 136)
  const ctx = renderer.getContext() as SVGContext
  ctx.backgroundFillStyle = surfaceBg
  ctx.setFillStyle(ink)
  ctx.setStrokeStyle(ink)

  const tabStave = new TabStave(10, 10, 214, {
    numLines: 6,
    spacingBetweenLinesPx: 14,
  })
  tabStave.setStyle({ strokeStyle: line, fillStyle: ink })
  tabStave.addClef('tab')
  tabStave.setEndBarType(BarlineType.END)
  tabStave.setContext(ctx).draw()
  tabStave.setNoteStartX(tabStave.getNoteStartX() + 24)

  // VexFlow TabNote str: 1 = high e (top line), 6 = low E (bottom line)
  const positions = frets
    .map((fret, idx) => {
      const strNum = 6 - idx
      return {
        str: strNum,
        fret: fret === null ? 'X' : String(fret),
        isSelected: activeStringIdx === idx,
      }
    })
    .filter((p) => activeStringIdx == null || p.isSelected || frets[6 - p.str] !== null)

  const tabNote = new TabNote(
    {
      positions: positions.map((p) => ({ str: p.str, fret: p.fret })),
      duration: 'w',
    },
    false
  )
  tabNote.setFontSize(12)
  tabNote.setStyle({
    fillStyle: activeStringIdx != null ? accent : ink,
    strokeStyle: activeStringIdx != null ? accent : ink,
  })

  const voice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(Voice.Mode.SOFT)
  voice.addTickables([tabNote])
  new Formatter().joinVoices([voice]).format([voice], 110)
  voice.draw(ctx, tabStave)

  const svg = container.querySelector('svg')
  if (svg) {
    svg.style.maxWidth = '100%'
    svg.style.height = 'auto'
  }

  // Suppress unused import warning cleanly while keeping Accidental available if extended
  void Accidental
}
