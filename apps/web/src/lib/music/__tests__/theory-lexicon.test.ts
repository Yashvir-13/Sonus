import { describe, it, expect } from 'vitest'
import { Chord } from 'tonal'
import { MusicalChord } from '../musical-chord'
import { getTheoryEntriesByCategory, THEORY_ROOTS } from '../theory-lexicon'

const GUITAR_STRING_MIDI = [40, 45, 50, 55, 59, 64]

describe('Theory Lexicon & Guitar Voicings Accuracy', () => {
  it('spells F# Major scale and triad purely with sharps (no Bb/Eb flats)', () => {
    const scales = getTheoryEntriesByCategory('scales', 'F#')
    const ionian = scales.find((s) => s.name === 'F# Major (Ionian)')
    expect(ionian).toBeDefined()
    expect(ionian!.notes).toEqual(['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#'])

    const triads = getTheoryEntriesByCategory('triads', 'F#')
    const fSharpMajor = triads.find((t) => t.name === 'F# Major')
    expect(fSharpMajor).toBeDefined()
    expect(fSharpMajor!.notes).toEqual(['F#', 'A#', 'C#'])
  })

  it('spells flat keys cleanly with flats (Ab Major)', () => {
    const scales = getTheoryEntriesByCategory('scales', 'Ab')
    const abIonian = scales.find((s) => s.name === 'Ab Major (Ionian)')
    expect(abIonian).toBeDefined()
    expect(abIonian!.notes).toEqual(['Ab', 'Bb', 'C', 'Db', 'Eb', 'F', 'G'])
  })

  it('builds real multi-note scale box patterns for F# Major instead of a C-chord fingering', () => {
    const scales = getTheoryEntriesByCategory('scales', 'F#')
    const fSharpIonian = scales.find((s) => s.name === 'F# Major (Ionian)')
    expect(fSharpIonian).toBeDefined()
    expect(fSharpIonian!.guitarVoicing.fingering).toBe('')
    expect(fSharpIonian!.guitarVoicing.scaleNotes).toBeDefined()
    expect(fSharpIonian!.guitarVoicing.scaleNotes!.length).toBeGreaterThanOrEqual(12)
    const rootDots = fSharpIonian!.guitarVoicing.scaleNotes!.filter((n) => n.isRoot)
    expect(rootDots.length).toBeGreaterThanOrEqual(2)
  })

  it('computes accurate movable guitar voicings for dim, aug, m7b5, mMaj7, sus2, add9, 7#9, 7b9, and 9ths', () => {
    const qualities = [
      { symbol: 'dim', expectedOffsets: [0, 3, 6] },
      { symbol: 'aug', expectedOffsets: [0, 4, 8] },
      { symbol: 'sus2', expectedOffsets: [0, 2, 7] },
      { symbol: 'sus4', expectedOffsets: [0, 5, 7] },
      { symbol: 'dim7', expectedOffsets: [0, 3, 6, 9] },
      { symbol: 'm7b5', expectedOffsets: [0, 3, 6, 10] },
      { symbol: 'mMaj7', expectedOffsets: [0, 3, 7, 11] },
      { symbol: 'maj7', expectedOffsets: [0, 4, 7, 11] },
      { symbol: 'm7', expectedOffsets: [0, 3, 7, 10] },
      { symbol: '7', expectedOffsets: [0, 4, 7, 10] },
      { symbol: '9', expectedOffsets: [0, 4, 7, 10, 2] },
      { symbol: 'add9', expectedOffsets: [0, 4, 7, 2] },
      { symbol: '7#9', expectedOffsets: [0, 4, 10, 3] },
      { symbol: '7b9', expectedOffsets: [0, 4, 10, 1] },
    ]

    for (const root of ['C', 'F#', 'Bb', 'E'] as const) {
      const rootNote = Chord.get(root).tonic || root
      for (const { symbol, expectedOffsets } of qualities) {
        const chord = new MusicalChord(`${rootNote}${symbol}`)
        const voicing = chord.getGuitarVoicing()
        const soundedPcs = new Set<number>()
        voicing.frets.forEach((fret, strIdx) => {
          if (fret !== null) {
            expect(fret).toBeGreaterThanOrEqual(0)
            const pc = (GUITAR_STRING_MIDI[strIdx]! + fret) % 12
            const rel = (pc - chord.rootPitchClass + 12) % 12
            soundedPcs.add(rel)
          }
        })

        for (const offset of expectedOffsets) {
          expect(soundedPcs.has(offset)).toBe(true)
        }
        // Every fret within the voicing must avoid impossible open+high-fret combinations
        const positives = voicing.frets.filter((f): f is number => f !== null && f > 0)
        if (positives.length > 0 && voicing.frets.some((f) => f === 0)) {
          expect(Math.max(...positives)).toBeLessThanOrEqual(5)
        }
      }
    }

    // Also verify all 12 roots produce non-empty entries cleanly
    for (const r of THEORY_ROOTS) {
      expect(getTheoryEntriesByCategory('triads', r).length).toBe(6)
    }
  })
})
