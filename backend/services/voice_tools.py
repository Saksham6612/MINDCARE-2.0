from typing import Any, Dict, List
from schemas.voice_schemas import VoiceToolRequest, VoiceToolResponse

ALLOWED_GAMES = {
    "memory-match": "Memory Match",
    "pattern-recognition": "Pattern Recognition",
    "attention-challenge": "Attention Challenge",
    "number-sequence": "Number Sequence",
    "object-recall": "Object Recall",
}

ALLOWED_PAGES = {
    "dashboard": "/patient",
    "activities": "/patient/activities",
    "progress": "/patient/progress",
    "reminders": "/patient/reminders",
    "settings": "/patient/settings",
    "voice": "/patient/voice",
    "caregiver_overview": "/caregiver",
    "caregiver_activity": "/caregiver/activity",
    "caregiver_trends": "/caregiver/trends",
    "caregiver_insights": "/caregiver/insights",
}

OPENAI_REALTIME_TOOLS: List[Dict[str, Any]] = [
    {
        "type": "function",
        "name": "start_game",
        "description": "Open and start one of the 5 MindCare cognitive games.",
        "parameters": {
            "type": "object",
            "properties": {
                "game_id": {
                    "type": "string",
                    "enum": list(ALLOWED_GAMES.keys()),
                }
            },
            "required": ["game_id"],
        },
    },
    {
        "type": "function",
        "name": "get_available_games",
        "description": "List all 5 available MindCare cognitive games.",
        "parameters": {"type": "object", "properties": {}},
    },
    {
        "type": "function",
        "name": "get_patient_progress",
        "description": "Retrieve patient progress summary (requires consent).",
        "parameters": {"type": "object", "properties": {}},
    },
    {
        "type": "function",
        "name": "get_recent_activity",
        "description": "Retrieve recent completed cognitive game sessions.",
        "parameters": {"type": "object", "properties": {}},
    },
    {
        "type": "function",
        "name": "get_recommendations",
        "description": "Get personalized cognitive activity recommendations.",
        "parameters": {"type": "object", "properties": {}},
    },
    {
        "type": "function",
        "name": "create_reminder",
        "description": "Create a gentle reminder for the user (requires confirmation).",
        "parameters": {
            "type": "object",
            "properties": {
                "date": {"type": "string", "description": "YYYY-MM-DD"},
                "time": {"type": "string", "description": "HH:MM"},
                "message": {"type": "string"},
            },
            "required": ["date", "time", "message"],
        },
    },
    {
        "type": "function",
        "name": "get_reminders",
        "description": "Get upcoming reminders for the user.",
        "parameters": {"type": "object", "properties": {}},
    },
    {
        "type": "function",
        "name": "change_language",
        "description": "Switch the MindCare interface and voice language.",
        "parameters": {
            "type": "object",
            "properties": {
                "language": {"type": "string", "enum": ["en", "hi", "mr"]},
            },
            "required": ["language"],
        },
    },
    {
        "type": "function",
        "name": "navigate_to_page",
        "description": "Navigate to a MindCare screen.",
        "parameters": {
            "type": "object",
            "properties": {
                "page": {"type": "string", "enum": list(ALLOWED_PAGES.keys())},
            },
            "required": ["page"],
        },
    },
    {
        "type": "function",
        "name": "stop_speaking",
        "description": "Stop audio playback immediately.",
        "parameters": {"type": "object", "properties": {}},
    },
]


def execute_voice_tool(req: VoiceToolRequest) -> VoiceToolResponse:
    """
    Validates permissions, consent, and arguments before returning a safe,
    structured tool action for the frontend/session. Never executes arbitrary SQL.
    """
    if not req.consent_accepted:
        return VoiceToolResponse(
            ok=False,
            tool_name=req.tool_name,
            message="User wellness consent is withdrawn. Please accept consent in Settings first.",
        )

    if req.role == "caregiver" and req.tool_name in {
        "get_patient_progress",
        "get_recent_activity",
        "get_recommendations",
    }:
        if not req.linked_patient_id:
            return VoiceToolResponse(
                ok=False,
                tool_name=req.tool_name,
                message="Caregiver must be linked with an active consenting patient to view patient data.",
            )

    args = req.arguments or {}

    if req.tool_name == "start_game":
        game_id = str(args.get("game_id", "")).strip()
        if game_id not in ALLOWED_GAMES:
            return VoiceToolResponse(
                ok=False,
                tool_name=req.tool_name,
                message=f"Unknown game '{game_id}'.",
            )
        return VoiceToolResponse(
            ok=True,
            tool_name=req.tool_name,
            result={"action": "navigate", "route": f"/patient/games/{game_id}", "game_id": game_id},
            message=f"Opening {ALLOWED_GAMES[game_id]}.",
        )

    if req.tool_name == "get_available_games":
        return VoiceToolResponse(
            ok=True,
            tool_name=req.tool_name,
            result={"games": [{"id": k, "name": v} for k, v in ALLOWED_GAMES.items()]},
            message="There are 5 activities: Memory Match, Pattern Recognition, Attention Challenge, Number Sequence, and Object Recall.",
        )

    if req.tool_name in {"get_patient_progress", "get_recent_activity", "get_recommendations", "get_reminders"}:
        return VoiceToolResponse(
            ok=True,
            tool_name=req.tool_name,
            result={"action": "read_client_store", "scope": req.tool_name},
            message="Authorized to read summary.",
        )

    if req.tool_name == "create_reminder":
        date = str(args.get("date", "")).strip()
        time = str(args.get("time", "")).strip()
        message = str(args.get("message", "")).strip()
        if not date or not time or not message:
            return VoiceToolResponse(
                ok=False,
                tool_name=req.tool_name,
                message="Date, time, and reminder message are required.",
            )
        if not req.confirmed:
            return VoiceToolResponse(
                ok=True,
                tool_name=req.tool_name,
                requires_confirmation=True,
                confirmation_prompt=f"Create reminder '{message}' on {date} at {time}?",
                result={"date": date, "time": time, "message": message},
                message="Confirmation required before saving reminder.",
            )
        return VoiceToolResponse(
            ok=True,
            tool_name=req.tool_name,
            result={"action": "create_reminder", "date": date, "time": time, "message": message},
            message=f"Reminder '{message}' saved for {date} at {time}.",
        )

    if req.tool_name == "change_language":
        lang = str(args.get("language", "")).strip()
        if lang not in {"en", "hi", "mr"}:
            return VoiceToolResponse(
                ok=False,
                tool_name=req.tool_name,
                message="Supported languages are English (en), Hindi (hi), and Marathi (mr).",
            )
        return VoiceToolResponse(
            ok=True,
            tool_name=req.tool_name,
            result={"action": "change_language", "language": lang},
            message=f"Language switched to {lang}.",
        )

    if req.tool_name == "navigate_to_page":
        page = str(args.get("page", "")).strip()
        if page not in ALLOWED_PAGES:
            return VoiceToolResponse(
                ok=False,
                tool_name=req.tool_name,
                message=f"Unknown page '{page}'.",
            )
        if req.role == "patient" and page.startswith("caregiver_"):
            return VoiceToolResponse(
                ok=False,
                tool_name=req.tool_name,
                message="Caregiver pages are not accessible from a patient account.",
            )
        return VoiceToolResponse(
            ok=True,
            tool_name=req.tool_name,
            result={"action": "navigate", "route": ALLOWED_PAGES[page]},
            message=f"Navigating to {page}.",
        )

    if req.tool_name == "stop_speaking":
        return VoiceToolResponse(
            ok=True,
            tool_name=req.tool_name,
            result={"action": "stop_speaking"},
            message="Stopped speaking.",
        )

    return VoiceToolResponse(
        ok=False,
        tool_name=req.tool_name,
        message=f"Unsupported tool '{req.tool_name}'.",
    )
