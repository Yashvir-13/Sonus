import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/api/sessions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/sessions')>()
  return {
    ...actual,
    fetchExercises: vi.fn().mockResolvedValue([]),
    fetchUserHabits: vi.fn().mockResolvedValue([]),
    fetchUserMastery: vi.fn().mockResolvedValue({ records: [], recommendations: [] }),
    fetchUserSessions: vi.fn().mockResolvedValue([]),
    fetchUserProfile: vi.fn().mockResolvedValue(null),
  }
})

import App from '../app'

describe('App Route Instrument Launch & Smooth Lazy Transitions', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('launches /practice/knockin-cadence directly in Guitar mode (not Piano)', async () => {
    window.history.pushState({}, '', '/practice/knockin-cadence')
    render(<App defaultSignedIn={false} />)

    await waitFor(
      () => {
        expect(screen.getByText(/GUITAR • 6-STRING CONTINUOUS TAB/i)).toBeDefined()
      },
      { timeout: 12000 }
    )
    expect(screen.queryByText(/PIANO • FLOWING GRAND STAFF/i)).toBeNull()
  }, 20000)

  it('launches Knockin Cadence from Landing 05 Song Library in Guitar mode', async () => {
    window.history.pushState({}, '', '/')
    render(<App defaultSignedIn={false} />)

    const guitarFilterBtn = await screen.findByRole('button', { name: /Guitar Pieces/i }, { timeout: 10000 })
    fireEvent.click(guitarFilterBtn)

    const knockinBtn = screen.getByRole('button', { name: /Knockin/i })
    fireEvent.click(knockinBtn)

    const practiceBtn = screen.getByRole('button', { name: /Practice This Piece/i })
    fireEvent.click(practiceBtn)

    await waitFor(
      () => {
        expect(screen.getByText(/GUITAR • 6-STRING CONTINUOUS TAB/i)).toBeDefined()
      },
      { timeout: 12000 }
    )
    expect(screen.queryByText(/PIANO • FLOWING GRAND STAFF/i)).toBeNull()
  }, 25000)

  it('uses contained inline fallback instead of a blocking full-screen splash when navigating routes', async () => {
    window.history.pushState({}, '', '/')
    render(<App defaultSignedIn={false} />)

    // Global nav / masthead enters lazy route cleanly without fixed inset-0 overlay
    const loadingEl = screen.queryByTestId('musician-loading-screen')
    if (loadingEl) {
      expect(loadingEl.className).not.toContain('fixed inset-0')
    }

    const chordAtlasBtns = await screen.findAllByRole(
      'button',
      { name: /Chords & Scales/i },
      { timeout: 10000 }
    )
    fireEvent.click(chordAtlasBtns[0]!)

    const lazyLoadingEl = screen.queryByTestId('musician-loading-screen')
    if (lazyLoadingEl) {
      expect(lazyLoadingEl.className).not.toContain('fixed inset-0')
    }

    await waitFor(
      () => {
        expect(screen.getByText(/CONSTITUENT NOTES:/i)).toBeDefined()
      },
      { timeout: 12000 }
    )
  }, 20000)

  it('navigates cleanly to Foundations from the landing page', async () => {
    window.history.pushState({}, '', '/')
    render(<App defaultSignedIn={false} />)

    const foundationsBtns = await screen.findAllByRole(
      'button',
      { name: /Foundations/i },
      { timeout: 10000 }
    )
    fireEvent.click(foundationsBtns[0]!)

    await waitFor(
      () => {
        expect(screen.getByTestId('foundations-page')).toBeDefined()
      },
      { timeout: 12000 }
    )
  }, 20000)
})
