"""Deep domain module for evaluating musical practice takes and extracting habit patterns."""

from __future__ import annotations

import json
import logging
import math
from dataclasses import dataclass
from typing import Any

import anyio
from sqlalchemy.ext.asyncio import AsyncSession
from src.lib.adaptive.llm_coach import (
    generate_coaching_report,
    generate_coaching_report_async,
)
from src.lib.adaptive.patterns import (
    compute_transition_lag_ms,
    detect_tempo_dragging_patterns,
    detect_tempo_rushing_patterns,
    detect_transition_lag_patterns,
    detect_voicing_drop_patterns,
    detect_wrong_chord_patterns,
    estimate_setup_offset_ms,
)
from src.lib.adaptive.tracking import evaluate_drill_outcome
from src.lib.audio.alignment import align_chord_sequence
from src.lib.audio.decoder import PolyphonicAudioDecoder
from src.lib.exception import Unprocessable
from src.lib.practice.persistence import TakePersistenceAdapter
from src.lib.rate_limit import ml_concurrency_limiter
from src.models.practice import AdaptiveIntervention, Exercise, PracticeSession

logger = logging.getLogger(__name__)


@dataclass(frozen=True, slots=True)
class TakeEvaluationResult:
    """Pure mathematical and pedagogical result of aligning and evaluating a practice take."""

    overall_accuracy: float
    avg_timing_error_ms: float
    voicing_score: float
    alignment: list[dict[str, Any]]
    chord_metrics: list[dict[str, Any]]
    detected_habits: list[dict[str, Any]]
    coaching_report: dict[str, Any]
    drill_outcome: dict[str, Any] | None
    estimated_setup_offset_ms: float = 0.0
    avg_transition_lag_ms: float = 0.0
    setup_latency_note: str | None = None

    def to_payload(self, session_id: str, state: str = "completed") -> dict[str, Any]:
        """Convert evaluation result into standard API response payload."""
        payload: dict[str, Any] = {
            "session_id": session_id,
            "state": state,
            "analysis_status": "complete",
            "overall_accuracy": round(self.overall_accuracy * 100.0, 1),
            "avg_timing_error_ms": round(self.avg_timing_error_ms, 2),
            "estimated_setup_offset_ms": round(self.estimated_setup_offset_ms, 2),
            "avg_transition_lag_ms": round(self.avg_transition_lag_ms, 2),
            "voicing_score": round(self.voicing_score, 3),
            "chord_metrics": self.alignment,
            "coaching_report": self.coaching_report,
        }
        if self.setup_latency_note is not None:
            payload["setup_latency_note"] = self.setup_latency_note
        if self.drill_outcome is not None:
            payload["drill_outcome"] = self.drill_outcome
        return payload


class PracticeTakeEvaluator:
    """Pure in-memory domain evaluator for music practice takes.

    Contains ZERO database dependencies. Accepts in-memory chord events, exercise progression,
    and optional baseline metrics; performs dynamic programming alignment, habit detection,
    and outcome evaluation.
    """

    @classmethod
    def _evaluate_domain(
        cls,
        played_chords: list[dict[str, Any]],
        reference_chords: list[dict[str, Any]],
        tempo_bpm: int,
        baseline_metrics: list[dict[str, Any]] | None = None,
        drill_type: str | None = None,
        lead_in_sec: float = 0.0,
    ) -> dict[str, Any]:
        """Pure domain computations without external API or I/O calls."""
        # 1. Dynamic Programming Alignment
        alignment = align_chord_sequence(
            played_chords=played_chords,
            reference_chords=reference_chords,
            tempo_bpm=tempo_bpm,
            lead_in_sec=lead_in_sec,
        )

        matched = [m for m in alignment if m.get("is_matched")]
        overall_accuracy = (len(matched) / len(alignment)) if alignment else 0.0

        timing_errors = [abs(float(m.get("onset_error_ms", 0.0))) for m in matched]
        avg_timing_error = (sum(timing_errors) / len(timing_errors)) if timing_errors else 0.0

        setup_offset_ms, is_consistent_setup = estimate_setup_offset_ms(matched)
        setup_latency_note: str | None = None
        if is_consistent_setup:
            direction = "behind" if setup_offset_ms > 0 else "ahead of"
            setup_latency_note = (
                f"Consistent {abs(round(setup_offset_ms))} ms offset ({direction} the beat) "
                "across matched chords — this may reflect your audio output/Bluetooth setup."
            )

        voicing_scores = [float(m.get("voicing_completeness", 1.0)) for m in matched]
        voicing_score = (sum(voicing_scores) / len(voicing_scores)) if voicing_scores else 0.0

        # 2. Extract structured chord metrics
        chord_metric_records: list[dict[str, Any]] = []
        for m in alignment:
            metric_record = {
                "chord_index": int(m.get("chord_index", 0)),
                "expected_chord": str(m.get("expected_chord", "")),
                "detected_chord": str(m.get("detected_chord", "")),
                "is_matched": bool(m.get("is_matched", False)),
                "status": str(
                    m.get("status")
                    or ("matched" if m.get("is_matched") else "missed")
                ),
                "onset_error_ms": float(m.get("onset_error_ms", 0.0)),
                "voicing_completeness": float(m.get("voicing_completeness", 0.0)),
                "missed_notes": m.get("missed_notes", []),
                "extra_notes": m.get("extra_notes", []),
            }
            chord_metric_records.append(metric_record)

        # 3. Detect Habits using true inter-chord transition deltas & offset-compensated timing
        detected_habits: list[dict[str, Any]] = []
        transitions: list[dict[str, Any]] = [
            {
                "from_chord": matched[i]["expected_chord"],
                "to_chord": matched[i + 1]["expected_chord"],
                "transition_latency_ms": compute_transition_lag_ms(
                    float(matched[i]["onset_error_ms"]),
                    float(matched[i + 1]["onset_error_ms"]),
                ),
            }
            for i in range(len(matched) - 1)
            if int(matched[i + 1]["chord_index"]) == int(matched[i]["chord_index"]) + 1
        ]
        avg_transition_lag = (
            sum(float(t["transition_latency_ms"]) for t in transitions) / len(transitions)
            if transitions
            else 0.0
        )

        compensated_matched = [
            {
                **m,
                "onset_error_ms": (
                    float(m.get("onset_error_ms", 0.0)) - setup_offset_ms
                    if is_consistent_setup
                    else float(m.get("onset_error_ms", 0.0))
                ),
            }
            for m in matched
        ]
        tempo_min_evidence = (
            max(3, math.ceil(len(matched) * 0.5))
            if len(matched) >= 5
            else max(2, len(matched))
        )

        detected_habits.extend(
            detect_transition_lag_patterns(transitions, threshold_ms=80.0, min_evidence=2),
        )
        detected_habits.extend(
            detect_tempo_rushing_patterns(
                compensated_matched,
                rush_threshold_ms=-25.0,
                min_evidence=tempo_min_evidence,
            ),
        )
        detected_habits.extend(
            detect_tempo_dragging_patterns(
                compensated_matched,
                drag_threshold_ms=30.0,
                min_evidence=tempo_min_evidence,
            ),
        )
        detected_habits.extend(detect_voicing_drop_patterns(matched, min_evidence=2))
        detected_habits.extend(detect_wrong_chord_patterns(chord_metric_records, min_evidence=1))

        # 4. Longitudinal Outcome Tracking for Remedial Drill Interventions
        drill_outcome: dict[str, Any] | None = None
        if baseline_metrics and drill_type:
            follow_up_metrics: list[dict[str, Any]] = []
            for idx, cm in enumerate(chord_metric_records):
                entry: dict[str, Any] = {
                    "chord": cm["expected_chord"],
                    "onset_error_ms": cm["onset_error_ms"],
                    "voicing_completeness": cm["voicing_completeness"],
                }
                if idx > 0:
                    prev_cm = chord_metric_records[idx - 1]
                    if prev_cm["expected_chord"] != cm["expected_chord"]:
                        entry["from_chord"] = prev_cm["expected_chord"]
                        entry["to_chord"] = cm["expected_chord"]
                        entry["transition_latency_ms"] = (
                            compute_transition_lag_ms(
                                float(prev_cm["onset_error_ms"]),
                                float(cm["onset_error_ms"]),
                            )
                            if (prev_cm["is_matched"] and cm["is_matched"])
                            else abs(float(cm["onset_error_ms"]))
                        )
                elif len(chord_metric_records) == 1:
                    entry["transition_latency_ms"] = abs(float(cm["onset_error_ms"]))
                follow_up_metrics.append(entry)
            drill_outcome = evaluate_drill_outcome(
                baseline_metrics=baseline_metrics,
                follow_up_metrics=follow_up_metrics,
                drill_type=drill_type,
            )

        return {
            "overall_accuracy": overall_accuracy,
            "avg_timing_error": avg_timing_error,
            "estimated_setup_offset_ms": setup_offset_ms,
            "avg_transition_lag_ms": avg_transition_lag,
            "setup_latency_note": setup_latency_note,
            "voicing_score": voicing_score,
            "alignment": alignment,
            "chord_metrics": chord_metric_records,
            "detected_habits": detected_habits,
            "drill_outcome": drill_outcome,
        }

    @classmethod
    def evaluate(
        cls,
        played_chords: list[dict[str, Any]],
        reference_chords: list[dict[str, Any]],
        tempo_bpm: int,
        session_id: str,
        instrument: str = "piano",
        baseline_metrics: list[dict[str, Any]] | None = None,
        drill_type: str | None = None,
        lead_in_sec: float = 0.0,
    ) -> TakeEvaluationResult:
        """Run sequence alignment, compute timing/voicing scores, detect habits, and evaluate deltas synchronously."""
        res = cls._evaluate_domain(
            played_chords=played_chords,
            reference_chords=reference_chords,
            tempo_bpm=tempo_bpm,
            baseline_metrics=baseline_metrics,
            drill_type=drill_type,
            lead_in_sec=lead_in_sec,
        )

        coaching_report = generate_coaching_report(
            session_id=session_id,
            chord_metrics=res["chord_metrics"],
            habits=res["detected_habits"],
            instrument=instrument,
        )

        return TakeEvaluationResult(
            overall_accuracy=res["overall_accuracy"],
            avg_timing_error_ms=res["avg_timing_error"],
            voicing_score=res["voicing_score"],
            alignment=res["alignment"],
            chord_metrics=res["chord_metrics"],
            detected_habits=res["detected_habits"],
            coaching_report=coaching_report,
            drill_outcome=res["drill_outcome"],
            estimated_setup_offset_ms=res["estimated_setup_offset_ms"],
            avg_transition_lag_ms=res["avg_transition_lag_ms"],
            setup_latency_note=res["setup_latency_note"],
        )

    @classmethod
    async def evaluate_async(
        cls,
        played_chords: list[dict[str, Any]],
        reference_chords: list[dict[str, Any]],
        tempo_bpm: int,
        session_id: str,
        instrument: str = "piano",
        baseline_metrics: list[dict[str, Any]] | None = None,
        drill_type: str | None = None,
        lead_in_sec: float = 0.0,
    ) -> TakeEvaluationResult:
        """Run CPU-bound domain evaluation in a bounded worker thread so the event loop stays responsive."""
        async with ml_concurrency_limiter():
            res = await anyio.to_thread.run_sync(
                lambda: cls._evaluate_domain(
                    played_chords=played_chords,
                    reference_chords=reference_chords,
                    tempo_bpm=tempo_bpm,
                    baseline_metrics=baseline_metrics,
                    drill_type=drill_type,
                    lead_in_sec=lead_in_sec,
                )
            )

        coaching_report = await generate_coaching_report_async(
            session_id=session_id,
            chord_metrics=res["chord_metrics"],
            habits=res["detected_habits"],
            instrument=instrument,
        )

        return TakeEvaluationResult(
            overall_accuracy=res["overall_accuracy"],
            avg_timing_error_ms=res["avg_timing_error"],
            voicing_score=res["voicing_score"],
            alignment=res["alignment"],
            chord_metrics=res["chord_metrics"],
            detected_habits=res["detected_habits"],
            coaching_report=coaching_report,
            drill_outcome=res["drill_outcome"],
            estimated_setup_offset_ms=res["estimated_setup_offset_ms"],
            avg_transition_lag_ms=res["avg_transition_lag_ms"],
            setup_latency_note=res["setup_latency_note"],
        )


class TakeEvaluator:
    """Coordinator module wiring audio decoding, pure domain evaluation, and persistence at their seams."""

    @staticmethod
    def extract_reference_chords(exercise: Exercise) -> list[dict[str, Any]]:
        """Extract reference chord dicts from an Exercise progression JSON payload."""
        return TakeEvaluator._extract_reference_chords(exercise)

    @staticmethod
    def _extract_reference_chords(exercise: Exercise) -> list[dict[str, Any]]:
        """Safely parse reference chords from the exercise progression schema."""
        try:
            data = json.loads(exercise.progression_json)
            if isinstance(data, list):
                return [d for d in data if isinstance(d, dict)]
            if isinstance(data, dict):
                chords = data.get("chords", [])
                if isinstance(chords, list):
                    return [c for c in chords if isinstance(c, dict)]
        except (json.JSONDecodeError, TypeError, ValueError):
            logger.exception("Failed to parse exercise progression JSON")
        return []

    @classmethod
    async def evaluate_take(
        cls,
        session: AsyncSession,
        practice_session: PracticeSession,
        exercise: Exercise,
        audio_bytes: bytes | None = None,
        played_chords: list[dict[str, Any]] | None = None,
        lead_in_seconds: float = 0.0,
    ) -> dict[str, Any]:
        """Decode audio (if present), run pure evaluation, and persist results via persistence adapter."""
        if audio_bytes:
            final_played_chords = await PolyphonicAudioDecoder.decode_chords(audio_bytes)
        elif played_chords is not None:
            final_played_chords = played_chords
        else:
            raise Unprocessable("Take submission requires either audio bytes or a played_chords list.")

        reference_chords = cls._extract_reference_chords(exercise)

        # Retrieve baseline metrics if an intervention is being remediated
        intervention: AdaptiveIntervention | None = None
        baseline_metrics: list[dict[str, Any]] | None = None
        if practice_session.intervention_id:
            intervention = await session.get(AdaptiveIntervention, practice_session.intervention_id)
            if intervention and intervention.user_id == practice_session.user_id:
                baseline_metrics = await TakePersistenceAdapter.fetch_baseline_metrics(
                    session=session,
                    user_id=practice_session.user_id,
                    current_session_id=practice_session.id,
                )

        # Pure mathematical and pedagogical domain evaluation (non-blocking async)
        evaluation = await PracticeTakeEvaluator.evaluate_async(
            played_chords=final_played_chords,
            reference_chords=reference_chords,
            tempo_bpm=practice_session.tempo_bpm,
            session_id=practice_session.id,
            instrument=exercise.instrument,
            baseline_metrics=baseline_metrics,
            drill_type=intervention.drill_type if intervention else None,
            lead_in_sec=lead_in_seconds,
        )

        # Persist metrics, habit updates, and intervention status at the storage seam
        await TakePersistenceAdapter.persist_take(
            session=session,
            practice_session=practice_session,
            overall_accuracy=evaluation.overall_accuracy,
            avg_timing_error_ms=evaluation.avg_timing_error_ms,
            voicing_score=evaluation.voicing_score,
            chord_metric_records=evaluation.chord_metrics,
            detected_habits=evaluation.detected_habits,
            drill_outcome=evaluation.drill_outcome,
            intervention=intervention,
            instrument=exercise.instrument,
        )

        return evaluation.to_payload(practice_session.id, practice_session.state)
