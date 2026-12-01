"""Deterministic grounded fact report builder for practice sessions."""

from __future__ import annotations

from typing import Any

from src.lib.adaptive.patterns import (
    compute_transition_lag_ms,
    estimate_setup_offset_ms,
)

_TIMING_BIAS_THRESHOLD_MS = 30.0
_PERCENT_SCALE = 100.0


def generate_grounded_report(
    session_id: str,
    chord_metrics: list[dict[str, Any]],
) -> dict[str, Any]:
    """Generate a hallucination-free practice report with verifiable fact bundles."""
    total_chords = len(chord_metrics)
    matched_list = [m for m in chord_metrics if m.get("is_matched") is True]
    matched_chords = len(matched_list)
    accuracy_pct = round(
        (matched_chords / total_chords * _PERCENT_SCALE) if total_chords > 0 else 0.0,
        1,
    )

    setup_offset_ms, is_consistent_setup = estimate_setup_offset_ms(matched_list)
    setup_latency_note: str | None = None
    if is_consistent_setup:
        direction = "behind" if setup_offset_ms > 0 else "ahead of"
        setup_latency_note = (
            f"Consistent {abs(round(setup_offset_ms))} ms offset ({direction} the beat) "
            "across matched chords — this may reflect your audio output/Bluetooth setup."
        )

    grounded_facts: list[dict[str, Any]] = [
        {
            "fact_id": f"fact_{session_id}_accuracy",
            "category": "accuracy",
            "claim": (
                f"Achieved {accuracy_pct}% chord accuracy "
                f"({matched_chords}/{total_chords} chords matched)."
            ),
            "data": {
                "accuracy_pct": accuracy_pct,
                "matched_chords": matched_chords,
                "total_chords": total_chords,
            },
        },
    ]

    summary_lines = [
        f"Session {session_id} Practice Analysis:",
        (
            f"Overall Accuracy: {accuracy_pct}% "
            f"({matched_chords}/{total_chords} chords matched)."
        ),
    ]
    if setup_latency_note:
        grounded_facts.append({
            "fact_id": f"fact_{session_id}_setup_offset",
            "category": "setup_offset",
            "claim": setup_latency_note,
            "data": {"estimated_setup_offset_ms": setup_offset_ms},
        })
        summary_lines.append(setup_latency_note)

    total_onset_error = 0.0
    total_abs_onset_error = 0.0
    total_voicing = 0.0

    for idx, metric in enumerate(chord_metrics):
        chord_name = str(
            metric.get("expected_chord") or metric.get("chord", f"Chord {idx}"),
        )
        detected_chord = str(metric.get("detected_chord") or "").strip()
        onset_error = float(metric.get("onset_error_ms", 0.0))
        voicing = float(metric.get("voicing_completeness", 1.0))
        missed = metric.get("missed_notes", [])
        is_matched = metric.get("is_matched", False)
        status = str(metric.get("status") or "").strip().lower()

        if not is_matched:
            is_wrong_chord = status == "wrong_chord" or (
                bool(detected_chord) and detected_chord.lower() != chord_name.lower()
            )
            if is_wrong_chord:
                grounded_facts.append({
                    "fact_id": f"fact_{session_id}_wrong_{idx}",
                    "category": "wrong_chord",
                    "claim": (
                        f"Played {detected_chord} instead of expected {chord_name} "
                        f"at index {idx}."
                    ),
                    "data": {
                        "expected_chord": chord_name,
                        "detected_chord": detected_chord,
                        "index": idx,
                    },
                })
                summary_lines.append(
                    f"- {chord_name} (index {idx}): Played wrong chord {detected_chord}.",
                )
            else:
                fact_id = f"fact_{session_id}_missed_{idx}"
                grounded_facts.append({
                    "fact_id": fact_id,
                    "category": "missed_chord",
                    "claim": (
                        f"Chord {chord_name} at index {idx} "
                        "was skipped or not detected."
                    ),
                    "data": {"chord": chord_name, "index": idx},
                })
                summary_lines.append(
                    f"- {chord_name} (index {idx}): Skipped or not detected.",
                )
            continue

        total_onset_error += onset_error
        total_abs_onset_error += abs(onset_error)
        total_voicing += voicing

        detail_parts: list[str] = []
        if voicing < 1.0 or missed:
            missed_str = ", ".join(missed) if missed else "incomplete harmonic energy"
            fact_id = f"fact_{session_id}_voicing_{idx}"
            grounded_facts.append({
                "fact_id": fact_id,
                "category": "voicing",
                "claim": (
                    f"Chord {chord_name} had {int(voicing * _PERCENT_SCALE)}% "
                    f"completeness with missed notes: {missed_str}."
                ),
                "data": {
                    "chord": chord_name,
                    "voicing": voicing,
                    "missed_notes": missed,
                },
            })
            detail_parts.append(
                f"voicing {int(voicing * _PERCENT_SCALE)}% (missed {missed_str})",
            )
        else:
            detail_parts.append("clean voicing (100%)")

        rel_error = onset_error - setup_offset_ms if is_consistent_setup else onset_error
        timing_desc = f"{onset_error:+.1f}ms"
        if rel_error < -_TIMING_BIAS_THRESHOLD_MS:
            timing_desc += " (rushed)"
        elif rel_error > _TIMING_BIAS_THRESHOLD_MS:
            timing_desc += " (lagged)"
        detail_parts.append(f"timing error {timing_desc}")

        summary_lines.append(f"- {chord_name}: {', '.join(detail_parts)}.")

    transition_lags = [
        compute_transition_lag_ms(
            float(matched_list[i].get("onset_error_ms", 0.0)),
            float(matched_list[i + 1].get("onset_error_ms", 0.0)),
        )
        for i in range(len(matched_list) - 1)
        if int(matched_list[i + 1].get("chord_index", -1))
        == int(matched_list[i].get("chord_index", -2)) + 1
    ]
    avg_transition_lag = (
        round(sum(transition_lags) / len(transition_lags), 1)
        if transition_lags
        else 0.0
    )

    avg_onset = round(total_onset_error / matched_chords, 1) if matched_chords > 0 else 0.0
    avg_abs_onset = (
        round(total_abs_onset_error / matched_chords, 1) if matched_chords > 0 else 0.0
    )
    avg_voicing = round(total_voicing / matched_chords, 2) if matched_chords > 0 else 0.0

    facts: dict[str, Any] = {
        "total_chords": total_chords,
        "matched_chords": matched_chords,
        "accuracy_pct": accuracy_pct,
        "avg_onset_error_ms": avg_onset,
        "avg_abs_timing_error_ms": avg_abs_onset,
        "estimated_setup_offset_ms": setup_offset_ms,
        "avg_transition_lag_ms": avg_transition_lag,
        "timing_bias_ms": avg_onset,
        "timing_consistency_ms": avg_abs_onset,
        "avg_voicing_completeness": avg_voicing,
    }
    if setup_latency_note:
        facts["setup_latency_note"] = setup_latency_note

    return {
        "session_id": session_id,
        "facts": facts,
        "grounded_facts": grounded_facts,
        "summary": "\n".join(summary_lines),
    }
