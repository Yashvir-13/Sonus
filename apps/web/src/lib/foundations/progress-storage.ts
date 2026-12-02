import type { InstrumentFocus } from './curriculum'

export const FOUNDATIONS_STORAGE_KEY = 'sonus_foundations_progress_v1'

export interface FoundationsProgressState {
  studiedLessonIds: string[]
  instrumentFocus: InstrumentFocus
  lastLessonId: string
}

const DEFAULT_PROGRESS: FoundationsProgressState = {
  studiedLessonIds: [],
  instrumentFocus: 'both',
  lastLessonId: 'inst_guitar_basics',
}

export function loadFoundationsProgress(): FoundationsProgressState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_PROGRESS, studiedLessonIds: [] }
  }

  try {
    const raw = window.localStorage.getItem(FOUNDATIONS_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_PROGRESS, studiedLessonIds: [] }
    const parsed = JSON.parse(raw) as Partial<FoundationsProgressState>
    const focus: InstrumentFocus =
      parsed.instrumentFocus === 'piano' || parsed.instrumentFocus === 'guitar'
        ? parsed.instrumentFocus
        : 'both'
    const studiedLessonIds = Array.isArray(parsed.studiedLessonIds)
      ? Array.from(new Set(parsed.studiedLessonIds.filter((id): id is string => typeof id === 'string')))
      : []
    const lastLessonId =
      typeof parsed.lastLessonId === 'string' && parsed.lastLessonId.trim().length > 0
        ? parsed.lastLessonId
        : DEFAULT_PROGRESS.lastLessonId

    return {
      studiedLessonIds,
      instrumentFocus: focus,
      lastLessonId,
    }
  } catch {
    return { ...DEFAULT_PROGRESS, studiedLessonIds: [] }
  }
}

export function saveFoundationsProgress(state: FoundationsProgressState): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(FOUNDATIONS_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota or private-mode restriction
  }
}

export function toggleLessonStudied(lessonId: string): FoundationsProgressState {
  const current = loadFoundationsProgress()
  const exists = current.studiedLessonIds.includes(lessonId)
  const studiedLessonIds = exists
    ? current.studiedLessonIds.filter((id) => id !== lessonId)
    : [...current.studiedLessonIds, lessonId]

  const next: FoundationsProgressState = {
    ...current,
    studiedLessonIds,
  }
  saveFoundationsProgress(next)
  return next
}
