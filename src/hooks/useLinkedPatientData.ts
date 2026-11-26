import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/hooks/useAuth'
import {
  getCaregiverLinks,
  getSessionsForPatient,
  fetchRecommendations,
  fetchAnomalies,
} from '@/services/dataService'
import type {
  PatientCaregiverLink,
  GameSession,
  AIRecommendation,
  AnomalyEvent,
} from '@/types'

export function useLinkedPatientData() {
  const { user } = useAuth()
  const [link, setLink] = useState<PatientCaregiverLink | null>(null)
  const [sessions, setSessions] = useState<GameSession[]>([])
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([])
  const [anomalies, setAnomalies] = useState<AnomalyEvent[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const links = await getCaregiverLinks(user.id, 'caregiver')
    const activeLink = links[0] || null
    setLink(activeLink)

    if (activeLink) {
      const sess = await getSessionsForPatient(activeLink.patient_id)
      setSessions(sess)
      const [recs, anoms] = await Promise.all([
        fetchRecommendations(sess),
        fetchAnomalies(activeLink.patient_id, sess),
      ])
      setRecommendations(recs)
      setAnomalies(anoms)
    } else {
      setSessions([])
      setRecommendations([])
      setAnomalies([])
    }
    setLoading(false)
  }, [user])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { link, sessions, recommendations, anomalies, loading, refresh }
}
