/**
 * Authentic Beginner Music Foundations Curriculum
 *
 * Structured after JustinGuitar Grade 1, musictheory.net, Open Music Theory v2,
 * and Ableton Learning Music: concise, dignified plates paired with live labs.
 */

export type InstrumentFocus = 'both' | 'piano' | 'guitar'

export type FoundationsPhaseId = 'instrument' | 'language' | 'scales' | 'chords'

export type FoundationsLabKind =
  | 'guitar_anatomy'
  | 'piano_geography'
  | 'chromatic_steps'
  | 'rhythm_meter'
  | 'note_durations'
  | 'grand_staff'
  | 'chord_tab_reading'
  | 'major_scale'
  | 'minor_relative'
  | 'intervals'
  | 'triads'
  | 'first_transitions_guitar'
  | 'first_transitions_piano'

export interface FoundationsHandoff {
  label: string
  target: 'tuner' | 'theory' | 'practice'
  songId?: string
  instrument?: 'guitar' | 'piano'
  chordSymbol?: string
}

export interface FoundationsPhase {
  id: FoundationsPhaseId
  number: string
  title: string
  subtitle: string
}

export interface FoundationsLesson {
  id: string
  phaseId: FoundationsPhaseId
  title: string
  instrumentScope: InstrumentFocus
  labKind: FoundationsLabKind
  summary: string
  corePoints: string[]
  hearAndNotice: string
  referenceSource: string
  handoffs?: FoundationsHandoff[]
}

export const FOUNDATIONS_PHASES: FoundationsPhase[] = [
  {
    id: 'instrument',
    number: '01',
    title: 'Meet Your Instrument',
    subtitle: 'Physical geography, tuning, posture & finger numbering',
  },
  {
    id: 'language',
    number: '02',
    title: 'Pitch, Rhythm & Reading',
    subtitle: 'Half steps, pulse, time signatures, staff & tablature',
  },
  {
    id: 'scales',
    number: '03',
    title: 'Scales & Intervals',
    subtitle: 'Why keys work and how harmonic formulas measure distance',
  },
  {
    id: 'chords',
    number: '04',
    title: 'Chords & First Pieces',
    subtitle: 'Triads, clean hand transitions, and your first slow-tempo takes',
  },
]

export const FOUNDATIONS_LESSONS: FoundationsLesson[] = [
  {
    id: 'inst_guitar_basics',
    phaseId: 'instrument',
    title: 'Guitar Anatomy, Standard Tuning & Fingers',
    instrumentScope: 'guitar',
    labKind: 'guitar_anatomy',
    summary:
      'Learn the physical parts of the guitar, how its six strings are numbered and tuned, and how fretting fingers are labeled.',
    corePoints: [
      'Strings count from thinnest (1st, High E4) to thickest (6th, Low E2): E2–A2–D3–G3–B3–E4.',
      'Each metal fret raises a string by one half step; press with your fingertip just behind the fret wire.',
      'Fretting fingers are numbered 1 (Index), 2 (Middle), 3 (Ring), 4 (Pinky), with T for Thumb behind the neck.',
    ],
    hearAndNotice:
      'Pluck each open string from 6th to 1st below—notice how thicker strings sound lower and resonate longer.',
    referenceSource: 'JustinGuitar Grade 1 (Module 0) · Open-String Standard Tuning (A4 = 440 Hz)',
    handoffs: [
      {
        label: 'Check Your Guitar in Tuner',
        target: 'tuner',
      },
    ],
  },
  {
    id: 'inst_piano_basics',
    phaseId: 'instrument',
    title: 'Piano Geography, Middle C & Hand Numbers',
    instrumentScope: 'piano',
    labKind: 'piano_geography',
    summary:
      'Orient yourself instantly on any keyboard using the repeating black-key pattern, Middle C (C4), and symmetric finger numbers.',
    corePoints: [
      'Black keys repeat in groups of 2 and 3. The white key immediately left of any 2-black group is always C.',
      'Middle C (C4, 261.63 Hz) sits near the center of the piano and divides Left Hand (Amber) from Right Hand (Emerald).',
      'Both hands number fingers identically outward from the thumb: 1 (Thumb), 2 (Index), 3 (Middle), 4 (Ring), 5 (Pinky).',
    ],
    hearAndNotice:
      'Click keys from C3 up to C5—notice how C3, C4, and C5 share the same letter name one octave apart.',
    referenceSource: 'Open Music Theory v2 (Ch. 4: Keyboard & Grand Staff) · Standard Conservatory Fingering',
  },
  {
    id: 'lang_half_whole_steps',
    phaseId: 'language',
    title: 'Half Steps, Whole Steps & Accidentals',
    instrumentScope: 'both',
    labKind: 'chromatic_steps',
    summary:
      'Every scale and chord in Western music is measured in half steps (semitones) and whole steps (tones).',
    corePoints: [
      'A half step is the smallest standard distance: one adjacent key on piano or one fret on guitar.',
      'A whole step equals two half steps. Notice E–F and B–C are natural half steps with no black key between.',
      'Sharp (#) raises a note one half step; Flat (b) lowers it one half step; Natural (♮) cancels both.',
    ],
    hearAndNotice:
      'Step up by +1 Half Step versus +1 Whole Step and watch how the same physical pitch can be spelled C# or Db.',
    referenceSource: 'musictheory.net (Steps & Accidentals) · Open Music Theory v2 (Ch. 5)',
  },
  {
    id: 'lang_pulse_meter',
    phaseId: 'language',
    title: 'Pulse, Tempo & Time Signatures',
    instrumentScope: 'both',
    labKind: 'rhythm_meter',
    summary:
      'Rhythm starts with a steady pulse (beat) measured in Beats Per Minute (BPM) and grouped into equal bars.',
    corePoints: [
      'Top number = beats grouped per bar; bottom number = which note gets one beat (4 = quarter note, 8 = eighth note).',
      '4/4 has four steady quarter beats; 3/4 is a three-beat waltz feel with a strong Beat 1 downbeat.',
      '6/8 groups six eighth notes into two broad pulses (1-2-3, 4-5-6), giving folk classics a rolling sway.',
    ],
    hearAndNotice:
      'Switch between 4/4, 3/4, and 6/8 at 80 BPM—hear the higher wooden click (1150 Hz) mark the start of each cycle.',
    referenceSource: 'musictheory.net (Measures & Time Signature; Simple & Compound Meter)',
  },
  {
    id: 'lang_note_durations',
    phaseId: 'language',
    title: 'Note Durations, Rests & Dots',
    instrumentScope: 'both',
    labKind: 'note_durations',
    summary:
      'Written shapes show both how long to sustain a sound and how long to hold intentional silence.',
    corePoints: [
      'In 4/4 time: Whole note = 4 beats, Half = 2 beats, Quarter = 1 beat, Eighth = half a beat.',
      'A dot after any note adds half of its original value (so a dotted half note lasts 2 + 1 = 3 beats).',
      'Every note value has a matching Rest glyph marking measured silence for that exact span.',
    ],
    hearAndNotice:
      'Tap any rhythmic figure below to hear its exact sustain length counted against four steady wooden beats.',
    referenceSource: 'musictheory.net (Note Duration, Rest Duration, Dots & Ties)',
  },
  {
    id: 'lang_grand_staff',
    phaseId: 'language',
    title: 'Reading the Grand Staff',
    instrumentScope: 'piano',
    labKind: 'grand_staff',
    summary:
      'Piano music joins two five-line staves with a brace so your right and left hands read smoothly together.',
    corePoints: [
      'Treble Clef (G clef) curls around G4 for the Right Hand; spaces spell F–A–C–E and lines spell E–G–B–D–F.',
      'Bass Clef (F clef) brackets F3 for the Left Hand; spaces spell A–C–E–G and lines spell G–B–D–F–A.',
      'Middle C (C4) sits on the short ledger line right between the Treble and Bass staves.',
    ],
    hearAndNotice:
      'Click landmark notes across both staves—watch how moving higher on the staff always moves rightward on the keyboard.',
    referenceSource: 'musictheory.net (Staff, Clefs & Ledger Lines) · Open Music Theory v2 (Ch. 2–4)',
  },
  {
    id: 'lang_chord_boxes_tab',
    phaseId: 'language',
    title: 'Reading Chord Boxes & 6-Line TAB',
    instrumentScope: 'guitar',
    labKind: 'chord_tab_reading',
    summary:
      'Sonus displays both vertical chord boxes for left-hand shapes and 6-line tablature (TAB) for timing across bars.',
    corePoints: [
      'In a chord box, vertical lines run Low E (left) to High e (right); O means play open, X means mute or skip.',
      'Dots show which fret to press, with finger numbers (1–4) printed inside and position numbers (like 3rd) at the side.',
      'In 6-line TAB, the bottom line is Low E (6th) and the top line is High e (1st); numbers show exact frets.',
    ],
    hearAndNotice:
      'Compare Em and C below—pluck individual strings to hear how skipping X strings keeps the chord voicing clean.',
    referenceSource: 'JustinGuitar Grade 1 (How to Read Guitar Chord Boxes) · Standard Guitar Tablature',
  },
  {
    id: 'scales_major',
    phaseId: 'scales',
    title: 'The Major Scale & Key Signatures',
    instrumentScope: 'both',
    labKind: 'major_scale',
    summary:
      'A Major scale is an ordered seven-note ladder defined not by starting letter, but by a fixed pattern of steps.',
    corePoints: [
      'Every Major scale obeys one interval formula: W – W – H – W – W – W – H (Whole, Whole, Half, Whole, Whole, Whole, Half).',
      'Starting on C lands naturally on white keys; starting on G requires raising F to F# to preserve the final W–H step.',
      'A Key Signature gathers a scale’s recurring sharps or flats at the start of the staff so every bar stays readable.',
    ],
    hearAndNotice:
      'Switch from C Major to G Major or F Major and listen—the melodic contour feels identical despite shifting pitch height.',
    referenceSource: 'musictheory.net (The Major Scale; Key Signatures) · Open Music Theory v2 (Ch. 13)',
  },
  {
    id: 'scales_minor',
    phaseId: 'scales',
    title: 'Natural Minor & Relative Keys',
    instrumentScope: 'both',
    labKind: 'minor_relative',
    summary:
      'Minor keys shift the resting tone and darken the third, sixth, and seventh degrees for an introspective color.',
    corePoints: [
      'Natural Minor follows W – H – W – W – H – W – W, lowering scale degrees 3, 6, and 7 relative to Major.',
      'Parallel keys share a root (C Major vs. C Minor); relative keys share the exact same notes (C Major & A Minor).',
      'Hearing whether a piece resolves to C or A tells you immediately whether the song feels bright or minor.',
    ],
    hearAndNotice:
      'Toggle between C Major, C Minor, and A Minor—notice A Minor uses the same white keys as C Major yet feels darker.',
    referenceSource: 'musictheory.net (The Minor Scales) · Ableton Learning Music (Notes & Scales)',
  },
  {
    id: 'scales_intervals',
    phaseId: 'scales',
    title: 'Intervals: Measuring Pitch Distance',
    instrumentScope: 'both',
    labKind: 'intervals',
    summary:
      'Intervals measure the exact distance between two pitches—the vocabulary behind Sonus’s chord formulas.',
    corePoints: [
      'Intervals combine letter span (C to E = 3rd) with semitone count (4 semitones = Major 3rd, 3 = Minor 3rd).',
      'Chord formulas like 1 – b3 – 5 simply list intervals above the root: Root, Minor 3rd (b3), and Perfect 5th (5).',
      'Played one after another they sound melodic; played together they blend as harmonic intervals.',
    ],
    hearAndNotice:
      'Audition Minor 3rd (3 semitones) next to Major 3rd (4 semitones)—a single half step completely shifts emotional weight.',
    referenceSource: 'musictheory.net (Generic & Specific Intervals) · Open Music Theory v2 (Ch. 17)',
  },
  {
    id: 'chords_triads',
    phaseId: 'chords',
    title: 'Triads: Building Major & Minor Chords',
    instrumentScope: 'both',
    labKind: 'triads',
    summary:
      'Three notes stacked in thirds create a triad—the core building block of almost every song in Sonus.',
    corePoints: [
      'A Major triad combines Root (1), Major 3rd (3), and Perfect 5th (5) — written simply as C, G, or D.',
      'A Minor triad lowers the middle note one half step to Minor 3rd (1 – b3 – 5) — written with “m”, as Am or Em.',
      'Learning to spot the 3rd lets you turn any Major shape into a Minor shape across the keyboard or neck.',
    ],
    hearAndNotice:
      'Flip between Major (1–3–5) and Minor (1–b3–5) on both instruments to hear that single middle note move down a half step.',
    referenceSource: 'musictheory.net (Introduction to Chords) · Open Music Theory v2 (Ch. 18)',
    handoffs: [
      {
        label: 'Explore All 12 Roots in Chords & Scales',
        target: 'theory',
      },
    ],
  },
  {
    id: 'chords_guitar_transitions',
    phaseId: 'chords',
    title: 'First Open Transitions & Beat-1 Strums',
    instrumentScope: 'guitar',
    labKind: 'first_transitions_guitar',
    summary:
      'Real playing happens in the split-second gap between chords—practice keeping your rhythm steady while your fretting hand moves.',
    corePoints: [
      'Start with Em → Am and G → D → C: look for shared anchor fingers or nearby shapes before lifting your whole hand.',
      'In Sonus’s Practice Room, watch the “Next Chord” diagram one beat early so your fingers form the shape mid-air.',
      'Begin at 70% tempo and land cleanly on Beat 1 before speeding up toward 100%.',
    ],
    hearAndNotice:
      'Preview the Em → Am transition and G → D → C cadence at a relaxed 70% practice tempo before entering the studio.',
    referenceSource: 'JustinGuitar Grade 1 (Anchor Fingers & One-Minute Changes)',
    handoffs: [
      {
        label: 'Practice Knockin’ Cadence (Level 1)',
        target: 'practice',
        songId: 'ex_guitar_knockin',
        instrument: 'guitar',
      },
      {
        label: 'Practice Where Did You Sleep (3/4)',
        target: 'practice',
        songId: 'ex_guitar_where_did_you_sleep',
        instrument: 'guitar',
      },
    ],
  },
  {
    id: 'chords_piano_transitions',
    phaseId: 'chords',
    title: 'First Left + Right Hand Coordination',
    instrumentScope: 'piano',
    labKind: 'first_transitions_piano',
    summary:
      'Divide harmonic weight cleanly: anchor the chord root in your Left Hand while your Right Hand voices the triad.',
    corePoints: [
      'Your Left Hand plays steady bass roots (C3, G2, A2, F2) to ground the harmony without muddying the midrange.',
      'Your Right Hand voices smooth three-note triads near Middle C (C4), keeping wrist motion compact.',
      'Try Pop Ballad Cadence (C–G–Am–F, 4/4) at 70% tempo first—master each two-bar change before running full takes.',
    ],
    hearAndNotice:
      'Step through C → G → Am → F below and hear how steady Left-Hand roots support clean Right-Hand chords.',
    referenceSource: 'Ableton Learning Music (1–5–6–4 Chords) · Standard Keyboard Accompaniment',
    handoffs: [
      {
        label: 'Practice Pop Ballad Cadence (Level 1)',
        target: 'practice',
        songId: 'ex_piano_pop_ballad',
        instrument: 'piano',
      },
      {
        label: 'Try Gymnopédie No. 1 (Slow 3/4)',
        target: 'practice',
        songId: 'ex_piano_gymnopedie_1',
        instrument: 'piano',
      },
    ],
  },
]

export function getFilteredLessons(focus: InstrumentFocus): FoundationsLesson[] {
  if (focus === 'both') return FOUNDATIONS_LESSONS
  return FOUNDATIONS_LESSONS.filter(
    (lesson) => lesson.instrumentScope === 'both' || lesson.instrumentScope === focus
  )
}
