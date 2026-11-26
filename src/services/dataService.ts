import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import {
  DEMO_PATIENT_PROFILE,
  DEMO_CAREGIVER_PROFILE,
  DEMO_SESSIONS,
  DEMO_REMINDERS,
  DEMO_LINKS,
} from './demoData'
import type {
  UserProfile,
  GameSession,
  Reminder,
  PatientCaregiverLink,
  AIRecommendation,
  AnomalyEvent,
  GameSlug,
  Difficulty,
} from '@/types'

const STORAGE_KEYS = {
  PROFILES: 'mindcare_demo_profiles',
  SESSIONS: 'mindcare_demo_sessions',
  REMINDERS: 'mindcare_demo_reminders',
  LINKS: 'mindcare_demo_links',
  REVIEWED_ANOMALIES: 'mindcare_reviewed_anomalies',
}

const AI_API_URL = (import.meta.env.VITE_AI_API_URL as string | undefined) || ''

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback))
      return fallback
    }
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeLS<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

export function initDemoStorage() {
  readLS<UserProfile[]>(STORAGE_KEYS.PROFILES, [DEMO_PATIENT_PROFILE, DEMO_CAREGIVER_PROFILE])
  readLS<GameSession[]>(STORAGE_KEYS.SESSIONS, DEMO_SESSIONS)
  readLS<Reminder[]>(STORAGE_KEYS.REMINDERS, DEMO_REMINDERS)
  readLS<PatientCaregiverLink[]>(STORAGE_KEYS.LINKS, DEMO_LINKS)
}

export async function getSessionsForPatient(patientId: string): Promise<GameSession[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('game_sessions')
      .select('*')
      .eq('patient_id', patientId)
      .order('completed_at', { ascending: false })
    if (!error && data) {
      return data.map((row) => ({
        id: row.id,
        patient_id: row.patient_id,
        game_slug: row.game_slug as GameSlug,
        started_at: row.started_at,
        completed_at: row.completed_at,
        score: row.score,
        accuracy: Number(row.accuracy),
        response_time_ms: Number(row.response_time),
        attempts: row.attempts,
        difficulty: row.difficulty as Difficulty,
      }))
    }
  }

  const all = readLS<GameSession[]>(STORAGE_KEYS.SESSIONS, DEMO_SESSIONS)
  return all
    .filter((s) => s.patient_id === patientId)
    .sort((a, b) => new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime())
}

export async function saveGameSession(
  session: Omit<GameSession, 'id'>
): Promise<GameSession> {
  const newSession: GameSession = {
    ...session,
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('game_sessions')
      .insert({
        patient_id: session.patient_id,
        game_slug: session.game_slug,
        started_at: session.started_at,
        completed_at: session.completed_at,
        score: session.score,
        accuracy: session.accuracy,
        response_time: session.response_time_ms,
        attempts: session.attempts,
        difficulty: session.difficulty,
      })
      .select()
      .single()
    if (!error && data) {
      return { ...newSession, id: data.id }
    }
  }

  const all = readLS<GameSession[]>(STORAGE_KEYS.SESSIONS, DEMO_SESSIONS)
  writeLS(STORAGE_KEYS.SESSIONS, [newSession, ...all])
  return newSession
}

export async function getRemindersForUser(userId: string): Promise<Reminder[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: true })
    if (!error && data) {
      return data as Reminder[]
    }
  }

  const all = readLS<Reminder[]>(STORAGE_KEYS.REMINDERS, DEMO_REMINDERS)
  return all
    .filter((r) => r.user_id === userId)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
}

export async function upsertReminder(
  reminder: Omit<Reminder, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<Reminder> {
  const now = new Date().toISOString()

  if (isSupabaseConfigured && supabase) {
    if (reminder.id) {
      const { data, error } = await supabase
        .from('reminders')
        .update({
          title: reminder.title,
          notes: reminder.notes,
          date: reminder.date,
          time: reminder.time,
          enabled: reminder.enabled,
          updated_at: now,
        })
        .eq('id', reminder.id)
        .select()
        .single()
      if (!error && data) return data as Reminder
    } else {
      const { data, error } = await supabase
        .from('reminders')
        .insert({
          user_id: reminder.user_id,
          title: reminder.title,
          notes: reminder.notes,
          date: reminder.date,
          time: reminder.time,
          enabled: reminder.enabled,
        })
        .select()
        .single()
      if (!error && data) return data as Reminder
    }
  }

  const all = readLS<Reminder[]>(STORAGE_KEYS.REMINDERS, DEMO_REMINDERS)
  if (reminder.id) {
    const updated = all.map((r) =>
      r.id === reminder.id ? { ...r, ...reminder, updated_at: now } : r
    )
    writeLS(STORAGE_KEYS.REMINDERS, updated)
    return updated.find((r) => r.id === reminder.id)!
  } else {
    const created: Reminder = {
      ...reminder,
      id: `rem-${Date.now()}`,
      created_at: now,
      updated_at: now,
    }
    writeLS(STORAGE_KEYS.REMINDERS, [...all, created])
    return created
  }
}

export async function deleteReminder(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('reminders').delete().eq('id', id)
  }
  const all = readLS<Reminder[]>(STORAGE_KEYS.REMINDERS, DEMO_REMINDERS)
  writeLS(
    STORAGE_KEYS.REMINDERS,
    all.filter((r) => r.id !== id)
  )
}

export async function getCaregiverLinks(userId: string, role: 'patient' | 'caregiver'): Promise<PatientCaregiverLink[]> {
  if (isSupabaseConfigured && supabase) {
    const col = role === 'patient' ? 'patient_id' : 'caregiver_id'
    const { data, error } = await supabase
      .from('patient_caregiver_links')
      .select('*')
      .eq(col, userId)
      .eq('status', 'active')
    if (!error && data) return data as PatientCaregiverLink[]
  }

  const all = readLS<PatientCaregiverLink[]>(STORAGE_KEYS.LINKS, DEMO_LINKS)
  return all.filter((l) => l.status === 'active' && (role === 'patient' ? l.patient_id === userId : l.caregiver_id === userId))
}

export async function linkCaregiverWithCode(
  caregiver: UserProfile,
  code: string
): Promise<{ success: boolean; message: string; link?: PatientCaregiverLink }> {
  const normalized = code.trim().toUpperCase()
  if (!normalized) return { success: false, message: 'Please enter a valid consent code.' }

  const profiles = readLS<UserProfile[]>(STORAGE_KEYS.PROFILES, [
    DEMO_PATIENT_PROFILE,
    DEMO_CAREGIVER_PROFILE,
  ])
  const patient = profiles.find((p) => p.role === 'patient' && p.link_code === normalized)
  if (!patient) {
    return { success: false, message: 'No patient found with that consent code.' }
  }

  const existing = readLS<PatientCaregiverLink[]>(STORAGE_KEYS.LINKS, DEMO_LINKS)
  const already = existing.find(
    (l) => l.patient_id === patient.id && l.caregiver_id === caregiver.id && l.status === 'active'
  )
  if (already) return { success: true, message: 'Already linked.', link: already }

  const newLink: PatientCaregiverLink = {
    id: `link-${Date.now()}`,
    patient_id: patient.id,
    patient_name: patient.full_name,
    caregiver_id: caregiver.id,
    caregiver_name: caregiver.full_name,
    status: 'active',
    can_view_activity: true,
    can_view_ai_insights: true,
    can_manage_reminders: true,
    created_at: new Date().toISOString(),
  }
  writeLS(STORAGE_KEYS.LINKS, [...existing, newLink])
  return { success: true, message: `Linked with ${patient.full_name}`, link: newLink }
}

export async function revokeCaregiverLink(linkId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('patient_caregiver_links').update({ status: 'revoked' }).eq('id', linkId)
  }
  const all = readLS<PatientCaregiverLink[]>(STORAGE_KEYS.LINKS, DEMO_LINKS)
  writeLS(
    STORAGE_KEYS.LINKS,
    all.map((l) => (l.id === linkId ? { ...l, status: 'revoked' } : l))
  )
}

/**
 * Calls FastAPI POST /api/recommendations; falls back to transparent local baseline if FastAPI is offline.
 */
export async function fetchRecommendations(sessions: GameSession[]): Promise<AIRecommendation[]> {
  if (AI_API_URL) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 2500)
      const res = await fetch(`${AI_API_URL}/api/recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          sessions: sessions.map((s) => ({
            game_slug: s.game_slug,
            accuracy: s.accuracy,
            response_time_ms: s.response_time_ms,
            attempts: s.attempts,
            difficulty: s.difficulty,
            completed_at: s.completed_at,
          })),
        }),
      })
      clearTimeout(timer)
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.recommendations)) {
          return data.recommendations as AIRecommendation[]
        }
      }
    } catch {
      // FastAPI not running locally; fall back to local transparent baseline
    }
  }

  return computeLocalBaselineRecommendations(sessions)
}

function computeLocalBaselineRecommendations(sessions: GameSession[]): AIRecommendation[] {
  if (sessions.length === 0) {
    return [
      {
        recommended_game: 'memory-match',
        difficulty: 'easy',
        observed: 'No completed sessions recorded yet.',
        why_it_matters: 'Starting with a gentle, familiar activity helps build a comfortable routine.',
        next_step: 'Try Memory Match on Easy (4 pairs) for 3–4 minutes.',
        mode: 'baseline',
        model_version: 'baseline-v1.0-local',
        is_demo: true,
      },
    ]
  }

  const latest = sessions[0]
  const recs: AIRecommendation[] = []

  // Rule 1: If recent accuracy < 75% at medium/hard, suggest stepping down to easy
  const lowerAccuracySession = sessions.find((s) => s.accuracy < 75)
  if (lowerAccuracySession) {
    recs.push({
      recommended_game: lowerAccuracySession.game_slug,
      difficulty: 'easy',
      observed: `Recent ${lowerAccuracySession.game_slug.replace('-', ' ')} session had ${Math.round(
        lowerAccuracySession.accuracy
      )}% accuracy.`,
      why_it_matters: 'Practicing at a gentler pace builds confidence and reduces frustration.',
      next_step: `Play ${lowerAccuracySession.game_slug.replace('-', ' ')} on Easy difficulty.`,
      mode: 'baseline',
      model_version: 'baseline-v1.0-local',
      is_demo: sessions.some((s) => s.is_demo),
    })
  }

  // Rule 2: Suggest a game not played recently
  const allSlugs: GameSlug[] = [
    'memory-match',
    'pattern-recognition',
    'attention-challenge',
    'number-sequence',
    'object-recall',
  ]
  const recentSlugs = new Set(sessions.slice(0, 3).map((s) => s.game_slug))
  const unplayed = allSlugs.find((g) => !recentSlugs.has(g)) || 'pattern-recognition'

  if (unplayed !== recs[0]?.recommended_game) {
    const nextDiff: Difficulty = latest.accuracy >= 88 && latest.difficulty === 'easy' ? 'medium' : 'easy'
    recs.push({
      recommended_game: unplayed,
      difficulty: nextDiff,
      observed: `This activity has not been played in the last 3 sessions.`,
      why_it_matters: 'Rotating across memory, attention, and patterns keeps daily practice balanced.',
      next_step: `Try ${unplayed.replace('-', ' ')} on ${nextDiff} difficulty.`,
      mode: 'baseline',
      model_version: 'baseline-v1.0-local',
      is_demo: sessions.some((s) => s.is_demo),
    })
  }

  return recs
}

/**
 * Calls FastAPI POST /api/anomalies/detect; falls back to statistical baseline locally if FastAPI is offline.
 */
export async function fetchAnomalies(
  patientId: string,
  sessions: GameSession[]
): Promise<AnomalyEvent[]> {
  const reviewedIds = new Set(readLS<string[]>(STORAGE_KEYS.REVIEWED_ANOMALIES, []))

  if (AI_API_URL) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 2500)
      const res = await fetch(`${AI_API_URL}/api/anomalies/detect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          patient_id: patientId,
          sessions: sessions.map((s) => ({
            id: s.id,
            game_slug: s.game_slug,
            accuracy: s.accuracy,
            response_time_ms: s.response_time_ms,
            attempts: s.attempts,
            difficulty: s.difficulty,
            completed_at: s.completed_at,
          })),
        }),
      })
      clearTimeout(timer)
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.anomalies)) {
          return (data.anomalies as AnomalyEvent[]).map((a) => ({
            ...a,
            reviewed: reviewedIds.has(a.id) || a.reviewed,
          }))
        }
      }
    } catch {
      // FastAPI not running locally; compute statistical baseline locally
    }
  }

  if (sessions.length < 4) return []

  const avgResp = sessions.reduce((acc, s) => acc + s.response_time_ms, 0) / sessions.length
  const avgAcc = sessions.reduce((acc, s) => acc + s.accuracy, 0) / sessions.length
  const events: AnomalyEvent[] = []

  const slowSession = sessions.find((s) => s.response_time_ms > avgResp * 1.45)
  if (slowSession) {
    const id = `anom-rt-${slowSession.id}`
    events.push({
      id,
      patient_id: patientId,
      metric: 'response_time',
      pattern_detected: true,
      severity: 'review',
      description: `Response time (${(slowSession.response_time_ms / 1000).toFixed(
        1
      )}s) was noticeably slower than the personal baseline (${(avgResp / 1000).toFixed(1)}s).`,
      baseline_value: Math.round(avgResp),
      observed_value: Math.round(slowSession.response_time_ms),
      session_ids: [slowSession.id],
      requires_review: true,
      reviewed: reviewedIds.has(id),
      detected_at: slowSession.completed_at,
      mode: 'statistical_baseline',
    })
  }

  const lowAccSession = sessions.find((s) => s.accuracy < avgAcc - 15)
  if (lowAccSession) {
    const id = `anom-acc-${lowAccSession.id}`
    events.push({
      id,
      patient_id: patientId,
      metric: 'accuracy',
      pattern_detected: true,
      severity: 'info',
      description: `Accuracy (${Math.round(
        lowAccSession.accuracy
      )}%) differed from the recent average (${Math.round(
        avgAcc
      )}%) on ${lowAccSession.game_slug.replace('-', ' ')}.`,
      baseline_value: Math.round(avgAcc),
      observed_value: Math.round(lowAccSession.accuracy),
      session_ids: [lowAccSession.id],
      requires_review: true,
      reviewed: reviewedIds.has(id),
      detected_at: lowAccSession.completed_at,
      mode: 'statistical_baseline',
    })
  }

  return events
}

export function markAnomalyReviewed(anomalyId: string): void {
  const existing = readLS<string[]>(STORAGE_KEYS.REVIEWED_ANOMALIES, [])
  if (!existing.includes(anomalyId)) {
    writeLS(STORAGE_KEYS.REVIEWED_ANOMALIES, [...existing, anomalyId])
  }
}
