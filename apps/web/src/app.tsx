import { useState, useCallback, useEffect, useMemo, useRef, lazy, Suspense } from 'react'
import { MotionConfig } from 'motion/react'
import { UserButton } from '@clerk/react'
import { SignInModal } from '@/components/auth/sign-in-modal'
import {
  clearPendingClerkAuthState,
  hasPendingClerkAuthHash,
  PENDING_AUTH_MODAL_STORAGE_KEY,
} from '@/lib/auth/clerk-auth-helpers'
import { AuthShell } from '@/components/auth/auth-shell'
import {
  updateBktMastery,
  metricsToSm2Quality,
  updateSm2State,
  type TransitionMasteryState,
  type LongitudinalSessionPoint,
  type AdaptiveExerciseRecommendation,
} from '@/lib/adaptive/recommendation-engine'
import { MusicianLoadingScreen } from '@/components/ui/loading-screen'
import {
  BUILTIN_SONG_SUMMARIES,
  ALL_BUILTIN_SUMMARIES,
  createChordDrillExercise,
} from '@/lib/music/song-catalog-index'
import {
  fetchExercises,
  fetchMe,
  createMe,
  updateMe,
  fetchUserSessions,
  fetchUserStats,
  fetchUserHabits,
  fetchUserMastery,
  getClerkUserMetadata,
  ApiError,
  type ExerciseDto,
  type HabitPatternDto,
  type UserStatsDto,
  type UserProfileDto,
} from '@/api/sessions'
import {
  mapBackendSessionsToLongitudinal,
  mapBackendHabitsToTransitions,
  mapBackendMasteryToTransitions,
} from '@/lib/adaptive/recommendation-engine'
import type { TakeEvaluationResponse } from '@/api/sessions'

import { SettingsModal, loadStoredPreferences, type StudioPreferences } from '@/components/settings/settings-modal'
import { StudioSessionSelector } from '@/components/practice/studio-session-selector'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { Music, BookOpen, Disc, TrendingUp, Users, Sliders, ChevronDown, SlidersHorizontal, Compass } from 'lucide-react'

// Code-split heavy views to prevent monolithic bundle and ensure instantaneous initial load
const LandingPage = lazy(() => import('@/components/landing/landing-page').then((m) => ({ default: m.LandingPage })))
const FoundationsPage = lazy(() => import('@/components/foundations/foundations-page').then((m) => ({ default: m.FoundationsPage })))
const PracticeStudioCockpit = lazy(() => import('@/components/practice/practice-studio-cockpit').then((m) => ({ default: m.PracticeStudioCockpit })))
const ProgressDashboardPage = lazy(() => import('@/components/progress/progress-dashboard-page').then((m) => ({ default: m.ProgressDashboardPage })))
const PeerComparisonPage = lazy(() => import('@/components/community/peer-comparison-page').then((m) => ({ default: m.PeerComparisonPage })))
const ChordsScalesPage = lazy(() => import('@/components/theory/chords-scales-page').then((m) => ({ default: m.ChordsScalesPage })))
const GuitarTunerPage = lazy(() => import('@/components/tuner/guitar-tuner-page').then((m) => ({ default: m.GuitarTunerPage })))
const AudioTestBench = lazy(() => import('@/components/dev/audio-test-bench').then((m) => ({ default: m.AudioTestBench })))

export type AppViewMode =
  | 'landing'
  | 'foundations'
  | 'practice'
  | 'progress'
  | 'community'
  | 'audio'
  | 'theory'
  | 'tuner'

export type AppProps = {
  initialView?: AppViewMode
  userButtonSlot?: React.ReactNode
  defaultSignedIn?: boolean
  isSignedIn?: boolean
  clerkProfile?: { name: string; username: string; email: string } | null
  isClerkProfileLoading?: boolean
}

/**
 * Maps an internal exercise ID to a clean, canonical URL slug.
 */
export function exerciseIdToSlug(id: string): string {
  switch (id) {
    case 'ex_guitar_rising_sun':
      return 'house-of-the-rising-sun'
    case 'ex_guitar_where_did_you_sleep':
      return 'where-did-you-sleep-last-night'
    case 'ex_guitar_spanish_romance':
      return 'spanish-romance'
    case 'ex_guitar_scarborough_fair':
      return 'scarborough-fair'
    case 'ex_guitar_greensleeves':
      return 'greensleeves'
    case 'ex_guitar_bourree':
      return 'bourree-in-e-minor'
    case 'ex_guitar_whiskey_in_the_jar':
      return 'whiskey-in-the-jar'
    case 'ex_guitar_malaguena':
      return 'malaguena'
    case 'ex_guitar_knockin':
      return 'knockin-cadence'
    case 'ex_guitar_blues_shuffle':
      return '12-bar-blues-shuffle'
    case 'ex_piano_shostakovich_waltz_2':
      return 'waltz-no-2'
    case 'ex_piano_canon':
      return 'pachelbels-canon'
    case 'ex_piano_fur_elise':
      return 'fur-elise'
    case 'ex_piano_gymnopedie_1':
      return 'gymnopedie-no-1'
    case 'ex_piano_moonlight_sonata':
      return 'moonlight-sonata'
    case 'ex_piano_bach_minuet_g':
      return 'bach-minuet-in-g'
    case 'ex_piano_prelude_c':
      return 'bach-prelude-in-c'
    case 'ex_piano_clair_de_lune':
      return 'clair-de-lune'
    case 'ex_piano_the_entertainer':
      return 'the-entertainer'
    case 'ex_piano_autumn_turnaround':
      return 'autumn-jazz-turnaround'
    case 'ex_guitar_four_chord':
      return 'four-chord-anthem'
    case 'ex_piano_pop_ballad':
      return 'piano-pop-ballad'
    default:
      if (id.startsWith('drill_chord_')) {
        return id.replace(/^drill_/, '').replace(/_/g, '-')
      }
      return id.replace(/^ex_/, '').replace(/_/g, '-')
  }
}

/**
 * Resolves a URL slug to an internal exercise ID from available catalogue items.
 */
export function slugToExerciseId(slug: string, available: ExerciseDto[] = BUILTIN_SONG_SUMMARIES): string | undefined {
  const normalized = slug.toLowerCase().trim()
  if (normalized === 'house-of-the-rising-sun' || normalized === 'rising-sun' || normalized === 'the-house-of-the-rising-sun') {
    return 'ex_guitar_rising_sun'
  }
  if (normalized === 'where-did-you-sleep-last-night' || normalized === 'where-did-you-sleep' || normalized === 'in-the-pines') {
    return 'ex_guitar_where_did_you_sleep'
  }
  if (normalized === 'spanish-romance' || normalized === 'romance-anonimo' || normalized === 'romance') {
    return 'ex_guitar_spanish_romance'
  }
  if (normalized === 'scarborough-fair' || normalized === 'scarborough') {
    return 'ex_guitar_scarborough_fair'
  }
  if (normalized === 'greensleeves' || normalized === 'what-child-is-this') {
    return 'ex_guitar_greensleeves'
  }
  if (normalized === 'bourree-in-e-minor' || normalized === 'bourree' || normalized === 'bwv-996') {
    return 'ex_guitar_bourree'
  }
  if (normalized === 'whiskey-in-the-jar' || normalized === 'whiskey') {
    return 'ex_guitar_whiskey_in_the_jar'
  }
  if (normalized === 'malaguena' || normalized === 'flamenco-malaguena') {
    return 'ex_guitar_malaguena'
  }
  if (normalized === '12-bar-blues-shuffle' || normalized === 'blues-shuffle' || normalized === 'delta-blues') {
    return 'ex_guitar_blues_shuffle'
  }
  if (normalized === 'waltz-no-2' || normalized === 'shostakovich-waltz' || normalized === 'shostakovich-waltz-2' || normalized === 'waltz2') {
    return 'ex_piano_shostakovich_waltz_2'
  }
  if (normalized === 'pachelbels-canon' || normalized === 'pachelbel-canon' || normalized === 'pachelbel' || normalized === 'canon') {
    return 'ex_piano_canon'
  }
  if (normalized === 'fur-elise' || normalized === 'furelise' || normalized === 'bagatelle-25') {
    return 'ex_piano_fur_elise'
  }
  if (normalized === 'gymnopedie-no-1' || normalized === 'gymnopedie' || normalized === 'gymnopedie-1') {
    return 'ex_piano_gymnopedie_1'
  }
  if (normalized === 'moonlight-sonata' || normalized === 'moonlight' || normalized === 'sonata-14') {
    return 'ex_piano_moonlight_sonata'
  }
  if (normalized === 'bach-minuet-in-g' || normalized === 'minuet-in-g' || normalized === 'bwv-anh-114') {
    return 'ex_piano_bach_minuet_g'
  }
  if (normalized === 'bach-prelude-in-c' || normalized === 'prelude-in-c' || normalized === 'bwv-846') {
    return 'ex_piano_prelude_c'
  }
  if (normalized === 'clair-de-lune' || normalized === 'clairdelune') {
    return 'ex_piano_clair_de_lune'
  }
  if (normalized === 'the-entertainer' || normalized === 'entertainer' || normalized === 'scott-joplin-entertainer') {
    return 'ex_piano_the_entertainer'
  }
  if (normalized.startsWith('four-chord-anthem') || normalized === 'anthem-in-d' || normalized === 'four-chord') {
    return 'ex_guitar_four_chord'
  }
  if (normalized === 'knockin-cadence' || normalized === 'knockin' || normalized === 'knockin-on-heavens-door') {
    return 'ex_guitar_knockin'
  }
  if (normalized === 'autumn-jazz-turnaround' || normalized === 'piano-autumn-turnaround' || normalized === 'autumn-turnaround') {
    return 'ex_piano_autumn_turnaround'
  }
  if (normalized === 'piano-pop-ballad' || normalized === 'pop-ballad' || normalized === 'pop-ballad-cadence') {
    return 'ex_piano_pop_ballad'
  }

  // 1. Direct slug inverse check against exercise catalogue
  const bySlug = available.find((e) => exerciseIdToSlug(e.id) === normalized)
  if (bySlug) return bySlug.id

  // 2. Chord drill aliases and direct matching
  if (
    normalized.startsWith('chord-drill-') ||
    normalized.startsWith('drill-chord-') ||
    normalized.startsWith('chord-')
  ) {
    const drillMatch = available.find(
      (e) =>
        e.id.toLowerCase() === `drill_${normalized.replace(/-/g, '_')}` ||
        e.id.toLowerCase() === `drill_chord_${normalized.replace(/^chord-/, '').replace(/-/g, '_')}` ||
        e.id.toLowerCase() === `drill_chord_${normalized.replace(/^drill-chord-/, '').replace(/-/g, '_')}` ||
        e.id.toLowerCase() === `drill_chord_${normalized.replace(/^chord-drill-/, '').replace(/-/g, '_')}` ||
        e.id.toLowerCase() === normalized.replace(/-/g, '_') ||
        e.id.toLowerCase().replace(/_/g, '-') === normalized
    )
    if (drillMatch) return drillMatch.id

    // Fallback: Infer chord drill ID directly from slug pattern (e.g. chord-c -> drill_chord_c)
    const cleanChordSlug = normalized
      .replace(/^(drill-chord-|chord-drill-|chord-)/, '')
      .replace(/-/g, '_')
    if (cleanChordSlug) {
      return `drill_chord_${cleanChordSlug}`
    }
  }

  const direct = available.find((e) => e.id.toLowerCase() === normalized || e.id.toLowerCase() === `ex_${normalized.replace(/-/g, '_')}`)
  if (direct) return direct.id
  const byTitle = available.find((e) => e.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').includes(normalized))
  if (byTitle) return byTitle.id
  return undefined
}

export { createChordDrillExercise }

/**
 * Parses browser pathname into the matching AppViewMode and optional song ID.
 */
export function parseRouteFromPath(
  pathname: string,
  available: ExerciseDto[] = BUILTIN_SONG_SUMMARIES
): { view: AppViewMode; songId?: string } {
  const clean = pathname.replace(/\/+$/, '').toLowerCase()
  if (!clean || clean === '' || clean === '/home') {
    return { view: 'landing' }
  }
  if (clean.startsWith('/practice')) {
    const parts = clean.split('/').filter(Boolean)
    const slug = parts[1]
    if (slug) {
      const matched = slugToExerciseId(slug, available)
      return { view: 'practice', songId: matched }
    }
    return { view: 'practice' }
  }
  if (clean === '/foundations' || clean === '/learn' || clean === '/guide' || clean === '/basics') {
    return { view: 'foundations' }
  }
  if (clean === '/progress' || clean === '/dashboard' || clean === '/coach') {
    return { view: 'progress' }
  }
  if (clean === '/leaderboard' || clean === '/peers' || clean === '/community') {
    return { view: 'community' }
  }
  if (clean === '/chords-and-scales' || clean === '/chords' || clean === '/scales' || clean === '/theory') {
    return { view: 'theory' }
  }
  if (clean === '/tuner' || clean === '/guitar-tuner') {
    return { view: 'tuner' }
  }
  if (clean === '/audio' || clean === '/bench') {
    if (import.meta.env.PROD) {
      return { view: 'landing' }
    }
    return { view: 'audio' }
  }
  return { view: 'landing' }
}

/**
 * Generates canonical browser URL pathname for a view and optional song ID.
 */
export function viewToPath(view: AppViewMode, songId?: string): string {
  switch (view) {
    case 'landing':
      return '/'
    case 'foundations':
      return '/foundations'
    case 'practice':
      return songId ? `/practice/${exerciseIdToSlug(songId)}` : '/practice'
    case 'theory':
      return '/chords-and-scales'
    case 'tuner':
      return '/tuner'
    case 'progress':
      return '/progress'
    case 'community':
      return '/leaderboard'
    case 'audio':
      return '/audio'
  }
}

export default function App({
  initialView = 'landing',
  userButtonSlot,
  defaultSignedIn = false,
  isSignedIn: controlledIsSignedIn,
  clerkProfile = null,
  isClerkProfileLoading = false,
}: AppProps) {
  // Read initial route from browser URL location (supports direct links and reloads)
  const initialRoute = useMemo(() => {
    if (typeof window !== 'undefined' && window.location.pathname && window.location.pathname !== '/') {
      return parseRouteFromPath(window.location.pathname, BUILTIN_SONG_SUMMARIES)
    }
    return { view: initialView, songId: undefined }
  }, [initialView])

  const [activeView, setActiveView] = useState<AppViewMode>(initialRoute.view)
  const [demoSignedIn, setDemoSignedIn] = useState(false)

  const isSignedIn = controlledIsSignedIn !== undefined
    ? controlledIsSignedIn
    : Boolean(defaultSignedIn || userButtonSlot || demoSignedIn)

  const [showSignInModal, setShowSignInModal] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    if (hasPendingClerkAuthHash(window.location.hash)) return true
    try {
      return Boolean(window.sessionStorage.getItem(PENDING_AUTH_MODAL_STORAGE_KEY))
    } catch {
      return false
    }
  })
  const effectiveShowSignInModal = showSignInModal && !isSignedIn

  useEffect(() => {
    if (isSignedIn) {
      clearPendingClerkAuthState()
    }
  }, [isSignedIn])
  const [authReturnUrl, setAuthReturnUrl] = useState<string>('/practice')
  const [selectedSongId, setSelectedSongId] = useState<string>(initialRoute.songId || 'ex_guitar_knockin')
  const [pendingLoopDrill, setPendingLoopDrill] = useState<{
    fromChord: string
    toChord: string
    targetBpm: number
    description?: string
  } | null>(null)

  // Shared Longitudinal State across Practice Room, Progress & Coach, and Peer Benchmarks
  const [transitions, setTransitions] = useState<TransitionMasteryState[]>([])
  const [sessionHistory, setSessionHistory] = useState<LongitudinalSessionPoint[]>([])
  const [availableExercises, setAvailableExercises] = useState<ExerciseDto[]>(() => {
    if (initialRoute.songId && initialRoute.songId.startsWith('drill_chord_')) {
      const rawChord = initialRoute.songId
        .replace(/^drill_chord_/, '')
        .replace(/_sharp/g, '#')
        .replace(/_/g, ' ')
      const chordSymbol = rawChord.charAt(0).toUpperCase() + rawChord.slice(1)
      const drill = createChordDrillExercise(chordSymbol)
      return [...ALL_BUILTIN_SUMMARIES, drill]
    }
    return ALL_BUILTIN_SUMMARIES
  })
  const [userStats, setUserStats] = useState<UserStatsDto | null>(null)
  const [userHabits, setUserHabits] = useState<HabitPatternDto[]>([])
  const [isHydratingBackend, setIsHydratingBackend] = useState(true)
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false)
  const [isSessionSelectorOpen, setIsSessionSelectorOpen] = useState(false)
  const [isStudioSetupOpen, setIsStudioSetupOpen] = useState(false)
  const studioSetupMenuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isStudioSetupOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (studioSetupMenuRef.current && !studioSetupMenuRef.current.contains(e.target as Node)) {
        setIsStudioSetupOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isStudioSetupOpen])
  const [studioPrefs, setStudioPrefs] = useState<StudioPreferences>(loadStoredPreferences)
  const [userProfile, setUserProfile] = useState<{ name: string; username: string; email: string } | null>(null)
  const [isLoadingProfile, setIsLoadingProfile] = useState(false)
  const [profileLoadError, setProfileLoadError] = useState<string | null>(null)
  const initialResolvedSong = useMemo(
    () =>
      availableExercises.find((s) => s.id === selectedSongId) ??
      BUILTIN_SONG_SUMMARIES.find((s) => s.id === selectedSongId),
    // Computed cleanly for initial instrument state fallback on first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const [practiceInstrument, setPracticeInstrument] = useState<'guitar' | 'piano'>(() => {
    const songInst = initialResolvedSong?.instrument?.toLowerCase()
    if (songInst === 'guitar' || songInst === 'piano') {
      return songInst
    }
    return studioPrefs.defaultInstrument || 'guitar'
  })
  const [practiceMode, setPracticeMode] = useState<'listen' | 'practice'>('practice')
  const [practiceNotationMode, setPracticeNotationMode] = useState<'staff' | 'keys'>(
    studioPrefs.defaultNotation || 'staff'
  )
  const [isRepertoireOpen, setIsRepertoireOpen] = useState(false)

  const selectedSong = useMemo(() => {
    const found =
      availableExercises.find((s) => s.id === selectedSongId) ??
      BUILTIN_SONG_SUMMARIES.find((s) => s.id === selectedSongId)
    if (found) return found

    if (selectedSongId?.startsWith('drill_chord_')) {
      const rawChord = selectedSongId
        .replace(/^drill_chord_/, '')
        .replace(/_sharp/g, '#')
        .replace(/_/g, ' ')
      const chordSymbol = rawChord.charAt(0).toUpperCase() + rawChord.slice(1)
      return createChordDrillExercise(chordSymbol, studioPrefs.defaultInstrument || 'guitar')
    }

    return (
      availableExercises.find((s) => s.id === 'ex_guitar_knockin') ??
      BUILTIN_SONG_SUMMARIES.find((s) => s.id === 'ex_guitar_knockin') ??
      availableExercises[0] ??
      BUILTIN_SONG_SUMMARIES[0]
    )
  }, [availableExercises, selectedSongId, studioPrefs.defaultInstrument])

  const [prevSyncedSongId, setPrevSyncedSongId] = useState(selectedSong?.id)
  if (selectedSong && selectedSong.id !== prevSyncedSongId) {
    setPrevSyncedSongId(selectedSong.id)
    if (selectedSong.instrument) {
      setPracticeInstrument(selectedSong.instrument.toLowerCase() === 'guitar' ? 'guitar' : 'piano')
    }
  }

  // Hydrate authentic repertoire catalogue and user history from PostgreSQL backend
  const loadBackendData = useCallback(async () => {
    setIsHydratingBackend(true)
    if (isSignedIn) {
      setIsLoadingProfile(true)
      setProfileLoadError(null)
    } else {
      setUserProfile(null)
      setProfileLoadError(null)
      setIsLoadingProfile(false)
    }
    try {
      if (!isSignedIn) {
        try {
          const exercisesRes = await fetchExercises(undefined, { limit: 50, includeProgression: false })
          if (exercisesRes && exercisesRes.length > 0) {
            setAvailableExercises((prev) => {
              const drills = prev.filter((e) => e.id.startsWith('drill_chord_'))
              const existingIds = new Set(exercisesRes.map((e) => e.id))
              const uniqueDrills = drills.filter((d) => !existingIds.has(d.id))
              return [...exercisesRes, ...uniqueDrills]
            })
            if (typeof window !== 'undefined') {
              const route = parseRouteFromPath(window.location.pathname, exercisesRes)
              if (route.songId) {
                setSelectedSongId(route.songId)
              }
            }
          }
        } catch {
          // Keep builtin catalogue
        }
        return
      }

      // Step 1: Fast initial hydration (exercises + user profile)
      const [exercisesRes, meRes] = await Promise.allSettled([
        fetchExercises(undefined, { limit: 50, includeProgression: false }),
        fetchMe(),
      ])

      const loadedExercises =
        exercisesRes.status === 'fulfilled' && exercisesRes.value.length > 0
          ? exercisesRes.value
          : BUILTIN_SONG_SUMMARIES
      setAvailableExercises((prev) => {
        const drills = prev.filter((e) => e.id.startsWith('drill_chord_'))
        const existingIds = new Set(loadedExercises.map((e) => e.id))
        const uniqueDrills = drills.filter((d) => !existingIds.has(d.id))
        return [...loadedExercises, ...uniqueDrills]
      })

      if (typeof window !== 'undefined') {
        const route = parseRouteFromPath(window.location.pathname, loadedExercises)
        if (route.songId) {
          setSelectedSongId(route.songId)
        }
      }

      if (meRes.status === 'fulfilled' && meRes.value) {
        setUserProfile({
          name: meRes.value.name,
          username: meRes.value.username,
          email: meRes.value.email,
        })
        setProfileLoadError(null)
      } else if (
        meRes.status === 'rejected' &&
        meRes.reason instanceof ApiError &&
        meRes.reason.status === 404
      ) {
        const meta = clerkProfile ?? getClerkUserMetadata()
        const rawBase = (meta?.username || meta?.email?.split('@')[0] || 'musician')
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '_')
          .replace(/^_+|_+$/g, '')
        const baseUsername = (rawBase.length >= 3 ? rawBase : `musician_${rawBase}`).slice(0, 22)
        const suffix = Math.random().toString(36).slice(2, 6)
        const candidateUsername = `${baseUsername}_${suffix}`.slice(0, 30)
        const candidateName = (meta?.name || meta?.username || 'Musician').trim().slice(0, 100) || 'Musician'
        try {
          const created = await createMe({ name: candidateName, username: candidateUsername })
          setUserProfile({
            name: created.name,
            username: created.username,
            email: created.email,
          })
          setProfileLoadError(null)
        } catch (createErr) {
          setProfileLoadError(
            createErr instanceof Error ? createErr.message : 'Unable to create profile record.'
          )
        }
      } else if (meRes.status === 'rejected') {
        setProfileLoadError(
          meRes.reason instanceof Error ? meRes.reason.message : 'Unable to load account profile.'
        )
      }
      setIsLoadingProfile(false)

      // Step 2: Progressive background hydration (session history, longitudinal stats, habits, mastery)
      const [sessionsRes, statsRes, habitsRes, masteryRes] = await Promise.allSettled([
        fetchUserSessions(),
        fetchUserStats(),
        fetchUserHabits(),
        fetchUserMastery(),
      ])

      if (sessionsRes.status === 'fulfilled') {
        const longitudinal = mapBackendSessionsToLongitudinal(sessionsRes.value)
        setSessionHistory(longitudinal)
      }

      if (statsRes.status === 'fulfilled') {
        setUserStats(statsRes.value)
      }

      if (habitsRes.status === 'fulfilled') {
        setUserHabits(habitsRes.value)
      }

      if (masteryRes.status === 'fulfilled') {
        if (masteryRes.value?.records?.length > 0) {
          const mappedTransitions = mapBackendMasteryToTransitions(masteryRes.value.records, loadedExercises)
          setTransitions(mappedTransitions)
        } else if (habitsRes.status === 'fulfilled' && habitsRes.value.length > 0) {
          const mappedTransitions = mapBackendHabitsToTransitions(habitsRes.value, loadedExercises)
          setTransitions(mappedTransitions)
        } else {
          setTransitions([])
        }
      } else if (habitsRes.status === 'fulfilled' && habitsRes.value.length > 0) {
        const mappedTransitions = mapBackendHabitsToTransitions(habitsRes.value, loadedExercises)
        setTransitions(mappedTransitions)
      }
    } catch {
      // Preserve existing state on transient network failure without synthesizing mock takes
    } finally {
      setIsHydratingBackend(false)
      setIsLoadingProfile(false)
    }
  }, [clerkProfile, isSignedIn])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) {
        void loadBackendData()
      }
    })
    return () => {
      active = false
    }
  }, [loadBackendData])

  // Preload lightweight secondary route chunks cleanly once initial frame settles
  useEffect(() => {
    if (typeof window === 'undefined') return
    const timer = window.setTimeout(() => {
      void import('@/components/foundations/foundations-page')
      void import('@/components/theory/chords-scales-page')
      void import('@/components/tuner/guitar-tuner-page')
      void import('@/components/progress/progress-dashboard-page')
      void import('@/components/community/peer-comparison-page')
    }, 800)
    return () => window.clearTimeout(timer)
  }, [])

  // Synchronize document title, meta description, canonical URL, and Open Graph route tags
  useEffect(() => {
    if (typeof document === 'undefined') return
    const origin = 'https://sonus.yashvirafterhours.me'
    const routePath = viewToPath(activeView, selectedSong?.id)
    const canonicalHref = `${origin}${routePath === '/' ? '/' : routePath}`

    const metaMap: Record<AppViewMode, { title: string; description: string }> = {
      landing: {
        title: 'Sonus — Adaptive Musical Practice System',
        description:
          'Practice piano and guitar with flowing notation, bar-by-bar timing diagnostics, hand preparation shapes, chord & scale atlas, and precision tuner.',
      },
      foundations: {
        title: 'Music Foundations & Instrument Guide — Sonus',
        description:
          'Interactive beginner study guide for piano and guitar: instrument anatomy, Middle C, open strings, half steps, rhythm & meter, reading staff/TAB, scales, and first chords.',
      },
      practice: {
        title: selectedSong?.title
          ? `${selectedSong.title.replace(/\s*\([^)]*\)\s*/g, '')} — Practice Studio | Sonus`
          : 'Practice Studio — Sonus',
        description:
          'Interactive piano and guitar practice workstation with flowing grand staff, 6-string tablature, hand preparation guide, and real-time take diagnostics.',
      },
      theory: {
        title: 'Chords & Scales Atlas — Sonus',
        description:
          'Interactive 12-root reference for guitar and piano triads, sevenths, extended jazz voicings, and movable scale fretboard patterns.',
      },
      tuner: {
        title: 'Chromatic Guitar Tuner — Sonus',
        description:
          'Real-time pitch detection chromatic guitar tuner with Karplus-Strong acoustic reference string plucks and cent deviation dial.',
      },
      progress: {
        title: 'Progress & Adaptive Coach — Sonus',
        description:
          'Longitudinal Bayesian Knowledge Tracing mastery, spaced repetition review queue, and targeted transition speed drills.',
      },
      community: {
        title: 'Peer Benchmarks & Leaderboards — Sonus',
        description:
          'Compare transition timing, voicing completeness, and challenge repertoire leaderboard scores against fellow musicians.',
      },
      audio: {
        title: 'Audio Test Bench — Sonus',
        description: 'Internal acoustic diagnostics and pitch detection calibration bench.',
      },
    }

    const activeMeta = metaMap[activeView]
    document.title = activeMeta.title

    const setMetaContent = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.head.querySelector(`meta[${attr}="${key}"]`)
      if (!el) {
        el = document.createElement('meta')
        el.setAttribute(attr, key)
        document.head.appendChild(el)
      }
      el.setAttribute('content', content)
    }

    setMetaContent('name', 'description', activeMeta.description)
    setMetaContent('property', 'og:title', activeMeta.title)
    setMetaContent('property', 'og:description', activeMeta.description)
    setMetaContent('property', 'og:url', canonicalHref)
    setMetaContent('name', 'twitter:title', activeMeta.title)
    setMetaContent('name', 'twitter:description', activeMeta.description)
    setMetaContent('name', 'robots', activeView === 'audio' ? 'noindex, nofollow' : 'index, follow')

    let canonical = document.head.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    canonical.setAttribute('href', canonicalHref)
  }, [activeView, selectedSong])

  const syncInstrumentForSongId = useCallback(
    (songId: string, preferred?: 'guitar' | 'piano') => {
      if (preferred) {
        setPracticeInstrument(preferred)
        setPrevSyncedSongId(songId)
        return
      }
      const found =
        availableExercises.find((s) => s.id === songId) ??
        BUILTIN_SONG_SUMMARIES.find((s) => s.id === songId)
      if (found?.instrument) {
        setPracticeInstrument(found.instrument.toLowerCase() === 'guitar' ? 'guitar' : 'piano')
        setPrevSyncedSongId(found.id)
      }
    },
    [availableExercises]
  )

  // Synchronize browser history navigation (Back / Forward buttons)
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === 'undefined') return
      const { view, songId } = parseRouteFromPath(window.location.pathname, availableExercises)
      setActiveView(view)
      if (songId) {
        setSelectedSongId(songId)
        syncInstrumentForSongId(songId)
        if (songId.startsWith('drill_chord_') && !availableExercises.some((e) => e.id === songId)) {
          const rawChord = songId
            .replace(/^drill_chord_/, '')
            .replace(/_sharp/g, '#')
            .replace(/_/g, ' ')
          const chordSymbol = rawChord.charAt(0).toUpperCase() + rawChord.slice(1)
          const drill = createChordDrillExercise(chordSymbol, studioPrefs.defaultInstrument || 'guitar')
          setAvailableExercises((prev) => [...prev, drill])
        }
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [availableExercises, studioPrefs, syncInstrumentForSongId])

  const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
  const hasValidClerkKey = Boolean(
    publishableKey &&
      publishableKey !== '<YOUR_CLERK_PUBLISHABLE_KEY>' &&
      import.meta.env.VITE_DEV_OFFLINE !== 'true'
  )

  const effectiveUserButtonSlot =
    userButtonSlot ||
    (isSignedIn && hasValidClerkKey ? (
      <UserButton />
    ) : (
      <button
        type="button"
        data-testid="global-signin-btn"
        onClick={() => {
          setAuthReturnUrl(window.location.pathname)
          setShowSignInModal(true)
        }}
        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors shadow-xs cursor-pointer"
      >
        Sign In
      </button>
    ))

  // Dynamically update BKT mastery, SM-2 schedule, and session history when a take completes
  const handleTakeCompleted = useCallback(
    (
      evaluation: TakeEvaluationResponse,
      songTitle: string,
      instrument: 'piano' | 'guitar',
      tempoBpm: number
    ) => {
      const rawAcc = evaluation.overall_accuracy
      const acc = rawAcc <= 1.0 ? rawAcc * 100 : rawAcc
      const absLag = Math.abs(evaluation.avg_timing_error_ms)
      const rawVox = evaluation.voicing_score
      const vox = rawVox <= 1.0 ? Math.round(rawVox * 100) : Math.round(rawVox)

      setSessionHistory((prev) => {
        const nextIdx = prev.length + 1
        const nextPoint: LongitudinalSessionPoint = {
          sessionIndex: nextIdx,
          dateLabel: 'Today',
          songId: selectedSongId,
          songTitle,
          instrument,
          accuracyPct: Number(acc.toFixed(1)),
          avgLatencyMs: Math.round(absLag),
          voicingPct: vox,
          tempoBpm,
          cusumEvent:
            acc >= 94
              ? {
                  type: 'breakthrough_locked',
                  label: 'Verified Clean Take',
                  detail: `Aligned at ${acc.toFixed(1)}% with ±${Math.round(absLag)}ms timing.`,
                }
              : undefined,
        }
        return [...prev, nextPoint]
      })

      setTransitions((prev) =>
        prev.map((t) => {
          if (t.songId !== selectedSongId) return t
          const isClean = acc >= 85 && absLag <= 45 && vox >= 80
          const bkt = updateBktMastery(t.pKnown, isClean)
          const q = metricsToSm2Quality(acc, absLag, vox)
          const sm2 = updateSm2State(t.sm2IntervalDays, t.sm2EaseFactor, t.sm2Repetitions, q)
          const updatedEwma = Math.round(0.35 * absLag + 0.65 * t.ewmaLatencyMs)
          return {
            ...t,
            pKnown: bkt.pKnown,
            isMastered: bkt.isMastered,
            observationsCount: t.observationsCount + 1,
            ewmaLatencyMs: updatedEwma,
            voicingCompletenessPct: Math.round(0.35 * vox + 0.65 * t.voicingCompletenessPct),
            sm2IntervalDays: sm2.intervalDays,
            sm2EaseFactor: sm2.easeFactor,
            sm2Repetitions: sm2.repetitions,
            daysSinceLastPractice: 0,
            dueStatus: q >= 4 ? 'scheduled' : 'due_today',
          }
        })
      )

      // Refresh live backend session history and stats
      void loadBackendData()
    },
    [selectedSongId, loadBackendData]
  )

  const navigateToView = useCallback((view: AppViewMode, targetSongId?: string) => {
    const songToUse = targetSongId || selectedSongId
    const targetPath = viewToPath(view, songToUse)

    if (typeof window !== 'undefined') {
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view, songId: songToUse }, '', targetPath)
      }
    }

    setActiveView(view)
    if (targetSongId) {
      setSelectedSongId(targetSongId)
      syncInstrumentForSongId(targetSongId)
    }
  }, [selectedSongId, syncInstrumentForSongId])

  const handleSelectSong = useCallback((songId: string) => {
    setSelectedSongId(songId)
    syncInstrumentForSongId(songId)
    if (typeof window !== 'undefined' && activeView === 'practice') {
      const nextPath = `/practice/${exerciseIdToSlug(songId)}`
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ view: 'practice', songId }, '', nextPath)
      }
    }
  }, [activeView, syncInstrumentForSongId])

  const handleLaunchRecommendedDrill = (rec: AdaptiveExerciseRecommendation) => {
    setSelectedSongId(rec.songId)
    setPendingLoopDrill({
      fromChord: rec.fromChord,
      toChord: rec.toChord,
      targetBpm: rec.recommendedBpm,
      description: rec.practiceInstructions,
    })
    navigateToView('practice', rec.songId)
  }

  const handleLaunchChordDrill = useCallback(
    (chordSymbol: string, preferredInstrument?: 'guitar' | 'piano') => {
      const targetInst = preferredInstrument || studioPrefs.defaultInstrument || 'guitar'
      const drill = createChordDrillExercise(chordSymbol, targetInst)
      setAvailableExercises((prev) => {
        const idx = prev.findIndex((e) => e.id === drill.id)
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = drill
          return next
        }
        return [...prev, drill]
      })
      setSelectedSongId(drill.id)
      syncInstrumentForSongId(drill.id, targetInst)
      setPendingLoopDrill(null)
      navigateToView('practice', drill.id)
    },
    [studioPrefs, navigateToView, syncInstrumentForSongId]
  )

  const latestSession = sessionHistory[sessionHistory.length - 1]

  return (
    <MotionConfig reducedMotion="user">
    <AuthShell>
      {activeView !== 'landing' && (
        <header
          data-testid="global-navigation-header"
          className="sticky top-0 z-40 w-full min-h-14 xl:h-14 py-2 xl:py-0 bg-white/95 dark:bg-[#111114]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-3 sm:px-5 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 xl:gap-3 font-sans shrink-0 overflow-visible"
        >
          {/* Zone 1: Brand, Repertoire Selector & Hideable Studio Setup */}
          <div className="order-1 flex items-center gap-2 sm:gap-2.5 min-w-0 shrink">
            <button
              type="button"
              onClick={() => navigateToView('landing')}
              className="flex items-center gap-1.5 text-zinc-900 dark:text-zinc-100 hover:text-amber-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="font-brand font-bold tracking-[0.2em] text-amber-600 dark:text-amber-500 text-sm">
                § SONUS
              </span>
            </button>

            {activeView === 'practice' && selectedSong && (
              <>
                <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 shrink-0" />
                <button
                  type="button"
                  data-testid="open-repertoire-drawer"
                  onClick={() => setIsRepertoireOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8F8F6] dark:bg-[#18181C] hover:border-amber-500 border border-zinc-300 dark:border-zinc-800 text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 transition-all cursor-pointer truncate max-w-[96px] sm:max-w-[140px] 2xl:max-w-[200px]"
                  title="Change piece / repertoire"
                >
                  <span className="text-amber-600 dark:text-amber-400 truncate">
                    {selectedSong.title}
                  </span>
                  <span className="text-[10px] text-zinc-400 shrink-0">▾</span>
                </button>

                {/* Hideable Studio Setup Menu */}
                <div className="relative shrink-0">
                  <button
                    type="button"
                    data-testid="studio-setup-toggle-btn"
                    onClick={() => setIsStudioSetupOpen((prev) => !prev)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8F8F6] dark:bg-[#18181C] hover:border-amber-500 border border-zinc-300 dark:border-zinc-800 text-xs font-mono font-medium text-zinc-800 dark:text-zinc-200 transition-all cursor-pointer"
                    title="Studio Setup (Mode, Instrument, Notation)"
                  >
                    <SlidersHorizontal className="size-3.5 text-amber-600 dark:text-amber-500 shrink-0" />
                    <span className="font-bold hidden md:inline">
                      {practiceMode === 'listen' ? '🎧 Listen' : '🎯 Practice'}
                    </span>
                    <span className="hidden md:inline text-zinc-400">·</span>
                    <span className="uppercase text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                      {practiceInstrument}
                    </span>
                    {practiceInstrument === 'piano' && (
                      <>
                        <span className="hidden lg:inline text-zinc-400">·</span>
                        <span className="hidden lg:inline text-[10px] text-amber-600 dark:text-amber-400 font-bold uppercase">
                          {practiceNotationMode}
                        </span>
                      </>
                    )}
                    <ChevronDown className={`size-3 text-zinc-400 transition-transform duration-150 ${isStudioSetupOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isStudioSetupOpen && (
                    <div
                      ref={studioSetupMenuRef}
                      className="absolute left-0 mt-2 w-72 p-3.5 rounded-xl bg-white dark:bg-[#141418] border border-zinc-200 dark:border-zinc-800 shadow-2xl z-50 flex flex-col gap-3 font-sans animate-in fade-in zoom-in-95 duration-100"
                    >
                      {/* Mode selection */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-bold">
                          Practice Mode
                        </label>
                        <div className="grid grid-cols-2 gap-1.5 p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs font-mono">
                          <button
                            type="button"
                            data-testid="mode-listen-btn"
                            onClick={() => { setPracticeMode('listen'); setIsStudioSetupOpen(false); }}
                            className={`py-1.5 rounded-md font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                              practiceMode === 'listen'
                                ? 'bg-amber-500 text-zinc-950 shadow-xs'
                                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                            }`}
                          >
                            <span>🎧 Listen</span>
                          </button>
                          <button
                            type="button"
                            data-testid="mode-practice-btn"
                            onClick={() => { setPracticeMode('practice'); setIsStudioSetupOpen(false); }}
                            className={`py-1.5 rounded-md font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                              practiceMode === 'practice'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                            }`}
                          >
                            <span>🎯 Practice</span>
                          </button>
                        </div>
                      </div>

                      {/* Instrument selection */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-bold">
                          Instrument
                        </label>
                        <div className="grid grid-cols-2 gap-1.5 p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs font-mono">
                          <button
                            type="button"
                            data-testid="toggle-inst-guitar"
                            onClick={() => { setPracticeInstrument('guitar'); setIsStudioSetupOpen(false); }}
                            className={`py-1.5 rounded-md font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                              practiceInstrument === 'guitar'
                                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                            }`}
                          >
                            <span>🎸 Guitar</span>
                          </button>
                          <button
                            type="button"
                            data-testid="toggle-inst-piano"
                            onClick={() => { setPracticeInstrument('piano'); setIsStudioSetupOpen(false); }}
                            className={`py-1.5 rounded-md font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                              practiceInstrument === 'piano'
                                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                            }`}
                          >
                            <span>🎹 Piano</span>
                          </button>
                        </div>
                      </div>

                      {/* Piano Notation (when piano is active) */}
                      {practiceInstrument === 'piano' && (
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-bold">
                            Piano Display
                          </label>
                          <div data-testid="piano-notation-toggle" className="grid grid-cols-2 gap-1.5 p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-xs font-mono">
                            <button
                              type="button"
                              onClick={() => { setPracticeNotationMode('staff'); setIsStudioSetupOpen(false); }}
                              className={`py-1.5 rounded-md font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                                practiceNotationMode === 'staff'
                                  ? 'bg-amber-500 text-zinc-950 shadow-xs'
                                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                              }`}
                            >
                              <span>🎼 Grand Staff</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => { setPracticeNotationMode('keys'); setIsStudioSetupOpen(false); }}
                              className={`py-1.5 rounded-md font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                                practiceNotationMode === 'keys'
                                  ? 'bg-amber-500 text-zinc-950 shadow-xs'
                                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                              }`}
                            >
                              <span>🎹 Falling Keys</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Key & Song metadata badge */}
                      {selectedSong && (
                        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-500">
                          <span>Key: <strong className="text-zinc-700 dark:text-zinc-300">{selectedSong.progression?.key || 'C'}</strong></span>
                          <span>Meter: <strong className="text-zinc-700 dark:text-zinc-300">{(selectedSong.progression as Record<string, unknown> | undefined)?.time_signature as string || '4/4'}</strong></span>
                          <span>Tempo: <strong className="text-amber-600 dark:text-amber-400">{selectedSong.tempo_bpm || 80} BPM</strong></span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Zone 2: Navigation Tabs with crisp instant active indicator */}
          <nav className="order-3 xl:order-2 w-full xl:w-auto xl:shrink-0 flex flex-wrap sm:flex-nowrap items-center justify-start sm:justify-center gap-1 text-[11px] sm:text-xs font-mono sm:overflow-x-auto xl:overflow-visible scrollbar-none pb-0.5 xl:pb-0">
            {(
              [
                { id: 'foundations', testId: 'nav-pill-foundations', label: 'Foundations', shortLabel: 'Learn', icon: Compass },
                { id: 'practice', testId: 'nav-pill-practice', label: 'Practice', shortLabel: 'Studio', icon: Music },
                { id: 'theory', testId: 'nav-pill-theory', label: 'Chords & Scales', shortLabel: 'Chords', icon: BookOpen },
                { id: 'tuner', testId: 'nav-pill-tuner', label: 'Guitar Tuner', shortLabel: 'Tuner', icon: Disc },
                { id: 'progress', testId: 'nav-pill-progress', label: 'Progress', shortLabel: 'Progress', icon: TrendingUp },
                { id: 'community', testId: 'nav-pill-community', label: 'Peers', shortLabel: 'Peers', icon: Users },
              ] as const
            )
              .map((tab) => {
                const Icon = tab.icon
                const isActive = activeView === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={tab.testId}
                    onMouseEnter={() => {
                      if (tab.id === 'practice') {
                        void import('@/components/practice/practice-studio-cockpit')
                      } else if (tab.id === 'foundations') {
                        void import('@/components/foundations/foundations-page')
                      }
                    }}
                    onClick={() => navigateToView(tab.id)}
                    className={`relative px-2 sm:px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 sm:gap-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer border ${
                      isActive
                        ? 'bg-amber-500/20 border-amber-500/60 text-zinc-950 dark:text-zinc-100'
                        : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <Icon className={`size-3.5 shrink-0 ${isActive ? 'text-amber-600 dark:text-amber-400' : ''}`} />
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden">{tab.shortLabel}</span>
                  </button>
                )
              })}
          </nav>

          {/* Zone 3: Studio Settings, Theme & User */}
          <div className="order-2 xl:order-3 ml-auto xl:ml-0 flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="open-settings-modal-btn"
              onClick={() => {
                setIsSettingsModalOpen(true)
                if (isSignedIn && !userProfile && !isLoadingProfile) {
                  void loadBackendData()
                }
              }}
              aria-label="Studio Settings"
              className="p-1.5 sm:p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
              title="Studio Settings"
            >
              <Sliders className="size-4" />
            </button>
            <ThemeToggle />
            {effectiveUserButtonSlot}
          </div>
        </header>
      )}

      <Suspense
        fallback={
          <MusicianLoadingScreen
            fullscreen={false}
            headline="Loading Studio Module"
            subtext="Preparing interactive acoustic stand..."
          />
        }
      >
      {activeView === 'landing' && (
        <LandingPage
            onEnterStudio={(songId) => {
              const chosen = songId || selectedSongId
              if (songId) {
                setSelectedSongId(songId)
                syncInstrumentForSongId(songId)
                setPendingLoopDrill(null)
                navigateToView('practice', chosen)
              } else {
                setIsSessionSelectorOpen(true)
                navigateToView('practice')
              }
            }}
            onOpenFoundations={() => navigateToView('foundations')}
            onOpenTheory={() => navigateToView('theory')}
            onOpenTuner={() => navigateToView('tuner')}
            onOpenProgress={() => navigateToView('progress')}
            onOpenCommunity={() => navigateToView('community')}
            onSignIn={() => {
              setAuthReturnUrl('/practice')
              setShowSignInModal(true)
            }}
            isSignedIn={isSignedIn}
            userButtonSlot={effectiveUserButtonSlot}
          />
      )}

      {activeView === 'foundations' && (
        <FoundationsPage
          onBackToLanding={() => navigateToView('landing')}
          onOpenTuner={() => navigateToView('tuner')}
          onOpenTheory={() => navigateToView('theory')}
          onOpenPracticeSong={(songId, instrument) => {
            setSelectedSongId(songId)
            syncInstrumentForSongId(songId, instrument)
            setPendingLoopDrill(null)
            navigateToView('practice', songId)
          }}
          onOpenPracticeChord={(chordSymbol, instrument) => handleLaunchChordDrill(chordSymbol, instrument)}
        />
      )}

      {activeView === 'practice' && (
        <PracticeStudioCockpit
          embedded={true}
          isSignedIn={isSignedIn}
          onRequestSignIn={() => {
            setAuthReturnUrl(window.location.pathname)
            setShowSignInModal(true)
          }}
          instrument={practiceInstrument}
          onInstrumentChange={setPracticeInstrument}
          studioMode={practiceMode}
          onStudioModeChange={setPracticeMode}
          isRepertoireOpen={isRepertoireOpen}
          onRepertoireOpenChange={setIsRepertoireOpen}
          pianoNotationMode={practiceNotationMode}
          onPianoNotationModeChange={setPracticeNotationMode}
          initialSongId={selectedSongId}
          initialLoopDrill={pendingLoopDrill}
          availableExercises={availableExercises}
          initialHabits={userHabits}
          onSelectSong={handleSelectSong}
          onBackToDesk={() => navigateToView('landing')}
          onOpenProgress={() => navigateToView('progress')}
          onOpenCommunity={() => navigateToView('community')}
          onTakeCompleted={handleTakeCompleted}
          userButtonSlot={effectiveUserButtonSlot}
          studioPrefs={studioPrefs}
        />
      )}

      {activeView === 'theory' && (
        <ChordsScalesPage
          onBackToLanding={() => navigateToView('landing')}
          onOpenPracticeWithChord={handleLaunchChordDrill}
        />
      )}

      {activeView === 'tuner' && (
        <GuitarTunerPage
          onBackToLanding={() => navigateToView('landing')}
          onOpenStudio={() => navigateToView('practice')}
          concertPitchHz={studioPrefs.concertPitchHz}
        />
      )}

      {activeView === 'progress' && (
        <ProgressDashboardPage
          transitions={transitions}
          sessionHistory={sessionHistory}
          isSignedIn={isSignedIn}
          isLoading={isHydratingBackend}
          onRequestSignIn={() => {
            setAuthReturnUrl('/progress')
            setShowSignInModal(true)
          }}
          onBackToLanding={() => navigateToView('landing')}
          onOpenStudioWithRecommendation={handleLaunchRecommendedDrill}
          onOpenCommunity={() => navigateToView('community')}
          userButtonSlot={effectiveUserButtonSlot}
        />
      )}

      {activeView === 'community' && (
        <PeerComparisonPage
          userAccuracyPct={userStats ? (userStats.overall_accuracy_pct <= 1.0 ? userStats.overall_accuracy_pct * 100 : userStats.overall_accuracy_pct) : latestSession?.accuracyPct}
          userMeanLatencyMs={userStats ? Math.round(Math.abs(userStats.avg_timing_error_ms)) : latestSession?.avgLatencyMs}
          userVoicingPct={userStats ? (userStats.avg_voicing_score <= 1.0 ? Math.round(userStats.avg_voicing_score * 100) : Math.round(userStats.avg_voicing_score)) : latestSession?.voicingPct}
          hasRecordedTakes={Boolean((userStats && userStats.total_sessions_completed > 0) || sessionHistory.length > 0)}
          isSignedIn={isSignedIn}
          onRequestSignIn={() => {
            setAuthReturnUrl('/community')
            setShowSignInModal(true)
          }}
          onBackToLanding={() => navigateToView('landing')}
          onOpenProgress={() => navigateToView('progress')}
          onPracticePiece={(songId, _targetBpm) => {
            setSelectedSongId(songId)
            syncInstrumentForSongId(songId)
            setPendingLoopDrill(null)
            navigateToView('practice', songId)
          }}
          userButtonSlot={effectiveUserButtonSlot}
        />
      )}
      </Suspense>

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        isSignedIn={isSignedIn}
        onRequestSignIn={() => {
          setAuthReturnUrl(window.location.pathname)
          setShowSignInModal(true)
        }}
        currentName={userProfile?.name || clerkProfile?.name || ''}
        currentUsername={userProfile?.username || clerkProfile?.username || ''}
        currentEmail={userProfile?.email || clerkProfile?.email || ''}
        isLoadingProfile={Boolean(
          isSignedIn &&
          (isLoadingProfile || isClerkProfileLoading) &&
          !userProfile &&
          !clerkProfile
        )}
        profileLoadError={!userProfile ? profileLoadError : null}
        onRetryLoadProfile={() => {
          void loadBackendData()
        }}
        onSaveProfile={async (name, username) => {
          let saved: UserProfileDto
          try {
            saved = await updateMe({ name, username })
          } catch (err) {
            if (err instanceof ApiError && err.status === 404) {
              saved = await createMe({ name, username })
            } else {
              throw err
            }
          }
          setUserProfile({
            name: saved.name,
            username: saved.username,
            email: saved.email,
          })
          setProfileLoadError(null)
        }}
        onSavePreferences={(prefs) => {
          setStudioPrefs(prefs)
          setPracticeNotationMode(prefs.defaultNotation)
        }}
      />

      <StudioSessionSelector
        isOpen={isSessionSelectorOpen}
        onClose={() => setIsSessionSelectorOpen(false)}
        availableExercises={availableExercises}
        currentSongId={selectedSongId}
        onLaunchSession={(song, instrument) => {
          setSelectedSongId(song.id)
          syncInstrumentForSongId(song.id, instrument)
          setIsSessionSelectorOpen(false)
          navigateToView('practice', song.id)
        }}
      />

      {activeView === 'audio' && (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8 font-sans bg-[#F8F8F6] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
          <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold tracking-[0.15em] uppercase text-amber-500">
                  SONUS
                </span>
                <span className="text-zinc-500">•</span>
                <span className="text-xs text-zinc-500 font-mono">Acoustic &amp; DSP Bench</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-3xl">
                Acoustic &amp; FFT Bench
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateToView('landing')}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-mono font-semibold tracking-wide text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 transition-all cursor-pointer"
              >
                ← Back to Home
              </button>
              <button
                type="button"
                onClick={() => navigateToView('practice')}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-mono font-semibold tracking-wide bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-all cursor-pointer"
              >
                Open Practice Room →
              </button>
            </div>
          </header>

          <section aria-label="Testing Studio" className="w-full">
            <Suspense
              fallback={
                <MusicianLoadingScreen
                  fullscreen={false}
                  headline="Loading Acoustic Bench"
                  subtext="Initializing audio analyzers..."
                />
              }
            >
              <AudioTestBench />
            </Suspense>
          </section>
        </main>
      )}

      <SignInModal
        isOpen={effectiveShowSignInModal}
        returnUrl={authReturnUrl}
        isSignedIn={isSignedIn}
        onClose={() => setShowSignInModal(false)}
        onSuccess={() => {
          setDemoSignedIn(true)
          setShowSignInModal(false)
          if (authReturnUrl) {
            const { view, songId } = parseRouteFromPath(authReturnUrl, availableExercises)
            setActiveView(view)
            if (songId) {
              setSelectedSongId(songId)
              syncInstrumentForSongId(songId)
            }
          }
          void loadBackendData()
        }}
      />
    </AuthShell>
    </MotionConfig>
  )
}
