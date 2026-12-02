import { render, waitFor, cleanup } from '@testing-library/react'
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

describe('Dynamic Route Document Title, Canonical & Open Graph Sync', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('updates document.title, canonical URL, and Open Graph tags per active route', async () => {
    window.history.pushState({}, '', '/chords-and-scales')
    render(<App defaultSignedIn={false} />)

    await waitFor(() => {
      expect(document.title).toContain('Chords & Scales')
    })

    const canonical = document.head.querySelector('link[rel="canonical"]')
    expect(canonical?.getAttribute('href')).toBe('https://sonus.yashvirafterhours.me/chords-and-scales')

    const ogUrl = document.head.querySelector('meta[property="og:url"]')
    expect(ogUrl?.getAttribute('content')).toBe('https://sonus.yashvirafterhours.me/chords-and-scales')

    const robots = document.head.querySelector('meta[name="robots"]')
    expect(robots?.getAttribute('content')).toBe('index, follow')
  })

  it('marks internal /audio route noindex', async () => {
    window.history.pushState({}, '', '/audio')
    render(<App defaultSignedIn={false} />)

    await waitFor(() => {
      expect(document.title).toContain('Audio Test Bench')
    })

    const robots = document.head.querySelector('meta[name="robots"]')
    expect(robots?.getAttribute('content')).toBe('noindex, nofollow')
  })

  it('updates document.title and canonical URL for /foundations route', async () => {
    window.history.pushState({}, '', '/foundations')
    render(<App defaultSignedIn={false} />)

    await waitFor(() => {
      expect(document.title).toContain('Foundations')
    })

    const canonical = document.head.querySelector('link[rel="canonical"]')
    expect(canonical?.getAttribute('href')).toBe('https://sonus.yashvirafterhours.me/foundations')
  })
})
