import React from 'react'
import { useLanguage } from '@/i18n'
import { useLinkedPatientData } from '@/hooks/useLinkedPatientData'
import { getGameInfo, getDifficultyLabel } from '@/lib/gameHelpers'
import { formatShortDate, formatResponseTime } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

export const CaregiverActivityPage: React.FC = () => {
  const { t, language } = useLanguage()
  const { link, sessions, loading } = useLinkedPatientData()

  if (loading) return <p className="text-[18px] text-[#777487]">{t.app.loading}</p>

  return (
    <div className="space-y-7">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-[#252238]">
            {t.caregiver.activityTitle}
          </h1>
          {sessions.some((s) => s.is_demo) && (
            <Badge variant="warning">{t.caregiver.demoBadge}</Badge>
          )}
        </div>
        <p className="text-[18px] text-[#56526A]">
          {link ? `${link.patient_name} — ${t.caregiver.activitySubtitle}` : t.caregiver.noLinkedPatient}
        </p>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E8E5EF] bg-[#F8F7FC] text-[15px] font-semibold text-[#56526A]">
                <th className="py-4 px-5">{t.nav.activities}</th>
                <th className="py-4 px-5">{t.reminders.dateLabel}</th>
                <th className="py-4 px-5">{t.games.difficulty}</th>
                <th className="py-4 px-5">{t.games.accuracy}</th>
                <th className="py-4 px-5">{t.games.avgResponse}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E5EF] text-[16px]">
              {sessions.map((s) => {
                const info = getGameInfo(s.game_slug, t)
                return (
                  <tr key={s.id} className="hover:bg-[#F8F7FC]/60">
                    <td className="py-4 px-5 font-semibold text-[#252238]">{info.name}</td>
                    <td className="py-4 px-5 text-[#56526A]">
                      {formatShortDate(s.completed_at, language)}
                    </td>
                    <td className="py-4 px-5">
                      <Badge variant="lavender">{getDifficultyLabel(s.difficulty, t)}</Badge>
                    </td>
                    <td className="py-4 px-5">
                      <Badge variant={s.accuracy >= 75 ? 'success' : 'warning'}>
                        {Math.round(s.accuracy)}%
                      </Badge>
                    </td>
                    <td className="py-4 px-5 text-[#252238]">
                      {formatResponseTime(s.response_time_ms)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
