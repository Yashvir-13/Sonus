# Adaptive Diagnostics & Alignment Invariants

Activation: `src/lib/adaptive/**`, `src/lib/audio/**`, `src/lib/practice/**`

## Timing & Transition Latency

- Measure inter-chord transition lag exclusively via consecutive onset error deltas (`compute_transition_lag_ms`: `error[i+1] - error[i]`), never raw `abs(onset_error_ms)` (which conflates steady audio/Bluetooth hardware latency with chord-change difficulty).
- Estimate and subtract consistent per-take setup latency (`estimate_setup_offset_ms` via median + MAD guard) before flagging `global_rushing`, `global_dragging`, or transition-latency slips, and expose the advisory note separately when a consistent setup offset is detected.
- Require a majority quorum (`max(3, ceil(len(matched) * 0.5))` for 5+ matched chords) before triggering `global_rushing` or `global_dragging`.

## Error Classification & Persistence

- Preserve 1-to-1 unmatched played events inside `max_window` as `"status": "wrong_chord"` (retaining `detected_chord` and `timing_error_ms`), distinct from `"status": "missed"` skips (`detected_chord: ""`).
- Require `min_evidence >= 2` in take evaluation before promoting `voicing_drop` into a persistent habit; allow `min_evidence >= 1` for confirmed `wrong_chord` substitutions.
- Habit `status` upgrades in `persistence.py` (`_upsert_habits`) must be monotonic: never downgrade an `"active"` habit back to `"emerging"` on a subsequent take.
