export type UserRole = 'patient' | 'caregiver'
export type Language = 'en' | 'hi' | 'mr'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type GameSlug =
  | 'memory-match'
  | 'pattern-recognition'
  | 'attention-challenge'
  | 'number-sequence'
  | 'object-recall'

export interface UserProfile {
  id: string
  email: string
  full_name: string
  role: UserRole
  language: Language
  daily_goal: number
  large_text?: boolean
  reduced_motion?: boolean
  consent_accepted: boolean
  consent_updated_at: string
  link_code?: string
  created_at: string
}

export interface PatientCaregiverLink {
  id: string
  patient_id: string
  patient_name: string
  caregiver_id: string
  caregiver_name: string
  status: 'active' | 'revoked'
  can_view_activity: boolean
  can_view_ai_insights: boolean
  can_manage_reminders: boolean
  created_at: string
}

export interface GameMetadata {
  slug: GameSlug
  category: 'memory' | 'logic' | 'attention' | 'numeracy'
  defaultDifficulty: Difficulty
  estimatedMinutes: number
}

export interface GameSession {
  id: string
  patient_id: string
  game_slug: GameSlug
  started_at: string
  completed_at: string
  score: number
  accuracy: number // 0 - 100
  response_time_ms: number
  attempts: number
  difficulty: Difficulty
  is_demo?: boolean
}

export interface Reminder {
  id: string
  user_id: string
  title: string
  notes?: string
  date: string // YYYY-MM-DD
  time: string // HH:MM
  enabled: boolean
  created_at: string
  updated_at: string
}

export interface AIRecommendation {
  recommended_game: GameSlug
  difficulty: Difficulty
  observed: string
  why_it_matters: string
  next_step: string
  mode: 'baseline' | 'ml_model'
  model_version: string
  is_demo?: boolean
}

export interface AnomalyEvent {
  id: string
  patient_id: string
  metric: 'accuracy' | 'response_time' | 'frequency'
  pattern_detected: boolean
  severity: 'info' | 'review'
  description: string
  baseline_value: number
  observed_value: number
  session_ids: string[]
  requires_review: boolean
  reviewed: boolean
  detected_at: string
  mode: 'statistical_baseline' | 'isolation_forest'
}
