import os
from typing import Any, Dict, List
import httpx

from schemas.voice_schemas import (
    VoiceLanguage,
    VoiceSessionRequest,
    VoiceSessionResponse,
    VoiceTurnRequest,
    VoiceTurnResponse,
)
from services.voice_prompt import build_mindcare_system_prompt
from services.voice_tools import OPENAI_REALTIME_TOOLS

REALTIME_MODEL = os.getenv("OPENAI_REALTIME_MODEL", "gpt-4o-realtime-preview")
REALTIME_VOICE = os.getenv("OPENAI_REALTIME_VOICE", "alloy")

# Honest provider capability matrix for Indian languages
LANGUAGE_PROVIDERS: Dict[str, Dict[str, Any]] = {
    "en": {
        "name": "English (India)",
        "bcp47": "en-IN",
        "realtime_supported": True,
        "web_speech_stt": "en-IN",
        "web_speech_tts": "en-IN",
        "recommended_indian_providers": ["OpenAI Realtime / Whisper", "Google Cloud STT/TTS", "Azure Speech"],
    },
    "hi": {
        "name": "Hindi (हिन्दी)",
        "bcp47": "hi-IN",
        "realtime_supported": True,
        "web_speech_stt": "hi-IN",
        "web_speech_tts": "hi-IN",
        "recommended_indian_providers": ["OpenAI Whisper / Realtime", "Sarvam AI Bulbul/Saarika", "Google Cloud hi-IN"],
    },
    "mr": {
        "name": "Marathi (मराठी)",
        "bcp47": "mr-IN",
        "realtime_supported": "partial_via_multilingual_prompt_verify_voice",
        "web_speech_stt": "mr-IN",
        "web_speech_tts": "mr-IN",
        "recommended_indian_providers": ["Sarvam AI", "Google Cloud mr-IN", "Azure mr-IN"],
        "note": "Browser Web Speech API mr-IN availability varies by OS/browser; fallback text input is always enabled.",
    },
}

_VOICE_LOGS: List[Dict[str, Any]] = []


async def create_voice_session(req: VoiceSessionRequest) -> VoiceSessionResponse:
    """
    Creates a short-lived OpenAI Realtime ephemeral token when OPENAI_API_KEY is set.
    Never exposes OPENAI_API_KEY to the frontend.
    Falls back to clearly labelled demo_pipeline when credentials are absent.
    """
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    system_prompt = build_mindcare_system_prompt(req.language)

    fallback_notice = (
        "OPENAI_API_KEY not configured on backend. Running in Voice Demo Pipeline mode "
        "(browser STT/TTS + backend tool routing)."
    )

    if api_key:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/realtime/sessions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": REALTIME_MODEL,
                        "voice": REALTIME_VOICE,
                        "instructions": system_prompt,
                        "tools": OPENAI_REALTIME_TOOLS,
                        "input_audio_transcription": {"model": "whisper-1"},
                    },
                )
            if resp.status_code == 200:
                data = resp.json()
                client_secret = data.get("client_secret", {})
                return VoiceSessionResponse(
                    mode="openai_realtime",
                    model=REALTIME_MODEL,
                    voice=REALTIME_VOICE,
                    language=req.language,
                    ephemeral_token=client_secret.get("value"),
                    expires_at=client_secret.get("expires_at"),
                    rtc_url=f"https://api.openai.com/v1/realtime?model={REALTIME_MODEL}",
                    system_prompt=system_prompt,
                    tools=OPENAI_REALTIME_TOOLS,
                    notice="Connected via secure ephemeral OpenAI Realtime session.",
                )
            fallback_notice = (
                f"OpenAI Realtime session creation returned HTTP {resp.status_code}. "
                "Fell back to Voice Demo Pipeline mode."
            )
        except Exception:
            fallback_notice = (
                "Could not reach OpenAI Realtime API. Fell back to Voice Demo Pipeline mode."
            )

    return VoiceSessionResponse(
        mode="demo_pipeline",
        model="mindcare-local-pipeline",
        voice="browser-speech-synthesis",
        language=req.language,
        system_prompt=system_prompt,
        tools=OPENAI_REALTIME_TOOLS,
        notice=fallback_notice,
    )


def process_voice_turn(req: VoiceTurnRequest) -> VoiceTurnResponse:
    """
    Processes a conversational turn when using the extensible HTTP STT -> AI -> TTS pipeline
    or Demo Pipeline. Detects language intent and maps clear requests to MindCare tools.
    """
    text = req.transcript.strip()
    lower = text.lower()
    lang: VoiceLanguage = req.language

    # Simple script detection for Hindi/Marathi Devanagari vs English
    has_devanagari = any("\u0900" <= ch <= "\u097f" for ch in text)
    if has_devanagari and lang == "en":
        if any(w in text for w in ["मराठी", "खेळ", "स्मरण", "तुमची", "माझी"]):
            lang = "mr"
        else:
            lang = "hi"

    # Explicit language switch requests
    if any(w in lower for w in ["hindi", "हिंदी", "हिन्दी"]):
        return VoiceTurnResponse(
            reply_text="ठीक है, अब मैं आपसे हिन्दी में बात करूँगा। आज आप कौन-सी गतिविधि करना चाहेंगे?",
            detected_language="hi",
            suggested_tool={"tool_name": "change_language", "arguments": {"language": "hi"}},
            mode="demo_pipeline",
        )
    if any(w in lower for w in ["marathi", "मराठी"]):
        return VoiceTurnResponse(
            reply_text="नक्कीच! आता मी तुमच्याशी मराठीत बोलेन. आज तुम्हाला कोणता खेळ खेळायला आवडेल?",
            detected_language="mr",
            suggested_tool={"tool_name": "change_language", "arguments": {"language": "mr"}},
            mode="demo_pipeline",
        )
    if "english" in lower:
        return VoiceTurnResponse(
            reply_text="Certainly! I will speak with you in English. Would you like to start a brain activity?",
            detected_language="en",
            suggested_tool={"tool_name": "change_language", "arguments": {"language": "en"}},
            mode="demo_pipeline",
        )

    # Game launch intents
    game_map = {
        "memory": "memory-match",
        "मेमोरी": "memory-match",
        "मेमरी": "memory-match",
        "pattern": "pattern-recognition",
        "पैटर्न": "pattern-recognition",
        "पॅटर्न": "pattern-recognition",
        "attention": "attention-challenge",
        "ध्यान": "attention-challenge",
        "लक्ष": "attention-challenge",
        "number": "number-sequence",
        "संख्या": "number-sequence",
        "object": "object-recall",
        "वस्तु": "object-recall",
        "वस्तू": "object-recall",
    }
    for kw, slug in game_map.items():
        if kw in lower or kw in text:
            replies = {
                "en": f"Let's open {slug.replace('-', ' ')}. I am ready to guide you whenever you like.",
                "hi": f"चलिए {slug.replace('-', ' ')} खोलते हैं। मैं आपके साथ हूँ।",
                "mr": f"चला {slug.replace('-', ' ')} सुरू करूया. मी तुमच्या सोबत आहे.",
            }
            return VoiceTurnResponse(
                reply_text=replies[lang],
                detected_language=lang,
                suggested_tool={"tool_name": "start_game", "arguments": {"game_id": slug}},
                mode="demo_pipeline",
            )

    # Progress / Recommendations / Reminders
    if any(w in lower or w in text for w in ["progress", "प्रगति", "प्रगती"]):
        replies = {
            "en": "Let's look at your progress page together.",
            "hi": "आइए आपकी प्रगति देखते हैं।",
            "mr": "चला तुमची प्रगती पाहूया.",
        }
        return VoiceTurnResponse(
            reply_text=replies[lang],
            detected_language=lang,
            suggested_tool={"tool_name": "navigate_to_page", "arguments": {"page": "progress"}},
            mode="demo_pipeline",
        )

    if any(w in lower or w in text for w in ["remind", "reminder", "रिमाइंडर", "स्मरणपत्र"]):
        replies = {
            "en": "I can help set a reminder. Please confirm the date, time, and message.",
            "hi": "मैं रिमाइंडर सेट करने में मदद कर सकता हूँ। कृपया समय और संदेश की पुष्टि करें।",
            "mr": "मी स्मरणपत्र ठेवण्यास मदत करू शकतो. कृपया वेळ आणि संदेश निश्चित करा.",
        }
        return VoiceTurnResponse(
            reply_text=replies[lang],
            detected_language=lang,
            suggested_tool={
                "tool_name": "create_reminder",
                "arguments": {"date": "2026-11-27", "time": "09:30", "message": "Morning Brain Activity"},
            },
            mode="demo_pipeline",
        )

    default_replies = {
        "en": "I am here with you. You can ask me to start Memory Match, check your progress, set a reminder, or switch to Hindi or Marathi.",
        "hi": "मैं आपकी मदद के लिए यहाँ हूँ। आप मुझसे मेमोरी मैच शुरू करने, प्रगति देखने, या रिमाइंडर लगाने के लिए कह सकते हैं।",
        "mr": "मी तुमच्या मदतीसाठी येथे आहे. तुम्ही मला मेमरी मॅच सुरू करायला, प्रगती दाखवायला किंवा स्मरणपत्र ठेवायला सांगू शकता.",
    }
    return VoiceTurnResponse(
        reply_text=default_replies[lang],
        detected_language=lang,
        mode="demo_pipeline",
    )


def record_voice_log(entry: Dict[str, Any]) -> Dict[str, Any]:
    """Stores metadata only (never raw microphone audio)."""
    _VOICE_LOGS.append(entry)
    return {"saved": True, "count": len(_VOICE_LOGS)}
