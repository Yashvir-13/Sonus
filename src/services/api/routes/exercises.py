"""Exercise API routes."""

from __future__ import annotations

import json
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import col
from src.lib.auth.clerk import ClerkIdentityDep, OptionalClerkIdentityDep
from src.lib.db import get_session
from src.lib.exception import NotFound
from src.lib.rate_limit import EXERCISE_CREATE_RATE_LIMIT
from src.lib.schemas.music import (
    CustomExerciseCreate,
    ExerciseDetailRead,
    ProgressionData,
)
from src.models.practice import Exercise, ExerciseRead
from src.services.api.routes.me import ensure_user_exists
from src.services.api.routes.sessions import build_synthetic_chord_drill

NAMED_DIFFICULTIES: dict[str, tuple[int, int]] = {
    "beginner": (1, 2),
    "novice": (1, 1),
    "intermediate": (3, 3),
    "advanced": (4, 5),
    "expert": (5, 5),
}

router = APIRouter(prefix="/exercises", tags=["Exercises"])


def _slim_progression_json(raw_json: str) -> str:
    """Return compact summary metadata JSON without full per-measure event arrays."""
    try:
        parsed = json.loads(raw_json)
        if isinstance(parsed, dict):
            chords = parsed.get("chords", [])
            summary = {
                "key": parsed.get("key", "C Major"),
                "time_signature": parsed.get("time_signature", "4/4"),
                "default_tempo_bpm": parsed.get("default_tempo_bpm"),
                "chord_count": len(chords) if isinstance(chords, list) else 0,
            }
            return json.dumps(summary)
        if isinstance(parsed, list):
            return json.dumps({"chord_count": len(parsed)})
    except (ValueError, TypeError):
        pass
    return "{}"


@router.get("", response_model=list[ExerciseRead])
async def get_exercises(
    response: Response,
    session: Annotated[AsyncSession, Depends(get_session)],
    identity: OptionalClerkIdentityDep,
    instrument: Annotated[
        str | None,
        Query(description="Filter by instrument ('piano' or 'guitar')"),
    ] = None,
    difficulty: Annotated[
        str | None,
        Query(
            description=(
                "Filter by difficulty level (1-5, or 'beginner', "
                "'intermediate', 'advanced')"
            ),
        ),
    ] = None,
    search: Annotated[
        str | None,
        Query(description="Search keywords in title or description"),
    ] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
    include_progression: Annotated[
        bool,
        Query(description="Include full chord/note progression JSON in list results"),
    ] = True,
) -> list[ExerciseRead]:
    """Return public and caller-owned exercises matching filters."""
    query = select(Exercise)
    if identity is not None:
        query = query.where(
            or_(
                col(Exercise.user_id).is_(None),
                col(Exercise.user_id) == identity.user_id,
            ),
        )
    else:
        query = query.where(col(Exercise.user_id).is_(None))

    if instrument:
        query = query.where(col(Exercise.instrument) == instrument.lower())
    if difficulty:
        diff_str = difficulty.strip().lower()
        if diff_str.isdigit():
            diff_num = int(diff_str)
            query = query.where(col(Exercise.difficulty) == diff_num)
        elif diff_str in NAMED_DIFFICULTIES:
            min_d, max_d = NAMED_DIFFICULTIES[diff_str]
            query = query.where(
                col(Exercise.difficulty) >= min_d,
                col(Exercise.difficulty) <= max_d,
            )
    if search:
        query = query.where(col(Exercise.title).ilike(f"%{search}%"))

    total_count = int(
        (await session.execute(select(func.count()).select_from(query.subquery()))).scalar()
        or 0
    )
    response.headers["X-Total-Count"] = str(total_count)
    response.headers["X-Limit"] = str(limit)
    response.headers["X-Offset"] = str(offset)

    result = await session.execute(
        query.order_by(col(Exercise.difficulty), col(Exercise.title))
        .limit(limit)
        .offset(offset),
    )
    rows = list(result.scalars().all())
    if include_progression:
        return [
            ExerciseRead(
                id=row.id,
                title=row.title,
                description=row.description,
                instrument=row.instrument,
                tempo_bpm=row.tempo_bpm,
                difficulty=row.difficulty,
                progression_json=row.progression_json,
            )
            for row in rows
        ]
    return [
        ExerciseRead(
            id=row.id,
            title=row.title,
            description=row.description,
            instrument=row.instrument,
            tempo_bpm=row.tempo_bpm,
            difficulty=row.difficulty,
            progression_json=_slim_progression_json(row.progression_json),
        )
        for row in rows
    ]


@router.get("/{exercise_id}", response_model=ExerciseDetailRead)
async def get_exercise_detail(
    exercise_id: str,
    session: Annotated[AsyncSession, Depends(get_session)],
    identity: OptionalClerkIdentityDep,
) -> ExerciseDetailRead:
    """Return complete exercise details without mutating database state."""
    exercise = await session.get(Exercise, exercise_id)
    if exercise is not None:
        if exercise.user_id is not None and (
            identity is None or exercise.user_id != identity.user_id
        ):
            msg = f"Exercise '{exercise_id}' not found"
            raise NotFound(msg)
    else:
        exercise = build_synthetic_chord_drill(exercise_id)
        if exercise is None:
            msg = f"Exercise '{exercise_id}' not found"
            raise NotFound(msg)

    try:
        raw_prog = json.loads(exercise.progression_json)
        if isinstance(raw_prog, list):
            progression = ProgressionData(
                default_tempo_bpm=exercise.tempo_bpm,
                chords=raw_prog,
            )
        else:
            progression = ProgressionData.model_validate(raw_prog)
    except (ValueError, TypeError):
        progression = ProgressionData(
            default_tempo_bpm=exercise.tempo_bpm,
            chords=[],
        )

    return ExerciseDetailRead(
        id=exercise.id,
        title=exercise.title,
        description=exercise.description,
        instrument=exercise.instrument,
        tempo_bpm=exercise.tempo_bpm,
        difficulty=exercise.difficulty,
        progression=progression,
    )


@router.post(
    "",
    response_model=ExerciseDetailRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_custom_exercise(
    body: CustomExerciseCreate,
    identity: ClerkIdentityDep,
    session: Annotated[AsyncSession, Depends(get_session)],
) -> ExerciseDetailRead:
    """Create a private custom chord progression exercise owned by the caller."""
    EXERCISE_CREATE_RATE_LIMIT.check(identity.user_id)
    await ensure_user_exists(session, identity)

    new_id = f"ex_custom_{uuid4().hex[:12]}"
    prog_json = body.progression.model_dump_json()

    new_exercise = Exercise(
        id=new_id,
        user_id=identity.user_id,
        title=body.title,
        description=body.description,
        instrument=body.instrument,
        tempo_bpm=body.tempo_bpm,
        difficulty=body.difficulty,
        progression_json=prog_json,
    )

    session.add(new_exercise)
    await session.commit()
    await session.refresh(new_exercise)

    return ExerciseDetailRead(
        id=new_exercise.id,
        title=new_exercise.title,
        description=new_exercise.description,
        instrument=new_exercise.instrument,
        tempo_bpm=new_exercise.tempo_bpm,
        difficulty=new_exercise.difficulty,
        progression=body.progression,
    )
