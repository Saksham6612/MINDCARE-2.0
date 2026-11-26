import React, { useState, useRef, useEffect } from 'react'
import { useLanguage } from '@/i18n'
import { useVoiceCompanion } from '@/hooks/useVoiceCompanion'
import type { Difficulty } from '@/types'

interface BoardItem {
  id: number
  symbol: string
  label: string
  isTarget: boolean
  found: boolean
}

const TARGET_SETS = [
  { target: '🟢', targetName: 'Green Circles', distractors: ['🔵', '🟡', '🔺'] },
  { target: '⭐', targetName: 'Gold Stars', distractors: ['🌙', '☁️', '🌸'] },
  { target: '🪔', targetName: 'Diyas', distractors: ['🪷', '🔔', '🥭'] },
]

function buildRound(roundIdx: number, difficulty: Difficulty) {
  const set = TARGET_SETS[roundIdx % TARGET_SETS.length]
  const gridSize = difficulty === 'easy' ? 9 : difficulty === 'medium' ? 12 : 16
  const targetCount = difficulty === 'easy' ? 3 : 4

  const items: BoardItem[] = []
  for (let i = 0; i < gridSize; i++) {
    const isTarget = i < targetCount
    const sym = isTarget
      ? set.target
      : set.distractors[i % set.distractors.length]
    items.push({
      id: i,
      symbol: sym,
      label: isTarget ? set.targetName : 'Other item',
      isTarget,
      found: false,
    })
  }
  return {
    targetSymbol: set.target,
    targetName: set.targetName,
    targetCount,
    items: items.sort(() => Math.random() - 0.5),
  }
}

interface Props {
  difficulty: Difficulty
  onComplete: (result: {
    score: number
    accuracy: number
    responseTimeMs: number
    attempts: number
  }) => void
}

export const AttentionChallengeGame: React.FC<Props> = ({ difficulty, onComplete }) => {
  const { t } = useLanguage()
  const { speakGuidance } = useVoiceCompanion()
  const totalRounds = 3

  const [round, setRound] = useState(0)
  const [board, setBoard] = useState(() => buildRound(0, difficulty))

  useEffect(() => {
    speakGuidance(`${t.games.attentionChallenge.findTarget} ${board.targetName}`)
  }, [round, board.targetName, speakGuidance, t.games.attentionChallenge.findTarget])
  const [correctTaps, setCorrectTaps] = useState(0)
  const [wrongTaps, setWrongTaps] = useState(0)
  const [hint, setHint] = useState('')
  const lastTapRef = useRef<number>(Date.now())
  const responseTimesRef = useRef<number[]>([])

  const foundInRound = board.items.filter((i) => i.isTarget && i.found).length
  const remaining = board.targetCount - foundInRound

  const handleTap = (item: BoardItem) => {
    if (item.found) return
    const now = Date.now()
    responseTimesRef.current.push(now - lastTapRef.current)
    lastTapRef.current = now

    if (item.isTarget) {
      setHint('')
      const nextCorrect = correctTaps + 1
      setCorrectTaps(nextCorrect)
      const updatedItems = board.items.map((i) =>
        i.id === item.id ? { ...i, found: true } : i
      )
      setBoard({ ...board, items: updatedItems })

      const newFoundCount = updatedItems.filter((i) => i.isTarget && i.found).length
      if (newFoundCount >= board.targetCount) {
        if (round + 1 >= totalRounds) {
          const totalAttempts = nextCorrect + wrongTaps
          const accuracy = Math.round((nextCorrect / Math.max(1, totalAttempts)) * 100)
          const avgRt =
            responseTimesRef.current.reduce((a, b) => a + b, 0) /
            Math.max(1, responseTimesRef.current.length)
          onComplete({
            score: Math.max(30, nextCorrect * 10 - wrongTaps * 3),
            accuracy,
            responseTimeMs: Math.round(avgRt),
            attempts: totalAttempts,
          })
        } else {
          setTimeout(() => {
            const nextR = round + 1
            setRound(nextR)
            setBoard(buildRound(nextR, difficulty))
            lastTapRef.current = Date.now()
          }, 450)
        }
      }
    } else {
      setWrongTaps((w) => w + 1)
      setHint(t.games.attentionChallenge.wrongTap)
    }
  }

  const cols = difficulty === 'hard' ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-4'

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-[#E8E5EF] px-5 py-3.5">
        <span className="text-[17px] font-semibold text-[#252238]">
          {t.games.round} {round + 1} {t.games.of} {totalRounds}
        </span>
        <span className="text-[17px] font-semibold text-[#55418D]">
          {t.games.attentionChallenge.findTarget}{' '}
          <span className="text-2xl align-middle">{board.targetSymbol}</span> {board.targetName}
        </span>
        <span className="text-[16px] text-[#299C91] font-medium">
          {t.games.attentionChallenge.remaining}: {remaining}
        </span>
      </div>

      <div className={`grid ${cols} gap-3`}>
        {board.items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleTap(item)}
            aria-label={item.label}
            className={`min-h-[84px] rounded-2xl border-2 text-4xl flex items-center justify-center transition-colors ${
              item.found
                ? 'border-[#299C91] bg-[#E6F5F3] opacity-75'
                : 'border-[#E8E5EF] bg-white hover:border-[#55418D]'
            }`}
          >
            {item.symbol}
          </button>
        ))}
      </div>

      {hint && (
        <p role="status" className="text-center text-[15px] font-medium text-[#8A5B10] bg-[#FDF4E3] rounded-xl py-2.5 px-4">
          {hint}
        </p>
      )}
    </div>
  )
}
