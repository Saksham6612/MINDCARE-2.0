import type {
  UserProfile,
  GameSession,
  Reminder,
  PatientCaregiverLink,
  GameMetadata,
} from '@/types'

export const GAMES_CATALOG: GameMetadata[] = [
  { slug: 'memory-match', category: 'memory', defaultDifficulty: 'easy', estimatedMinutes: 4 },
  { slug: 'pattern-recognition', category: 'logic', defaultDifficulty: 'easy', estimatedMinutes: 3 },
  { slug: 'attention-challenge', category: 'attention', defaultDifficulty: 'easy', estimatedMinutes: 3 },
  { slug: 'number-sequence', category: 'numeracy', defaultDifficulty: 'easy', estimatedMinutes: 4 },
  { slug: 'object-recall', category: 'memory', defaultDifficulty: 'easy', estimatedMinutes: 4 },
]

export const DEMO_PATIENT_PROFILE: UserProfile = {
  id: 'demo-patient-asha',
  email: 'asha.deshmukh@demo.mindcare',
  full_name: 'Asha Deshmukh',
  role: 'patient',
  language: 'en',
  daily_goal: 2,
  large_text: false,
  reduced_motion: false,
  consent_accepted: true,
  consent_updated_at: new Date().toISOString(),
  link_code: 'ASHA24',
  created_at: new Date(Date.now() - 14 * 86400000).toISOString(),
}

export const DEMO_CAREGIVER_PROFILE: UserProfile = {
  id: 'demo-caregiver-rohan',
  email: 'rohan.deshmukh@demo.mindcare',
  full_name: 'Rohan Deshmukh',
  role: 'caregiver',
  language: 'en',
  daily_goal: 1,
  large_text: false,
  reduced_motion: false,
  consent_accepted: true,
  consent_updated_at: new Date().toISOString(),
  created_at: new Date(Date.now() - 14 * 86400000).toISOString(),
}

export const DEMO_LINKS: PatientCaregiverLink[] = [
  {
    id: 'demo-link-1',
    patient_id: DEMO_PATIENT_PROFILE.id,
    patient_name: DEMO_PATIENT_PROFILE.full_name,
    caregiver_id: DEMO_CAREGIVER_PROFILE.id,
    caregiver_name: DEMO_CAREGIVER_PROFILE.full_name,
    status: 'active',
    can_view_activity: true,
    can_view_ai_insights: true,
    can_manage_reminders: true,
    created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
  },
]

function daysAgo(days: number, hour = 10): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, 15, 0, 0)
  return d.toISOString()
}

export const DEMO_SESSIONS: GameSession[] = [
  {
    id: 'demo-s-1',
    patient_id: DEMO_PATIENT_PROFILE.id,
    game_slug: 'memory-match',
    started_at: daysAgo(6, 9),
    completed_at: daysAgo(6, 9),
    score: 85,
    accuracy: 88,
    response_time_ms: 3400,
    attempts: 6,
    difficulty: 'easy',
    is_demo: true,
  },
  {
    id: 'demo-s-2',
    patient_id: DEMO_PATIENT_PROFILE.id,
    game_slug: 'number-sequence',
    started_at: daysAgo(5, 10),
    completed_at: daysAgo(5, 10),
    score: 90,
    accuracy: 92,
    response_time_ms: 2900,
    attempts: 5,
    difficulty: 'easy',
    is_demo: true,
  },
  {
    id: 'demo-s-3',
    patient_id: DEMO_PATIENT_PROFILE.id,
    game_slug: 'object-recall',
    started_at: daysAgo(4, 11),
    completed_at: daysAgo(4, 11),
    score: 80,
    accuracy: 83,
    response_time_ms: 3800,
    attempts: 6,
    difficulty: 'easy',
    is_demo: true,
  },
  {
    id: 'demo-s-4',
    patient_id: DEMO_PATIENT_PROFILE.id,
    game_slug: 'pattern-recognition',
    started_at: daysAgo(3, 9),
    completed_at: daysAgo(3, 9),
    score: 84,
    accuracy: 86,
    response_time_ms: 3200,
    attempts: 5,
    difficulty: 'medium',
    is_demo: true,
  },
  {
    id: 'demo-s-5',
    patient_id: DEMO_PATIENT_PROFILE.id,
    game_slug: 'attention-challenge',
    started_at: daysAgo(2, 16),
    completed_at: daysAgo(2, 16),
    score: 88,
    accuracy: 90,
    response_time_ms: 2600,
    attempts: 10,
    difficulty: 'easy',
    is_demo: true,
  },
  {
    id: 'demo-s-6',
    patient_id: DEMO_PATIENT_PROFILE.id,
    game_slug: 'memory-match',
    started_at: daysAgo(1, 10),
    completed_at: daysAgo(1, 10),
    score: 64,
    accuracy: 65,
    response_time_ms: 5600,
    attempts: 12,
    difficulty: 'medium',
    is_demo: true,
  },
  {
    id: 'demo-s-7',
    patient_id: DEMO_PATIENT_PROFILE.id,
    game_slug: 'object-recall',
    started_at: daysAgo(0, 8),
    completed_at: daysAgo(0, 8),
    score: 86,
    accuracy: 88,
    response_time_ms: 3300,
    attempts: 6,
    difficulty: 'easy',
    is_demo: true,
  },
]

const todayStr = new Date().toISOString().slice(0, 10)
const tomorrowStr = new Date(Date.now() + 86400000).toISOString().slice(0, 10)

export const DEMO_REMINDERS: Reminder[] = [
  {
    id: 'demo-rem-1',
    user_id: DEMO_PATIENT_PROFILE.id,
    title: 'Morning Memory Match',
    notes: 'Play 1 round after morning tea',
    date: todayStr,
    time: '09:30',
    enabled: true,
    created_at: daysAgo(3),
    updated_at: daysAgo(1),
  },
  {
    id: 'demo-rem-2',
    user_id: DEMO_PATIENT_PROFILE.id,
    title: 'Evening Object Recall',
    notes: 'Gentle recall practice before dinner',
    date: tomorrowStr,
    time: '18:00',
    enabled: true,
    created_at: daysAgo(2),
    updated_at: daysAgo(2),
  },
]
