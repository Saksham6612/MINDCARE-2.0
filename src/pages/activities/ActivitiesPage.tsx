import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play } from 'lucide-react'
import { useLanguage } from '@/i18n'
import { GAMES_CATALOG } from '@/services/demoData'
import { getGameInfo, getDifficultyLabel } from '@/lib/gameHelpers'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

type CategoryFilter = 'all' | 'memory' | 'logic' | 'attention' | 'numeracy'

export const ActivitiesPage: React.FC = () => {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<CategoryFilter>('all')

  const filters: { id: CategoryFilter; label: string }[] = [
    { id: 'all', label: t.games.filterAll },
    { id: 'memory', label: t.games.filterMemory },
    { id: 'logic', label: t.games.filterLogic },
    { id: 'attention', label: t.games.filterAttention },
    { id: 'numeracy', label: t.games.filterNumeracy },
  ]

  const visibleGames =
    filter === 'all' ? GAMES_CATALOG : GAMES_CATALOG.filter((g) => g.category === filter)

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-[#252238]">
          {t.games.libraryTitle}
        </h1>
        <p className="text-[18px] text-[#56526A]">{t.games.librarySubtitle}</p>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2.5" role="group" aria-label="Filter activities">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`min-h-[44px] rounded-xl px-4 py-2 text-[16px] font-medium transition-colors border ${
              filter === f.id
                ? 'bg-[#55418D] text-white border-[#55418D]'
                : 'bg-white text-[#56526A] border-[#E8E5EF] hover:border-[#55418D]/50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Game Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleGames.map((game) => {
          const info = getGameInfo(game.slug, t)
          const Icon = info.icon
          return (
            <Card key={game.slug} className="flex flex-col">
              <CardContent className="p-6 flex flex-col justify-between gap-6 flex-1">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl ${info.accentBg} ${info.accentText}`}
                    >
                      <Icon className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <Badge variant="neutral">
                      {getDifficultyLabel(game.defaultDifficulty, t)} • ~{game.estimatedMinutes} min
                    </Badge>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-[22px] font-bold text-[#252238]">{info.name}</h2>
                    <p className="text-[16px] text-[#56526A] leading-relaxed">{info.shortDesc}</p>
                  </div>
                </div>

                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => navigate(`/patient/games/${game.slug}`)}
                >
                  <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                  <span>{t.app.play}</span>
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
