import React, { useState, useEffect, useRef } from 'react'
import { useLanguage } from '@/i18n'
import { useVoiceCompanion } from '@/hooks/useVoiceCompanion'
import type { Difficulty } from '@/types'

interface CardItem {
  id: number
  symbol: string
  label: string
  flipped: boolean
  matched: boolean
}

const SYMBOLS = [
  { symbol: '🪷', label: 'Lotus' },
  { symbol: '🪔', label: 'Diya' },
  { symbol: '☕', label: 'Chai' },
  { symbol: '🥭', label: 'Mango' },
  { symbol: '🦚', label: 'Peacock' },
  { symbol: '☂️', label: 'Umbrella' },
  { symbol: '🌞', label: 'Sun' },
  { symbol: '🔔', label: 'Bell' },
]

interface Props {
  difficulty: Difficulty
  onComplete: (result: {
    score: number
    accuracy: number
    responseTimeMs: number
    attempts: number
  }) => void
}

export const MemoryMatchGame: React.FC<Props> = ({ difficulty, onComplete }) => {
  const { t } = useLanguage()
  const { speakGuidance } = useVoiceCompanion()
  const pairCount = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8

  const [cards, setCards] = useState<CardItem[]>(() => {
    const selected = SYMBOLS.slice(0, pairCount)
    const deck = [...selected, ...selected]
      .sort(() => Math.random() - 0.5)
      .map((item, idx) => ({
        id: idx,
        symbol: item.symbol,
        label: item.label,
        flipped: false,
        matched: false,
      }))
    return deck
  })

  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [attempts, setAttempts] = useState(0)
  const [matches, setMatches] = useState(0)
  const [locked, setLocked] = useState(false)
  const lastActionRef = useRef<number>(Date.now())
  const responseTimesRef = useRef<number[]>([])
  const completedRef = useRef(false)

  useEffect(() => {
    if (matches === pairCount && !completedRef.current) {
      completedRef.current = true
      const totalAttempts = Math.max(attempts, pairCount)
      const accuracy = Math.min(100, Math.round((pairCount / totalAttempts) * 100))
      const avgRt =
        responseTimesRef.current.length > 0
          ? responseTimesRef.current.reduce((a, b) => a + b, 0) / responseTimesRef.current.length
          : 2500
      const score = Math.max(40, Math.round(accuracy * 0.8 + (pairCount * 5)))
      onComplete({
        score,
        accuracy,
        responseTimeMs: Math.round(avgRt),
        attempts: totalAttempts,
      })
    }
  }, [matches, pairCount, attempts, onComplete])

  const handleCardClick = (id: number) => {
    if (locked) return
    const target = cards.find((c) => c.id === id)
    if (!target || target.flipped || target.matched) return

    const now = Date.now()
    responseTimesRef.current.push(now - lastActionRef.current)
    lastActionRef.current = now

    const updated = cards.map((c) => (c.id === id ? { ...c, flipped: true } : c))
    setCards(updated)

    const nextSelected = [...selectedIds, id]
    setSelectedIds(nextSelected)

    if (nextSelected.length === 2) {
      setAttempts((a) => a + 1)
      const [firstId, secondId] = nextSelected
      const first = updated.find((c) => c.id === firstId)!
      const second = updated.find((c) => c.id === secondId)!

      if (first.symbol === second.symbol) {
        setCards((prev) =>
          prev.map((c) => (c.id === firstId || c.id === secondId ? { ...c, matched: true } : c))
        )
        const nextMatches = matches + 1
        setMatches(nextMatches)
        setSelectedIds([])
        const remaining = pairCount - nextMatches
        if (remaining > 0) {
          speakGuidance(`${t.games.greatJob} ${remaining} ${t.games.memoryMatch.pairsLabel} left.`)
        }
      } else {
        setLocked(true)
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) => (c.id === firstId || c.id === secondId ? { ...c, flipped: false } : c))
          )
          setSelectedIds([])
          setLocked(false)
        }, 850)
      }
    }
  }

  const cols = pairCount === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 sm:grid-cols-4'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white border border-[#E8E5EF] px-5 py-3.5">
        <span className="text-[17px] font-semibold text-[#252238]">
          {t.games.memoryMatch.matches}: {matches} / {pairCount}
        </span>
        <span className="text-[17px] font-medium text-[#56526A]">
          {t.games.memoryMatch.attempts}: {attempts}
        </span>
      </div>

      <div className={`grid ${cols} gap-3 sm:gap-4 max-w-2xl mx-auto`}>
        {cards.map((card) => {
          const isOpen = card.flipped || card.matched
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardClick(card.id)}
              aria-label={isOpen ? card.label : 'Hidden memory card'}
              aria-pressed={isOpen}
              className={`min-h-[100px] sm:min-h-[116px] rounded-2xl border-2 flex flex-col items-center justify-center gap-1 transition-colors select-none ${
                card.matched
                  ? 'border-[#299C91] bg-[#E6F5F3] text-[#252238]'
                  : isOpen
                  ? 'border-[#55418D] bg-white text-[#252238]'
                  : 'border-[#D8CFF0] bg-[#EDE8F7] hover:bg-[#E2DAF3] text-[#55418D]'
              }`}
            >
              {isOpen ? (
                <>
                  <span className="text-4xl sm:text-5xl" aria-hidden="true">
                    {card.symbol}
                  </span>
                  <span className="text-[13px] font-medium text-[#56526A]">{card.label}</span>
                </>
              ) : (
                <span className="text-2xl font-bold" aria-hidden="true">
                  ?
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
