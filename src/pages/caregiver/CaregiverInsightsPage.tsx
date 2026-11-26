import React from 'react'
import { Sparkles, AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { useLanguage } from '@/i18n'
import { useLinkedPatientData } from '@/hooks/useLinkedPatientData'
import { markAnomalyReviewed } from '@/services/dataService'
import { getGameInfo, getDifficultyLabel } from '@/lib/gameHelpers'
import { formatShortDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

export const CaregiverInsightsPage: React.FC = () => {
  const { t, language } = useLanguage()
  const { sessions, recommendations, anomalies, loading, refresh } = useLinkedPatientData()

  if (loading) return <p className="text-[18px] text-[#777487]">{t.app.loading}</p>

  const handleMarkReviewed = async (id: string) => {
    markAnomalyReviewed(id)
    await refresh()
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-[#252238]">
            {t.caregiver.insightsTitle}
          </h1>
          {sessions.some((s) => s.is_demo) && (
            <Badge variant="warning">{t.caregiver.demoBadge}</Badge>
          )}
        </div>
        <p className="text-[18px] text-[#56526A]">{t.caregiver.insightsSubtitle}</p>
      </div>

      {/* Informational non-diagnostic notice */}
      <div className="flex items-start gap-3 rounded-xl border border-[#F2DCAD] bg-[#FDF4E3] px-5 py-4 text-[15px] text-[#6E470B]">
        <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="leading-relaxed">{t.caregiver.informationalNotice}</p>
      </div>

      {/* Section A: AI Recommendations */}
      <section className="space-y-4">
        <h2 className="text-[22px] font-bold text-[#252238] flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#299C91]" aria-hidden="true" />
          <span>{t.caregiver.recommendationsHeading}</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {recommendations.map((rec, idx) => {
            const info = getGameInfo(rec.recommended_game, t)
            return (
              <Card key={idx}>
                <CardContent className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[20px] font-bold text-[#252238]">
                      {info.name} ({getDifficultyLabel(rec.difficulty, t)})
                    </h3>
                    <Badge variant={rec.mode === 'ml_model' ? 'teal' : 'lavender'}>
                      {rec.mode === 'ml_model' ? t.caregiver.mlMode : t.caregiver.baselineMode}
                    </Badge>
                  </div>

                  <div className="space-y-3 text-[16px]">
                    <div>
                      <p className="text-[14px] font-semibold uppercase tracking-wide text-[#777487]">
                        {t.caregiver.observedLabel}
                      </p>
                      <p className="text-[#252238]">{rec.observed}</p>
                    </div>
                    <div>
                      <p className="text-[14px] font-semibold uppercase tracking-wide text-[#777487]">
                        {t.caregiver.whyMattersLabel}
                      </p>
                      <p className="text-[#56526A]">{rec.why_it_matters}</p>
                    </div>
                    <div className="rounded-xl bg-[#F8F7FC] border border-[#E8E5EF] p-3.5">
                      <p className="text-[14px] font-semibold uppercase tracking-wide text-[#55418D]">
                        {t.caregiver.nextStepLabel}
                      </p>
                      <p className="font-medium text-[#252238]">{rec.next_step}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Section B: Patterns to Review */}
      <section className="space-y-4">
        <h2 className="text-[22px] font-bold text-[#252238] flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-[#8A5B10]" aria-hidden="true" />
          <span>{t.caregiver.anomaliesHeading}</span>
        </h2>

        {anomalies.length === 0 ? (
          <Card>
            <CardContent className="p-6 flex items-center gap-3 text-[17px] text-[#226B41]">
              <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span>{t.caregiver.noAnomalies}</span>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {anomalies.map((anom) => (
              <Card key={anom.id} className="border-l-4 border-l-[#D69E2E]">
                <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={anom.reviewed ? 'success' : 'warning'}>
                        {anom.reviewed ? t.caregiver.reviewedBadge : anom.metric.replace('_', ' ')}
                      </Badge>
                      <span className="text-[14px] text-[#777487]">
                        {formatShortDate(anom.detected_at, language)} • {anom.mode.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[17px] text-[#252238] leading-relaxed">{anom.description}</p>
                  </div>

                  {!anom.reviewed && (
                    <Button
                      variant="outline"
                      size="md"
                      className="shrink-0"
                      onClick={() => handleMarkReviewed(anom.id)}
                    >
                      {t.caregiver.markReviewed}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
