import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ChordsScalesPage } from '../chords-scales-page'
import { PracticeAudioEngine } from '@/lib/audio/practice-audio-engine'

describe('ChordsScalesPage Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    cleanup()
  })
  it('renders root container, masthead, and 12 chromatic root selectors', () => {
    render(<ChordsScalesPage />)

    expect(screen.getByTestId('chords-scales-page')).toBeDefined()
    expect(screen.getByText('Chords & Scales')).toBeDefined()
    expect(screen.getByTestId('theory-root-C')).toBeDefined()
    expect(screen.getByTestId('theory-root-G')).toBeDefined()
    expect(screen.getByTestId('theory-root-Eb')).toBeDefined()
  })

  it('filters entries when a different root note is chosen', () => {
    render(<ChordsScalesPage />)

    // Initially C is selected
    expect(screen.getAllByText('C Major').length).toBeGreaterThan(0)

    // Select A root
    const rootA = screen.getByTestId('theory-root-A')
    fireEvent.click(rootA)

    expect(screen.getAllByText('A Major').length).toBeGreaterThan(0)
    expect(screen.getAllByText('A Minor').length).toBeGreaterThan(0)
  })

  it('filters by category tabs (triads, sevenths, extended, scales)', () => {
    render(<ChordsScalesPage />)

    // Click 7th Chords
    const seventhsTab = screen.getByTestId('theory-cat-sevenths')
    fireEvent.click(seventhsTab)

    expect(screen.getAllByText('C Major 7th').length).toBeGreaterThan(0)
    expect(screen.getAllByText('C Minor 7th').length).toBeGreaterThan(0)
  })

  it('plays true guitar fretboard MIDI pitches (distinct F#4 vs F4) instead of pianoMidi when auditioning D Major vs D Minor on guitar', () => {
    const strumSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playGuitarStrum').mockImplementation(() => {})
    vi.spyOn(PracticeAudioEngine.prototype, 'unlock').mockImplementation(() => {})
    vi.spyOn(PracticeAudioEngine.prototype, 'stopAllSounds').mockImplementation(() => {})

    render(<ChordsScalesPage />)

    // Select Root D
    fireEvent.click(screen.getByTestId('theory-root-D'))

    // Select D Major and Pluck Acoustic
    fireEvent.click(screen.getByTestId('theory-card-d_major'))
    fireEvent.click(screen.getByRole('button', { name: /Pluck Acoustic/i }))

    expect(strumSpy).toHaveBeenCalledTimes(1)
    const dMajArgs = strumSpy.mock.calls[0]!
    expect(dMajArgs[0]).toEqual([50, 57, 62, 66]) // D3, A3, D4, F#4 from guitar x-x-0-2-3-2
    expect(dMajArgs[5]).toBeGreaterThanOrEqual(0.025) // Expressive strum sweep separates strings clearly

    // Select D Minor and Pluck Acoustic
    fireEvent.click(screen.getByTestId('theory-card-d_minor'))
    fireEvent.click(screen.getByRole('button', { name: /Pluck Acoustic/i }))

    expect(strumSpy).toHaveBeenCalledTimes(2)
    const dMinArgs = strumSpy.mock.calls[1]!
    expect(dMinArgs[0]).toEqual([50, 57, 62, 65]) // D3, A3, D4, F4 from guitar x-x-0-2-3-1
    expect(dMinArgs[0]).not.toEqual(dMajArgs[0])
  })

  it('plays Scales sequentially instead of strumming or playing all scale notes simultaneously', () => {
    vi.useFakeTimers()
    const strumSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playGuitarStrum').mockImplementation(() => {})
    const pluckSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playGuitarPluck').mockImplementation(() => {})
    const pianoVoicingSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playPianoVoicing').mockImplementation(() => {})
    const pianoNoteSpy = vi.spyOn(PracticeAudioEngine.prototype, 'playPianoNote').mockImplementation(() => {})
    vi.spyOn(PracticeAudioEngine.prototype, 'unlock').mockImplementation(() => {})
    vi.spyOn(PracticeAudioEngine.prototype, 'stopAllSounds').mockImplementation(() => {})

    try {
      render(<ChordsScalesPage />)
      fireEvent.click(screen.getByTestId('theory-cat-scales'))

      // Piano scale should play notes sequentially, NOT simultaneous chord cluster
      fireEvent.click(screen.getByRole('button', { name: /Play Piano Voicing|Play Scale on Piano/i }))
      expect(pianoVoicingSpy).not.toHaveBeenCalled()
      vi.advanceTimersByTime(3000)
      expect(pianoNoteSpy.mock.calls.length).toBeGreaterThanOrEqual(7)

      // Guitar scale should pluck notes sequentially, NOT simultaneous cluster strum
      fireEvent.click(screen.getByRole('button', { name: /Pluck Acoustic|Play Scale on Guitar/i }))
      expect(strumSpy).not.toHaveBeenCalled()
      vi.advanceTimersByTime(3000)
      expect(pluckSpy.mock.calls.length).toBeGreaterThanOrEqual(7)
    } finally {
      vi.useRealTimers()
    }
  })
})
