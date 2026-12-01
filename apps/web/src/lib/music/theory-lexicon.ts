/**
 * Music Theory Lexicon & Comprehensive Chord/Scale Compendium
 *
 * Provides complete diatonic, pentatonic, modal, chromatic, triad, 7th,
 * and extended chord voicings for guitar and piano.
 */

import { Chord, Note, Scale } from 'tonal'
import {
  resolveChordVoicing,
  type GuitarScalePositionNote,
  type GuitarTabVoicing,
  type PianoVoicing,
} from './chord-voicings'

export type TheoryCategory = 'triads' | 'sevenths' | 'extended' | 'scales'

export interface TheoryEntry {
  id: string
  root: string
  name: string
  symbol: string
  category: TheoryCategory
  formula: string
  intervals: string[]
  notes: string[]
  description: string
  mood: string
  pianoMidi: number[]
  guitarVoicing: GuitarTabVoicing
  pianoVoicing: PianoVoicing
}

export const THEORY_ROOTS = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const

export type TheoryRoot = (typeof THEORY_ROOTS)[number]

const SEMITONE_MAP: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
}

const FLAT_KEY_ROOTS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb'])
const CHROMATIC_SHARP_SCALE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const CHROMATIC_FLAT_SCALE = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const GUITAR_OPEN_MIDI = [40, 45, 50, 55, 59, 64] as const

const TONAL_SCALE_NAME_MAP: Record<string, string> = {
  'Major (Ionian)': 'major',
  Dorian: 'dorian',
  Phrygian: 'phrygian',
  Lydian: 'lydian',
  Mixolydian: 'mixolydian',
  'Natural Minor (Aeolian)': 'aeolian',
  'Minor Pentatonic': 'minor pentatonic',
  'Major Pentatonic': 'major pentatonic',
  'Blues Scale': 'blues',
  'Harmonic Minor': 'harmonic minor',
  'Whole Tone': 'whole tone',
  Chromatic: 'chromatic',
}

function simplifyExtremeAccidentals(note: string): string {
  return note.includes('##') || note.includes('bb') ? Note.simplify(note) : note
}

export function getNoteByInterval(root: string, semitones: number): string {
  const rootIdx = SEMITONE_MAP[root] ?? 0
  const targetIdx = (rootIdx + semitones) % 12
  const table = FLAT_KEY_ROOTS.has(root) ? CHROMATIC_FLAT_SCALE : CHROMATIC_SHARP_SCALE
  return table[targetIdx]!
}

function resolvePatternNotes(root: TheoryRoot, tmpl: PatternTemplate): string[] {
  const rootIdx = SEMITONE_MAP[root] ?? 0
  if (tmpl.category === 'scales') {
    if (tmpl.name === 'Chromatic') {
      return tmpl.semitones.map((st) => getNoteByInterval(root, st))
    }
    const tonalScaleName = TONAL_SCALE_NAME_MAP[tmpl.name]
    if (tonalScaleName) {
      const notes = Scale.get(`${root} ${tonalScaleName}`).notes
      if (notes.length === tmpl.semitones.length) {
        return notes.map(simplifyExtremeAccidentals)
      }
    }
    return tmpl.semitones.map((st) => getNoteByInterval(root, st))
  }

  const chordQuery = `${root}${tmpl.symbol || 'M'}`
  const chordNotes = Chord.get(chordQuery).notes
  if (chordNotes.length > 0) {
    return chordNotes.map(simplifyExtremeAccidentals)
  }

  return tmpl.semitones.map((st) => {
    const idx = (rootIdx + st) % 12
    const table = FLAT_KEY_ROOTS.has(root) ? CHROMATIC_FLAT_SCALE : CHROMATIC_SHARP_SCALE
    return table[idx]!
  })
}

function buildGuitarScaleVoicing(
  root: TheoryRoot,
  semitones: number[],
  scaleName: string
): GuitarTabVoicing {
  const rootPc = SEMITONE_MAP[root] ?? 0
  const scalePcs = new Set(semitones.map((st) => (rootPc + st) % 12))
  const rootFret6 = (rootPc - 4 + 12) % 12

  const windowStart = rootFret6 === 0 ? 0 : Math.max(1, rootFret6 - 1)
  const windowEnd = rootFret6 === 0 ? 4 : windowStart + 3

  const scaleNotes: GuitarScalePositionNote[] = []
  GUITAR_OPEN_MIDI.forEach((openMidi, stringIndex) => {
    for (let fret = windowStart; fret <= windowEnd; fret++) {
      const pc = (openMidi + fret) % 12
      if (scalePcs.has(pc)) {
        scaleNotes.push({
          stringIndex,
          fret,
          isRoot: pc === rootPc,
        })
      }
    }
  })

  const posFrets = scaleNotes.filter((n) => n.fret > 0).map((n) => n.fret)
  const minPos = posFrets.length > 0 ? Math.min(...posFrets) : 1
  const baseFret = rootFret6 === 0 || minPos <= 1 ? 1 : minPos
  const spanLabel =
    windowStart === 0
      ? `Open–4th Fret Box · ${root} Root`
      : `Frets ${baseFret}–${baseFret + 3} Box · ${root} Root`

  return {
    frets: [],
    fingering: '',
    strings: 'E A D G B E',
    baseFret,
    scaleNotes,
    positionLabel: `${scaleName} · ${spanLabel}`,
  }
}

export interface PatternTemplate {
  name: string
  symbol: string
  category: TheoryCategory
  formula: string
  intervals: string[]
  semitones: number[]
  description: string
  mood: string
  guitarOffsets: (number | null)[]
  guitarFingering: string
}

export const PATTERN_TEMPLATES: PatternTemplate[] = [
  // ─── TRIADS ─────────────────────────────────────────────────────────────
  {
    name: 'Major',
    symbol: '',
    category: 'triads',
    formula: '1 - 3 - 5',
    intervals: ['Root', 'Major 3rd', 'Perfect 5th'],
    semitones: [0, 4, 7],
    description: 'Bright, stable, foundational harmony across classical, folk, and rock.',
    mood: 'Triumphant · Resolute · Open',
    guitarOffsets: [null, 3, 2, 0, 1, 0],
    guitarFingering: 'x 3 2 0 1 0',
  },
  {
    name: 'Minor',
    symbol: 'm',
    category: 'triads',
    formula: '1 - b3 - 5',
    intervals: ['Root', 'Minor 3rd', 'Perfect 5th'],
    semitones: [0, 3, 7],
    description: 'Emotional, introspective, melancholic foundation of modal music.',
    mood: 'Introspective · Somber · Poignant',
    guitarOffsets: [null, 0, 2, 2, 1, 0],
    guitarFingering: 'x 0 2 2 1 0',
  },
  {
    name: 'Diminished',
    symbol: 'dim',
    category: 'triads',
    formula: '1 - b3 - b5',
    intervals: ['Root', 'Minor 3rd', 'Diminished 5th'],
    semitones: [0, 3, 6],
    description: 'Tense, unstable leading chord resolving to the tonic.',
    mood: 'Tense · Suspenseful · Unsettled',
    guitarOffsets: [null, null, 1, 2, 1, null],
    guitarFingering: 'x x 1 2 1 x',
  },
  {
    name: 'Augmented',
    symbol: 'aug',
    category: 'triads',
    formula: '1 - 3 - #5',
    intervals: ['Root', 'Major 3rd', 'Augmented 5th'],
    semitones: [0, 4, 8],
    description: 'Dreamy, symmetrical whole-tone quality creating suspension and wonder.',
    mood: 'Mysterious · Dreamy · Floating',
    guitarOffsets: [null, 3, 2, 1, 1, null],
    guitarFingering: 'x 3 2 1 1 x',
  },
  {
    name: 'Suspended 2nd',
    symbol: 'sus2',
    category: 'triads',
    formula: '1 - 2 - 5',
    intervals: ['Root', 'Major 2nd', 'Perfect 5th'],
    semitones: [0, 2, 7],
    description: 'Spacious and ambiguous; lacks the defining 3rd.',
    mood: 'Airy · Ethereal · Modern',
    guitarOffsets: [null, 3, 0, 0, 1, 3],
    guitarFingering: 'x 3 0 0 1 4',
  },
  {
    name: 'Suspended 4th',
    symbol: 'sus4',
    category: 'triads',
    formula: '1 - 4 - 5',
    intervals: ['Root', 'Perfect 4th', 'Perfect 5th'],
    semitones: [0, 5, 7],
    description: 'Anticipation and urgency, yearning to resolve down to the major 3rd.',
    mood: 'Urgent · Yearning · Anticipatory',
    guitarOffsets: [null, 3, 3, 0, 1, 1],
    guitarFingering: 'x 3 4 0 1 1',
  },

  // ─── 7TH CHORDS ─────────────────────────────────────────────────────────
  {
    name: 'Major 7th',
    symbol: 'maj7',
    category: 'sevenths',
    formula: '1 - 3 - 5 - 7',
    intervals: ['Root', 'Major 3rd', 'Perfect 5th', 'Major 7th'],
    semitones: [0, 4, 7, 11],
    description: 'Lush, warm jazz harmony with rich acoustic color and peaceful dissonance.',
    mood: 'Lush · Warm · Sophisticated',
    guitarOffsets: [null, 3, 2, 0, 0, 0],
    guitarFingering: 'x 3 2 0 0 0',
  },
  {
    name: 'Minor 7th',
    symbol: 'm7',
    category: 'sevenths',
    formula: '1 - b3 - 5 - b7',
    intervals: ['Root', 'Minor 3rd', 'Perfect 5th', 'Minor 7th'],
    semitones: [0, 3, 7, 10],
    description: 'Silky, mellow groove harmony essential to neo-soul, R&B, and jazz.',
    mood: 'Smooth · Soulful · Relaxed',
    guitarOffsets: [null, 0, 2, 0, 1, 0],
    guitarFingering: 'x 0 2 0 1 0',
  },
  {
    name: 'Dominant 7th',
    symbol: '7',
    category: 'sevenths',
    formula: '1 - 3 - 5 - b7',
    intervals: ['Root', 'Major 3rd', 'Perfect 5th', 'Minor 7th'],
    semitones: [0, 4, 7, 10],
    description: 'Bluesy, driving harmonic engine propelling progressions to resolution.',
    mood: 'Gritty · Driving · Bluesy',
    guitarOffsets: [null, 3, 2, 3, 1, 0],
    guitarFingering: 'x 3 2 4 1 0',
  },
  {
    name: 'Diminished 7th',
    symbol: 'dim7',
    category: 'sevenths',
    formula: '1 - b3 - b5 - bb7',
    intervals: ['Root', 'Minor 3rd', 'Diminished 5th', 'Diminished 7th'],
    semitones: [0, 3, 6, 9],
    description: 'Fully symmetrical minor-third stack with dramatic, haunting chromatic tension.',
    mood: 'Dramatic · Haunting · Noir',
    guitarOffsets: [null, null, 1, 2, 1, 2],
    guitarFingering: 'x x 1 3 2 4',
  },
  {
    name: 'Half-Diminished',
    symbol: 'm7b5',
    category: 'sevenths',
    formula: '1 - b3 - b5 - b7',
    intervals: ['Root', 'Minor 3rd', 'Diminished 5th', 'Minor 7th'],
    semitones: [0, 3, 6, 10],
    description: 'The definitive minor ii-V-I pivot chord in jazz and romantic classical.',
    mood: 'Poignant · Cinematic · Bittersweet',
    guitarOffsets: [null, null, 1, 2, 1, 1],
    guitarFingering: 'x x 1 3 2 2',
  },
  {
    name: 'Minor-Major 7th',
    symbol: 'mMaj7',
    category: 'sevenths',
    formula: '1 - b3 - 5 - 7',
    intervals: ['Root', 'Minor 3rd', 'Perfect 5th', 'Major 7th'],
    semitones: [0, 3, 7, 11],
    description: 'The iconic James Bond spy chord; eerie, mysterious, and tense.',
    mood: 'Eerie · Spy-Noir · Complex',
    guitarOffsets: [null, 3, 1, 0, 0, null],
    guitarFingering: 'x 3 1 0 0 x',
  },

  // ─── EXTENDED & ALTERED ─────────────────────────────────────────────────
  {
    name: 'Dominant 9th',
    symbol: '9',
    category: 'extended',
    formula: '1 - 3 - 5 - b7 - 9',
    intervals: ['Root', 'Major 3rd', 'Perfect 5th', 'Minor 7th', 'Major 9th'],
    semitones: [0, 4, 7, 10, 14],
    description: 'Funky, buoyant extension adding color without muddiness.',
    mood: 'Funky · Upbeat · Bright',
    guitarOffsets: [null, 3, 2, 3, 3, null],
    guitarFingering: 'x 2 1 3 3 x',
  },
  {
    name: 'Major 9th',
    symbol: 'maj9',
    category: 'extended',
    formula: '1 - 3 - 5 - 7 - 9',
    intervals: ['Root', 'Major 3rd', 'Perfect 5th', 'Major 7th', 'Major 9th'],
    semitones: [0, 4, 7, 11, 14],
    description: 'Modern ambient harmony, sprawling, shimmering, and cinematic.',
    mood: 'Shimmering · Cinematic · Expansive',
    guitarOffsets: [null, 3, 2, 4, 3, null],
    guitarFingering: 'x 2 1 4 3 x',
  },
  {
    name: 'Minor 9th',
    symbol: 'm9',
    category: 'extended',
    formula: '1 - b3 - 5 - b7 - 9',
    intervals: ['Root', 'Minor 3rd', 'Perfect 5th', 'Minor 7th', 'Major 9th'],
    semitones: [0, 3, 7, 10, 14],
    description: 'Silky smooth jazz chord with delicate warmth and deep introspection.',
    mood: 'Deep · Mellow · Reflective',
    guitarOffsets: [null, 3, 1, 3, 3, null],
    guitarFingering: 'x 2 1 3 4 x',
  },
  {
    name: 'Add9',
    symbol: 'add9',
    category: 'extended',
    formula: '1 - 3 - 5 - 9',
    intervals: ['Root', 'Major 3rd', 'Perfect 5th', 'Major 9th'],
    semitones: [0, 4, 7, 14],
    description: 'Signature acoustic singer-songwriter chime; major feel with sparkling 9th.',
    mood: 'Acoustic · Chime · Pastoral',
    guitarOffsets: [null, 3, 2, 0, 3, 0],
    guitarFingering: 'x 2 1 0 3 0',
  },
  {
    name: 'Hendrix 7#9',
    symbol: '7#9',
    category: 'extended',
    formula: '1 - 3 - 5 - b7 - #9',
    intervals: ['Root', 'Major 3rd', 'Perfect 5th', 'Minor 7th', 'Augmented 9th'],
    semitones: [0, 4, 7, 10, 15],
    description: 'The psychedelic rock staple; clashes major 3rd and minor 3rd for raw power.',
    mood: 'Electrifying · Aggressive · Psychedelic',
    guitarOffsets: [null, 3, 2, 3, 4, null],
    guitarFingering: 'x 2 1 3 4 x',
  },
  {
    name: 'Dominant 7b9',
    symbol: '7b9',
    category: 'extended',
    formula: '1 - 3 - 5 - b7 - b9',
    intervals: ['Root', 'Major 3rd', 'Perfect 5th', 'Minor 7th', 'Minor 9th'],
    semitones: [0, 4, 7, 10, 13],
    description: 'Spanish flamenco and bebop dominant creating strong pull to minor tonic.',
    mood: 'Flamenco · Bebop · Passionate',
    guitarOffsets: [null, 3, 2, 3, 2, null],
    guitarFingering: 'x 2 1 3 1 x',
  },

  // ─── SCALES & MODES ─────────────────────────────────────────────────────
  {
    name: 'Major (Ionian)',
    symbol: 'Major Scale',
    category: 'scales',
    formula: '1 - 2 - 3 - 4 - 5 - 6 - 7',
    intervals: ['Root', 'Maj 2nd', 'Maj 3rd', 'Perf 4th', 'Perf 5th', 'Maj 6th', 'Maj 7th'],
    semitones: [0, 2, 4, 5, 7, 9, 11],
    description: 'Standard diatonic major scale; bright, balanced, and consonant.',
    mood: 'Pure · Heroic · Bright',
    guitarOffsets: [null, 3, 2, 0, 1, 0],
    guitarFingering: 'x 3 2 0 1 0',
  },
  {
    name: 'Dorian',
    symbol: 'Dorian Mode',
    category: 'scales',
    formula: '1 - 2 - b3 - 4 - 5 - 6 - b7',
    intervals: ['Root', 'Maj 2nd', 'Min 3rd', 'Perf 4th', 'Perf 5th', 'Maj 6th', 'Min 7th'],
    semitones: [0, 2, 3, 5, 7, 9, 10],
    description: 'Minor mode with a bright natural 6th. The sound of Carlos Santana and Miles Davis.',
    mood: 'Jazzy · Hopeful Minor · Celtic',
    guitarOffsets: [null, 0, 2, 0, 1, 2],
    guitarFingering: 'x 0 2 0 1 3',
  },
  {
    name: 'Phrygian',
    symbol: 'Phrygian Mode',
    category: 'scales',
    formula: '1 - b2 - b3 - 4 - 5 - b6 - b7',
    intervals: ['Root', 'Min 2nd', 'Min 3rd', 'Perf 4th', 'Perf 5th', 'Min 6th', 'Min 7th'],
    semitones: [0, 1, 3, 5, 7, 8, 10],
    description: 'Dark, exotic Spanish flavor defined by the half-step minor second.',
    mood: 'Exotic · Spanish · Intense',
    guitarOffsets: [0, 2, 2, 0, 0, 0],
    guitarFingering: '0 2 3 0 0 0',
  },
  {
    name: 'Lydian',
    symbol: 'Lydian Mode',
    category: 'scales',
    formula: '1 - 2 - 3 - #4 - 5 - 6 - 7',
    intervals: ['Root', 'Maj 2nd', 'Maj 3rd', 'Aug 4th', 'Perf 5th', 'Maj 6th', 'Maj 7th'],
    semitones: [0, 2, 4, 6, 7, 9, 11],
    description: 'Ethereal, mystical major mode with raised 4th. Used heavily in film scores.',
    mood: 'Mystical · Wonder · Space',
    guitarOffsets: [null, 3, 4, 4, 3, null],
    guitarFingering: 'x 1 3 3 2 x',
  },
  {
    name: 'Mixolydian',
    symbol: 'Mixolydian Mode',
    category: 'scales',
    formula: '1 - 2 - 3 - 4 - 5 - 6 - b7',
    intervals: ['Root', 'Maj 2nd', 'Maj 3rd', 'Perf 4th', 'Perf 5th', 'Maj 6th', 'Min 7th'],
    semitones: [0, 2, 4, 5, 7, 9, 10],
    description: 'Classic rock and blues mode; major feel with a relaxed flattened 7th.',
    mood: 'Bluesy · Classic Rock · Groovy',
    guitarOffsets: [3, 2, 0, 0, 0, 1],
    guitarFingering: '3 2 0 0 0 1',
  },
  {
    name: 'Natural Minor (Aeolian)',
    symbol: 'Minor Scale',
    category: 'scales',
    formula: '1 - 2 - b3 - 4 - 5 - b6 - b7',
    intervals: ['Root', 'Maj 2nd', 'Min 3rd', 'Perf 4th', 'Perf 5th', 'Min 6th', 'Min 7th'],
    semitones: [0, 2, 3, 5, 7, 8, 10],
    description: 'The foundation of minor key harmony, brooding, melancholy, and expressive.',
    mood: 'Brooding · Melancholy · Expressive',
    guitarOffsets: [null, 0, 2, 2, 1, 0],
    guitarFingering: 'x 0 2 2 1 0',
  },
  {
    name: 'Minor Pentatonic',
    symbol: 'm Pentatonic',
    category: 'scales',
    formula: '1 - b3 - 4 - 5 - b7',
    intervals: ['Root', 'Min 3rd', 'Perf 4th', 'Perf 5th', 'Min 7th'],
    semitones: [0, 3, 5, 7, 10],
    description: 'The five-note cornerstone of electric guitar solos, blues, and hard rock.',
    mood: 'Electrifying · Universal · Gritty',
    guitarOffsets: [null, 0, 2, 2, 1, 0],
    guitarFingering: 'x 0 2 2 1 0',
  },
  {
    name: 'Major Pentatonic',
    symbol: 'Maj Pentatonic',
    category: 'scales',
    formula: '1 - 2 - 3 - 5 - 6',
    intervals: ['Root', 'Maj 2nd', 'Maj 3rd', 'Perf 5th', 'Maj 6th'],
    semitones: [0, 2, 4, 7, 9],
    description: 'Sweet, soulful five-note scale with zero dissonant half-steps.',
    mood: 'Sweet · Soulful · Carefree',
    guitarOffsets: [null, 3, 2, 0, 1, 0],
    guitarFingering: 'x 3 2 0 1 0',
  },
  {
    name: 'Blues Scale',
    symbol: 'Blues',
    category: 'scales',
    formula: '1 - b3 - 4 - b5 - 5 - b7',
    intervals: ['Root', 'Min 3rd', 'Perf 4th', 'Dim 5th (Blue Note)', 'Perf 5th', 'Min 7th'],
    semitones: [0, 3, 5, 6, 7, 10],
    description: 'Minor pentatonic amplified by the raw tension of the tritone "blue note".',
    mood: 'Raw · Stinging · Authentic Blues',
    guitarOffsets: [null, 0, 1, 2, 1, 0],
    guitarFingering: 'x 0 1 2 1 0',
  },
  {
    name: 'Harmonic Minor',
    symbol: 'Harmonic Min',
    category: 'scales',
    formula: '1 - 2 - b3 - 4 - 5 - b6 - 7',
    intervals: ['Root', 'Maj 2nd', 'Min 3rd', 'Perf 4th', 'Perf 5th', 'Min 6th', 'Maj 7th'],
    semitones: [0, 2, 3, 5, 7, 8, 11],
    description: 'Classical neoclassical scale with dramatic augmented 2nd interval.',
    mood: 'Neoclassical · Dramatic · Middle-Eastern',
    guitarOffsets: [null, 0, 2, 2, 1, 4],
    guitarFingering: 'x 0 2 2 1 4',
  },
  {
    name: 'Whole Tone',
    symbol: 'Whole Tone',
    category: 'scales',
    formula: '1 - 2 - 3 - #4 - #5 - b7',
    intervals: ['Root', 'Maj 2nd', 'Maj 3rd', 'Aug 4th', 'Aug 5th', 'Min 7th'],
    semitones: [0, 2, 4, 6, 8, 10],
    description: 'Symmetrical dream scale of Debussy and impressionism; creates weightlessness.',
    mood: 'Dreamlike · Weightless · Impressionist',
    guitarOffsets: [null, 3, 2, 1, 2, null],
    guitarFingering: 'x 3 2 1 2 x',
  },
  {
    name: 'Chromatic',
    symbol: 'Chromatic',
    category: 'scales',
    formula: 'All 12 Semitones',
    intervals: ['All 12 Pitches'],
    semitones: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    description: 'Complete 12-tone total spectrum used for transitions and virtuoso runs.',
    mood: 'Infinite · Virtuosic · Fluid',
    guitarOffsets: [0, 1, 2, 3, 4, 5],
    guitarFingering: '1 2 3 4 1 2',
  },
]

/**
 * Builds a concrete TheoryEntry for a given Root and PatternTemplate.
 */
export function buildTheoryEntry(root: TheoryRoot, tmpl: PatternTemplate): TheoryEntry {
  const rootMidi = 60 + (SEMITONE_MAP[root] ?? 0) // Middle C base
  const notes = resolvePatternNotes(root, tmpl)

  const rawScaleMidi = tmpl.semitones.map((st) => rootMidi + st)
  // Keep linear scales inside the C3-C5 keyboard display range (48..72) whenever possible
  const scaleShiftedMidi =
    tmpl.category === 'scales' && Math.max(...rawScaleMidi) > 72
      ? rawScaleMidi.map((m) => m - 12)
      : rawScaleMidi

  const bassMidi = tmpl.category === 'scales' ? scaleShiftedMidi[0]! : rootMidi - 12
  const pianoMidi = scaleShiftedMidi

  // Split into left hand bass and right hand cluster (single-line highlight for scales)
  const lhPitches = tmpl.category === 'scales' ? [] : [bassMidi]
  const rhPitches =
    tmpl.category === 'scales'
      ? pianoMidi
      : pianoMidi.map((m) => (m < 58 ? m + 12 : m))

  const symbol = tmpl.symbol ? `${root}${tmpl.symbol}` : `${root} ${tmpl.name}`
  const chordSymbol = tmpl.symbol ? `${root}${tmpl.symbol}` : root

  let guitarVoicing: GuitarTabVoicing
  let pianoVoicing: PianoVoicing = {
    lhNotes: tmpl.category === 'scales' ? [] : [getNoteByInterval(root, 0)],
    rhNotes: notes,
    lhPitches,
    rhPitches,
  }

  if (tmpl.category === 'scales') {
    guitarVoicing = buildGuitarScaleVoicing(root, tmpl.semitones, tmpl.name)
  } else {
    // Calculate chord fallback coordinates adjusted for root transpose
    const rootShift = (SEMITONE_MAP[root] ?? 0) - (SEMITONE_MAP['C'] ?? 0)
    const fallbackFrets = tmpl.guitarOffsets.map((f) => {
      if (f === null) return null
      if (f === 0) return (f + (rootShift > 0 ? rootShift : 0)) % 12
      const shifted = f + rootShift
      return shifted >= 0 ? shifted : shifted + 12
    })
    const minPosFret = fallbackFrets.reduce<number>(
      (min, f) => (f !== null && f > 0 ? Math.min(min, f) : min),
      99
    )
    const fallbackBaseFret = minPosFret <= 3 || minPosFret === 99 ? 1 : minPosFret
    guitarVoicing = {
      frets: fallbackFrets,
      fingering: tmpl.guitarFingering,
      strings: 'E A D G B E',
      baseFret: fallbackBaseFret,
    }

    try {
      const standardVoicing = resolveChordVoicing(chordSymbol)
      if (standardVoicing?.guitarTab && standardVoicing.guitarTab.frets.some((f) => f !== null)) {
        guitarVoicing = standardVoicing.guitarTab
      }
      if (standardVoicing?.pianoVoicing && standardVoicing.pianoVoicing.rhPitches.length > 0) {
        pianoVoicing = standardVoicing.pianoVoicing
      }
    } catch {
      // Fallback to generated pattern
    }
  }

  return {
    id: `${root.toLowerCase()}_${tmpl.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    root,
    name: `${root} ${tmpl.name}`,
    symbol,
    category: tmpl.category,
    formula: tmpl.formula,
    intervals: tmpl.intervals,
    notes,
    description: tmpl.description,
    mood: tmpl.mood,
    pianoMidi: [bassMidi, ...rhPitches],
    guitarVoicing,
    pianoVoicing,
  }
}

/**
 * Returns all generated entries for a given root.
 */
export function getTheoryEntriesByRoot(root: TheoryRoot): TheoryEntry[] {
  return PATTERN_TEMPLATES.map((tmpl) => buildTheoryEntry(root, tmpl))
}

/**
 * Returns all generated entries matching a given category.
 */
export function getTheoryEntriesByCategory(category: TheoryCategory, root?: TheoryRoot): TheoryEntry[] {
  const rootsToScan = root ? [root] : THEORY_ROOTS
  const results: TheoryEntry[] = []
  for (const r of rootsToScan) {
    for (const tmpl of PATTERN_TEMPLATES) {
      if (tmpl.category === category) {
        results.push(buildTheoryEntry(r, tmpl))
      }
    }
  }
  return results
}
