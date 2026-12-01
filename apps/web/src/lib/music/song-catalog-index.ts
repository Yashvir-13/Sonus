import type { ExerciseDto } from '@/api/sessions'
import { resolveChordVoicing } from '@/lib/music/chord-voicings'

export type BuiltinSongSummary = ExerciseDto & {
  chordCount?: number
}

export const BUILTIN_SONG_SUMMARIES: BuiltinSongSummary[] = [
  {
    "id": "ex_guitar_rising_sun",
    "title": "House of the Rising Sun (Full 24-Measure 6/8 Folk Classic)",
    "description": "Complete 24-measure traditional folk masterwork in 6/8 compound time. Features Hilton Valentine's authentic single-string rolling arpeggio plucks across all 6 beats.",
    "instrument": "guitar",
    "tempo_bpm": 195,
    "difficulty": 3,
    "progression": {
      "key": "A Minor",
      "time_signature": "6/8",
      "default_tempo_bpm": 195,
      "chords": [
        {
          "name": "Am",
          "beat": 1.0,
          "duration_beats": 6.0
        },
        {
          "name": "C",
          "beat": 7.0,
          "duration_beats": 6.0
        },
        {
          "name": "D",
          "beat": 13.0,
          "duration_beats": 6.0
        },
        {
          "name": "F",
          "beat": 19.0,
          "duration_beats": 6.0
        },
        {
          "name": "Am",
          "beat": 25.0,
          "duration_beats": 6.0
        },
        {
          "name": "E",
          "beat": 31.0,
          "duration_beats": 6.0
        },
        {
          "name": "Am",
          "beat": 37.0,
          "duration_beats": 6.0
        },
        {
          "name": "C",
          "beat": 43.0,
          "duration_beats": 6.0
        }
      ]
    },
    "chordCount": 24
  },
  {
    "id": "ex_guitar_where_did_you_sleep",
    "title": "Where Did You Sleep Last Night (In the Pines)",
    "description": "Authentic 16-measure Appalachian folk blues in 3/4 waltz time. Root-bass plucks followed by open treble string rings.",
    "instrument": "guitar",
    "tempo_bpm": 108,
    "difficulty": 1,
    "progression": {
      "key": "E Minor",
      "time_signature": "3/4",
      "default_tempo_bpm": 108,
      "chords": [
        {
          "name": "Em",
          "beat": 1.0,
          "duration_beats": 3.0
        },
        {
          "name": "A",
          "beat": 4.0,
          "duration_beats": 3.0
        },
        {
          "name": "G",
          "beat": 7.0,
          "duration_beats": 3.0
        },
        {
          "name": "B7",
          "beat": 10.0,
          "duration_beats": 3.0
        },
        {
          "name": "Em",
          "beat": 13.0,
          "duration_beats": 3.0
        },
        {
          "name": "A",
          "beat": 16.0,
          "duration_beats": 3.0
        },
        {
          "name": "G",
          "beat": 19.0,
          "duration_beats": 3.0
        },
        {
          "name": "B7",
          "beat": 22.0,
          "duration_beats": 3.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_guitar_spanish_romance",
    "title": "Spanish Romance (Romance An\u00f3nimo)",
    "description": "The quintessential classical guitar study in authentic 9-triplet arpeggios per bar over E minor, A minor, and B7.",
    "instrument": "guitar",
    "tempo_bpm": 96,
    "difficulty": 3,
    "progression": {
      "key": "E Minor",
      "time_signature": "3/4",
      "default_tempo_bpm": 96,
      "chords": [
        {
          "name": "Em",
          "beat": 1.0,
          "duration_beats": 3.0
        },
        {
          "name": "Em",
          "beat": 4.0,
          "duration_beats": 3.0
        },
        {
          "name": "Em",
          "beat": 7.0,
          "duration_beats": 3.0
        },
        {
          "name": "Em",
          "beat": 10.0,
          "duration_beats": 3.0
        },
        {
          "name": "Am",
          "beat": 13.0,
          "duration_beats": 3.0
        },
        {
          "name": "Am",
          "beat": 16.0,
          "duration_beats": 3.0
        },
        {
          "name": "B7",
          "beat": 19.0,
          "duration_beats": 3.0
        },
        {
          "name": "Em",
          "beat": 22.0,
          "duration_beats": 3.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_guitar_scarborough_fair",
    "title": "Scarborough Fair (Parsley, Sage, Rosemary & Thyme)",
    "description": "Traditional modal ballad in D Dorian. Melodic clawhammer fingerstyle in 3/4 meter.",
    "instrument": "guitar",
    "tempo_bpm": 112,
    "difficulty": 2,
    "progression": {
      "key": "D Dorian",
      "time_signature": "3/4",
      "default_tempo_bpm": 112,
      "chords": [
        {
          "name": "Dm",
          "beat": 1.0,
          "duration_beats": 3.0
        },
        {
          "name": "Dm",
          "beat": 4.0,
          "duration_beats": 3.0
        },
        {
          "name": "C",
          "beat": 7.0,
          "duration_beats": 3.0
        },
        {
          "name": "Dm",
          "beat": 10.0,
          "duration_beats": 3.0
        },
        {
          "name": "F",
          "beat": 13.0,
          "duration_beats": 3.0
        },
        {
          "name": "C",
          "beat": 16.0,
          "duration_beats": 3.0
        },
        {
          "name": "Dm",
          "beat": 19.0,
          "duration_beats": 3.0
        },
        {
          "name": "G",
          "beat": 22.0,
          "duration_beats": 3.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_guitar_greensleeves",
    "title": "Greensleeves (What Child Is This)",
    "description": "Historic 16th-century English ballad in 6/8 compound meter. Sweeping arpeggio curves across classical lute/guitar strings.",
    "instrument": "guitar",
    "tempo_bpm": 174,
    "difficulty": 2,
    "progression": {
      "key": "E Minor",
      "time_signature": "6/8",
      "default_tempo_bpm": 174,
      "chords": [
        {
          "name": "Em",
          "beat": 1.0,
          "duration_beats": 6.0
        },
        {
          "name": "D",
          "beat": 7.0,
          "duration_beats": 6.0
        },
        {
          "name": "C",
          "beat": 13.0,
          "duration_beats": 6.0
        },
        {
          "name": "B7",
          "beat": 19.0,
          "duration_beats": 6.0
        },
        {
          "name": "Em",
          "beat": 25.0,
          "duration_beats": 6.0
        },
        {
          "name": "G",
          "beat": 31.0,
          "duration_beats": 6.0
        },
        {
          "name": "D",
          "beat": 37.0,
          "duration_beats": 6.0
        },
        {
          "name": "Em",
          "beat": 43.0,
          "duration_beats": 6.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_guitar_bourree",
    "title": "Bourr\u00e9e in E minor (BWV 996)",
    "description": "Bach's iconic Baroque lute suite movement in two-voice eighth-note counterpoint.",
    "instrument": "guitar",
    "tempo_bpm": 120,
    "difficulty": 3,
    "progression": {
      "key": "E Minor",
      "time_signature": "4/4",
      "default_tempo_bpm": 120,
      "chords": [
        {
          "name": "Em",
          "beat": 1.0,
          "duration_beats": 4.0
        },
        {
          "name": "Bm",
          "beat": 5.0,
          "duration_beats": 4.0
        },
        {
          "name": "Em",
          "beat": 9.0,
          "duration_beats": 4.0
        },
        {
          "name": "C",
          "beat": 13.0,
          "duration_beats": 4.0
        },
        {
          "name": "G",
          "beat": 17.0,
          "duration_beats": 4.0
        },
        {
          "name": "D",
          "beat": 21.0,
          "duration_beats": 4.0
        },
        {
          "name": "B7",
          "beat": 25.0,
          "duration_beats": 4.0
        },
        {
          "name": "Em",
          "beat": 29.0,
          "duration_beats": 4.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_guitar_whiskey_in_the_jar",
    "title": "Whiskey in the Jar (Folk-Rock Standard)",
    "description": "Historic Irish ballad in driving 4/4 meter. Features classic folk-rock syncopated strumming (D - D U - U D U) across all 4 beats.",
    "instrument": "guitar",
    "tempo_bpm": 130,
    "difficulty": 2,
    "progression": {
      "key": "G Major",
      "time_signature": "4/4",
      "default_tempo_bpm": 130,
      "chords": [
        {
          "name": "G",
          "beat": 1.0,
          "duration_beats": 4.0
        },
        {
          "name": "Em",
          "beat": 5.0,
          "duration_beats": 4.0
        },
        {
          "name": "C",
          "beat": 9.0,
          "duration_beats": 4.0
        },
        {
          "name": "D",
          "beat": 13.0,
          "duration_beats": 4.0
        },
        {
          "name": "G",
          "beat": 17.0,
          "duration_beats": 4.0
        },
        {
          "name": "Em",
          "beat": 21.0,
          "duration_beats": 4.0
        },
        {
          "name": "C",
          "beat": 25.0,
          "duration_beats": 4.0
        },
        {
          "name": "G",
          "beat": 29.0,
          "duration_beats": 4.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_guitar_malaguena",
    "title": "Malague\u00f1a (Flamenco Andalusian Cadence)",
    "description": "Fiery Andalusian flamenco study in A Phrygian with thumb bass melodies alternating against an open high-e pedal.",
    "instrument": "guitar",
    "tempo_bpm": 116,
    "difficulty": 3,
    "progression": {
      "key": "A Phrygian",
      "time_signature": "3/4",
      "default_tempo_bpm": 116,
      "chords": [
        {
          "name": "Am",
          "beat": 1.0,
          "duration_beats": 3.0
        },
        {
          "name": "G",
          "beat": 4.0,
          "duration_beats": 3.0
        },
        {
          "name": "F",
          "beat": 7.0,
          "duration_beats": 3.0
        },
        {
          "name": "E",
          "beat": 10.0,
          "duration_beats": 3.0
        },
        {
          "name": "Am",
          "beat": 13.0,
          "duration_beats": 3.0
        },
        {
          "name": "G",
          "beat": 16.0,
          "duration_beats": 3.0
        },
        {
          "name": "F",
          "beat": 19.0,
          "duration_beats": 3.0
        },
        {
          "name": "E",
          "beat": 22.0,
          "duration_beats": 3.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_guitar_knockin",
    "title": "Knockin' Cadence (Full Song - Verse, Chorus, Outro)",
    "description": "Complete 24-measure acoustic folk-rock standard. Features authentic verse-chorus form with note-by-note acoustic picking and ballad/anthem strumming.",
    "instrument": "guitar",
    "tempo_bpm": 78,
    "difficulty": 1,
    "progression": {
      "key": "G Major",
      "time_signature": "4/4",
      "default_tempo_bpm": 78,
      "chords": [
        {
          "name": "G",
          "beat": 1.0,
          "duration_beats": 4.0
        },
        {
          "name": "D",
          "beat": 5.0,
          "duration_beats": 4.0
        },
        {
          "name": "Am",
          "beat": 9.0,
          "duration_beats": 4.0
        },
        {
          "name": "Am",
          "beat": 13.0,
          "duration_beats": 4.0
        },
        {
          "name": "G",
          "beat": 17.0,
          "duration_beats": 4.0
        },
        {
          "name": "D",
          "beat": 21.0,
          "duration_beats": 4.0
        },
        {
          "name": "C",
          "beat": 25.0,
          "duration_beats": 4.0
        },
        {
          "name": "C",
          "beat": 29.0,
          "duration_beats": 4.0
        }
      ]
    },
    "chordCount": 24
  },
  {
    "id": "ex_guitar_blues_shuffle",
    "title": "12-Bar Delta Blues Shuffle in E",
    "description": "Essential 24-measure double-chorus 12-bar blues in E. Driving swing shuffle feel with authentic root-5th and root-6th boogie bassline plucks.",
    "instrument": "guitar",
    "tempo_bpm": 128,
    "difficulty": 2,
    "progression": {
      "key": "E Blues",
      "time_signature": "4/4",
      "default_tempo_bpm": 128,
      "chords": [
        {
          "name": "E7",
          "beat": 1.0,
          "duration_beats": 4.0
        },
        {
          "name": "E7",
          "beat": 5.0,
          "duration_beats": 4.0
        },
        {
          "name": "E7",
          "beat": 9.0,
          "duration_beats": 4.0
        },
        {
          "name": "E7",
          "beat": 13.0,
          "duration_beats": 4.0
        },
        {
          "name": "A7",
          "beat": 17.0,
          "duration_beats": 4.0
        },
        {
          "name": "A7",
          "beat": 21.0,
          "duration_beats": 4.0
        },
        {
          "name": "E7",
          "beat": 25.0,
          "duration_beats": 4.0
        },
        {
          "name": "E7",
          "beat": 29.0,
          "duration_beats": 4.0
        }
      ]
    },
    "chordCount": 24
  },
  {
    "id": "ex_piano_shostakovich_waltz_2",
    "title": "Waltz No. 2 \\u2013 Dmitri Shostakovich (Full 32-Measure Classical Score)",
    "description": "Complete 32-measure authentic classical waltz score from Suite for Variety Orchestra. Features both iconic strains (Theme A in C minor and Theme B in Eb major) with measure-by-measure right-hand melody noteheads and steady left-hand bass-chord waltz accompaniment.",
    "instrument": "piano",
    "tempo_bpm": 160,
    "difficulty": 3,
    "progression": {
      "key": "C Minor",
      "time_signature": "3/4",
      "default_tempo_bpm": 160,
      "chords": [
        {
          "name": "Cm",
          "beat": 1.0,
          "duration_beats": 3.0
        },
        {
          "name": "Cm",
          "beat": 4.0,
          "duration_beats": 3.0
        },
        {
          "name": "Cm",
          "beat": 7.0,
          "duration_beats": 3.0
        },
        {
          "name": "Cm",
          "beat": 10.0,
          "duration_beats": 3.0
        },
        {
          "name": "G7",
          "beat": 13.0,
          "duration_beats": 3.0
        },
        {
          "name": "G7",
          "beat": 16.0,
          "duration_beats": 3.0
        },
        {
          "name": "G7",
          "beat": 19.0,
          "duration_beats": 3.0
        },
        {
          "name": "Cm",
          "beat": 22.0,
          "duration_beats": 3.0
        }
      ]
    },
    "chordCount": 32
  },
  {
    "id": "ex_piano_canon",
    "title": "Pachelbel's Canon Harmonic Flow (Full 32-Measure Classical Score)",
    "description": "Complete 32-measure authentic classical score from IMSLP. Features 4 distinct variations (Theme Exposition, Counterpoint, Running Polyphony, Grand Cadence) with measure-by-measure right-hand melody noteheads and continuous 4-beat left-hand basso continuo.",
    "instrument": "piano",
    "tempo_bpm": 80,
    "difficulty": 2,
    "progression": {
      "key": "C Major",
      "time_signature": "4/4",
      "default_tempo_bpm": 80,
      "chords": [
        {
          "name": "C",
          "beat": 1.0,
          "duration_beats": 4.0
        },
        {
          "name": "G",
          "beat": 5.0,
          "duration_beats": 4.0
        },
        {
          "name": "Am",
          "beat": 9.0,
          "duration_beats": 4.0
        },
        {
          "name": "Em",
          "beat": 13.0,
          "duration_beats": 4.0
        },
        {
          "name": "F",
          "beat": 17.0,
          "duration_beats": 4.0
        },
        {
          "name": "C",
          "beat": 21.0,
          "duration_beats": 4.0
        },
        {
          "name": "F",
          "beat": 25.0,
          "duration_beats": 4.0
        },
        {
          "name": "G",
          "beat": 29.0,
          "duration_beats": 4.0
        }
      ]
    },
    "chordCount": 32
  },
  {
    "id": "ex_piano_fur_elise",
    "title": "F\u00fcr Elise (Bagatelle No. 25 in A minor, WoO 59)",
    "description": "Beethoven's famous Bagatelle in 3/8 meter with the authentic E-D#-E opening motif and C-G-Am-E7 bridge.",
    "instrument": "piano",
    "tempo_bpm": 132,
    "difficulty": 2,
    "progression": {
      "key": "A Minor",
      "time_signature": "3/8",
      "default_tempo_bpm": 132,
      "chords": [
        {
          "name": "Am",
          "beat": 1.0,
          "duration_beats": 3.0
        },
        {
          "name": "Am",
          "beat": 4.0,
          "duration_beats": 3.0
        },
        {
          "name": "E7",
          "beat": 7.0,
          "duration_beats": 3.0
        },
        {
          "name": "Am",
          "beat": 10.0,
          "duration_beats": 3.0
        },
        {
          "name": "Am",
          "beat": 13.0,
          "duration_beats": 3.0
        },
        {
          "name": "Am",
          "beat": 16.0,
          "duration_beats": 3.0
        },
        {
          "name": "E7",
          "beat": 19.0,
          "duration_beats": 3.0
        },
        {
          "name": "Am",
          "beat": 22.0,
          "duration_beats": 3.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_piano_gymnopedie_1",
    "title": "Gymnop\u00e9die No. 1 (Lent et douloureux)",
    "description": "Satie's iconic ambient impressionist masterwork in 3/4 meter with the authentic opening ostinato and Theme A/B melody.",
    "instrument": "piano",
    "tempo_bpm": 72,
    "difficulty": 1,
    "progression": {
      "key": "D Major",
      "time_signature": "3/4",
      "default_tempo_bpm": 72,
      "chords": [
        {
          "name": "Gmaj7",
          "beat": 1.0,
          "duration_beats": 3.0
        },
        {
          "name": "Dmaj7",
          "beat": 4.0,
          "duration_beats": 3.0
        },
        {
          "name": "Gmaj7",
          "beat": 7.0,
          "duration_beats": 3.0
        },
        {
          "name": "Dmaj7",
          "beat": 10.0,
          "duration_beats": 3.0
        },
        {
          "name": "Gmaj7",
          "beat": 13.0,
          "duration_beats": 3.0
        },
        {
          "name": "Dmaj7",
          "beat": 16.0,
          "duration_beats": 3.0
        },
        {
          "name": "Gmaj7",
          "beat": 19.0,
          "duration_beats": 3.0
        },
        {
          "name": "Dmaj7",
          "beat": 22.0,
          "duration_beats": 3.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_piano_moonlight_sonata",
    "title": "Moonlight Sonata (Piano Sonata No. 14, Op. 27 No. 2)",
    "description": "Beethoven's atmospheric Adagio sostenuto in C# minor with continuous eighth-note triplet arpeggios and singing upper melody.",
    "instrument": "piano",
    "tempo_bpm": 56,
    "difficulty": 3,
    "progression": {
      "key": "C# Minor",
      "time_signature": "4/4",
      "default_tempo_bpm": 56,
      "chords": [
        {
          "name": "C#m",
          "beat": 1.0,
          "duration_beats": 4.0
        },
        {
          "name": "C#m/B",
          "beat": 5.0,
          "duration_beats": 4.0
        },
        {
          "name": "A",
          "beat": 9.0,
          "duration_beats": 4.0
        },
        {
          "name": "G#7",
          "beat": 13.0,
          "duration_beats": 4.0
        },
        {
          "name": "C#m",
          "beat": 17.0,
          "duration_beats": 4.0
        },
        {
          "name": "G#7/C",
          "beat": 21.0,
          "duration_beats": 4.0
        },
        {
          "name": "C#m",
          "beat": 25.0,
          "duration_beats": 4.0
        },
        {
          "name": "F#m",
          "beat": 29.0,
          "duration_beats": 4.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_piano_bach_minuet_g",
    "title": "Minuet in G major (BWV Anh. 114)",
    "description": "Beloved Anna Magdalena Notebook dance in 3/4 meter. Classic Baroque binary form with stepwise eighth-note melodic turns.",
    "instrument": "piano",
    "tempo_bpm": 124,
    "difficulty": 2,
    "progression": {
      "key": "G Major",
      "time_signature": "3/4",
      "default_tempo_bpm": 124,
      "chords": [
        {
          "name": "G",
          "beat": 1.0,
          "duration_beats": 3.0
        },
        {
          "name": "D",
          "beat": 4.0,
          "duration_beats": 3.0
        },
        {
          "name": "Em",
          "beat": 7.0,
          "duration_beats": 3.0
        },
        {
          "name": "G",
          "beat": 10.0,
          "duration_beats": 3.0
        },
        {
          "name": "C",
          "beat": 13.0,
          "duration_beats": 3.0
        },
        {
          "name": "G",
          "beat": 16.0,
          "duration_beats": 3.0
        },
        {
          "name": "D7",
          "beat": 19.0,
          "duration_beats": 3.0
        },
        {
          "name": "G",
          "beat": 22.0,
          "duration_beats": 3.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_piano_prelude_c",
    "title": "Prelude in C major (BWV 846, Well-Tempered Clavier)",
    "description": "Bach's seminal 16-measure keyboard prelude in authentic 16th-note broken-chord figurations and harmonic voice leading.",
    "instrument": "piano",
    "tempo_bpm": 76,
    "difficulty": 2,
    "progression": {
      "key": "C Major",
      "time_signature": "4/4",
      "default_tempo_bpm": 76,
      "chords": [
        {
          "name": "C",
          "beat": 1.0,
          "duration_beats": 4.0
        },
        {
          "name": "Dm7/C",
          "beat": 5.0,
          "duration_beats": 4.0
        },
        {
          "name": "G7/B",
          "beat": 9.0,
          "duration_beats": 4.0
        },
        {
          "name": "C",
          "beat": 13.0,
          "duration_beats": 4.0
        },
        {
          "name": "Am/C",
          "beat": 17.0,
          "duration_beats": 4.0
        },
        {
          "name": "D7/C",
          "beat": 21.0,
          "duration_beats": 4.0
        },
        {
          "name": "G/B",
          "beat": 25.0,
          "duration_beats": 4.0
        },
        {
          "name": "Cmaj7/B",
          "beat": 29.0,
          "duration_beats": 4.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_piano_clair_de_lune",
    "title": "Clair de Lune (Suite Bergamasque, 3rd Mvt)",
    "description": "Impressionist masterpiece in Db major and 9/8 compound time. Lyrical melody over rich seventh harmonies.",
    "instrument": "piano",
    "tempo_bpm": 132,
    "difficulty": 4,
    "progression": {
      "key": "Db Major",
      "time_signature": "9/8",
      "default_tempo_bpm": 132,
      "chords": [
        {
          "name": "Db",
          "beat": 1.0,
          "duration_beats": 9.0
        },
        {
          "name": "Fm7",
          "beat": 10.0,
          "duration_beats": 9.0
        },
        {
          "name": "Bbm7",
          "beat": 19.0,
          "duration_beats": 9.0
        },
        {
          "name": "Eb7",
          "beat": 28.0,
          "duration_beats": 9.0
        },
        {
          "name": "Ab7",
          "beat": 37.0,
          "duration_beats": 9.0
        },
        {
          "name": "Db",
          "beat": 46.0,
          "duration_beats": 9.0
        },
        {
          "name": "Fm7",
          "beat": 55.0,
          "duration_beats": 9.0
        },
        {
          "name": "Bbm7",
          "beat": 64.0,
          "duration_beats": 9.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_piano_the_entertainer",
    "title": "The Entertainer (A Ragtime Two-Step)",
    "description": "Joplin's famous 1902 ragtime classic in 2/4 meter. Syncopated sixteenth-note chromatic pick-ups over steady stride bass.",
    "instrument": "piano",
    "tempo_bpm": 96,
    "difficulty": 3,
    "progression": {
      "key": "C Major",
      "time_signature": "2/4",
      "default_tempo_bpm": 96,
      "chords": [
        {
          "name": "C",
          "beat": 1.0,
          "duration_beats": 2.0
        },
        {
          "name": "C",
          "beat": 3.0,
          "duration_beats": 2.0
        },
        {
          "name": "G7",
          "beat": 5.0,
          "duration_beats": 2.0
        },
        {
          "name": "C",
          "beat": 7.0,
          "duration_beats": 2.0
        },
        {
          "name": "C",
          "beat": 9.0,
          "duration_beats": 2.0
        },
        {
          "name": "C",
          "beat": 11.0,
          "duration_beats": 2.0
        },
        {
          "name": "D7",
          "beat": 13.0,
          "duration_beats": 2.0
        },
        {
          "name": "G",
          "beat": 15.0,
          "duration_beats": 2.0
        }
      ]
    },
    "chordCount": 16
  },
  {
    "id": "ex_piano_autumn_turnaround",
    "title": "Autumn Jazz Turnaround (Dm7 \\u2013 G7 \\u2013 Cmaj7 \\u2013 A7)",
    "description": "Essential ii\\u2013V\\u2013I\\u2013VI turnaround in 4/4 meter. Smooth chromatic voice leading, four-note seventh chord voicings, and walking bass line across all 4 beats.",
    "instrument": "piano",
    "tempo_bpm": 120,
    "difficulty": 3,
    "progression": {
      "key": "C Major",
      "time_signature": "4/4",
      "default_tempo_bpm": 120,
      "chords": [
        {
          "name": "Dm7",
          "beat": 1.0,
          "duration_beats": 4.0
        },
        {
          "name": "G7",
          "beat": 5.0,
          "duration_beats": 4.0
        },
        {
          "name": "Cmaj7",
          "beat": 9.0,
          "duration_beats": 4.0
        },
        {
          "name": "A7",
          "beat": 13.0,
          "duration_beats": 4.0
        },
        {
          "name": "Dm7",
          "beat": 17.0,
          "duration_beats": 4.0
        },
        {
          "name": "G7",
          "beat": 21.0,
          "duration_beats": 4.0
        },
        {
          "name": "Cmaj7",
          "beat": 25.0,
          "duration_beats": 4.0
        },
        {
          "name": "A7",
          "beat": 29.0,
          "duration_beats": 4.0
        }
      ]
    },
    "chordCount": 16
  }
]

export const ADDITIONAL_SONG_SUMMARIES: BuiltinSongSummary[] = [
  {
    "id": "ex_piano_pop_ballad",
    "title": "Pop Ballad Cadence (C \u2013 G \u2013 Am \u2013 F)",
    "description": "Universal 4-measure pop piano progression. Features smooth left-hand bass octaves and balanced right-hand triad inversions.",
    "instrument": "piano",
    "tempo_bpm": 76,
    "difficulty": 1,
    "progression": {
      "key": "C Major",
      "time_signature": "4/4",
      "default_tempo_bpm": 76,
      "chords": [
        {
          "name": "C",
          "beat": 1.0,
          "duration_beats": 4.0
        },
        {
          "name": "G",
          "beat": 5.0,
          "duration_beats": 4.0
        },
        {
          "name": "Am",
          "beat": 9.0,
          "duration_beats": 4.0
        },
        {
          "name": "F",
          "beat": 13.0,
          "duration_beats": 4.0
        }
      ]
    },
    "chordCount": 4
  }
]

export const ALL_BUILTIN_SUMMARIES: BuiltinSongSummary[] = [
  ...BUILTIN_SONG_SUMMARIES,
  ...ADDITIONAL_SONG_SUMMARIES,
]

/**
 * Generates an isolated 4-measure chord drill exercise without loading the full catalog chunk.
 */
export function createChordDrillExercise(
  chordSymbol: string,
  instrument: 'piano' | 'guitar' = 'guitar'
): ExerciseDto {
  const normalized = chordSymbol.trim().replace(/\s+Major$/i, '').replace(/\s+Minor$/i, 'm')
  const slugChord = normalized.toLowerCase().replace(/#/g, 'sharp').replace(/[^a-z0-9_]/g, '_')
  const id = `drill_chord_${slugChord}`
  const voicing = resolveChordVoicing(normalized)

  const chords = [1, 2, 3, 4].map((bar) => ({
    name: normalized,
    beat: (bar - 1) * 4 + 1,
    duration_beats: 4,
    expected_pitches: voicing.expectedPitches,
    guitar_tabs: {
      frets: voicing.guitarTab.frets,
      strings: voicing.guitarTab.strings,
      fingering: voicing.guitarTab.fingering,
      fingers: voicing.guitarTab.fingers,
      baseFret: voicing.guitarTab.baseFret ?? 1,
      barreFret: voicing.guitarTab.barreFret,
    },
    piano_voicings: {
      lh_note: voicing.pianoVoicing.lhNotes[0] || `${normalized}2`,
      rh_notes: voicing.pianoVoicing.rhNotes,
      lh_pitches: voicing.pianoVoicing.lhPitches,
      rh_pitches: voicing.pianoVoicing.rhPitches,
    },
    section: `Measure ${bar}`,
  }))

  return {
    id,
    title: `Chord Drill: ${chordSymbol}`,
    artist: 'Sonus Chord Compendium',
    composer: 'Harmonic Practice Drill',
    description: `Focused chord voicing, hand placement, and rhythmic sustain drill for ${chordSymbol}.`,
    instrument,
    tempo_bpm: 76,
    difficulty: 1,
    progression: {
      key: chordSymbol,
      tempo_range: { min_bpm: 50, default_bpm: 76, max_bpm: 110, gradual_step_bpm: 5 },
      chords,
    },
    progression_json: JSON.stringify({
      key: chordSymbol,
      time_signature: '4/4',
      strumming_pattern: 'Whole Note Sustain (4 Beats)',
      chords,
    }),
  }
}
