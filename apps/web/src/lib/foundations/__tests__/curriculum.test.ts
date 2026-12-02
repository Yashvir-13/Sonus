import { describe, it, expect, beforeEach } from 'vitest'
import {
  FOUNDATIONS_PHASES,
  FOUNDATIONS_LESSONS,
  getFilteredLessons,
} from '@/lib/foundations/curriculum'
import {
  GUITAR_OPEN_STRINGS,
  PIANO_MIDDLE_C_MIDI,
  midiToScientificPitch,
  getScaleBreakdown,
  getIntervalSpec,
  getMeterSpec,
} from '@/lib/foundations/music-facts'
import {
  FOUNDATIONS_STORAGE_KEY,
  loadFoundationsProgress,
  saveFoundationsProgress,
  toggleLessonStudied,
} from '@/lib/foundations/progress-storage'
import { ALL_BUILTIN_SUMMARIES } from '@/lib/music/song-catalog-index'

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

describe('Foundations Curriculum Integrity', () => {
  it('defines 4 structured phases and 13 authentic lessons', () => {
    expect(FOUNDATIONS_PHASES.map((p) => p.id)).toEqual([
      'instrument',
      'language',
      'scales',
      'chords',
    ])
    expect(FOUNDATIONS_LESSONS).toHaveLength(13)
    const ids = new Set(FOUNDATIONS_LESSONS.map((l) => l.id))
    expect(ids.size).toBe(13)
  })

  it('filters lessons accurately by InstrumentFocus (both, piano, guitar)', () => {
    const all = getFilteredLessons('both')
    const piano = getFilteredLessons('piano')
    const guitar = getFilteredLessons('guitar')

    expect(all).toHaveLength(13)
    expect(piano).toHaveLength(10)
    expect(guitar).toHaveLength(10)

    expect(piano.every((l) => l.instrumentScope !== 'guitar')).toBe(true)
    expect(guitar.every((l) => l.instrumentScope !== 'piano')).toBe(true)
    expect(piano.some((l) => l.id === 'inst_piano_basics')).toBe(true)
    expect(piano.some((l) => l.id === 'lang_grand_staff')).toBe(true)
    expect(guitar.some((l) => l.id === 'inst_guitar_basics')).toBe(true)
    expect(guitar.some((l) => l.id === 'lang_chord_boxes_tab')).toBe(true)
  })

  it('keeps every plate concise to prevent text dumps', () => {
    for (const lesson of FOUNDATIONS_LESSONS) {
      const bodyWords =
        wordCount(lesson.summary) +
        lesson.corePoints.reduce((sum, pt) => sum + wordCount(pt), 0)
      expect(bodyWords).toBeLessThanOrEqual(90)
      expect(wordCount(lesson.hearAndNotice)).toBeLessThanOrEqual(45)
      expect(lesson.corePoints.length).toBeGreaterThanOrEqual(2)
      expect(lesson.corePoints.length).toBeLessThanOrEqual(4)
      expect(lesson.referenceSource.length).toBeGreaterThan(3)
    }
  })

  it('points practice handoffs only to verified difficulty-1 catalog songs', () => {
    const byId = new Map(ALL_BUILTIN_SUMMARIES.map((s) => [s.id, s]))

    for (const lesson of FOUNDATIONS_LESSONS) {
      for (const handoff of lesson.handoffs ?? []) {
        if (handoff.target === 'practice' && handoff.songId) {
          const song = byId.get(handoff.songId)
          expect(song).toBeDefined()
          expect(song?.difficulty).toBe(1)
          if (handoff.instrument) {
            expect(song?.instrument).toBe(handoff.instrument)
          }
        }
      }
    }
  })
})

describe('Foundations Music Facts & Derivations', () => {
  it('defines exact standard guitar open strings 6th through 1st', () => {
    expect(GUITAR_OPEN_STRINGS.map((s) => s.stringNum)).toEqual([6, 5, 4, 3, 2, 1])
    expect(GUITAR_OPEN_STRINGS.map((s) => s.midi)).toEqual([40, 45, 50, 55, 59, 64])
    expect(GUITAR_OPEN_STRINGS.map((s) => s.pitch)).toEqual(['E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    expect(GUITAR_OPEN_STRINGS[0]!.hz).toBeCloseTo(82.41, 1)
    expect(GUITAR_OPEN_STRINGS[1]!.hz).toBeCloseTo(110.0, 1)
    expect(GUITAR_OPEN_STRINGS[5]!.hz).toBeCloseTo(329.63, 1)
  })

  it('formats Middle C and enharmonic pitches accurately', () => {
    expect(PIANO_MIDDLE_C_MIDI).toBe(60)
    expect(midiToScientificPitch(60)).toBe('C4')
    expect(midiToScientificPitch(61, false)).toBe('C#4')
    expect(midiToScientificPitch(61, true)).toBe('Db4')
  })

  it('derives authentic Major and Natural Minor scale notes and step formulas', () => {
    const gMaj = getScaleBreakdown('G', 'major')
    expect(gMaj.notes).toEqual(['G', 'A', 'B', 'C', 'D', 'E', 'F#'])
    expect(gMaj.steps).toEqual(['W', 'W', 'H', 'W', 'W', 'W', 'H'])
    expect(gMaj.midis).toEqual([67, 69, 71, 72, 74, 76, 78, 79])

    const aMin = getScaleBreakdown('A', 'minor')
    expect(aMin.notes).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G'])
    expect(aMin.steps).toEqual(['W', 'H', 'W', 'W', 'H', 'W', 'W'])
    expect(aMin.midis).toEqual([57, 59, 60, 62, 64, 65, 67, 69])
  })

  it('computes exact interval specs and meter accent patterns', () => {
    expect(getIntervalSpec(60, 4)).toEqual({
      semitones: 4,
      shortLabel: 'M3',
      name: 'Major 3rd',
      formulaToken: '3',
      letterSpan: '3rd',
      targetMidi: 64,
      rootPitch: 'C4',
      targetPitch: 'E4',
    })

    expect(getIntervalSpec(60, 3)).toEqual({
      semitones: 3,
      shortLabel: 'm3',
      name: 'Minor 3rd',
      formulaToken: 'b3',
      letterSpan: '3rd',
      targetMidi: 63,
      rootPitch: 'C4',
      targetPitch: 'Eb4',
    })

    expect(getMeterSpec('4/4').accentBeats).toEqual([1])
    expect(getMeterSpec('3/4').accentBeats).toEqual([1])
    expect(getMeterSpec('6/8').beats).toBe(6)
    expect(getMeterSpec('6/8').accentBeats).toEqual([1, 4])
  })
})

describe('Foundations Progress Storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('returns clean defaults when empty or malformed JSON is stored', () => {
    expect(loadFoundationsProgress()).toEqual({
      studiedLessonIds: [],
      instrumentFocus: 'both',
      lastLessonId: 'inst_guitar_basics',
    })

    window.localStorage.setItem(FOUNDATIONS_STORAGE_KEY, '{corrupt json')
    expect(loadFoundationsProgress().studiedLessonIds).toEqual([])
  })

  it('persists and toggles studied lesson IDs cleanly', () => {
    const first = toggleLessonStudied('inst_piano_basics')
    expect(first.studiedLessonIds).toEqual(['inst_piano_basics'])

    const second = toggleLessonStudied('lang_pulse_meter')
    expect(second.studiedLessonIds).toEqual(['inst_piano_basics', 'lang_pulse_meter'])

    const third = toggleLessonStudied('inst_piano_basics')
    expect(third.studiedLessonIds).toEqual(['lang_pulse_meter'])

    saveFoundationsProgress({
      studiedLessonIds: ['lang_pulse_meter'],
      instrumentFocus: 'piano',
      lastLessonId: 'lang_grand_staff',
    })
    expect(loadFoundationsProgress()).toEqual({
      studiedLessonIds: ['lang_pulse_meter'],
      instrumentFocus: 'piano',
      lastLessonId: 'lang_grand_staff',
    })
  })
})
