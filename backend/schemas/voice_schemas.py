from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

VoiceLanguage = Literal["en", "hi", "mr"]
UserRole = Literal["patient", "caregiver"]


class VoiceSessionRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    role: UserRole = "patient"
    language: VoiceLanguage = "en"
    consent_accepted: bool = True


class VoiceSessionResponse(BaseModel):
    mode: Literal["openai_realtime", "demo_pipeline"]
    model: str
    voice: str
    language: VoiceLanguage
    ephemeral_token: Optional[str] = None
    expires_at: Optional[int] = None
    rtc_url: Optional[str] = None
    system_prompt: str
    tools: List[Dict[str, Any]]
    notice: str


class VoiceToolRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    role: UserRole = "patient"
    consent_accepted: bool = True
    linked_patient_id: Optional[str] = None
    tool_name: str = Field(..., min_length=1)
    arguments: Dict[str, Any] = Field(default_factory=dict)
    confirmed: bool = False


class VoiceToolResponse(BaseModel):
    ok: bool
    tool_name: str
    requires_confirmation: bool = False
    confirmation_prompt: Optional[str] = None
    result: Dict[str, Any] = Field(default_factory=dict)
    message: str


class VoiceTurnRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    role: UserRole = "patient"
    language: VoiceLanguage = "en"
    transcript: str = Field(..., min_length=1)
    consent_accepted: bool = True


class VoiceTurnResponse(BaseModel):
    reply_text: str
    detected_language: VoiceLanguage
    suggested_tool: Optional[Dict[str, Any]] = None
    mode: Literal["openai_chat", "demo_pipeline"]


class VoiceLogRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    language: VoiceLanguage = "en"
    duration_seconds: int = Field(default=0, ge=0)
    save_transcript: bool = False
    transcript_summary: Optional[str] = None
    error_code: Optional[str] = None
