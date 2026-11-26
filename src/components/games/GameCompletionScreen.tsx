import React from 'react'
import { CheckCircle2, RotateCcw, ArrowLeft } from 'lucide-react'
import { useLanguage } from '@/i18n'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { formatResponseTime } from '@/lib/utils'

interface GameCompletionScreenProps {
  gameName: string
  score: number
  accuracy: number
  avgResponseMs: number
  saved: boolean
  onRestart: () => void
  onBack: () => void
}

export const GameCompletionScreen: React.FC<GameCompletionScreenProps> = ({
  gameName,
  score,
  accuracy,
  avgResponseMs,
  saved,
  onRestart,
  onBack,
}) => {
  const { t } = useLanguage()

  return (
    <Card className="max-w-xl mx-auto">
      <CardContent className="p-8 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F5F3] text-[#299C91]">
          <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
        </div>

        <div className="space-y-1.5">
          <p className="text-[15px] font-semibold uppercase tracking-wide text-[#299C91]">
            {t.games.activityComplete}
          </p>
          <h2 className="text-[28px] font-bold text-[#252238]">{t.games.greatJob}</h2>
          <p className="text-[17px] text-[#56526A]">{gameName}</p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-[#F8F7FC] border border-[#E8E5EF] p-4">
            <p className="text-[14px] text-[#777487]">{t.games.score}</p>
            <p className="text-[24px] font-bold text-[#252238]">{score}</p>
          </div>
          <div className="rounded-xl bg-[#F8F7FC] border border-[#E8E5EF] p-4">
            <p className="text-[14px] text-[#777487]">{t.games.accuracy}</p>
            <p className="text-[24px] font-bold text-[#299C91]">{Math.round(accuracy)}%</p>
          </div>
          <div className="rounded-xl bg-[#F8F7FC] border border-[#E8E5EF] p-4">
            <p className="text-[14px] text-[#777487]">{t.games.avgResponse}</p>
            <p className="text-[22px] font-bold text-[#55418D]">{formatResponseTime(avgResponseMs)}</p>
          </div>
        </div>

        {saved && (
          <p className="text-[15px] font-medium text-[#226B41] bg-[#EAF5EE] rounded-xl py-2.5 px-4">
            {t.games.savedMessage}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button variant="outline" size="lg" className="flex-1" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>{t.games.backToLibrary}</span>
          </Button>
          <Button size="lg" className="flex-1" onClick={onRestart}>
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            <span>{t.app.restart}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
