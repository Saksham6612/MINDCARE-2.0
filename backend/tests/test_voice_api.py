from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_voice_providers_lists_en_hi_mr():
    res = client.get("/api/voice/providers")
    assert res.status_code == 200
    langs = res.json()["languages"]
    assert "en" in langs
    assert "hi" in langs
    assert "mr" in langs


def test_voice_session_demo_fallback_when_no_api_key(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    res = client.post(
        "/api/voice/session",
        json={"user_id": "p-1", "role": "patient", "language": "hi", "consent_accepted": True},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "demo_pipeline"
    assert data["ephemeral_token"] is None
    assert data["language"] == "hi"
    assert len(data["tools"]) == 10


def test_voice_turn_multilingual_and_game_intent():
    res_hi = client.post(
        "/api/voice/turn",
        json={
            "user_id": "p-1",
            "role": "patient",
            "language": "en",
            "transcript": "Please switch to Hindi",
            "consent_accepted": True,
        },
    )
    assert res_hi.status_code == 200
    assert res_hi.json()["detected_language"] == "hi"
    assert res_hi.json()["suggested_tool"]["tool_name"] == "change_language"

    res_mr = client.post(
        "/api/voice/turn",
        json={
            "user_id": "p-1",
            "role": "patient",
            "language": "mr",
            "transcript": "मेमरी मॅच सुरू करा",
            "consent_accepted": True,
        },
    )
    assert res_mr.status_code == 200
    assert res_mr.json()["suggested_tool"]["tool_name"] == "start_game"
    assert res_mr.json()["suggested_tool"]["arguments"]["game_id"] == "memory-match"


def test_voice_tool_reminder_requires_confirmation():
    res_unconfirmed = client.post(
        "/api/voice/tools/execute",
        json={
            "user_id": "p-1",
            "role": "patient",
            "consent_accepted": True,
            "tool_name": "create_reminder",
            "arguments": {"date": "2026-11-27", "time": "09:30", "message": "Morning walk"},
            "confirmed": False,
        },
    )
    assert res_unconfirmed.status_code == 200
    assert res_unconfirmed.json()["requires_confirmation"] is True

    res_confirmed = client.post(
        "/api/voice/tools/execute",
        json={
            "user_id": "p-1",
            "role": "patient",
            "consent_accepted": True,
            "tool_name": "create_reminder",
            "arguments": {"date": "2026-11-27", "time": "09:30", "message": "Morning walk"},
            "confirmed": True,
        },
    )
    assert res_confirmed.status_code == 200
    assert res_confirmed.json()["requires_confirmation"] is False
    assert res_confirmed.json()["ok"] is True


def test_voice_tool_enforces_consent_and_permissions():
    # Withdrawn consent blocks tool execution
    res_no_consent = client.post(
        "/api/voice/tools/execute",
        json={
            "user_id": "p-1",
            "role": "patient",
            "consent_accepted": False,
            "tool_name": "get_patient_progress",
        },
    )
    assert res_no_consent.status_code == 200
    assert res_no_consent.json()["ok"] is False

    # Unlinked caregiver cannot read patient progress
    res_unlinked_cg = client.post(
        "/api/voice/tools/execute",
        json={
            "user_id": "cg-1",
            "role": "caregiver",
            "consent_accepted": True,
            "linked_patient_id": None,
            "tool_name": "get_patient_progress",
        },
    )
    assert res_unlinked_cg.status_code == 200
    assert res_unlinked_cg.json()["ok"] is False

    # Patient cannot navigate to caregiver pages
    res_patient_cg = client.post(
        "/api/voice/tools/execute",
        json={
            "user_id": "p-1",
            "role": "patient",
            "consent_accepted": True,
            "tool_name": "navigate_to_page",
            "arguments": {"page": "caregiver_insights"},
        },
    )
    assert res_patient_cg.status_code == 200
    assert res_patient_cg.json()["ok"] is False


def test_voice_log_respects_save_transcript_flag():
    res = client.post(
        "/api/voice/logs",
        json={
            "user_id": "p-1",
            "language": "en",
            "duration_seconds": 45,
            "save_transcript": False,
            "transcript_summary": "Should not be kept",
        },
    )
    assert res.status_code == 200
    assert res.json()["saved"] is True
