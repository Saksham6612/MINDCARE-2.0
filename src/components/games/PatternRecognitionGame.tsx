import React, { useState, useRef } from 'react'
import { useLanguage } from '@/i18n'
import { useVoiceCompanion } from '@/hooks/useVoiceCompanion'
import type { Difficulty } from '@/types'

interface PatternPuzzle {
  sequence: string[]
  options: string[]
  answer: string
}

const PUZZLES_BY_DIFFICULTY: Record<Difficulty, PatternPuzzle[]> = {
  easy: [
    { sequence: ['🔵', '🟡', '🔵', '🟡', '🔵'], options: ['🟡', '🔵', '🟢', '🔺'], answer: '🟡' },
    { sequence: ['🌸', '🌿', '🌸', '🌿', '🌸'], options: ['🌸', '🌿', '🌞', '🍂'], answer: '🌿' },
    { sequence: ['🟪', '🟪', '🟠', '🟪', '🟪'], options: ['🟪', '🟠', '🔵', '🟢'], answer: '🟠' },
    { sequence: ['⭐', '🌙', '⭐', '🌙', '⭐'], options: ['🌙', '⭐', '🌞', '☁️'], answer: '🌙' },
    { sequence: ['🔺', '🟢', '🔺', '🟢', '🔺'], options: ['🔺', '🟢', '🔵', '🟡'], answer: '🟢' },
  ],
  medium: [
    { sequence: ['🔵', '🟢', '🟡', '🔵', '🟢'], options: ['🟡', '🔵', '🟢', '🟠'], answer: '🟡' },
    { sequence: ['🌸', '🌸', '🌿', '🌸', '🌸'], options: ['🌿', '🌸', '🍂', '🌞'], answer: '🌿' },
    { sequence: ['🔺', '🟦', '🔺', '🟦', '🟦', '🔺'], options: ['🟦', '🔺', '🟢', '🟡'], answer: '🟦' },
    { sequence: ['🌞', '☁️', '🌧️', '🌞', '☁️'], options: ['🌧️', '🌞', '☁️', '🌙'], answer: '🌧️' },
    { sequence: ['🪔', '🪷', '🔔', '🪔', '🪷'], options: ['🔔', '🪔', '🪷', '🥭'], answer: '🔔' },
  ],
  hard: [
    { sequence: ['🔵', '🟡', '🟡', '🔵', '🟡'], options: ['🟡', '🔵', '🟢', '🔺'], answer: '🟡' },
    { sequence: ['🔺', '🟢', '🟦', '⭐', '🔺', '🟢'], options: ['🟦', '⭐', '🔺', '🟢'], answer: '🟦' },
    { sequence: ['🌸', '🌿', '🍂', '🌸', '🌿'], options: ['🍂', '🌸', '🌿', '🌞'], answer: '🍂' },
    { sequence: ['🟪', '🟠', '🟪', '🟪', '🟠'], options: ['🟪', '🟠', '🔵', '🟢'], answer: '🟪' },
    { sequence: ['🌞', '🌙', '⭐', '🌞', '🌙'], options: ['⭐', '🌞', '🌙', '☁️'], answer: '⭐' },
  ],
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

export const PatternRecognitionGame: React.FC<Props> = ({ difficulty, onComplete }) => {
  const { t } = useLanguage()
  const { speakGuidance } = useVoiceCompanion()
  const puzzles = PUZZLES_BY_DIFFICULTY[difficulty]

  const [round, setRound] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)
  const roundStartRef = useRef<number>(Date.now())
  const responseTimesRef = useRef<number[]>([])

  const current = puzzles[round]

  const handleSelect = (option: string) => {
    if (feedback) return
    const rt = Date.now() - roundStartRef.current
    responseTimesRef.current.push(rt)
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)

    const isCorrect = option === current.answer
    const nextCorrect = isCorrect ? correctCount + 1 : correctCount
    if (isCorrect) setCorrectCount(nextCorrect)

    const msg = isCorrect
      ? t.games.patternRecognition.correctFeedback
      : t.games.patternRecognition.tryAgainFeedback
    setFeedback({
      ok: isCorrect,
      msg,
    })
    speakGuidance(`${t.games.round} ${round + 1} complete. ${msg}`)

    setTimeout(() => {
      setFeedback(null)
      if (round + 1 >= puzzles.length) {
        const accuracy = Math.round((nextCorrect / puzzles.length) * 100)
        const avgRt =
          responseTimesRef.current.reduce((a, b) => a + b, 0) / responseTimesRef.current.length
        onComplete({
          score: nextCorrect * 20,
          accuracy,
          responseTimeMs: Math.round(avgRt),
          attempts: nextAttempts,
        })
      } else {
        setRound((r) => r + 1)
        roundStartRef.current = Date.now()
      }
    }, 950)
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between rounded-xl bg-white border border-[#E8E5EF] px-5 py-3.5">
        <span className="text-[17px] font-semibold text-[#252238]">
          {t.games.round} {round + 1} {t.games.of} {puzzles.length}
        </span>
        <span className="text-[17px] font-medium text-[#299C91]">
          {t.games.score}: {correctCount * 20}
        </span>
      </div>

      <div className="rounded-2xl bg-white border border-[#E8E5EF] p-6 sm:p-8 space-y-6 text-center">
        <h3 className="text-[20px] font-semibold text-[#252238]">
          {t.games.patternRecognition.question}
        </h3>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 py-2">
          {current.sequence.map((item, idx) => (
            <div
              key={idx}
              className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-[#F8F7FC] border border-[#E8E5EF] text-3xl sm:text-4xl"
            >
              {item}
            </div>
          ))}
          <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl border-2 border-dashed border-[#55418D] bg-[#EDE8F7]/50 text-2xl font-bold text-[#55418D]">
            ?
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {current.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelect(opt)}
              disabled={Boolean(feedback)}
              className="min-h-[76px] rounded-2xl border-2 border-[#E8E5EF] bg-white hover:border-[#55418D] hover:bg-[#EDE8F7]/40 text-4xl flex items-center justify-center transition-colors"
            >
              {opt}
            </button>
          ))}
        </div>

        {feedback && (
          <p
            role="status"
            className={`rounded-xl px-4 py-3 text-[16px] font-semibold ${
              feedback.ok
                ? 'bg-[#EAF5EE] text-[#226B41]'
                : 'bg-[#FDF4E3] text-[#8A5B10]'
            }`}
          >
            {feedback.msg}
          </p>
        )}
      </div>
    </div>
  )
}
