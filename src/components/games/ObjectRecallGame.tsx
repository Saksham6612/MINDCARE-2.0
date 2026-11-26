import React, { useState, useEffect, useRef } from 'react'
import { useLanguage } from '@/i18n'
import { useVoiceCompanion } from '@/hooks/useVoiceCompanion'
import { Button } from '@/components/ui/Button'
import type { Difficulty } from '@/types'

interface EverydayObject {
  id: string
  emoji: string
  name: string
}

const INDIAN_OBJECTS: EverydayObject[] = [
  { id: 'mango', emoji: '🥭', name: 'Mango' },
  { id: 'chai', emoji: '☕', name: 'Chai Cup' },
  { id: 'diya', emoji: '🪔', name: 'Diya' },
  { id: 'glasses', emoji: '👓', name: 'Spectacles' },
  { id: 'keys', emoji: '🔑', name: 'House Keys' },
  { id: 'umbrella', emoji: '☂️', name: 'Umbrella' },
  { id: 'lotus', emoji: '🪷', name: 'Lotus' },
  { id: 'bell', emoji: '🔔', name: 'Brass Bell' },
  { id: 'book', emoji: '📖', name: 'Book' },
  { id: 'banana', emoji: '🍌', name: 'Banana' },
  { id: 'apple', emoji: '🍎', name: 'Apple' },
  { id: 'watch', emoji: '⌚', name: 'Wrist Watch' },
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

export const ObjectRecallGame: React.FC<Props> = ({ difficulty, onComplete }) => {
  const { t } = useLanguage()
  const { speakGuidance } = useVoiceCompanion()
  const targetCount = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : 6
  const totalOptions = difficulty === 'easy' ? 8 : difficulty === 'medium' ? 10 : 12

  const [phase, setPhase] = useState<'observe' | 'recall'>('observe')
  const [secondsLeft, setSecondsLeft] = useState(8)
  const [targets] = useState<EverydayObject[]>(() =>
    [...INDIAN_OBJECTS].sort(() => Math.random() - 0.5).slice(0, targetCount)
  )
  const [allChoices] = useState<EverydayObject[]>(() => {
    const targetIds = new Set(targets.map((x) => x.id))
    const distractors = INDIAN_OBJECTS.filter((x) => !targetIds.has(x.id))
      .sort(() => Math.random() - 0.5)
      .slice(0, totalOptions - targetCount)
    return [...targets, ...distractors].sort(() => Math.random() - 0.5)
  })
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const recallStartRef = useRef<number>(Date.now())

  useEffect(() => {
    if (phase === 'observe') {
      speakGuidance(`${t.games.objectRecall.observeTitle}. ${t.games.objectRecall.observeSubtitle}`)
    } else {
      speakGuidance(`${t.games.objectRecall.recallTitle}. ${t.games.objectRecall.recallSubtitle}`)
    }
  }, [phase, speakGuidance, t.games.objectRecall])

  useEffect(() => {
    if (phase !== 'observe') return
    if (secondsLeft <= 0) {
      setPhase('recall')
      recallStartRef.current = Date.now()
      return
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [phase, secondsLeft])

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleCheck = () => {
    const rt = Date.now() - recallStartRef.current
    const targetIdSet = new Set(targets.map((x) => x.id))
    const correctSelected = selectedIds.filter((id) => targetIdSet.has(id)).length
    const wrongSelected = selectedIds.filter((id) => !targetIdSet.has(id)).length
    const totalAttempts = Math.max(targetCount, selectedIds.length)
    const accuracy = Math.max(
      0,
      Math.round(((correctSelected - wrongSelected * 0.5) / targetCount) * 100)
    )
    const score = Math.max(20, correctSelected * 20 - wrongSelected * 10)

    onComplete({
      score,
      accuracy: Math.min(100, accuracy),
      responseTimeMs: Math.round(rt / Math.max(1, selectedIds.length)),
      attempts: totalAttempts,
    })
  }

  if (phase === 'observe') {
    return (
      <div className="max-w-2xl mx-auto space-y-6 text-center">
        <div className="rounded-2xl bg-white border border-[#E8E5EF] p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <h3 className="text-[22px] font-bold text-[#252238]">
              {t.games.objectRecall.observeTitle}
            </h3>
            <p className="text-[16px] text-[#56526A]">{t.games.objectRecall.observeSubtitle}</p>
            <p className="text-[16px] font-semibold text-[#55418D]">
              {secondsLeft} {t.games.objectRecall.secondsLeft}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-2">
            {targets.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#E8E5EF] bg-[#F8F7FC] p-5 flex flex-col items-center gap-2"
              >
                <span className="text-5xl" aria-hidden="true">
                  {item.emoji}
                </span>
                <span className="text-[17px] font-semibold text-[#252238]">{item.name}</span>
              </div>
            ))}
          </div>

          <Button
            size="lg"
            variant="secondary"
            onClick={() => {
              setPhase('recall')
              recallStartRef.current = Date.now()
            }}
          >
            {t.games.objectRecall.readyBtn}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-center">
      <div className="rounded-2xl bg-white border border-[#E8E5EF] p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <h3 className="text-[22px] font-bold text-[#252238]">
            {t.games.objectRecall.recallTitle}
          </h3>
          <p className="text-[16px] text-[#56526A]">{t.games.objectRecall.recallSubtitle}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-2">
          {allChoices.map((item) => {
            const isSelected = selectedIds.includes(item.id)
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleSelect(item.id)}
                aria-pressed={isSelected}
                className={`min-h-[96px] rounded-2xl border-2 p-4 flex flex-col items-center justify-center gap-1.5 transition-colors ${
                  isSelected
                    ? 'border-[#55418D] bg-[#EDE8F7] text-[#252238]'
                    : 'border-[#E8E5EF] bg-white hover:border-[#55418D]/50'
                }`}
              >
                <span className="text-4xl" aria-hidden="true">
                  {item.emoji}
                </span>
                <span className="text-[16px] font-semibold">{item.name}</span>
              </button>
            )
          })}
        </div>

        <Button
          size="xl"
          className="w-full sm:w-auto"
          disabled={selectedIds.length === 0}
          onClick={handleCheck}
        >
          {t.games.objectRecall.checkBtn}
        </Button>
      </div>
    </div>
  )
}
