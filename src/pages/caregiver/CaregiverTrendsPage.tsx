import React from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { useLanguage } from '@/i18n'
import { useLinkedPatientData } from '@/hooks/useLinkedPatientData'
import { getGameInfo } from '@/lib/gameHelpers'
import { formatShortDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import type { GameSlug } from '@/types'

export const CaregiverTrendsPage: React.FC = () => {
  const { t, language } = useLanguage()
  const { sessions, loading } = useLinkedPatientData()

  if (loading) return <p className="text-[18px] text-[#777487]">{t.app.loading}</p>

  const chronological = [...sessions].reverse().map((s) => ({
    date: formatShortDate(s.completed_at, language),
    accuracy: Math.round(s.accuracy),
    responseSec: Number((s.response_time_ms / 1000).toFixed(1)),
  }))

  const gameSlugs: GameSlug[] = [
    'memory-match',
    'pattern-recognition',
    'attention-challenge',
    'number-sequence',
    'object-recall',
  ]

  const gameWiseData = gameSlugs.map((slug) => {
    const matching = sessions.filter((s) => s.game_slug === slug)
    const avg =
      matching.length > 0
        ? Math.round(matching.reduce((acc, s) => acc + s.accuracy, 0) / matching.length)
        : 0
    return {
      game: getGameInfo(slug, t).name,
      accuracy: avg,
    }
  })

  return (
    <div className="space-y-7">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-[#252238]">
            {t.caregiver.trendsTitle}
          </h1>
          {sessions.some((s) => s.is_demo) && (
            <Badge variant="warning">{t.caregiver.demoBadge}</Badge>
          )}
        </div>
        <p className="text-[18px] text-[#56526A]">{t.caregiver.trendsSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="text-[20px] font-bold text-[#252238]">
              {t.caregiver.accuracyOverTime}
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chronological}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E5EF" />
                  <XAxis dataKey="date" tick={{ fill: '#56526A', fontSize: 13 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#56526A', fontSize: 13 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    stroke="#299C91"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#299C91' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="text-[20px] font-bold text-[#252238]">
              {t.caregiver.responseOverTime}
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chronological}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E5EF" />
                  <XAxis dataKey="date" tick={{ fill: '#56526A', fontSize: 13 }} />
                  <YAxis tick={{ fill: '#56526A', fontSize: 13 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="responseSec"
                    stroke="#55418D"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#55418D' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <h2 className="text-[20px] font-bold text-[#252238]">{t.caregiver.gamePerformance}</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gameWiseData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E5EF" />
                <XAxis dataKey="game" tick={{ fill: '#56526A', fontSize: 13 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#56526A', fontSize: 13 }} />
                <Tooltip />
                <Bar dataKey="accuracy" fill="#55418D" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
