from typing import List, Literal, Optional
from pydantic import BaseModel, Field

GameSlug = Literal[
    "memory-match",
    "pattern-recognition",
    "attention-challenge",
    "number-sequence",
    "object-recall",
]
Difficulty = Literal["easy", "medium", "hard"]


class SessionInput(BaseModel):
    id: Optional[str] = None
    game_slug: GameSlug
    accuracy: float = Field(..., ge=0.0, le=100.0)
    response_time_ms: float = Field(..., ge=0.0)
    attempts: int = Field(..., ge=1)
    difficulty: Difficulty
    completed_at: str


class RecommendationRequest(BaseModel):
    sessions: List[SessionInput] = Field(default_factory=list)


class RecommendationItem(BaseModel):
    recommended_game: GameSlug
    difficulty: Difficulty
    observed: str
    why_it_matters: str
    next_step: str
    mode: Literal["baseline", "ml_model"]
    model_version: str


class RecommendationResponse(BaseModel):
    recommendations: List[RecommendationItem]
    engine_mode: Literal["baseline", "ml_model"]
    model_version: str


class AnomalyRequest(BaseModel):
    patient_id: str = Field(..., min_length=1)
    sessions: List[SessionInput] = Field(default_factory=list)


class AnomalyEventItem(BaseModel):
    id: str
    patient_id: str
    metric: Literal["accuracy", "response_time", "frequency"]
    pattern_detected: bool
    severity: Literal["info", "review"]
    description: str
    baseline_value: float
    observed_value: float
    session_ids: List[str]
    requires_review: bool = True
    reviewed: bool = False
    detected_at: str
    mode: Literal["statistical_baseline", "isolation_forest"]


class AnomalyResponse(BaseModel):
    anomalies: List[AnomalyEventItem]
    engine_mode: Literal["statistical_baseline", "isolation_forest"]
    disclaimer: str
