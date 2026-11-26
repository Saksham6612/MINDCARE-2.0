from pathlib import Path
from typing import List, Tuple
import joblib
import numpy as np

from schemas.ai_schemas import (
    Difficulty,
    GameSlug,
    RecommendationItem,
    SessionInput,
)

MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "artifacts" / "recommender.joblib"
BASELINE_VERSION = "baseline-v1.0"
ALL_GAMES: List[GameSlug] = [
    "memory-match",
    "pattern-recognition",
    "attention-challenge",
    "number-sequence",
    "object-recall",
]
DIFF_MAP = {"easy": 0, "medium": 1, "hard": 2}
REV_DIFF_MAP: dict[int, Difficulty] = {0: "easy", 1: "medium", 2: "hard"}


def _load_trained_model():
    if MODEL_PATH.exists():
        try:
            return joblib.load(MODEL_PATH)
        except Exception:
            return None
    return None


def recommend_exercises(sessions: List[SessionInput]) -> Tuple[List[RecommendationItem], str, str]:
    """
    Returns (recommendations, engine_mode, model_version).
    Uses trained supervised model if available and enough history exists;
    otherwise runs the transparent rule-based baseline.
    """
    if not sessions:
        return (
            [
                RecommendationItem(
                    recommended_game="memory-match",
                    difficulty="easy",
                    observed="No completed sessions recorded yet.",
                    why_it_matters="Starting with a gentle, familiar activity helps build comfort.",
                    next_step="Try Memory Match on Easy difficulty.",
                    mode="baseline",
                    model_version=BASELINE_VERSION,
                )
            ],
            "baseline",
            BASELINE_VERSION,
        )

    bundle = _load_trained_model()
    if bundle is not None and len(sessions) >= 3:
        model = bundle["model"]
        version = bundle.get("version", "rf-v1.0")
        latest = sessions[0]
        avg_acc = float(np.mean([s.accuracy for s in sessions[:5]]))
        avg_rt = float(np.mean([s.response_time_ms for s in sessions[:5]]))
        game_idx = ALL_GAMES.index(latest.game_slug)
        diff_idx = DIFF_MAP[latest.difficulty]
        features = np.array([[game_idx, latest.accuracy, latest.response_time_ms, latest.attempts, diff_idx, avg_acc, avg_rt]])
        pred_diff_idx = int(model.predict(features)[0])
        suggested_diff = REV_DIFF_MAP.get(pred_diff_idx, "easy")

        recent_games = {s.game_slug for s in sessions[:3]}
        next_game = next((g for g in ALL_GAMES if g not in recent_games), latest.game_slug)

        rec = RecommendationItem(
            recommended_game=next_game,
            difficulty=suggested_diff,
            observed=f"Recent average accuracy is {avg_acc:.0f}% with {avg_rt/1000:.1f}s response time.",
            why_it_matters="Balancing familiarity and gentle challenge keeps practice engaging.",
            next_step=f"Try {next_game.replace('-', ' ')} on {suggested_diff} difficulty.",
            mode="ml_model",
            model_version=version,
        )
        return [rec], "ml_model", version

    # Transparent rule-based baseline
    recs: List[RecommendationItem] = []
    lower_acc = next((s for s in sessions if s.accuracy < 75.0), None)
    if lower_acc:
        recs.append(
            RecommendationItem(
                recommended_game=lower_acc.game_slug,
                difficulty="easy",
                observed=f"Recent {lower_acc.game_slug.replace('-', ' ')} session showed {lower_acc.accuracy:.0f}% accuracy.",
                why_it_matters="Practicing at Easy difficulty builds confidence without frustration.",
                next_step=f"Play {lower_acc.game_slug.replace('-', ' ')} on Easy difficulty.",
                mode="baseline",
                model_version=BASELINE_VERSION,
            )
        )

    recent_slugs = {s.game_slug for s in sessions[:3]}
    unplayed = next((g for g in ALL_GAMES if g not in recent_slugs), "pattern-recognition")
    latest = sessions[0]
    suggested_diff: Difficulty = (
        "medium" if latest.accuracy >= 88.0 and latest.difficulty == "easy" else "easy"
    )

    if not recs or recs[0].recommended_game != unplayed:
        recs.append(
            RecommendationItem(
                recommended_game=unplayed,
                difficulty=suggested_diff,
                observed="This activity was not played in the last 3 sessions.",
                why_it_matters="Rotating across memory, attention, and patterns supports balanced engagement.",
                next_step=f"Try {unplayed.replace('-', ' ')} on {suggested_diff} difficulty.",
                mode="baseline",
                model_version=BASELINE_VERSION,
            )
        )

    return recs, "baseline", BASELINE_VERSION
