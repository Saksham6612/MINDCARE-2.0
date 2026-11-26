import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useLanguage } from '@/i18n'
import { upsertReminder } from '@/services/dataService'
import {
  requestVoiceSession,
  sendVoiceTurn,
  executeValidatedVoiceTool,
  speakWithBrowserTTS,
  stopBrowserTTS,
  getBcp47Locale,
  isSpeechRecognitionSupported,
  isMicrophoneSupported,
} from '@/services/voiceService'
import type { Language } from '@/types'
import type {
  VoiceState,
  TranscriptEntry,
  PendingConfirmation,
  VoiceClientContext,
} from '@/types/voice'

interface VoiceCompanionContextValue {
  voiceState: VoiceState
  sessionMode: 'openai_realtime' | 'demo_pipeline'
  sessionNotice: string
  audioLevel: number
  transcript: TranscriptEntry[]
  errorMessage: string | null
  muted: boolean
  saveTranscript: boolean
  setSaveTranscript: (v: boolean) => void
  pendingConfirmation: PendingConfirmation | null
  guidanceEnabled: boolean
  setGuidanceEnabled: (v: boolean) => void
  startListening: () => Promise<void>
  stopListening: () => void
  retryConnection: () => Promise<void>
  sendTextMessage: (text: string) => Promise<void>
  stopSpeaking: () => void
  repeatLastResponse: () => void
  toggleMute: () => void
  endConversation: () => void
  confirmPendingAction: () => Promise<void>
  cancelPendingAction: () => void
  speakGuidance: (text: string, force?: boolean) => void
}

const VoiceCompanionContext = createContext<VoiceCompanionContextValue | undefined>(undefined)

interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort?: () => void
}

export const VoiceCompanionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth()
  const { language, setLanguage, t } = useLanguage()
  const navigate = useNavigate()

  const [voiceState, setVoiceState] = useState<VoiceState>('READY')
  const [sessionMode, setSessionMode] = useState<'openai_realtime' | 'demo_pipeline'>('demo_pipeline')
  const [sessionNotice, setSessionNotice] = useState<string>('')
  const [audioLevel, setAudioLevel] = useState(0)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [muted, setMuted] = useState(false)
  const [saveTranscript, setSaveTranscript] = useState(false)
  const [guidanceEnabled, setGuidanceEnabled] = useState(true)
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingConfirmation | null>(null)

  const lastReplyRef = useRef<string>('')
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const resultHandledRef = useRef<boolean>(false)
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const dcRef = useRef<RTCDataChannel | null>(null)
  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const rafRef = useRef<number | null>(null)

  const getCtx = useCallback((): VoiceClientContext => {
    return {
      userId: user?.id || 'anonymous',
      role: user?.role || 'patient',
      language,
      consentAccepted: user?.consent_accepted ?? true,
    }
  }, [user, language])

  const appendTranscript = useCallback(
    (speaker: 'user' | 'assistant', text: string, lang: Language) => {
      setTranscript((prev) => [
        ...prev,
        {
          id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          speaker,
          text,
          language: lang,
          timestamp: new Date().toISOString(),
        },
      ])
    },
    []
  )

  const stopAudioMonitor = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    setAudioLevel(0)
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop())
      streamRef.current = null
    }
  }, [])

  const cleanupConnections = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort?.()
        recognitionRef.current.stop()
      } catch {
        // ignore already stopped
      }
      recognitionRef.current = null
    }
    if (dcRef.current) {
      try {
        dcRef.current.close()
      } catch {
        // ignore
      }
      dcRef.current = null
    }
    if (pcRef.current) {
      try {
        pcRef.current.close()
      } catch {
        // ignore
      }
      pcRef.current = null
    }
    if (audioElRef.current) {
      audioElRef.current.srcObject = null
      audioElRef.current = null
    }
    stopAudioMonitor()
  }, [stopAudioMonitor])

  const speakText = useCallback(
    (text: string, lang: Language) => {
      lastReplyRef.current = text
      if (muted) {
        setVoiceState('READY')
        return
      }
      speakWithBrowserTTS(
        text,
        lang,
        () => setVoiceState('SPEAKING'),
        () => setVoiceState('READY'),
        () => setVoiceState('READY')
      )
    },
    [muted]
  )

  const handleToolSuggestion = useCallback(
    async (toolName: string, args: Record<string, unknown>, confirmed = false) => {
      const ctx = getCtx()
      const res = await executeValidatedVoiceTool(ctx, toolName, args, confirmed)
      if (!res.ok) {
        setErrorMessage(res.message)
        return res
      }
      if (res.requires_confirmation && res.confirmation_prompt) {
        setPendingConfirmation({
          toolName,
          prompt: res.confirmation_prompt,
          arguments: args,
        })
        return res
      }
      if (toolName === 'change_language' && typeof args.language === 'string') {
        setLanguage(args.language as Language)
      } else if (toolName === 'start_game' && typeof args.game_id === 'string') {
        navigate(`/patient/games/${args.game_id}`)
      } else if (toolName === 'navigate_to_page') {
        const route = (res.result.route as string) || '/patient'
        navigate(route)
      } else if (toolName === 'create_reminder' && confirmed && user) {
        await upsertReminder({
          user_id: user.id,
          title: String(args.message || 'Brain Activity'),
          date: String(args.date || new Date().toISOString().slice(0, 10)),
          time: String(args.time || '09:30'),
          enabled: true,
        })
      } else if (toolName === 'stop_speaking') {
        stopBrowserTTS()
      }
      return res
    },
    [getCtx, navigate, setLanguage, user]
  )

  const sendTextMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed) return
      setErrorMessage(null)
      appendTranscript('user', trimmed, language)
      setVoiceState('PROCESSING')

      try {
        const ctx = getCtx()
        const turn = await sendVoiceTurn(ctx, trimmed)
        appendTranscript('assistant', turn.reply_text, turn.detected_language)
        speakText(turn.reply_text, turn.detected_language)

        if (turn.suggested_tool) {
          await handleToolSuggestion(
            turn.suggested_tool.tool_name,
            turn.suggested_tool.arguments || {}
          )
        }
      } catch (err) {
        const msg =
          err instanceof Error && err.message === 'OFFLINE'
            ? 'Internet connection lost. Please reconnect and try again.'
            : 'Unable to reach the voice service right now. Please try again.'
        setVoiceState('ERROR')
        setErrorMessage(msg)
      }
    },
    [appendTranscript, getCtx, handleToolSuggestion, language, speakText]
  )

  const startListening = useCallback(async () => {
    setErrorMessage(null)
    stopBrowserTTS()
    cleanupConnections()

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setVoiceState('ERROR')
      setErrorMessage('Internet connection lost. Please check your connection and try again.')
      return
    }

    let session
    try {
      session = await requestVoiceSession(getCtx())
    } catch {
      setVoiceState('ERROR')
      setErrorMessage('AI service is temporarily unavailable. You can still type below.')
      return
    }

    setSessionMode(session.mode)
    setSessionNotice(session.notice)

    // Path A: OpenAI Realtime WebRTC (requires backend ephemeral token)
    if (session.mode === 'openai_realtime' && session.ephemeral_token && session.rtc_url) {
      if (!isMicrophoneSupported()) {
        setVoiceState('ERROR')
        setErrorMessage('Microphone is unavailable in this browser. Please type your message below.')
        return
      }

      let stream: MediaStream
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        streamRef.current = stream
      } catch {
        setVoiceState('ERROR')
        setErrorMessage(t.voice.micDenied)
        return
      }

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        if (AudioCtx) {
          const audioCtx = new AudioCtx()
          audioCtxRef.current = audioCtx
          const src = audioCtx.createMediaStreamSource(stream)
          const analyser = audioCtx.createAnalyser()
          analyser.fftSize = 64
          src.connect(analyser)
          const data = new Uint8Array(analyser.frequencyBinCount)
          const tick = () => {
            analyser.getByteFrequencyData(data)
            const avg = data.reduce((a, b) => a + b, 0) / Math.max(1, data.length)
            setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)))
            rafRef.current = requestAnimationFrame(tick)
          }
          tick()
        }

        const pc = new RTCPeerConnection()
        pcRef.current = pc
        const audioEl = document.createElement('audio')
        audioEl.autoplay = true
        audioEl.muted = muted
        audioElRef.current = audioEl

        pc.ontrack = (e) => {
          audioEl.srcObject = e.streams[0]
          audioEl.play().catch(() => {
            setErrorMessage('Audio playback failed. Check your device volume or use text below.')
          })
        }

        pc.onconnectionstatechange = () => {
          if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
            cleanupConnections()
            setVoiceState('ERROR')
            setErrorMessage('Voice session disconnected or expired. Tap Retry to reconnect.')
          }
        }

        stream.getTracks().forEach((tr) => pc.addTrack(tr, stream))
        const dc = pc.createDataChannel('oai-events')
        dcRef.current = dc

        dc.onmessage = async (ev) => {
          try {
            const msg = JSON.parse(ev.data)
            if (msg.type === 'input_audio_buffer.speech_started') {
              setVoiceState('LISTENING')
            } else if (msg.type === 'response.created') {
              setVoiceState('PROCESSING')
            } else if (msg.type === 'response.audio.delta') {
              setVoiceState('SPEAKING')
            } else if (msg.type === 'response.done') {
              setVoiceState('READY')
            } else if (
              msg.type === 'conversation.item.input_audio_transcription.completed' &&
              msg.transcript
            ) {
              appendTranscript('user', msg.transcript, language)
            } else if (msg.type === 'response.audio_transcript.done' && msg.transcript) {
              lastReplyRef.current = msg.transcript
              appendTranscript('assistant', msg.transcript, language)
            } else if (msg.type === 'response.function_call_arguments.done') {
              const args = msg.arguments ? JSON.parse(msg.arguments) : {}
              const toolRes = await handleToolSuggestion(msg.name, args)
              dc.send(
                JSON.stringify({
                  type: 'conversation.item.create',
                  item: {
                    type: 'function_call_output',
                    call_id: msg.call_id,
                    output: JSON.stringify(toolRes),
                  },
                })
              )
              dc.send(JSON.stringify({ type: 'response.create' }))
            }
          } catch {
            // ignore malformed data channel events
          }
        }

        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        const sdpResp = await fetch(session.rtc_url, {
          method: 'POST',
          body: offer.sdp,
          headers: {
            Authorization: `Bearer ${session.ephemeral_token}`,
            'Content-Type': 'application/sdp',
          },
        })

        if (sdpResp.ok) {
          const answerSdp = await sdpResp.text()
          await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp })
          setVoiceState('LISTENING')
          return
        }
        cleanupConnections()
      } catch {
        cleanupConnections()
        // Fall through to browser speech recognition if WebRTC fails
      }
    }

    // Path B: Browser Web Speech API (does NOT hold a competing getUserMedia stream)
    if (!isSpeechRecognitionSupported()) {
      setVoiceState('ERROR')
      setErrorMessage(
        'Speech recognition is not supported in this browser. Please type your message below.'
      )
      return
    }

    const SpeechRecCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .webkitSpeechRecognition

    if (!SpeechRecCtor) {
      setVoiceState('ERROR')
      setErrorMessage(
        'Speech recognition is not supported in this browser. Please type your message below.'
      )
      return
    }

    resultHandledRef.current = false
    const rec = new SpeechRecCtor()
    recognitionRef.current = rec
    rec.lang = getBcp47Locale(language)
    rec.interimResults = false
    rec.continuous = false

    rec.onresult = (event) => {
      resultHandledRef.current = true
      const spoken = event.results?.[0]?.[0]?.transcript || ''
      if (spoken.trim()) {
        sendTextMessage(spoken)
      } else {
        setVoiceState('ERROR')
        setErrorMessage(t.voice.noSpeech)
      }
    }

    rec.onerror = (event) => {
      resultHandledRef.current = true
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setVoiceState('ERROR')
        setErrorMessage(t.voice.micDenied)
      } else if (event.error === 'no-speech') {
        setVoiceState('ERROR')
        setErrorMessage(t.voice.noSpeech)
      } else if (event.error === 'audio-capture') {
        setVoiceState('ERROR')
        setErrorMessage('Microphone is unavailable or in use by another app. Please type below.')
      } else if (event.error === 'language-not-supported') {
        setVoiceState('ERROR')
        setErrorMessage(
          'This browser does not support voice recognition for the selected language. Please type below.'
        )
      } else if (event.error === 'network') {
        setVoiceState('ERROR')
        setErrorMessage('Network error during speech recognition. Please check your connection.')
      } else {
        setVoiceState('READY')
      }
    }

    rec.onend = () => {
      recognitionRef.current = null
      if (!resultHandledRef.current) {
        setVoiceState('READY')
      }
    }

    try {
      setVoiceState('LISTENING')
      rec.start()
    } catch {
      recognitionRef.current = null
      setVoiceState('ERROR')
      setErrorMessage('Could not start microphone listening. Please tap Retry or type below.')
    }
  }, [
    appendTranscript,
    cleanupConnections,
    getCtx,
    handleToolSuggestion,
    language,
    muted,
    sendTextMessage,
    t.voice.micDenied,
    t.voice.noSpeech,
  ])

  const stopListening = useCallback(() => {
    resultHandledRef.current = true
    cleanupConnections()
    setVoiceState('READY')
  }, [cleanupConnections])

  const retryConnection = useCallback(async () => {
    setErrorMessage(null)
    await startListening()
  }, [startListening])

  const stopSpeaking = useCallback(() => {
    stopBrowserTTS()
    if (dcRef.current && dcRef.current.readyState === 'open') {
      try {
        dcRef.current.send(JSON.stringify({ type: 'response.cancel' }))
      } catch {
        // ignore
      }
    }
    if (voiceState === 'SPEAKING') {
      setVoiceState('READY')
    }
  }, [voiceState])

  const repeatLastResponse = useCallback(() => {
    if (lastReplyRef.current) {
      speakText(lastReplyRef.current, language)
    }
  }, [language, speakText])

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m
      if (next) stopBrowserTTS()
      if (audioElRef.current) {
        audioElRef.current.muted = next
      }
      return next
    })
  }, [])

  const endConversation = useCallback(() => {
    resultHandledRef.current = true
    cleanupConnections()
    stopBrowserTTS()
    setPendingConfirmation(null)
    setErrorMessage(null)
    setVoiceState('READY')
  }, [cleanupConnections])

  const confirmPendingAction = useCallback(async () => {
    if (!pendingConfirmation) return
    const { toolName, arguments: args } = pendingConfirmation
    setPendingConfirmation(null)
    await handleToolSuggestion(toolName, args, true)
    const okMsg =
      language === 'hi'
        ? 'हो गया! मैंने आपका रिमाइंडर सहेज दिया है।'
        : language === 'mr'
        ? 'झाले! मी तुमचे स्मरणपत्र जतन केले आहे.'
        : 'Done! I have saved your reminder.'
    appendTranscript('assistant', okMsg, language)
    speakText(okMsg, language)
  }, [appendTranscript, handleToolSuggestion, language, pendingConfirmation, speakText])

  const cancelPendingAction = useCallback(() => {
    setPendingConfirmation(null)
  }, [])

  const speakGuidance = useCallback(
    (text: string, force = false) => {
      if (!guidanceEnabled && !force) return
      if (muted && !force) return
      speakWithBrowserTTS(
        text,
        language,
        () => setVoiceState('SPEAKING'),
        () => setVoiceState('READY'),
        () => setVoiceState('READY')
      )
    },
    [guidanceEnabled, language, muted]
  )

  useEffect(() => {
    const handleOffline = () => {
      cleanupConnections()
      stopBrowserTTS()
      setVoiceState('ERROR')
      setErrorMessage('Internet connection lost. Please reconnect to continue voice chat.')
    }
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('offline', handleOffline)
      cleanupConnections()
      stopBrowserTTS()
    }
  }, [cleanupConnections])

  return (
    <VoiceCompanionContext.Provider
      value={{
        voiceState,
        sessionMode,
        sessionNotice,
        audioLevel,
        transcript,
        errorMessage,
        muted,
        saveTranscript,
        setSaveTranscript,
        pendingConfirmation,
        guidanceEnabled,
        setGuidanceEnabled,
        startListening,
        stopListening,
        retryConnection,
        sendTextMessage,
        stopSpeaking,
        repeatLastResponse,
        toggleMute,
        endConversation,
        confirmPendingAction,
        cancelPendingAction,
        speakGuidance,
      }}
    >
      {children}
    </VoiceCompanionContext.Provider>
  )
}

export function useVoiceCompanion() {
  const ctx = useContext(VoiceCompanionContext)
  if (!ctx) {
    throw new Error('useVoiceCompanion must be used within VoiceCompanionProvider')
  }
  return ctx
}
