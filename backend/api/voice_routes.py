from fastapi import APIRouter

from schemas.voice_schemas import (
    VoiceLogRequest,
    VoiceSessionRequest,
    VoiceSessionResponse,
    VoiceToolRequest,
    VoiceToolResponse,
    VoiceTurnRequest,
    VoiceTurnResponse,
)
from services.voice_service import (
    LANGUAGE_PROVIDERS,
    create_voice_session,
    process_voice_turn,
    record_voice_log,
)
from services.voice_tools import execute_voice_tool

voice_router = APIRouter(prefix="/api/voice", tags=["voice"])


@voice_router.get("/providers")
def get_voice_providers():
    return {"languages": LANGUAGE_PROVIDERS}


@voice_router.post("/session", response_model=VoiceSessionResponse)
async def create_session(payload: VoiceSessionRequest):
    return await create_voice_session(payload)


@voice_router.post("/turn", response_model=VoiceTurnResponse)
def voice_turn(payload: VoiceTurnRequest):
    return process_voice_turn(payload)


@voice_router.post("/tools/execute", response_model=VoiceToolResponse)
def run_voice_tool(payload: VoiceToolRequest):
    return execute_voice_tool(payload)


@voice_router.post("/logs")
def save_voice_log(payload: VoiceLogRequest):
    data = payload.model_dump()
    if not payload.save_transcript:
        data["transcript_summary"] = None
    return record_voice_log(data)
