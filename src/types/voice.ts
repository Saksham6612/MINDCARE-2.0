import type { Language, UserRole } from './index'

export type VoiceState = 'READY' | 'LISTENING' | 'PROCESSING' | 'SPEAKING' | 'ERROR'

export interface TranscriptEntry {
  id: string
  speaker: 'user' | 'assistant'
  text: string
  language: Language
  timestamp: string
}

export interface PendingConfirmation {
  toolName: string
  prompt: string
  arguments: Record<string, unknown>
}

export interface VoiceSessionConfig {
  mode: 'openai_realtime' | 'demo_pipeline'
  model: string
  voice: string
  language: Language
  ephemeral_token?: string | null
  rtc_url?: string | null
  system_prompt: string
  notice: string
}

export interface VoiceToolExecutionResult {
  ok: boolean
  tool_name: string
  requires_confirmation: boolean
  confirmation_prompt?: string | null
  result: Record<string, unknown>
  message: string
}

export interface VoiceClientContext {
  userId: string
  role: UserRole
  language: Language
  consentAccepted: boolean
  linkedPatientId?: string
}
