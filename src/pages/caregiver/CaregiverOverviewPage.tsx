import React from 'react'
import { useNavigate } from 'react-router-dom'
import { UserCheck, Clock, Activity, Calendar, ArrowRight } from 'lucide-react'
import { useLanguage } from '@/i18n'
import { useLinkedPatientData } from '@/hooks/useLinkedPatientData'
import { getGameInfo, getDifficultyLabel } from '@/lib/gameHelpers'
import { formatShortDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

export const CaregiverOverviewPage: React.FC = () => {
  const { t, language } = useLanguage()
  const navigate = useNavigate()
  const { link, sessions, anomalies, loading } = useLinkedPatientData()

  if (loading) {
    return <p className="text-[18px] text-[#777487]">{t.app.loading}</p>
  }

  if (!link) {
    return (
      <Card className="max-w-xl">
        <CardContent className="p-8 space-y-4">
          <h1 className="text-[24px] font-bold text-[#252238]">{t.caregiver.noLinkedPatient}</h1>
          <p className="text-[17px] text-[#56526A]">{t.caregiver.linkPrompt}</p>
          <Button size="lg" onClick={() => navigate('/caregiver/settings')}>
            {t.nav.settings}
          </Button>
        </CardContent>
      </Card>
    )
  }

  const latestSession = sessions[0]
  const sevenDaysAgo = Date.now() - 7 * 86400000
  const weeklyCount = sessions.filter(
    (s) => new Date(s.completed_at).getTime() >= sevenDaysAgo
  ).length
  const hasDemoData = sessions.some((s) => s.is_demo)
  const unreviewedAnomalies = anomalies.filter((a) => !a.reviewed).length

  return (
    <div className="space-y-7">
      {/* Patient Status Header */}
      <Card className="border-2 border-[#EDE8F7]">
        <CardContent className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[15px] font-medium text-[#777487]">
                {t.caregiver.linkedPatient}
              </span>
              {hasDemoData && <Badge variant="warning">{t.caregiver.demoBadge}</Badge>}
            </div>
            <h1 className="text-[28px] sm:text-[32px] font-bold text-[#252238]">
              {link.patient_name}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-[15px] text-[#56526A]">
              <Badge variant="success">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                {t.caregiver.statusActive}
              </Badge>
              {latestSession && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#777487]" aria-hidden="true" />
                  {t.caregiver.lastActive}: {formatShortDate(latestSession.completed_at, language)}
                </span>
              )}
            </div>
          </div>

          <Button variant="secondary" size="lg" onClick={() => navigate('/caregiver/insights')}>
            <span>{t.nav.aiInsights}</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Button>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EDE8F7] text-[#55418D]">
              <Activity className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[15px] text-[#777487]">{t.caregiver.totalSessions}</p>
              <p className="text-[26px] font-bold text-[#252238]">{sessions.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F5F3] text-[#299C91]">
              <Calendar className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[15px] text-[#777487]">{t.caregiver.weeklySummary}</p>
              <p className="text-[26px] font-bold text-[#252238]">
                {weeklyCount} {t.caregiver.sessionsUnit}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-[15px] text-[#777487]">{t.caregiver.anomaliesHeading}</p>
              <p className="text-[26px] font-bold text-[#252238]">{unreviewedAnomalies}</p>
            </div>
            <Badge variant={unreviewedAnomalies > 0 ? 'warning' : 'success'}>
              {unreviewedAnomalies > 0 ? 'Review' : 'Calm'}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[21px] font-bold text-[#252238]">
              {t.patientDashboard.recentActivitiesTitle}
            </h2>
            <button
              type="button"
              onClick={() => navigate('/caregiver/activity')}
              className="text-[16px] font-semibold text-[#55418D] hover:underline min-h-[44px]"
            >
              {t.nav.patientActivity}
            </button>
          </div>
          <ul className="divide-y divide-[#E8E5EF]">
            {sessions.slice(0, 5).map((s) => {
              const info = getGameInfo(s.game_slug, t)
              return (
                <li key={s.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[17px] font-semibold text-[#252238]">{info.name}</p>
                    <p className="text-[14px] text-[#777487]">
                      {formatShortDate(s.completed_at, language)} •{' '}
                      {getDifficultyLabel(s.difficulty, t)}
                    </p>
                  </div>
                  <Badge variant="success">{Math.round(s.accuracy)}%</Badge>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
