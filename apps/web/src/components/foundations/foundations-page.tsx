import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { PracticeAudioEngine } from '@/lib/audio/practice-audio-engine'
import {
  FOUNDATIONS_LESSONS,
  FOUNDATIONS_PHASES,
  getFilteredLessons,
  type FoundationsHandoff,
  type FoundationsLesson,
  type InstrumentFocus,
} from '@/lib/foundations/curriculum'
import {
  loadFoundationsProgress,
  saveFoundationsProgress,
} from '@/lib/foundations/progress-storage'
import { GuitarAnatomyLab, PianoGeographyLab } from './labs/instrument-basics-lab'
import { ChromaticStepsLab, NoteDurationsLab, RhythmMeterLab } from './labs/pitch-and-rhythm-lab'
import { ChordBoxAndTabLab, GrandStaffReadingLab } from './labs/notation-reading-lab'
import {
  GuitarTransitionsLab,
  IntervalsLab,
  MajorScaleLab,
  MinorRelativeLab,
  PianoTransitionsLab,
  TriadsLab,
} from './labs/harmony-and-transitions-lab'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Compass,
  Ear,
} from 'lucide-react'

export interface FoundationsPageProps {
  onBackToLanding?: () => void
  onOpenTuner?: () => void
  onOpenTheory?: () => void
  onOpenPracticeSong?: (songId: string, instrument?: 'guitar' | 'piano') => void
  onOpenPracticeChord?: (chordSymbol: string, instrument?: 'guitar' | 'piano') => void
  className?: string
}

function renderLabForLesson(
  lesson: FoundationsLesson,
  getAudio: () => PracticeAudioEngine,
  instrumentFocus: InstrumentFocus
): React.JSX.Element {
  switch (lesson.labKind) {
    case 'guitar_anatomy':
      return <GuitarAnatomyLab getAudio={getAudio} />
    case 'piano_geography':
      return <PianoGeographyLab getAudio={getAudio} />
    case 'chromatic_steps':
      return <ChromaticStepsLab getAudio={getAudio} />
    case 'rhythm_meter':
      return <RhythmMeterLab getAudio={getAudio} />
    case 'note_durations':
      return <NoteDurationsLab getAudio={getAudio} />
    case 'grand_staff':
      return <GrandStaffReadingLab getAudio={getAudio} />
    case 'chord_tab_reading':
      return <ChordBoxAndTabLab getAudio={getAudio} />
    case 'major_scale':
      return <MajorScaleLab getAudio={getAudio} />
    case 'minor_relative':
      return <MinorRelativeLab getAudio={getAudio} />
    case 'intervals':
      return <IntervalsLab getAudio={getAudio} />
    case 'triads':
      return <TriadsLab getAudio={getAudio} instrumentFocus={instrumentFocus} />
    case 'first_transitions_guitar':
      return <GuitarTransitionsLab getAudio={getAudio} />
    case 'first_transitions_piano':
      return <PianoTransitionsLab getAudio={getAudio} />
  }
}

export function FoundationsPage({
  onBackToLanding,
  onOpenTuner,
  onOpenTheory,
  onOpenPracticeSong,
  onOpenPracticeChord,
  className = '',
}: FoundationsPageProps): React.JSX.Element {
  const initialProgress = useMemo(() => loadFoundationsProgress(), [])

  const [instrumentFocus, setInstrumentFocus] = useState<InstrumentFocus>(
    initialProgress.instrumentFocus
  )
  const [studiedIds, setStudiedIds] = useState<string[]>(initialProgress.studiedLessonIds)
  const [selectedLessonId, setSelectedLessonId] = useState<string>(initialProgress.lastLessonId)
  const [isMobileIndexOpen, setIsMobileIndexOpen] = useState<boolean>(false)

  const [audioEngine] = useState<PracticeAudioEngine>(() => new PracticeAudioEngine())

  const getAudio = useCallback((): PracticeAudioEngine => audioEngine, [audioEngine])

  useEffect(() => {
    return () => {
      audioEngine.dispose()
    }
  }, [audioEngine])

  const filteredLessons = useMemo(
    () => getFilteredLessons(instrumentFocus),
    [instrumentFocus]
  )

  const activeIndex = useMemo(() => {
    const idx = filteredLessons.findIndex((l) => l.id === selectedLessonId)
    return idx >= 0 ? idx : 0
  }, [filteredLessons, selectedLessonId])

  const activeLesson = filteredLessons[activeIndex] ?? filteredLessons[0] ?? FOUNDATIONS_LESSONS[0]!
  const activePhase =
    FOUNDATIONS_PHASES.find((p) => p.id === activeLesson.phaseId) ?? FOUNDATIONS_PHASES[0]!

  // Persist changes cleanly
  useEffect(() => {
    saveFoundationsProgress({
      studiedLessonIds: studiedIds,
      instrumentFocus,
      lastLessonId: activeLesson.id,
    })
  }, [studiedIds, instrumentFocus, activeLesson.id])

  // Stop lingering audio when switching plates
  useEffect(() => {
    audioEngine.stopAllSounds()
  }, [activeLesson.id, audioEngine])

  const isStudied = studiedIds.includes(activeLesson.id)
  const studiedInViewCount = filteredLessons.filter((l) => studiedIds.includes(l.id)).length

  const selectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId)
    setIsMobileIndexOpen(false)
  }

  const stepPlate = (delta: -1 | 1) => {
    const nextIdx = activeIndex + delta
    if (nextIdx >= 0 && nextIdx < filteredLessons.length) {
      selectLesson(filteredLessons[nextIdx]!.id)
    }
  }

  const toggleCurrentStudied = () => {
    setStudiedIds((prev) =>
      prev.includes(activeLesson.id)
        ? prev.filter((id) => id !== activeLesson.id)
        : [...prev, activeLesson.id]
    )
  }

  const handleFocusChange = (nextFocus: InstrumentFocus) => {
    setInstrumentFocus(nextFocus)
    const nextList = getFilteredLessons(nextFocus)
    if (!nextList.some((l) => l.id === activeLesson.id) && nextList[0]) {
      setSelectedLessonId(nextList[0].id)
    }
  }

  const triggerHandoff = (handoff: FoundationsHandoff) => {
    if (handoff.target === 'tuner') {
      onOpenTuner?.()
      return
    }
    if (handoff.target === 'theory') {
      onOpenTheory?.()
      return
    }
    if (handoff.target === 'practice') {
      if (handoff.songId) {
        onOpenPracticeSong?.(handoff.songId, handoff.instrument)
      } else if (handoff.chordSymbol) {
        onOpenPracticeChord?.(handoff.chordSymbol, handoff.instrument)
      }
    }
  }

  const padTwo = (n: number) => String(n).padStart(2, '0')

  return (
    <main
      data-testid="foundations-page"
      className={`min-h-screen w-full bg-[#F8F8F6] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 font-sans transition-colors ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Masthead */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="uppercase tracking-[0.2em] font-bold text-amber-600 dark:text-amber-500">
                FOUNDATIONS &amp; MENTORSHIP
              </span>
              <span className="text-zinc-400" aria-hidden="true">•</span>
              <span className="text-zinc-600 dark:text-zinc-400">
                From Zero to First Piece
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5">
              <Compass className="size-6 text-amber-500 shrink-0" aria-hidden="true" />
              <span>Foundations</span>
            </h1>

            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
              A quiet, accurate field guide for beginners. Study one plate at a time—touch strings,
              keys, beats, and notation directly before stepping into the Practice Studio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Instrument Focus Segmented Control */}
            <div
              role="group"
              aria-label="Instrument focus"
              className="inline-flex items-center p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] font-mono text-xs"
            >
              {(
                [
                  { id: 'both', label: 'Both Instruments' },
                  { id: 'piano', label: 'Piano' },
                  { id: 'guitar', label: 'Guitar' },
                ] as const
              ).map((opt) => {
                const selected = instrumentFocus === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`foundations-focus-${opt.id}`}
                    aria-pressed={selected}
                    onClick={() => handleFocusChange(opt.id)}
                    className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap ${
                      selected
                        ? 'bg-amber-500/20 border border-amber-500/70 text-zinc-950 dark:text-amber-100'
                        : 'border border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>

            {onBackToLanding && (
              <button
                type="button"
                onClick={onBackToLanding}
                className="px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-[#111114] hover:border-amber-500 text-xs font-mono font-medium text-zinc-700 dark:text-zinc-300 transition-colors"
              >
                ← Back to Stage
              </button>
            )}
          </div>
        </div>

        {/* Mobile Curriculum Drawer Toggle */}
        <div className="lg:hidden">
          <button
            type="button"
            aria-expanded={isMobileIndexOpen}
            onClick={() => setIsMobileIndexOpen((prev) => !prev)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] text-xs font-mono"
          >
            <span className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
              Phase {activePhase.number}: {activeLesson.title}
            </span>
            <span className="flex items-center gap-2 shrink-0 text-amber-700 dark:text-amber-400 font-bold">
              <span>Index ({padTwo(activeIndex + 1)}/{padTwo(filteredLessons.length)})</span>
              <ChevronDown
                className={`size-4 transition-transform ${isMobileIndexOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </span>
          </button>
        </div>

        {/* Main Workbench Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: 4-Phase Curriculum Index */}
          <aside
            className={`lg:col-span-4 lg:sticky lg:top-20 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-4 space-y-4 ${
              isMobileIndexOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3 text-[11px] font-mono">
              <span className="uppercase tracking-wider font-bold text-zinc-500">
                Curriculum Index
              </span>
              <span
                data-testid="foundations-studied-summary"
                className="tabular-nums font-bold text-emerald-700 dark:text-emerald-400"
              >
                {studiedInViewCount} of {filteredLessons.length} studied
              </span>
            </div>

            <nav aria-label="Foundations curriculum" className="space-y-4">
              {FOUNDATIONS_PHASES.map((phase) => {
                const phaseLessons = filteredLessons.filter((l) => l.phaseId === phase.id)
                if (phaseLessons.length === 0) return null
                return (
                  <div key={phase.id} className="space-y-1.5">
                    <h3 className="text-[11px] font-mono uppercase tracking-wider font-bold text-zinc-500 px-1 flex items-center gap-1.5">
                      <span className="text-amber-600 dark:text-amber-500 tabular-nums">
                        {phase.number}
                      </span>
                      <span>{phase.title}</span>
                    </h3>
                    <ul className="space-y-1">
                      {phaseLessons.map((lesson) => {
                        const isSelected = lesson.id === activeLesson.id
                        const done = studiedIds.includes(lesson.id)
                        return (
                          <li key={lesson.id}>
                            <button
                              type="button"
                              data-testid={`foundations-nav-${lesson.id}`}
                              aria-current={isSelected ? 'step' : undefined}
                              onClick={() => selectLesson(lesson.id)}
                              className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition-colors flex items-start justify-between gap-2 ${
                                isSelected
                                  ? 'border-amber-500/80 bg-amber-500/12 text-zinc-950 dark:text-zinc-100 font-semibold'
                                  : 'border-transparent hover:bg-[#F8F8F6] dark:hover:bg-[#18181C] text-zinc-700 dark:text-zinc-300'
                              }`}
                            >
                              <span className="leading-snug">{lesson.title}</span>
                              <span className="shrink-0 flex items-center gap-1 mt-0.5">
                                {lesson.instrumentScope !== 'both' && (
                                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                                    {lesson.instrumentScope}
                                  </span>
                                )}
                                {done && (
                                  <span
                                    aria-label="Studied"
                                    className="size-4 rounded-full bg-emerald-500/15 border border-emerald-500/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center"
                                  >
                                    <Check className="size-2.5" aria-hidden="true" />
                                  </span>
                                )}
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })}
            </nav>
          </aside>

          {/* Right Column: Single Focused Lesson Plate */}
          <section
            aria-label="Active study plate"
            className="lg:col-span-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-6 space-y-6 shadow-xs"
          >
            {/* Plate Header */}
            <div className="space-y-2 border-b border-zinc-200 dark:border-zinc-800 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <div className="flex items-center gap-2">
                  <span
                    data-testid="foundations-plate-counter"
                    className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 font-bold tabular-nums whitespace-nowrap shrink-0"
                  >
                    Plate {padTwo(activeIndex + 1)} / {padTwo(filteredLessons.length)}
                  </span>
                  <span className="text-zinc-500">
                    Phase {activePhase.number} · {activePhase.title}
                  </span>
                </div>

                <span className="uppercase tracking-wider text-zinc-500 font-bold">
                  {activeLesson.instrumentScope === 'both'
                    ? 'Shared Theory'
                    : `${activeLesson.instrumentScope} Track`}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                {activeLesson.title}
              </h2>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {activeLesson.summary}
              </p>

              <ul className="pt-1 space-y-1.5 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                {activeLesson.corePoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-1.5 rounded-full bg-amber-500 shrink-0"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Embedded Live Lab */}
            <div className="space-y-2">
              <span className="block text-[10px] font-mono uppercase tracking-widest font-bold text-zinc-500">
                Interactive Studio Lab
              </span>
              {renderLabForLesson(activeLesson, getAudio, instrumentFocus)}
            </div>

            {/* Hear & Notice Mentor Wrap-up */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 flex items-start gap-3">
              <Ear className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h3 className="text-[11px] font-mono uppercase tracking-wider font-bold text-emerald-700 dark:text-emerald-400">
                  What to Listen For
                </h3>
                <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {activeLesson.hearAndNotice}
                </p>
              </div>
            </div>

            {/* Studio Handoffs (if applicable) */}
            {activeLesson.handoffs && activeLesson.handoffs.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {activeLesson.handoffs.map((handoff) => (
                  <button
                    key={handoff.label}
                    type="button"
                    onClick={() => triggerHandoff(handoff)}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-mono text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
                  >
                    <span>{handoff.label}</span>
                    <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            {/* Plate Footer: Source Attribution + Studied + Prev/Next */}
            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  data-testid="foundations-mark-studied"
                  aria-pressed={isStudied}
                  onClick={toggleCurrentStudied}
                  className={`px-3.5 py-2 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    isStudied
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                      : 'border-zinc-300 dark:border-zinc-700 bg-[#F8F8F6] dark:bg-[#18181C] text-zinc-700 dark:text-zinc-300 hover:border-emerald-500'
                  }`}
                >
                  <Check className="size-3.5" aria-hidden="true" />
                  <span>{isStudied ? 'Studied' : 'Mark Studied'}</span>
                </button>

                <div className="flex items-center gap-2 font-mono text-xs">
                  <button
                    type="button"
                    data-testid="foundations-prev-btn"
                    disabled={activeIndex === 0}
                    onClick={() => stepPlate(-1)}
                    className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#F8F8F6] dark:bg-[#18181C] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    data-testid="foundations-next-btn"
                    disabled={activeIndex >= filteredLessons.length - 1}
                    onClick={() => stepPlate(1)}
                    className="px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-amber-500 hover:text-zinc-950 hover:border-amber-500 disabled:opacity-40 font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <span>Next Plate</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p className="text-[11px] font-mono text-zinc-500">
                Reference basis: {activeLesson.referenceSource}
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
