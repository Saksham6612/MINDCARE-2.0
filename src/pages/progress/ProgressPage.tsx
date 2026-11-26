import React, { useEffect, useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts'
import { CheckCircle2, Target, Clock, Info } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useLanguage } from '@/i18n'
import { getSessionsForPatient } from '@/services/dataService'
import { getGameInfo, getDifficultyLabel } from '@/lib/gameHelpers'
import { formatShortDate, formatResponseTime } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import type { GameSession } from '@/types'

export const ProgressPage: React.FC = () => {
  const { user } = useAuth()
  const { t, language } = useLanguage()
  const [sessions, setSessions] = useState<GameSession[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    let active = true
    getSessionsForPatient(user.id).then((data) => {
      if (active) {
        setSessions(data)
        setLoading(false)
      }
    })
    return () => {
      active = false
    }
  }, [user])

  const now = Date.now()
  const sevenDaysAgo = now - 7 * 86400000
  const weeklySessions = sessions.filter(
    (s) => new Date(s.completed_at).getTime() >= sevenDaysAgo
  )

  const avgAccuracy =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.accuracy, 0) / sessions.length)
      : 0

  const avgResponseMs =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.response_time_ms, 0) / sessions.length)
      : 0

  // Build 7-day bar chart data
  const last7DaysData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const key = d.toISOString().slice(0, 10)
    const count = sessions.filter((s) => s.completed_at.slice(0, 10) === key).length
    return {
      day: formatShortDate(d.toISOString(), language),
      count,
    }
  })

  // Recent sessions accuracy chart (chronological)
  const accuracyTrendData = [...sessions]
    .slice(0, 10)
    .reverse()
    .map((s) => ({
      date: formatShortDate(s.completed_at, language),
      accuracy: Math.round(s.accuracy),
    }))

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-[#252238]">{t.progress.title}</h1>
        <p className="text-[18px] text-[#56526A]">{t.progress.subtitle}</p>
        <p className="text-[17px] font-semibold text-[#55418D]">
          {t.progress.weeklySummary.replace('{count}', String(weeklySessions.length))}
        </p>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EDE8F7] text-[#55418D]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[15px] text-[#777487]">{t.progress.totalCompleted}</p>
              <p className="text-[26px] font-bold text-[#252238]">
                {loading ? '—' : sessions.length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F5F3] text-[#299C91]">
              <Target className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[15px] text-[#777487]">{t.progress.avgAccuracy}</p>
              <p className="text-[26px] font-bold text-[#252238]">
                {loading ? '—' : `${avgAccuracy}%`}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EDE8F7] text-[#55418D]">
              <Clock className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[15px] text-[#777487]">{t.progress.avgResponseTime}</p>
              <p className="text-[26px] font-bold text-[#252238]">
                {loading ? '—' : formatResponseTime(avgResponseMs)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {sessions.length === 0 && !loading ? (
        <Card>
          <CardContent className="p-8 text-center text-[17px] text-[#777487]">
            {t.progress.noData}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardContent className="p-6 space-y-4">
              <h2 className="text-[20px] font-bold text-[#252238]">
                {t.progress.weeklyChartTitle}
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={last7DaysData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8E5EF" />
                    <XAxis dataKey="day" tick={{ fill: '#56526A', fontSize: 13 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#56526A', fontSize: 13 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#55418D" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 space-y-4">
              <h2 className="text-[20px] font-bold text-[#252238]">
                {t.progress.accuracyChartTitle}
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={accuracyTrendData}>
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
        </div>
      )}

      {/* Recent Sessions */}
      {sessions.length > 0 && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="text-[20px] font-bold text-[#252238]">
              {t.progress.recentSessionsTitle}
            </h2>
            <ul className="divide-y divide-[#E8E5EF]">
              {sessions.slice(0, 8).map((s) => {
                const info = getGameInfo(s.game_slug, t)
                return (
                  <li
                    key={s.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-[17px] font-semibold text-[#252238]">{info.name}</p>
                      <p className="text-[14px] text-[#777487]">
                        {formatShortDate(s.completed_at, language)} •{' '}
                        {getDifficultyLabel(s.difficulty, t)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Badge variant="neutral">{formatResponseTime(s.response_time_ms)}</Badge>
                      <Badge variant="success">{Math.round(s.accuracy)}%</Badge>
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="flex items-start gap-3 rounded-xl border border-[#E8E5EF] bg-[#EDE8F7]/40 px-4 py-3.5 text-[15px] text-[#56526A]">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#55418D]" aria-hidden="true" />
        <p>{t.progress.nonMedicalNote}</p>
      </div>
    </div>
  )
}
