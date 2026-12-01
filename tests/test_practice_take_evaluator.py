"""Unit tests for the pure, in-memory PracticeTakeEvaluator domain engine."""

from __future__ import annotations

import pytest

from src.lib.practice.evaluator import PracticeTakeEvaluator, TakeEvaluationResult


def test_pure_evaluator_perfect_take() -> None:
    """Verify that pure domain evaluation computes exact metrics without database access."""
    reference_chords = [
        {"name": "C", "beat": 1.0, "expected_pitches": [60, 64, 67]},
        {"name": "G", "beat": 2.0, "expected_pitches": [55, 59, 62]},
        {"name": "Am", "beat": 3.0, "expected_pitches": [57, 60, 64]},
        {"name": "F", "beat": 4.0, "expected_pitches": [53, 57, 60]},
    ]
    # At 60 BPM, 1 beat = 1.0 second
    played_chords = [
        {"chord": "C", "pitches": [60, 64, 67], "timestamp_sec": 0.005},
        {"chord": "G", "pitches": [55, 59, 62], "timestamp_sec": 1.002},
        {"chord": "Am", "pitches": [57, 60, 64], "timestamp_sec": 2.008},
        {"chord": "F", "pitches": [53, 57, 60], "timestamp_sec": 3.003},
    ]

    result = PracticeTakeEvaluator.evaluate(
        played_chords=played_chords,
        reference_chords=reference_chords,
        tempo_bpm=60,
        session_id="sess_pure_test_123",
        instrument="piano",
    )

    assert isinstance(result, TakeEvaluationResult)
    assert result.overall_accuracy == 1.0
    assert result.avg_timing_error_ms < 10.0
    assert result.voicing_score == 1.0
    assert len(result.chord_metrics) == 4
    assert result.drill_outcome is None

    payload = result.to_payload("sess_pure_test_123")
    assert payload["session_id"] == "sess_pure_test_123"
    assert payload["analysis_status"] == "complete"
    assert payload["overall_accuracy"] == 100.0


def test_pure_evaluator_detects_transition_lag_and_evaluates_delta() -> None:
    """Verify habit pattern detection and longitudinal outcome delta tracking."""
    reference_chords = [
        {"name": "C", "beat": 1.0, "expected_pitches": [60, 64, 67]},
        {"name": "G", "beat": 2.0, "expected_pitches": [55, 59, 62]},
        {"name": "Am", "beat": 3.0, "expected_pitches": [57, 60, 64]},
    ]
    # Severe transition latency (95ms late on G, 110ms late on Am)
    played_chords = [
        {"chord": "C", "pitches": [60, 64, 67], "timestamp_sec": 0.0},
        {"chord": "G", "pitches": [55, 59, 62], "timestamp_sec": 1.095},
        {"chord": "Am", "pitches": [57, 60, 64], "timestamp_sec": 2.110},
    ]

    # Baseline performance was 150ms latency
    baseline_metrics = [
        {"from_chord": "C", "to_chord": "G", "transition_latency_ms": 150.0},
        {"from_chord": "G", "to_chord": "Am", "transition_latency_ms": 160.0},
    ]

    result = PracticeTakeEvaluator.evaluate(
        played_chords=played_chords,
        reference_chords=reference_chords,
        tempo_bpm=60,
        session_id="sess_lag_123",
        instrument="guitar",
        baseline_metrics=baseline_metrics,
        drill_type="isolated_transition",
    )


    assert result.overall_accuracy == 1.0
    # Average latency is ~102.5ms vs baseline ~155ms -> ~33% improvement (> 15% threshold)
    assert result.drill_outcome is not None
    assert result.drill_outcome["completed"] is True
    assert result.drill_outcome["measured_improvement"] > 0.15


@pytest.mark.anyio
async def test_evaluator_evaluate_async() -> None:
    """Verify that evaluate_async non-blocking evaluation computes exact metrics."""
    reference_chords = [
        {"name": "C", "beat": 1.0, "expected_pitches": [60, 64, 67]},
        {"name": "G", "beat": 2.0, "expected_pitches": [55, 59, 62]},
    ]
    played_chords = [
        {"chord": "C", "pitches": [60, 64, 67], "timestamp_sec": 0.002},
        {"chord": "G", "pitches": [55, 59, 62], "timestamp_sec": 1.001},
    ]

    result = await PracticeTakeEvaluator.evaluate_async(
        played_chords=played_chords,
        reference_chords=reference_chords,
        tempo_bpm=60,
        session_id="sess_async_test_456",
        instrument="piano",
    )

    assert isinstance(result, TakeEvaluationResult)
    assert result.overall_accuracy == 1.0
    assert result.avg_timing_error_ms < 10.0
    assert "coaching_report" in result.to_payload("sess_async_test_456")


def test_constant_audio_latency_offset_does_not_flag_transition_lag_or_dragging() -> None:
    """Steady +120ms Bluetooth/audio setup delay produces 0ms transition lag and no false habits."""
    reference_chords = [
        {"name": "C", "beat": 1.0, "expected_pitches": [60, 64, 67]},
        {"name": "G", "beat": 2.0, "expected_pitches": [55, 59, 62]},
        {"name": "Am", "beat": 3.0, "expected_pitches": [57, 60, 64]},
        {"name": "F", "beat": 4.0, "expected_pitches": [53, 57, 60]},
        {"name": "C", "beat": 5.0, "expected_pitches": [60, 64, 67]},
        {"name": "G", "beat": 6.0, "expected_pitches": [55, 59, 62]},
        {"name": "Am", "beat": 7.0, "expected_pitches": [57, 60, 64]},
        {"name": "F", "beat": 8.0, "expected_pitches": [53, 57, 60]},
    ]
    played_chords = [
        {
            **ref,
            "chord": ref["name"],
            "pitches": ref["expected_pitches"],
            "timestamp_sec": float(idx) + 0.120,
        }
        for idx, ref in enumerate(reference_chords)
    ]

    result = PracticeTakeEvaluator.evaluate(
        played_chords=played_chords,
        reference_chords=reference_chords,
        tempo_bpm=60,
        session_id="sess_bt_offset",
        instrument="guitar",
    )

    assert result.overall_accuracy == 1.0
    assert result.estimated_setup_offset_ms == pytest.approx(120.0, abs=1.0)
    assert result.avg_transition_lag_ms == pytest.approx(0.0, abs=1.0)
    assert result.detected_habits == []
    assert result.setup_latency_note is not None
    assert "120 ms" in result.setup_latency_note


def test_single_late_transition_in_eight_bars_does_not_trigger_global_dragging() -> None:
    """Lagging once across an 8-chord progression must not fire global tempo_dragging."""
    reference_chords = [
        {"name": name, "beat": float(idx + 1), "expected_pitches": [60, 64, 67]}
        for idx, name in enumerate(["C", "G", "Am", "F", "C", "G", "Am", "F"])
    ]
    offsets_sec = [0.0, 0.0, 0.120, 0.110, 0.0, 0.0, 0.0, 0.0]
    played_chords = [
        {"chord": ref["name"], "pitches": [60, 64, 67], "timestamp_sec": float(idx) + offsets_sec[idx]}
        for idx, ref in enumerate(reference_chords)
    ]

    result = PracticeTakeEvaluator.evaluate(
        played_chords=played_chords,
        reference_chords=reference_chords,
        tempo_bpm=60,
        session_id="sess_one_slow_bar",
        instrument="piano",
    )

    habit_types = {h["pattern_type"] for h in result.detected_habits}
    assert "tempo_dragging" not in habit_types
    assert result.avg_transition_lag_ms < 25.0


def test_wrong_chord_distinguished_from_skipped_chord_and_single_drop_not_promoted() -> None:
    """Substituting Em for Am reports wrong_chord; skipping F reports missed; 1 note drop is not a habit."""
    reference_chords = [
        {"name": "C", "beat": 1.0, "expected_pitches": [60, 64, 67]},
        {"name": "Am", "beat": 2.0, "expected_pitches": [57, 60, 64]},
        {"name": "F", "beat": 3.0, "expected_pitches": [53, 57, 60]},
        {"name": "G", "beat": 4.0, "expected_pitches": [55, 59, 62]},
    ]
    played_chords = [
        {"chord": "C", "pitches": [60, 64], "timestamp_sec": 0.0},  # 1 dropped G4
        {"chord": "Em", "pitches": [52, 55, 59], "timestamp_sec": 1.02},  # wrong chord in Am slot
        # skipped F at 2.0s
        {"chord": "G", "pitches": [55, 59, 62], "timestamp_sec": 3.0},
    ]

    result = PracticeTakeEvaluator.evaluate(
        played_chords=played_chords,
        reference_chords=reference_chords,
        tempo_bpm=60,
        session_id="sess_wrong_vs_skip",
        instrument="guitar",
    )

    am_metric = result.chord_metrics[1]
    f_metric = result.chord_metrics[2]

    assert am_metric["expected_chord"] == "Am"
    assert am_metric["is_matched"] is False
    assert am_metric["status"] == "wrong_chord"
    assert am_metric["detected_chord"] == "Em"

    assert f_metric["expected_chord"] == "F"
    assert f_metric["is_matched"] is False
    assert f_metric["status"] == "missed"
    assert f_metric["detected_chord"] == ""

    habit_types = {h["pattern_type"] for h in result.detected_habits}
    assert "wrong_chord" in habit_types
    assert "voicing_drop" not in habit_types


@pytest.mark.anyio
async def test_evaluate_async_runs_domain_in_worker_thread_under_limiter() -> None:
    """CPU-bound DP alignment must execute on a worker thread, not block the event loop thread."""
    import threading
    from unittest.mock import patch

    loop_thread_id = threading.get_ident()
    seen_thread_ids: list[int] = []
    original_eval = PracticeTakeEvaluator._evaluate_domain

    def spy_eval(*args: object, **kwargs: object) -> dict[str, object]:
        seen_thread_ids.append(threading.get_ident())
        return original_eval(*args, **kwargs)  # type: ignore[arg-type]

    reference_chords = [
        {"name": "C", "beat": 1.0, "expected_pitches": [60, 64, 67]},
        {"name": "G", "beat": 2.0, "expected_pitches": [55, 59, 62]},
    ]
    played_chords = [
        {"chord": "C", "pitches": [60, 64, 67], "timestamp_sec": 0.0},
        {"chord": "G", "pitches": [55, 59, 62], "timestamp_sec": 1.0},
    ]

    with patch.object(PracticeTakeEvaluator, "_evaluate_domain", side_effect=spy_eval):
        await PracticeTakeEvaluator.evaluate_async(
            played_chords=played_chords,
            reference_chords=reference_chords,
            tempo_bpm=60,
            session_id="sess_thread_test",
            instrument="piano",
        )

    assert len(seen_thread_ids) == 1
    assert seen_thread_ids[0] != loop_thread_id

