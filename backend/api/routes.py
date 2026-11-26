from fastapi import APIRouter

from schemas.ai_schemas import (
    AnomalyRequest,
    AnomalyResponse,
    RecommendationRequest,
    RecommendationResponse,
)
from services.anomaly_service import NON_DIAGNOSTIC_DISCLAIMER, detect_anomalies
from services.recommendation_service import recommend_exercises

router = APIRouter(prefix="/api")


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "mindcare-ai-backend",
        "version": "2.0.0",
    }


@router.post("/recommendations", response_model=RecommendationResponse)
def get_recommendations(payload: RecommendationRequest):
    recs, mode, version = recommend_exercises(payload.sessions)
    return RecommendationResponse(
        recommendations=recs,
        engine_mode=mode,  # type: ignore[arg-type]
        model_version=version,
    )


@router.post("/anomalies/detect", response_model=AnomalyResponse)
def run_anomaly_detection(payload: AnomalyRequest):
    anomalies, mode = detect_anomalies(payload.patient_id, payload.sessions)
    return AnomalyResponse(
        anomalies=anomalies,
        engine_mode=mode,  # type: ignore[arg-type]
        disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
    )
