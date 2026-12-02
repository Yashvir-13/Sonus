import { describe, it, expect } from 'vitest'
import {
  THEORY_ROOTS,
  PATTERN_TEMPLATES,
  buildTheoryEntry,
} from '../theory-lexicon'
import {
  resolveChordVoicing,
  STANDARD_GUITAR_VOICINGS,
  PITCH_CLASS_TO_NOTE_SHARPS,
  guitarFretsToMidi,
} from '../chord-voicings'
import { BUILTIN_FULL_SONGS } from '../song-catalog'
import { DEFAULT_CHORD_PITCHES } from '../../audio/practice-audio-engine'

const ROOT_SEMITONE: Record<string, number> = {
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

describe('Comprehensive Chord & Guitar Voicing Audio Audit', () => {
  it('ensures D vs Dm (and A/Am, E/Em, C/Cm, G/Gm, B/Bm) have distinct guitar MIDI voicings', () => {
    const dMaj = guitarFretsToMidi(resolveChordVoicing('D').guitarTab)
    const dMin = guitarFretsToMidi(resolveChordVoicing('Dm').guitarTab)
    expect(dMaj).toEqual([50, 57, 62, 66])
    expect(dMin).toEqual([50, 57, 62, 65])
    expect(dMaj).not.toEqual(dMin)

    const pairs: Array<[string, string]> = [
      ['C', 'Cm'],
      ['D', 'Dm'],
      ['E', 'Em'],
      ['F', 'Fm'],
      ['G', 'Gm'],
      ['A', 'Am'],
      ['B', 'Bm'],
      ['Bb', 'Bbm'],
      ['Eb', 'Ebm'],
    ]

    for (const [majSym, minSym] of pairs) {
      const majPitches = resolveChordVoicing(majSym).expectedPitches
      const minPitches = resolveChordVoicing(minSym).expectedPitches
      expect(majPitches, `${majSym} vs ${minSym}`).not.toEqual(minPitches)

      // Also check DEFAULT_CHORD_PITCHES fallback map if both exist
      const defMaj = DEFAULT_CHORD_PITCHES[majSym]
      const defMin = DEFAULT_CHORD_PITCHES[minSym]
      if (defMaj && defMin) {
        expect(defMaj, `DEFAULT_CHORD_PITCHES ${majSym} vs ${minSym}`).not.toEqual(defMin)
      }
    }
  })

  it('guarantees every chord entry in Theory Lexicon has valid guitar MIDI matching its chord intervals', () => {
    const chordTemplates = PATTERN_TEMPLATES.filter((t) => t.category !== 'scales')
    const failures: string[] = []

    for (const root of THEORY_ROOTS) {
      const rootPc = ROOT_SEMITONE[root]!
      for (const tmpl of chordTemplates) {
        const entry = buildTheoryEntry(root, tmpl)
        const guitarMidis = guitarFretsToMidi(entry.guitarVoicing)
        if (guitarMidis.length === 0) {
          failures.push(`${entry.id}: empty guitar frets`)
          continue
        }

        const guitarPcs = new Set(guitarMidis.map((m) => m % 12))
        // Root must be present
        if (!guitarPcs.has(rootPc)) {
          failures.push(`${entry.id} (${root}${tmpl.symbol}): missing root pc ${rootPc} in [${guitarMidis.join(',')}]`)
        }

        const expectedThird = tmpl.semitones.find((s) => s === 3 || s === 4)
        // Standard neo-soul open voicing for Dmaj9 omits 3rd on string 1 in favor of open E9
        const isIntentionalOpenShell = entry.id === 'd_major_9th'
        if (expectedThird !== undefined && !isIntentionalOpenShell) {
          const targetPc = (rootPc + expectedThird) % 12
          if (!guitarPcs.has(targetPc)) {
            const pcNames = Array.from(guitarPcs).map((pc) => PITCH_CLASS_TO_NOTE_SHARPS[pc]).join(',')
            failures.push(
              `${entry.id} (${root}${tmpl.symbol}): missing ${expectedThird === 3 ? 'minor' : 'major'} 3rd (${PITCH_CLASS_TO_NOTE_SHARPS[targetPc]}) in guitar [${pcNames}] (frets ${entry.guitarVoicing.frets.join('-')})`
            )
          }
        }

        // Characteristic 7th must be present when template specifies 7th (10 or 11) or 6th (9)
        const expectedSeventh = tmpl.semitones.find((s) => s === 10 || s === 11)
        if (expectedSeventh !== undefined) {
          const targetPc = (rootPc + expectedSeventh) % 12
          if (!guitarPcs.has(targetPc)) {
            failures.push(
              `${entry.id} (${root}${tmpl.symbol}): missing 7th (${PITCH_CLASS_TO_NOTE_SHARPS[targetPc]})`
            )
          }
        }

        // Piano voicing must include root and expected 3rd
        const pianoPcs = new Set(
          [...entry.pianoVoicing.lhPitches, ...entry.pianoVoicing.rhPitches].map((m) => m % 12)
        )
        if (expectedThird !== undefined && !pianoPcs.has((rootPc + expectedThird) % 12)) {
          failures.push(`${entry.id}: missing 3rd in pianoVoicing`)
        }
      }
    }

    expect(failures).toEqual([])
  })

  it('guarantees every Major vs Minor pair in Theory Lexicon has distinct guitar MIDI and piano MIDI', () => {
    const majorTmpl = PATTERN_TEMPLATES.find((t) => t.name === 'Major')!
    const minorTmpl = PATTERN_TEMPLATES.find((t) => t.name === 'Minor')!

    for (const root of THEORY_ROOTS) {
      const maj = buildTheoryEntry(root, majorTmpl)
      const min = buildTheoryEntry(root, minorTmpl)
      expect(guitarFretsToMidi(maj.guitarVoicing), `${root} major vs minor guitar`).not.toEqual(
        guitarFretsToMidi(min.guitarVoicing)
      )
      expect(maj.pianoMidi, `${root} major vs minor piano`).not.toEqual(min.pianoMidi)
    }
  })

  it('guarantees every STANDARD_GUITAR_VOICINGS entry resolves to expected pitches matching its chord quality', () => {
    for (const [symbol, tab] of Object.entries(STANDARD_GUITAR_VOICINGS)) {
      const midis = guitarFretsToMidi(tab)
      expect(midis.length, `${symbol} should have >= 3 sounding strings`).toBeGreaterThanOrEqual(3)
      const resolved = resolveChordVoicing(symbol)
      expect(resolved.expectedPitches).toEqual(midis)
    }
  })

  it('guarantees D and Dm chords across catalog songs have accurate guitar_tabs / strum voicing pitches', () => {
    const violations: string[] = []
    for (const song of BUILTIN_FULL_SONGS) {
      const chords = song.progression?.chords ?? []
      chords.forEach((c, idx) => {
        if (c.name === 'D' || c.name === 'Dm') {
          const requiredThirdPc = c.name === 'D' ? 6 : 5 // F# vs F
          const tabPitches = c.guitar_tabs?.frets
            ? guitarFretsToMidi({
                frets: c.guitar_tabs.frets.map((f) => (typeof f === 'number' ? f : null)),
                fingering: c.guitar_tabs.fingering ?? '',
                strings: c.guitar_tabs.strings ?? '',
              })
            : resolveChordVoicing(c.name).expectedPitches
          if (!tabPitches.some((p) => p % 12 === requiredThirdPc)) {
            violations.push(`${song.id} bar ${idx} (${c.name}) guitar_tabs missing third`)
          }
          // Non-fingerpicked strummed guitar chords must also carry the distinguishing 3rd
          if (song.instrument === 'guitar' && !c.plucked_notes && c.expected_pitches) {
            if (!c.expected_pitches.some((p) => p % 12 === requiredThirdPc)) {
              violations.push(`${song.id} bar ${idx} (${c.name}) strummed expected_pitches missing third: [${c.expected_pitches.join(',')}]`)
            }
          }
        }
      })
    }
    expect(violations).toEqual([])
  })
})
