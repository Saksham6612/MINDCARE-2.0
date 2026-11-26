import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, CheckCircle2, Clock, Sparkles, ArrowRight, Calendar } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useLanguage } from '@/i18n'
import { getSessionsForPatient, fetchRecommendations } from '@/services/dataService'
import { getGameInfo, getDifficultyLabel } from '@/lib/gameHelpers'
import { formatDate, formatShortDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import type { GameSession, AIRecommendation } from '@/types'

export const PatientDashboard: React.FC = () => {
  const { user } = useAuth()
  const { t, language } = useLanguage()
  const navigate = useNavigate()

  const [sessions, setSessions] = useState<GameSession[]>([])
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    let active = true
    const load = async () => {
      setLoading(true)
      const data = await getSessionsForPatient(user.id)
      const recs = await fetchRecommendations(data)
      if (active) {
        setSessions(data)
        setRecommendations(recs)
        setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [user])

  if (!user) return null

  const hour = new Date().getHours()
  const greeting =
    hour < 12
      ? t.patientDashboard.greetingMorning
      : hour < 17
      ? t.patientDashboard.greetingAfternoon
      : t.patientDashboard.greetingEvening

  const todayStr = new Date().toISOString().slice(0, 10)
  const completedToday = sessions.filter((s) => s.completed_at.slice(0, 10) === todayStr).length
  const dailyGoal = user.daily_goal || 2
  const goalProgressPct = Math.min(100, Math.round((completedToday / dailyGoal) * 100))

  const totalMinutes = Math.max(sessions.length * 3, Math.round(sessions.reduce((acc, s) => acc + (s.response_time_ms * Math.max(s.attempts, 4)) / 60000, 0)))
  const topRec = recommendations[0]
  const startGameSlug = topRec?.recommended_game || 'memory-match'
  const startDifficulty = topRec?.difficulty || 'easy'

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <section className="space-y-2">
        <div className="flex items-center gap-2 text-[15px] font-medium text-[#777487]">
          <Calendar className="h-4 w-4 text-[#55418D]" aria-hidden="true" />
          <span>{formatDate(new Date().toISOString(), language)}</span>
        </div>
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[#252238] leading-snug">
          {greeting}
        </h1>
        <p className="text-[18px] text-[#56526A]">
          {user.full_name}
        </p>
      </section>

      {/* Main Card: Your Daily Activity */}
      <Card className="border-2 border-[#EDE8F7] bg-white">
        <CardContent className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-4 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-[22px] sm:text-[24px] font-bold text-[#252238]">
                {t.patientDashboard.dailyActivityTitle}
              </h2>
              <Badge variant={completedToday >= dailyGoal ? 'success' : 'lavender'}>
                {completedToday} / {dailyGoal} {t.patientDashboard.completedToday}
              </Badge>
            </div>

            <div className="space-y-2 max-w-md">
              <div className="h-3.5 w-full rounded-full bg-[#EDE8F7] overflow-hidden" role="progressbar" aria-valuenow={goalProgressPct} aria-valuemin={0} aria-valuemax={100}>
                <div
                  className="h-full rounded-full bg-[#299C91] transition-all"
                  style={{ width: `${goalProgressPct}%` }}
                />
              </div>
              <p className="text-[16px] text-[#56526A]">
                {completedToday >= dailyGoal
                  ? t.patientDashboard.goalReached
                  : `${t.patientDashboard.dailyGoalText}: ${dailyGoal} ${t.caregiver.sessionsUnit}`}
              </p>
            </div>
          </div>

          <Button
            size="xl"
            onClick={() => navigate(`/patient/games/${startGameSlug}?difficulty=${startDifficulty}`)}
            className="w-full md:w-auto shrink-0"
          >
            <Play className="h-6 w-6 fill-current" aria-hidden="true" />
            <span>{t.patientDashboard.startTodaysActivity}</span>
          </Button>
        </CardContent>
      </Card>

      {/* Recommended for You */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[22px] font-bold text-[#252238] flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#299C91]" aria-hidden="true" />
            <span>{t.patientDashboard.recommendedTitle}</span>
          </h2>
          <button
            type="button"
            onClick={() => navigate('/patient/activities')}
            className="inline-flex items-center gap-1.5 text-[16px] font-semibold text-[#55418D] hover:underline min-h-[44px]"
          >
            <span>{t.patientDashboard.viewAllActivities}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(recommendations.length > 0 ? recommendations.slice(0, 2) : []).map((rec, idx) => {
            const info = getGameInfo(rec.recommended_game, t)
            const Icon = info.icon
            return (
              <Card key={`${rec.recommended_game}-${idx}`}>
                <CardContent className="p-6 flex flex-col justify-between gap-5 h-full">
                  <div className="flex items-start gap-4">
                    <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${info.accentBg} ${info.accentText}`}>
                      <Icon className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[20px] font-bold text-[#252238]">{info.name}</h3>
                        <Badge variant="teal">{getDifficultyLabel(rec.difficulty, t)}</Badge>
                      </div>
                      <p className="text-[16px] text-[#56526A] leading-relaxed">{info.shortDesc}</p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="lg"
                    className="w-full"
                    onClick={() =>
                      navigate(`/patient/games/${rec.recommended_game}?difficulty=${rec.difficulty}`)
                    }
                  >
                    <Play className="h-5 w-5" aria-hidden="true" />
                    <span>{t.app.play}</span>
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Simple Progress Summary & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardContent className="p-6 space-y-5">
            <h2 className="text-[21px] font-bold text-[#252238]">
              {t.patientDashboard.yourProgressTitle}
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-[#F8F7FC] p-4 border border-[#E8E5EF]">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-6 w-6 text-[#299C91]" aria-hidden="true" />
                  <span className="text-[16px] text-[#56526A]">
                    {t.patientDashboard.activitiesCompleted}
                  </span>
                </div>
                <span className="text-[22px] font-bold text-[#252238]">
                  {loading ? '—' : sessions.length}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#F8F7FC] p-4 border border-[#E8E5EF]">
                <div className="flex items-center gap-3">
                  <Clock className="h-6 w-6 text-[#55418D]" aria-hidden="true" />
                  <span className="text-[16px] text-[#56526A]">
                    {t.patientDashboard.timeSpent}
                  </span>
                </div>
                <span className="text-[22px] font-bold text-[#252238]">
                  {loading ? '—' : `${totalMinutes} ${t.patientDashboard.minutes}`}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardContent className="p-6 space-y-4">
            <h2 className="text-[21px] font-bold text-[#252238]">
              {t.patientDashboard.recentActivitiesTitle}
            </h2>

            {loading ? (
              <p className="text-[16px] text-[#777487]">{t.app.loading}</p>
            ) : sessions.length === 0 ? (
              <p className="text-[17px] text-[#777487] py-4">{t.patientDashboard.noRecentActivities}</p>
            ) : (
              <ul className="divide-y divide-[#E8E5EF]">
                {sessions.slice(0, 4).map((s) => {
                  const info = getGameInfo(s.game_slug, t)
                  const Icon = info.icon
                  return (
                    <li key={s.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${info.accentBg} ${info.accentText}`}>
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[17px] font-semibold text-[#252238] truncate">
                            {info.name}
                          </p>
                          <p className="text-[14px] text-[#777487]">
                            {formatShortDate(s.completed_at, language)} • {getDifficultyLabel(s.difficulty, t)}
                          </p>
                        </div>
                      </div>
                      <Badge variant="success">
                        {Math.round(s.accuracy)}% {t.patientDashboard.accuracy}
                      </Badge>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
