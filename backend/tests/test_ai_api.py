from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["service"] == "mindcare-ai-backend"


def test_recommendations_empty_sessions_uses_baseline():
    res = client.post("/api/recommendations", json={"sessions": []})
    assert res.status_code == 200
    data = res.json()
    assert data["engine_mode"] == "baseline"
    assert len(data["recommendations"]) >= 1
    assert data["recommendations"][0]["recommended_game"] == "memory-match"


def test_recommendations_low_accuracy_suggests_easy():
    res = client.post(
        "/api/recommendations",
        json={
            "sessions": [
                {
                    "game_slug": "memory-match",
                    "accuracy": 62.0,
                    "response_time_ms": 4200,
                    "attempts": 10,
                    "difficulty": "medium",
                    "completed_at": "2026-11-25T10:00:00Z",
                }
            ]
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["recommendations"][0]["difficulty"] == "easy"


def test_anomaly_detection_statistical_baseline():
    sessions = [
        {
            "id": f"s-{i}",
            "game_slug": "memory-match",
            "accuracy": 90.0,
            "response_time_ms": 2500,
            "attempts": 5,
            "difficulty": "easy",
            "completed_at": f"2026-11-2{i}T10:00:00Z",
        }
        for i in range(1, 5)
    ]
    # Add one noticeably slower session
    sessions.append(
        {
            "id": "s-slow",
            "game_slug": "memory-match",
            "accuracy": 88.0,
            "response_time_ms": 8000,
            "attempts": 6,
            "difficulty": "easy",
            "completed_at": "2026-11-25T10:00:00Z",
        }
    )

    res = client.post(
        "/api/anomalies/detect",
        json={"patient_id": "patient-1", "sessions": sessions},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["engine_mode"] == "statistical_baseline"
    assert len(data["anomalies"]) >= 1
    assert data["anomalies"][0]["requires_review"] is True
    assert "not medical diagnoses" in data["disclaimer"].lower()


def test_anomaly_detection_isolation_forest_with_10_sessions():
    sessions = [
        {
            "id": f"s-{i}",
            "game_slug": "number-sequence",
            "accuracy": 92.0,
            "response_time_ms": 2400,
            "attempts": 5,
            "difficulty": "easy",
            "completed_at": f"2026-11-{10+i:02d}T10:00:00Z",
        }
        for i in range(10)
    ]
    sessions[0]["accuracy"] = 40.0
    sessions[0]["response_time_ms"] = 9500

    res = client.post(
        "/api/anomalies/detect",
        json={"patient_id": "patient-1", "sessions": sessions},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["engine_mode"] == "isolation_forest"
    assert len(data["anomalies"]) >= 1


def test_validation_rejects_invalid_accuracy():
    res = client.post(
        "/api/recommendations",
        json={
            "sessions": [
                {
                    "game_slug": "memory-match",
                    "accuracy": 150.0,
                    "response_time_ms": 2000,
                    "attempts": 4,
                    "difficulty": "easy",
                    "completed_at": "2026-11-25T10:00:00Z",
                }
            ]
        },
    )
    assert res.status_code == 422
