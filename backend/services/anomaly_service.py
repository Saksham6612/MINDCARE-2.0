from typing import List, Tuple
import numpy as np
from sklearn.ensemble import IsolationForest

from schemas.ai_schemas import AnomalyEventItem, SessionInput

NON_DIAGNOSTIC_DISCLAIMER = (
    "Patterns are informational signals based on personal game history, not medical diagnoses."
)


def detect_anomalies(
    patient_id: str, sessions: List[SessionInput]
) -> Tuple[List[AnomalyEventItem], str]:
    """
    Compares each session against the patient's own historical baseline.
    Uses IsolationForest when >= 10 sessions are available; otherwise uses
    a transparent statistical baseline comparison.
    """
    if len(sessions) < 4:
        return [], "statistical_baseline"

    accuracies = np.array([s.accuracy for s in sessions], dtype=float)
    resp_times = np.array([s.response_time_ms for s in sessions], dtype=float)
    mean_acc = float(np.mean(accuracies))
    mean_rt = float(np.mean(resp_times))
    events: List[AnomalyEventItem] = []

    if len(sessions) >= 10:
        features = np.column_stack([accuracies, resp_times, [s.attempts for s in sessions]])
        iso = IsolationForest(contamination=0.15, random_state=42)
        preds = iso.fit_predict(features)
        for idx, pred in enumerate(preds):
            if pred == -1:
                s = sessions[idx]
                metric = "response_time" if s.response_time_ms > mean_rt * 1.25 else "accuracy"
                events.append(
                    AnomalyEventItem(
                        id=f"iso-{s.id or idx}",
                        patient_id=patient_id,
                        metric=metric,
                        pattern_detected=True,
                        severity="review",
                        description=(
                            f"Session on {s.game_slug.replace('-', ' ')} showed a noticeable shift "
                            f"(accuracy {s.accuracy:.0f}%, response {s.response_time_ms/1000:.1f}s) "
                            f"compared to personal baseline."
                        ),
                        baseline_value=round(mean_rt if metric == "response_time" else mean_acc, 1),
                        observed_value=round(
                            s.response_time_ms if metric == "response_time" else s.accuracy, 1
                        ),
                        session_ids=[s.id or f"session-{idx}"],
                        requires_review=True,
                        reviewed=False,
                        detected_at=s.completed_at,
                        mode="isolation_forest",
                    )
                )
        return events, "isolation_forest"

    # Statistical baseline comparison for 4-9 sessions
    for idx, s in enumerate(sessions):
        if s.response_time_ms > mean_rt * 1.45:
            events.append(
                AnomalyEventItem(
                    id=f"stat-rt-{s.id or idx}",
                    patient_id=patient_id,
                    metric="response_time",
                    pattern_detected=True,
                    severity="review",
                    description=(
                        f"Response time ({s.response_time_ms/1000:.1f}s) was noticeably slower "
                        f"than recent baseline ({mean_rt/1000:.1f}s)."
                    ),
                    baseline_value=round(mean_rt, 1),
                    observed_value=round(s.response_time_ms, 1),
                    session_ids=[s.id or f"session-{idx}"],
                    requires_review=True,
                    reviewed=False,
                    detected_at=s.completed_at,
                    mode="statistical_baseline",
                )
            )
        elif s.accuracy < mean_acc - 15.0:
            events.append(
                AnomalyEventItem(
                    id=f"stat-acc-{s.id or idx}",
                    patient_id=patient_id,
                    metric="accuracy",
                    pattern_detected=True,
                    severity="info",
                    description=(
                        f"Accuracy ({s.accuracy:.0f}%) was lower than recent average "
                        f"({mean_acc:.0f}%) on {s.game_slug.replace('-', ' ')}."
                    ),
                    baseline_value=round(mean_acc, 1),
                    observed_value=round(s.accuracy, 1),
                    session_ids=[s.id or f"session-{idx}"],
                    requires_review=True,
                    reviewed=False,
                    detected_at=s.completed_at,
                    mode="statistical_baseline",
                )
            )

    return events, "statistical_baseline"
