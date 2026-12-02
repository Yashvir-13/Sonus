import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { FoundationsPage } from '../foundations-page'
import { PracticeAudioEngine } from '@/lib/audio/practice-audio-engine'

describe('FoundationsPage Interactive Workbench', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders masthead, 4 phases, and starts on Plate 01 of 13', () => {
    render(<FoundationsPage />)

    expect(screen.getByTestId('foundations-page')).toBeDefined()
    expect(screen.getByRole('heading', { level: 1, name: /Foundations/i })).toBeDefined()
    expect(screen.getByTestId('foundations-plate-counter').textContent).toContain('01 / 13')
    expect(screen.getByRole('heading', { level: 2, name: /Guitar Anatomy, Standard Tuning & Fingers/i })).toBeDefined()
  })

  it('filters plates cleanly when Instrument Focus switches to Piano or Guitar', () => {
    render(<FoundationsPage />)

    fireEvent.click(screen.getByTestId('foundations-focus-piano'))
    expect(screen.getByTestId('foundations-plate-counter').textContent).toContain('01 / 10')
    expect(screen.getByRole('heading', { level: 2, name: /Piano Geography, Middle C & Hand Numbers/i })).toBeDefined()
    expect(screen.queryByTestId('foundations-nav-inst_guitar_basics')).toBeNull()
    expect(screen.queryByTestId('foundations-nav-lang_chord_boxes_tab')).toBeNull()

    fireEvent.click(screen.getByTestId('foundations-focus-guitar'))
    expect(screen.getByTestId('foundations-plate-counter').textContent).toContain('01 / 10')
    expect(screen.getByRole('heading', { level: 2, name: /Guitar Anatomy, Standard Tuning & Fingers/i })).toBeDefined()
    expect(screen.queryByTestId('foundations-nav-inst_piano_basics')).toBeNull()
    expect(screen.queryByTestId('foundations-nav-lang_grand_staff')).toBeNull()
  })

  it('navigates between plates, persists Mark Studied in localStorage, and restores state', () => {
    const { unmount } = render(<FoundationsPage />)

    fireEvent.click(screen.getByTestId('foundations-mark-studied'))
    expect(screen.getByTestId('foundations-studied-summary').textContent).toContain('1 of 13 studied')

    fireEvent.click(screen.getByTestId('foundations-next-btn'))
    expect(screen.getByTestId('foundations-plate-counter').textContent).toContain('02 / 13')
    expect(screen.getByRole('heading', { level: 2, name: /Piano Geography, Middle C & Hand Numbers/i })).toBeDefined()

    unmount()

    render(<FoundationsPage />)
    expect(screen.getByTestId('foundations-studied-summary').textContent).toContain('1 of 13 studied')
    expect(screen.getByTestId('foundations-plate-counter').textContent).toContain('02 / 13')
  })

  it('exercises live instrument, chromatic, meter, and triad labs without errors', () => {
    render(<FoundationsPage />)

    // Guitar anatomy open string interaction & ordinals
    expect(screen.getByTestId('lab-guitar-string-1').textContent).toContain('1st')
    expect(screen.getByTestId('lab-guitar-string-2').textContent).toContain('2nd')
    expect(screen.getByTestId('lab-guitar-string-3').textContent).toContain('3rd')
    expect(screen.queryByText(/1th|2th|3th/)).toBeNull()
    fireEvent.click(screen.getByTestId('lab-guitar-string-5'))
    expect(screen.getByTestId('lab-guitar-active-readout').textContent).toContain('A2')
    expect(screen.getByTestId('lab-guitar-active-readout').textContent).toContain('110.00 Hz')

    // Jump to Chromatic Steps & verify +1 Half Step from C4 -> C#4 / Db4
    fireEvent.click(screen.getByTestId('foundations-nav-lang_half_whole_steps'))
    fireEvent.click(screen.getByTestId('lab-step-half-up'))
    expect(screen.getByTestId('lab-chromatic-readout').textContent).toContain('C#4 / Db4')

    // Jump to Pulse & Meter and switch to 6/8
    fireEvent.click(screen.getByTestId('foundations-nav-lang_pulse_meter'))
    fireEvent.click(screen.getByTestId('lab-meter-6-8'))
    expect(screen.getAllByTestId(/lab-beat-cell-/)).toHaveLength(6)

    // Jump to Triads and flip C Major -> C Minor (C · Eb · G)
    fireEvent.click(screen.getByTestId('foundations-nav-chords_triads'))
    fireEvent.click(screen.getByTestId('lab-triad-minor'))
    expect(screen.getByTestId('lab-triad-formula').textContent).toContain('1 – b3 – 5')
    expect(screen.getByTestId('lab-triad-tones').textContent).toContain('C · Eb · G')
  })

  it('triggers Studio, Tuner, and Chords & Scales handoff callbacks cleanly', () => {
    const onOpenTuner = vi.fn()
    const onOpenTheory = vi.fn()
    const onOpenPracticeSong = vi.fn()

    render(
      <FoundationsPage
        onOpenTuner={onOpenTuner}
        onOpenTheory={onOpenTheory}
        onOpenPracticeSong={onOpenPracticeSong}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /Check Your Guitar in Tuner/i }))
    expect(onOpenTuner).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByTestId('foundations-nav-chords_triads'))
    fireEvent.click(screen.getByRole('button', { name: /Explore All 12 Roots/i }))
    expect(onOpenTheory).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByTestId('foundations-nav-chords_guitar_transitions'))
    fireEvent.click(screen.getByRole('button', { name: /Practice Knockin/i }))
    expect(onOpenPracticeSong).toHaveBeenCalledWith('ex_guitar_knockin', 'guitar')
  })

  it('renders and exercises all remaining labs (Piano Geography, Durations, Staff, TAB, Scales, Minor, Intervals, Piano Transitions)', () => {
    const onOpenPracticeSong = vi.fn()
    render(<FoundationsPage onOpenPracticeSong={onOpenPracticeSong} />)

    // Piano Geography
    fireEvent.click(screen.getByTestId('foundations-nav-inst_piano_basics'))
    expect(screen.getByTestId('lab-piano-active-readout').textContent).toContain('C4 (261.63 Hz)')

    // Note Durations
    fireEvent.click(screen.getByTestId('foundations-nav-lang_note_durations'))
    fireEvent.click(screen.getByRole('button', { name: /Quarter Note/i }))
    expect(screen.getByText(/Selected: Quarter Note/i)).toBeDefined()

    // Grand Staff
    fireEvent.click(screen.getByTestId('foundations-nav-lang_grand_staff'))
    fireEvent.click(screen.getAllByRole('button', { name: 'F4' })[0]!)
    expect(screen.getByText(/Treble Spaces/i)).toBeDefined()

    // Chord Boxes & TAB
    fireEvent.click(screen.getByTestId('foundations-nav-lang_chord_boxes_tab'))
    fireEvent.click(screen.getByRole('button', { name: /Em Chord/i }))
    expect(screen.getAllByText(/0-2-2-0-0-0/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/0-2-3-0-0-0/).length).toBeGreaterThan(0)

    // Major Scale
    fireEvent.click(screen.getByTestId('foundations-nav-scales_major'))
    fireEvent.click(screen.getByRole('button', { name: 'G Major' }))
    expect(screen.getByText('F#')).toBeDefined()

    // Minor & Relative Keys
    fireEvent.click(screen.getByTestId('foundations-nav-scales_minor'))
    fireEvent.click(screen.getByRole('button', { name: /C Minor/i }))
    expect(screen.getByText(/1 2 b3 4 5 b6 b7/i)).toBeDefined()

    // Intervals
    fireEvent.click(screen.getByTestId('foundations-nav-scales_intervals'))
    fireEvent.click(screen.getByRole('button', { name: /P5 · Perfect 5th/i }))
    expect(screen.getByText(/C4 → G4/i)).toBeDefined()

    // Piano First Transitions + Song Handoff
    fireEvent.click(screen.getByTestId('foundations-nav-chords_piano_transitions'))
    fireEvent.click(screen.getByRole('button', { name: /2\. G/i }))
    fireEvent.click(screen.getByRole('button', { name: /Practice Pop Ballad Cadence/i }))
    expect(onOpenPracticeSong).toHaveBeenCalledWith('ex_piano_pop_ballad', 'piano')
  })

  it('auditions D Major vs D Minor cleanly on guitar in TriadsLab when Guitar is active, with expressive sweep & arpeggio', () => {
    vi.useFakeTimers()
    const strumSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playGuitarStrum').mockImplementation(() => {})
    const pluckSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playGuitarPluck').mockImplementation(() => {})
    const pianoSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playPianoVoicing').mockImplementation(() => {})
    vi.spyOn(PracticeAudioEngine.prototype, 'unlock').mockImplementation(() => {})
    vi.spyOn(PracticeAudioEngine.prototype, 'stopAllSounds').mockImplementation(() => {})

    try {
      render(<FoundationsPage />)

      // Jump to Plate 11 (Triads)
      fireEvent.click(screen.getByTestId('foundations-nav-chords_triads'))

      // Select Root D, then click Strum Guitar
      fireEvent.click(screen.getByRole('button', { name: /^D$/ }))
      pianoSpy.mockClear()

      fireEvent.click(screen.getByRole('button', { name: /Strum Guitar/i }))
      expect(strumSpy).toHaveBeenCalledTimes(1)
      expect(strumSpy.mock.calls[0]![0]).toEqual([50, 57, 62, 66]) // D3, A3, D4, F#4
      expect(strumSpy.mock.calls[0]![5]).toBeGreaterThanOrEqual(0.025)

      // Flipping to Minor after auditioning Guitar MUST stay on Guitar, not silently revert to Piano
      fireEvent.click(screen.getByTestId('lab-triad-minor'))
      expect(pianoSpy).not.toHaveBeenCalled()
      expect(strumSpy).toHaveBeenCalledTimes(2)
      expect(strumSpy.mock.calls[1]![0]).toEqual([50, 57, 62, 65]) // D3, A3, D4, F4

      // Flipping back to Major stays on Guitar
      fireEvent.click(screen.getByTestId('lab-triad-major'))
      expect(pianoSpy).not.toHaveBeenCalled()
      expect(strumSpy).toHaveBeenCalledTimes(3)
      expect(strumSpy.mock.calls[2]![0]).toEqual([50, 57, 62, 66])

      // Arpeggiate button plucks each string individually so high F#4 / F4 rings unmistakably
      fireEvent.click(screen.getByTestId('lab-triad-arpeggiate'))
      vi.advanceTimersByTime(1500)
      expect(pluckSpy.mock.calls.length).toBeGreaterThanOrEqual(4)
    } finally {
      vi.useRealTimers()
      vi.restoreAllMocks()
    }
  })

  it('distinguishes 6/8 primary Beat 1 from compound Beat 4 pulse at 80 BPM with Web Audio timestamps', () => {
    vi.useFakeTimers()
    const clickSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playClick').mockImplementation(() => {})
    vi.spyOn(PracticeAudioEngine.prototype, 'unlock').mockImplementation(() => {})
    vi.spyOn(PracticeAudioEngine.prototype, 'stopAllSounds').mockImplementation(() => {})

    try {
      render(<FoundationsPage />)
      fireEvent.click(screen.getByTestId('foundations-nav-lang_pulse_meter'))
      fireEvent.click(screen.getByTestId('lab-meter-6-8'))
      fireEvent.click(screen.getByTestId('lab-meter-play-toggle'))

      // At 80 BPM compound duple (2 main pulses per bar = 3 eighth notes per 750ms beat -> 250ms per 8th),
      // advancing 1600ms captures all 6 clicks cleanly
      vi.advanceTimersByTime(1600)

      expect(clickSpy.mock.calls.length).toBeGreaterThanOrEqual(6)
      // Beat 1 uses primary downbeat accent (true)
      expect(clickSpy.mock.calls[0]![0]).toBe(true)
      // Beat 4 (index 3) uses distinct secondary compound accent, NOT identical primary downbeat
      expect(clickSpy.mock.calls[3]![0]).toBe(false)
      expect(clickSpy.mock.calls[3]![2]?.cavityHz).toBe(980)
      // Scheduled via explicit Web Audio timestamps (numbers, monotonic)
      expect(typeof clickSpy.mock.calls[0]![1]).toBe('number')
      expect(typeof clickSpy.mock.calls[3]![1]).toBe('number')
      expect(clickSpy.mock.calls[3]![1]!).toBeGreaterThan(clickSpy.mock.calls[0]![1]!)
      // Check compound pacing: 3 eighth-notes per 0.75s = 0.75s between Beat 1 and Beat 4
      expect(clickSpy.mock.calls[3]![1]! - clickSpy.mock.calls[0]![1]!).toBeCloseTo(0.75, 2)
    } finally {
      vi.useRealTimers()
      vi.restoreAllMocks()
    }
  })

  it('plays distinct 4/4 subdivision & rest patterns in NoteDurationsLab (Eighth 1-&, Quarter, Half Rest vs Quarter Rest)', () => {
    const clickSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playClick').mockImplementation(() => {})
    const pianoSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playPianoNote').mockImplementation(() => {})
    vi.spyOn(PracticeAudioEngine.prototype, 'unlock').mockImplementation(() => {})
    vi.spyOn(PracticeAudioEngine.prototype, 'stopAllSounds').mockImplementation(() => {})

    try {
      render(<FoundationsPage />)
      fireEvent.click(screen.getByTestId('foundations-nav-lang_note_durations'))

      // Eighth Note plays 8 crisp 1-&-2-&-3-&-4-& notes locked over 4 beat clicks
      fireEvent.click(screen.getByTestId('lab-rhythm-card-eighth'))
      expect(clickSpy).toHaveBeenCalledTimes(4)
      expect(pianoSpy).toHaveBeenCalledTimes(8)
      expect(typeof pianoSpy.mock.calls[0]![4]).toBe('number')
      expect(typeof clickSpy.mock.calls[0]![1]).toBe('number')

      // Quarter Note plays 4 steady notes over 4 clicks
      clickSpy.mockClear()
      pianoSpy.mockClear()
      fireEvent.click(screen.getByTestId('lab-rhythm-card-quarter'))
      expect(clickSpy).toHaveBeenCalledTimes(4)
      expect(pianoSpy).toHaveBeenCalledTimes(4)

      // Half Rest (Beat 1 note, Beats 2-3 silence, Beat 4 note) vs Quarter Rest (Beat 1 note, Beat 2 silence, Beats 3-4 notes)
      pianoSpy.mockClear()
      fireEvent.click(screen.getByTestId('lab-rhythm-card-half_rest'))
      expect(pianoSpy).toHaveBeenCalledTimes(2)
      const halfRestTimes = pianoSpy.mock.calls.map((c) => c[4] as number)

      pianoSpy.mockClear()
      fireEvent.click(screen.getByTestId('lab-rhythm-card-quarter_rest'))
      expect(pianoSpy).toHaveBeenCalledTimes(3)
      const quarterRestTimes = pianoSpy.mock.calls.map((c) => c[4] as number)

      expect(halfRestTimes).not.toEqual(quarterRestTimes)
    } finally {
      vi.restoreAllMocks()
    }
  })
})
