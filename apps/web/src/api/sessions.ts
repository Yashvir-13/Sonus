import { apiBaseUrl } from '@/lib/api/config'
import { BUILTIN_SONG_SUMMARIES } from '@/lib/music/song-catalog-index'

export type ExerciseDto = {
  id: string
  title: string
  artist?: string
  composer?: string
  description?: string | null
  instrument: string
  tempo_bpm: number
  progression_json?: string
  difficulty?: number | string
  progression?: {
    key?: string
    time_signature?: string
    default_tempo_bpm?: number
    strumming_pattern?: string
    educational_focus?: string
    artist?: string
    composer?: string
    tempo_range?: {
      min_bpm: number
      default_bpm: number
      max_bpm: number
      gradual_step_bpm: number
    }
    chords?: Array<{
      name: string
      beat: number
      duration_beats?: number
      expected_pitches?: number[]
      guitar_tabs?: {
        frets?: Array<number | 'x' | null>
        strings?: string
        fingering?: string
        fingers?: Array<number | string | null>
        barreFret?: number
        baseFret?: number
      }
      piano_keys?: {
        keys?: string[]
        octave?: number
      }
      piano_voicings?: {
        lh_note?: string
        rh_notes?: string[]
        lh_pitches?: number[]
        rh_pitches?: number[]
        inversion?: string
      }
      melody_notes?: Array<{
        pitch: string
        beatOffset: number
        duration: number
        clef?: 'treble' | 'bass'
      }>
      plucked_notes?: Array<{
        beatOffset: number
        string: number
        fret: number | 'x'
        pitch: number
        duration: number
        technique?: string
      }>
      strum_events?: Array<{
        beatOffset: number
        direction: 'down' | 'up' | 'rest' | 'mute'
        accent?: boolean
        label?: string
      }>
      notes?: Array<{
        pitch: number | string
        beatOffset: number
        duration: number
        voice?: 'melody' | 'harmony' | 'bass'
        guitarOverride?: { string?: number; fret?: number }
      }>
      common_mistakes?: string[]
      section?: string
      variation?: string
    }>
  }
}

export type PracticeSessionDto = {
  id: string
  user_id: string
  exercise_id: string
  tempo_bpm: number
  state: string
  overall_accuracy?: number | null
  avg_timing_error_ms?: number | null
  voicing_score?: number | null
  intervention_id?: string | null
  created_at?: string
  updated_at?: string
}

export type ChordMetricDto = {
  chord_index: number
  expected_chord: string
  detected_chord: string | null
  onset_error_ms: number
  voicing_completeness: number
  missed_notes: string[]
  extra_notes: string[]
  is_matched: boolean
  status?: 'matched' | 'wrong_chord' | 'missed'
}

export type CoachingReportDto = {
  session_id: string
  headline: string
  score: number
  letter_grade: string
  status: string
  summary: string
  primary_bottleneck: string
  ergonomic_advice: string
  key_strengths: string[]
  growth_areas: string[]
  habit_alerts: string[]
  recommended_tempo_adjustment_bpm: number
  recommended_tempo_adjustment?: number
  tailored_drills: Array<{
    drill_type: string
    target_tempo: number
    target_repetitions: number
    description: string
    instructions?: string
  }>
}

export type DrillOutcomeDto = {
  drill_type: string
  outcome: 'improved' | 'steady' | 'worsened' | 'inconclusive'
  measured_improvement?: number
  measured_improvement_pct?: number
  completed: boolean
  baseline_value?: number
  follow_up_value?: number
  message?: string
}

export type TakeEvaluationResponse = {
  session_id: string
  state: string
  analysis_status: string
  overall_accuracy: number
  avg_timing_error_ms: number
  estimated_setup_offset_ms?: number
  avg_transition_lag_ms?: number
  setup_latency_note?: string
  voicing_score: number
  chord_metrics: ChordMetricDto[]
  coaching_report: CoachingReportDto
  drill_outcome?: DrillOutcomeDto
}

export type SessionAnalysisDto = {
  session: PracticeSessionDto
  chord_metrics: ChordMetricDto[]
  overall_accuracy: number
  avg_timing_error_ms: number
  voicing_score: number
}

export type AdaptiveInterventionDto = {
  id: string
  pattern_id: string
  user_id: string
  drill_type: string
  target_tempo: number
  target_repetitions: number
  completed: boolean
  measured_improvement: number | null
  progression?: Array<{ name: string; beats: number; root?: string }>
  tempo_stages?: {
    isolation_bpm: number
    step_bpm: number
    target_bpm: number
    goal_bpm: number
  }
  spaced_repetition?: {
    priority: number
    review_interval_days: number
    mastery_level: string
  }
  description?: string
}

export type HabitPatternDto = {
  id: string
  user_id: string
  pattern_type: string
  trigger_context: string
  evidence_count: number
  status: string
  severity?: number
  confidence?: number
}

export type UserStatsDto = {
  user_id: string
  total_sessions_completed: number
  overall_accuracy_pct: number
  avg_timing_error_ms: number
  avg_voicing_score: number
  active_habits_count: number
  interventions_completed: number
  streak_days: number
}

export type UserProfileDto = {
  id: string
  name: string
  username: string
  email: string
  onboarding_done: boolean
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export type ClerkUserMetadata = {
  name: string | null
  username: string | null
  email: string | null
}

let authTokenProvider: (() => Promise<string | null>) | null = null
let clerkAuthActive = false
let clerkUserMetadata: ClerkUserMetadata | null = null

export function setAuthTokenProvider(provider: (() => Promise<string | null>) | null): void {
  authTokenProvider = provider
}

export function setClerkAuthActive(active: boolean): void {
  clerkAuthActive = active
}

export function isClerkAuthActive(): boolean {
  return clerkAuthActive
}

export function setClerkUserMetadata(metadata: ClerkUserMetadata | null): void {
  clerkUserMetadata = metadata
}

export function getClerkUserMetadata(): ClerkUserMetadata | null {
  return clerkUserMetadata
}

async function resolveAuthHeader(token?: string): Promise<Record<string, string>> {
  if (token) {
    return { Authorization: `Bearer ${token}` }
  }
  if (authTokenProvider) {
    const clerkJwt = await authTokenProvider()
    if (clerkJwt) {
      return { Authorization: `Bearer ${clerkJwt}` }
    }
  }
  if (clerkAuthActive) {
    return {}
  }
  return {}
}

async function buildApiError(res: Response, fallbackPrefix: string): Promise<ApiError> {
  let detail: string | null = null
  try {
    const body = (await res.json()) as { detail?: unknown; title?: unknown }
    if (typeof body?.detail === 'string' && body.detail.trim()) {
      detail = body.detail.trim()
    } else if (typeof body?.title === 'string' && body.title.trim()) {
      detail = body.title.trim()
    }
  } catch {
    // Response may not be JSON
  }
  const message = detail ? `${detail} (HTTP ${res.status})` : `${fallbackPrefix}: ${res.status}`
  return new ApiError(message, res.status)
}

export async function fetchMe(token?: string): Promise<UserProfileDto> {
  const res = await fetch(`${apiBaseUrl()}/api/me`, {
    headers: { ...(await resolveAuthHeader(token)) },
  })
  if (!res.ok) {
    throw await buildApiError(res, 'GET /api/me failed')
  }
  return res.json() as Promise<UserProfileDto>
}

export async function createMe(
  payload: { name: string; username: string },
  token?: string
): Promise<UserProfileDto> {
  const res = await fetch(`${apiBaseUrl()}/api/me`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(await resolveAuthHeader(token)),
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await buildApiError(res, 'POST /api/me failed')
  }
  return res.json() as Promise<UserProfileDto>
}

export async function updateMe(
  payload: { name?: string; username?: string },
  token?: string
): Promise<UserProfileDto> {
  const res = await fetch(`${apiBaseUrl()}/api/me`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(await resolveAuthHeader(token)),
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw await buildApiError(res, 'PATCH /api/me failed')
  }
  return res.json() as Promise<UserProfileDto>
}

/**
 * Fetch list of all available practice exercises.
 */
export async function fetchExercises(
  token?: string,
  params?: { instrument?: string; difficulty?: string | number; includeProgression?: boolean; limit?: number }
): Promise<ExerciseDto[]> {
  const query = new URLSearchParams()
  if (params?.instrument) query.set('instrument', params.instrument)
  if (params?.difficulty !== undefined) query.set('difficulty', String(params.difficulty))
  if (params?.limit !== undefined) query.set('limit', String(params.limit))
  if (params?.includeProgression !== undefined) {
    query.set('include_progression', String(params.includeProgression))
  }

  const queryString = query.toString() ? `?${query.toString()}` : ''
  const res = await fetch(`${apiBaseUrl()}/api/exercises${queryString}`, {
    headers: { ...(await resolveAuthHeader(token)) },
  })
  if (!res.ok) {
    throw new ApiError(`GET /api/exercises failed: ${res.status}`, res.status)
  }
  const rawList = (await res.json()) as ExerciseDto[]
  return rawList.map((ex) => {
    let parsedProgression = ex.progression
    if (!parsedProgression && ex.progression_json) {
      try {
        parsedProgression = JSON.parse(ex.progression_json)
      } catch {
        // fallback
      }
    }
    const builtinMatch = BUILTIN_SONG_SUMMARIES.find(
      (b) => b.id === ex.id || b.title.toLowerCase() === ex.title.toLowerCase()
    )
    const hasFullChords = Boolean(parsedProgression?.chords && parsedProgression.chords.length > 0)
    return {
      ...(builtinMatch || {}),
      ...ex,
      progression: hasFullChords ? parsedProgression : builtinMatch?.progression,
    }
  })
}

/**
 * Fetch detail for an individual exercise.
 */
export async function fetchExerciseDetail(exerciseId: string, token?: string): Promise<ExerciseDto> {
  const res = await fetch(`${apiBaseUrl()}/api/exercises/${exerciseId}`, {
    headers: { ...(await resolveAuthHeader(token)) },
  })
  if (!res.ok) {
    throw new ApiError(`GET /api/exercises/${exerciseId} failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<ExerciseDto>
}

/**
 * Create a new practice session for a given exercise.
 */
export async function createPracticeSession(
  exerciseId: string,
  token?: string,
  options?: { tempoBpm?: number; interventionId?: string }
): Promise<PracticeSessionDto> {
  const body: Record<string, unknown> = { exercise_id: exerciseId }
  if (options?.tempoBpm) body.tempo_bpm = options.tempoBpm
  if (options?.interventionId) body.intervention_id = options.interventionId

  const res = await fetch(`${apiBaseUrl()}/api/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(await resolveAuthHeader(token)),
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    throw new ApiError(`POST /api/sessions failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<PracticeSessionDto>
}

/**
 * Upload a recorded WAV take for polyphonic chord analysis.
 */
export async function uploadSessionTake(
  sessionId: string,
  audioBlob: Blob,
  token?: string,
  leadInSeconds?: number,
  tempoBpm?: number
): Promise<TakeEvaluationResponse> {
  const formData = new FormData()
  formData.append('audio_file', audioBlob, 'take.wav')
  formData.append('file', audioBlob, 'take.wav')
  if (leadInSeconds !== undefined && Number.isFinite(leadInSeconds)) {
    formData.append('lead_in_seconds', leadInSeconds.toString())
  }
  if (tempoBpm !== undefined && Number.isFinite(tempoBpm)) {
    formData.append('tempo_bpm', tempoBpm.toString())
  }

  const res = await fetch(`${apiBaseUrl()}/api/sessions/${sessionId}/take`, {
    method: 'POST',
    headers: {
      ...(await resolveAuthHeader(token)),
    },
    body: formData,
  })
  if (!res.ok) {
    throw new ApiError(`POST /api/sessions/${sessionId}/take failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<TakeEvaluationResponse>
}

/**
 * Submit simulated or pre-detected chord events as JSON.
 */
export async function submitChordsTake(
  sessionId: string,
  playedChords: Array<Record<string, unknown>>,
  token?: string,
  tempoBpm?: number
): Promise<TakeEvaluationResponse> {
  const body: Record<string, unknown> = { played_chords: playedChords }
  if (tempoBpm !== undefined) {
    body.tempo_bpm = tempoBpm
  }
  const res = await fetch(`${apiBaseUrl()}/api/sessions/${sessionId}/take`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(await resolveAuthHeader(token)),
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    throw new ApiError(`POST /api/sessions/${sessionId}/take failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<TakeEvaluationResponse>
}

/**
 * Fetch detailed chord alignment, timing, and voicing analysis for a session.
 */
export async function fetchSessionAnalysis(
  sessionId: string,
  token?: string,
  takeNumber?: number
): Promise<SessionAnalysisDto> {
  const query = takeNumber !== undefined ? `?take_number=${takeNumber}` : ''
  const res = await fetch(`${apiBaseUrl()}/api/sessions/${sessionId}/analysis${query}`, {
    headers: { ...(await resolveAuthHeader(token)) },
  })
  if (!res.ok) {
    throw new ApiError(`GET /api/sessions/${sessionId}/analysis failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<SessionAnalysisDto>
}

/**
 * Fetch grounded AI coaching feedback for a session.
 */
export async function fetchSessionCoaching(
  sessionId: string,
  token?: string
): Promise<CoachingReportDto> {
  const res = await fetch(`${apiBaseUrl()}/api/sessions/${sessionId}/coaching`, {
    headers: { ...(await resolveAuthHeader(token)) },
  })
  if (!res.ok) {
    throw new ApiError(`GET /api/sessions/${sessionId}/coaching failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<CoachingReportDto>
}

/**
 * Request dynamic adaptive remedial drill generation for a session.
 */
export async function createSessionDrill(
  sessionId: string,
  token?: string
): Promise<AdaptiveInterventionDto> {
  const res = await fetch(`${apiBaseUrl()}/api/sessions/${sessionId}/drill`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(await resolveAuthHeader(token)),
    },
    body: JSON.stringify({}),
  })
  if (!res.ok) {
    throw new ApiError(`POST /api/sessions/${sessionId}/drill failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<AdaptiveInterventionDto>
}

/**
 * Fetch detected habit patterns for authenticated user.
 */
export async function fetchUserHabits(token?: string): Promise<HabitPatternDto[]> {
  const res = await fetch(`${apiBaseUrl()}/api/me/habits`, {
    headers: { ...(await resolveAuthHeader(token)) },
  })
  if (!res.ok) {
    throw new ApiError(`GET /api/me/habits failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<HabitPatternDto[]>
}

/**
 * Fetch longitudinal practice statistics for authenticated user.
 */
export async function fetchUserStats(token?: string): Promise<UserStatsDto> {
  const res = await fetch(`${apiBaseUrl()}/api/me/stats`, {
    headers: { ...(await resolveAuthHeader(token)) },
  })
  if (!res.ok) {
    throw new ApiError(`GET /api/me/stats failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<UserStatsDto>
}

/**
 * Fetch remedial drills and interventions generated for authenticated user.
 */
export async function fetchUserInterventions(token?: string): Promise<AdaptiveInterventionDto[]> {
  const res = await fetch(`${apiBaseUrl()}/api/me/interventions`, {
    headers: { ...(await resolveAuthHeader(token)) },
  })
  if (!res.ok) {
    throw new ApiError(`GET /api/me/interventions failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<AdaptiveInterventionDto[]>
}


export type UserSessionDto = {
  id: string
  exercise_id: string
  exercise_title: string
  instrument: string
  tempo_bpm: number
  state: string
  overall_accuracy: number | null
  avg_timing_error_ms: number | null
  voicing_score: number | null
  created_at: string | null
}

/**
 * Fetch authenticated user's practice session history from PostgreSQL.
 */
export async function fetchUserSessions(
  token?: string,
  limit = 50,
  offset = 0
): Promise<UserSessionDto[]> {
  const res = await fetch(`${apiBaseUrl()}/api/me/sessions?limit=${limit}&offset=${offset}`, {
    headers: { ...(await resolveAuthHeader(token)) },
  })
  if (!res.ok) {
    throw new ApiError(`GET /api/me/sessions failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<UserSessionDto[]>
}


export type TransitionMasteryDto = {
  id: string
  user_id: string
  chord_from: string
  chord_to: string
  instrument: string
  p_known: number
  is_mastered: boolean
  opportunities: number
  ewma_latency_ms: number
  voicing_completeness: number
  sm2_interval_days: number
  sm2_ease_factor: number
  sm2_repetitions: number
  last_practiced_at: string
  bandit_alpha_isolated: number
  bandit_beta_isolated: number
  bandit_alpha_subdivision: number
  bandit_beta_subdivision: number
  bandit_alpha_voicing: number
  bandit_beta_voicing: number
  bandit_alpha_ramp: number
  bandit_beta_ramp: number
}

export type MasteryRecommendationDto = {
  id: string
  rank: number
  transition_label: string
  chord_from: string
  chord_to: string
  instrument: string
  priority_score: number
  p_known: number
  learning_gap_pct: number
  ewma_latency_ms: number
  voicing_completeness_pct: number
  selected_drill_strategy: string
  recommended_bpm: number
  mathematical_breakdown: string
}

export type UserMasteryResponseDto = {
  records: TransitionMasteryDto[]
  recommendations: MasteryRecommendationDto[]
}

/**
 * Fetch authenticated user's transition mastery states and ranked recommendations.
 */
export async function fetchUserMastery(token?: string): Promise<UserMasteryResponseDto> {
  const res = await fetch(`${apiBaseUrl()}/api/me/mastery`, {
    headers: { ...(await resolveAuthHeader(token)) },
  })
  if (!res.ok) {
    throw new ApiError(`GET /api/me/mastery failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<UserMasteryResponseDto>
}

export type DistributionMetricDto = {
  median: number | null
  top_10_pct: number | null
  p25: number | null
  p75: number | null
  user_percentile: number | null
}

export type CommunityLeaderboardEntryDto = {
  rank: number
  performer_name: string
  handle: string
  is_current_user: boolean
  instrument: 'piano' | 'guitar'
  exercise_id: string
  exercise_title: string
  tempo_tier: '70%' | '100%' | '105%'
  tempo_bpm: number
  accuracy_pct: number
  abs_timing_error_ms: number
  voicing_pct: number
  bkt_mastered_count: number
  verified_takes_count: number
  challenge_score: number
}

export type CommunityBenchmarksDto = {
  is_baseline_fallback: boolean
  baseline_label: string | null
  cohort_size: number
  total_completed_sessions: number
  min_cohort_sessions: number
  distributions: {
    timing_ms: DistributionMetricDto
    voicing_pct: DistributionMetricDto
    accuracy_pct: DistributionMetricDto
  }
  leaderboard: CommunityLeaderboardEntryDto[]
}

/**
 * Fetch anonymized peer percentile distributions and piece leaderboard.
 */
export async function fetchCommunityBenchmarks(
  params: {
    instrument?: 'all' | 'piano' | 'guitar'
    pieceId?: string
    limit?: number
    token?: string
  } = {}
): Promise<CommunityBenchmarksDto> {
  const query = new URLSearchParams()
  if (params.instrument && params.instrument !== 'all') {
    query.set('instrument', params.instrument)
  }
  if (params.pieceId && params.pieceId !== 'all') {
    query.set('piece_id', params.pieceId)
  }
  if (params.limit !== undefined) {
    query.set('limit', String(params.limit))
  }
  const suffix = query.toString() ? `?${query.toString()}` : ''
  const res = await fetch(`${apiBaseUrl()}/api/community/benchmarks${suffix}`, {
    headers: { ...(await resolveAuthHeader(params.token)) },
  })
  if (!res.ok) {
    throw new ApiError(`GET /api/community/benchmarks failed: ${res.status}`, res.status)
  }
  return res.json() as Promise<CommunityBenchmarksDto>
}
