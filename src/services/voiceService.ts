import type { Language } from '@/types'
import type {
  VoiceSessionConfig,
  VoiceToolExecutionResult,
  VoiceClientContext,
} from '@/types/voice'

const AI_API_URL = (import.meta.env.VITE_AI_API_URL as string | undefined) || ''

const BCP47_MAP: Record<Language, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
}

export function getBcp47Locale(lang: Language): string {
  return BCP47_MAP[lang] || 'en-IN'
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false
  const win = window as unknown as {
    SpeechRecognition?: unknown
    webkitSpeechRecognition?: unknown
  }
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition)
}

export function isMicrophoneSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function')
  )
}

export async function requestVoiceSession(
  ctx: VoiceClientContext
): Promise<VoiceSessionConfig> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('OFFLINE')
  }

  if (AI_API_URL) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 4000)
      const res = await fetch(`${AI_API_URL}/api/voice/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          user_id: ctx.userId,
          role: ctx.role,
          language: ctx.language,
          consent_accepted: ctx.consentAccepted,
        }),
      })
      clearTimeout(timer)
      if (res.ok) {
        return (await res.json()) as VoiceSessionConfig
      }
    } catch {
      // Backend unavailable; fall back to local demo pipeline
    }
  }

  return {
    mode: 'demo_pipeline',
    model: 'browser-speech-demo',
    voice: 'browser-tts',
    language: ctx.language,
    system_prompt: 'MindCare Companion local demo pipeline.',
    notice:
      'Voice Demo Mode: Using browser speech recognition/synthesis. Connect FastAPI + OPENAI_API_KEY in .env for OpenAI Realtime WebRTC.',
  }
}

export async function sendVoiceTurn(
  ctx: VoiceClientContext,
  transcript: string
): Promise<{
  reply_text: string
  detected_language: Language
  suggested_tool?: { tool_name: string; arguments: Record<string, unknown> }
}> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('OFFLINE')
  }

  if (AI_API_URL) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 5000)
      const res = await fetch(`${AI_API_URL}/api/voice/turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          user_id: ctx.userId,
          role: ctx.role,
          language: ctx.language,
          transcript,
          consent_accepted: ctx.consentAccepted,
        }),
      })
      clearTimeout(timer)
      if (res.ok) {
        return await res.json()
      }
    } catch {
      // Fall back to local deterministic intent handler
    }
  }

  return localVoiceTurnFallback(ctx.language, transcript)
}

function localVoiceTurnFallback(lang: Language, transcript: string) {
  const lower = transcript.toLowerCase()

  if (lower.includes('hindi') || transcript.includes('हिंदी') || transcript.includes('हिन्दी')) {
    return {
      reply_text: 'ठीक है, अब मैं आपसे हिन्दी में बात करूँगा। आज आप कौन-सा खेल खेलना चाहेंगे?',
      detected_language: 'hi' as Language,
      suggested_tool: { tool_name: 'change_language', arguments: { language: 'hi' } },
    }
  }
  if (lower.includes('marathi') || transcript.includes('मराठी')) {
    return {
      reply_text: 'नक्कीच! आता मी तुमच्याशी मराठीत बोलेन. आज तुम्हाला कोणता उपक्रम करायचा आहे?',
      detected_language: 'mr' as Language,
      suggested_tool: { tool_name: 'change_language', arguments: { language: 'mr' } },
    }
  }
  if (lower.includes('english')) {
    return {
      reply_text: 'Certainly! I will speak with you in English. Would you like to start a game?',
      detected_language: 'en' as Language,
      suggested_tool: { tool_name: 'change_language', arguments: { language: 'en' } },
    }
  }

  const gameMap: Record<string, string> = {
    memory: 'memory-match',
    मेमोरी: 'memory-match',
    मेमरी: 'memory-match',
    pattern: 'pattern-recognition',
    पैटर्न: 'pattern-recognition',
    पॅटर्न: 'pattern-recognition',
    attention: 'attention-challenge',
    ध्यान: 'attention-challenge',
    लक्ष: 'attention-challenge',
    number: 'number-sequence',
    संख्या: 'number-sequence',
    object: 'object-recall',
    वस्तु: 'object-recall',
    वस्तू: 'object-recall',
  }

  for (const [kw, slug] of Object.entries(gameMap)) {
    if (lower.includes(kw) || transcript.includes(kw)) {
      const replies: Record<Language, string> = {
        en: `Opening ${slug.replace('-', ' ')}. Take your time and enjoy!`,
        hi: `चलिए ${slug.replace('-', ' ')} खोलते हैं। आराम से खेलें!`,
        mr: `चला ${slug.replace('-', ' ')} सुरू करूया. निवांतपणे खेळा!`,
      }
      return {
        reply_text: replies[lang],
        detected_language: lang,
        suggested_tool: { tool_name: 'start_game', arguments: { game_id: slug } },
      }
    }
  }

  if (lower.includes('progress') || transcript.includes('प्रगति') || transcript.includes('प्रगती')) {
    const replies: Record<Language, string> = {
      en: 'Opening your progress page so you can see your recent activities.',
      hi: 'आपकी प्रगति दिखाने के लिए प्रगति पृष्ठ खोल रहा हूँ।',
      mr: 'तुमची प्रगती पाहण्यासाठी प्रगती पृष्ठ उघडत आहे.',
    }
    return {
      reply_text: replies[lang],
      detected_language: lang,
      suggested_tool: { tool_name: 'navigate_to_page', arguments: { page: 'progress' } },
    }
  }

  if (lower.includes('remind') || transcript.includes('रिमाइंडर') || transcript.includes('स्मरणपत्र')) {
    const replies: Record<Language, string> = {
      en: 'I can set a reminder for you. Please confirm if you would like me to save it.',
      hi: 'मैं रिमाइंडर लगा सकता हूँ। कृपया पुष्टि करें।',
      mr: 'मी स्मरणपत्र ठेवू शकतो. कृपया पुष्टी करा.',
    }
    return {
      reply_text: replies[lang],
      detected_language: lang,
      suggested_tool: {
        tool_name: 'create_reminder',
        arguments: {
          date: new Date().toISOString().slice(0, 10),
          time: '09:30',
          message: 'Morning Brain Activity',
        },
      },
    }
  }

  const defaults: Record<Language, string> = {
    en: 'I am here to help. You can say "Start Memory Match", "Show my progress", "Set a reminder", or "Switch to Hindi".',
    hi: 'मैं आपकी मदद के लिए यहाँ हूँ। आप कह सकते हैं "मेमोरी मैच शुरू करें", "मेरी प्रगति दिखाएं", या "मराठी में बात करें"।',
    mr: 'मी तुमच्या मदतीसाठी येथे आहे. तुम्ही म्हणू शकता "मेमरी मॅच सुरू करा", "माझी प्रगती दाखवा", किंवा "हिंदीत बोला".',
  }
  return { reply_text: defaults[lang], detected_language: lang }
}

export async function executeValidatedVoiceTool(
  ctx: VoiceClientContext,
  toolName: string,
  args: Record<string, unknown>,
  confirmed = false
): Promise<VoiceToolExecutionResult> {
  if (AI_API_URL) {
    try {
      const res = await fetch(`${AI_API_URL}/api/voice/tools/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: ctx.userId,
          role: ctx.role,
          consent_accepted: ctx.consentAccepted,
          linked_patient_id: ctx.linkedPatientId,
          tool_name: toolName,
          arguments: args,
          confirmed,
        }),
      })
      if (res.ok) {
        return (await res.json()) as VoiceToolExecutionResult
      }
    } catch {
      // Fallback to local validation
    }
  }

  if (!ctx.consentAccepted) {
    return {
      ok: false,
      tool_name: toolName,
      requires_confirmation: false,
      result: {},
      message: 'Please accept wellness consent in Settings before using voice tools.',
    }
  }

  if (toolName === 'create_reminder' && !confirmed) {
    return {
      ok: true,
      tool_name: toolName,
      requires_confirmation: true,
      confirmation_prompt: `Save reminder "${String(args.message || 'Brain Activity')}" on ${String(
        args.date || ''
      )} at ${String(args.time || '')}?`,
      result: args,
      message: 'Confirmation required.',
    }
  }

  return {
    ok: true,
    tool_name: toolName,
    requires_confirmation: false,
    result: { ...args, action: toolName },
    message: 'Action validated.',
  }
}

let activeTtsTimer: ReturnType<typeof setTimeout> | null = null

export function speakWithBrowserTTS(
  text: string,
  lang: Language,
  onStart?: () => void,
  onEnd?: () => void,
  onError?: () => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onError?.()
    return
  }

  if (activeTtsTimer) {
    clearTimeout(activeTtsTimer)
    activeTtsTimer = null
  }

  window.speechSynthesis.cancel()

  const utterance = new SpeechSynthesisUtterance(text)
  const targetLocale = getBcp47Locale(lang)
  utterance.lang = targetLocale
  utterance.rate = 0.92
  utterance.pitch = 1.0

  const voices = window.speechSynthesis.getVoices()
  const matched =
    voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(lang))
  if (matched) {
    utterance.voice = matched
  }

  let finished = false
  const finish = (cb?: () => void) => {
    if (finished) return
    finished = true
    if (activeTtsTimer) {
      clearTimeout(activeTtsTimer)
      activeTtsTimer = null
    }
    cb?.()
  }

  utterance.onstart = () => onStart?.()
  utterance.onend = () => finish(onEnd)
  utterance.onerror = () => finish(onError)

  // Safety timeout so SPEAKING state never hangs if browser drops onend
  const maxDurationMs = Math.max(6000, text.length * 140)
  activeTtsTimer = setTimeout(() => finish(onEnd), maxDurationMs)

  onStart?.()
  window.speechSynthesis.speak(utterance)
}

export function stopBrowserTTS(): void {
  if (activeTtsTimer) {
    clearTimeout(activeTtsTimer)
    activeTtsTimer = null
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}
