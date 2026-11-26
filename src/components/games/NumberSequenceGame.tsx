import React, { useState, useRef } from 'react'
import { Volume2 } from 'lucide-react'
import { useLanguage } from '@/i18n'
import { useVoiceCompanion } from '@/hooks/useVoiceCompanion'
import { Button } from '@/components/ui/Button'
import type { Difficulty } from '@/types'

interface SequenceItem {
  numbers: (number | null)[]
  options: number[]
  answer: number
}

const SEQUENCES: Record<Difficulty, SequenceItem[]> = {
  easy: [
    { numbers: [2, 4, 6, 8, null], options: [9, 10, 12, 14], answer: 10 },
    { numbers: [5, 10, 15, null, 25], options: [18, 20, 22, 30], answer: 20 },
    { numbers: [10, 20, 30, 40, null], options: [45, 50, 55, 60], answer: 50 },
    { numbers: [3, 6, 9, null, 15], options: [10, 11, 12, 13], answer: 12 },
    { numbers: [1, 3, 5, 7, null], options: [8, 9, 10, 11], answer: 9 },
  ],
  medium: [
    { numbers: [4, 8, 12, 16, null], options: [18, 20, 22, 24], answer: 20 },
    { numbers: [25, 22, 19, null, 13], options: [15, 16, 17, 18], answer: 16 },
    { numbers: [7, 14, 21, 28, null], options: [32, 35, 36, 42], answer: 35 },
    { numbers: [11, 15, 19, null, 27], options: [21, 22, 23, 25], answer: 23 },
    { numbers: [50, 45, 40, 35, null], options: [25, 30, 32, 33], answer: 30 },
  ],
  hard: [
    { numbers: [2, 4, 8, 16, null], options: [24, 28, 32, 36], answer: 32 },
    { numbers: [3, 6, 12, 24, null], options: [36, 42, 48, 54], answer: 48 },
    { numbers: [1, 2, 4, 7, 11, null], options: [14, 15, 16, 18], answer: 16 },
    { numbers: [100, 91, 82, null, 64], options: [71, 72, 73, 74], answer: 73 },
    { numbers: [6, 13, 20, 27, null], options: [33, 34, 35, 36], answer: 34 },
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

export const NumberSequenceGame: React.FC<Props> = ({ difficulty, onComplete }) => {
  const { t } = useLanguage()
  const { speakGuidance } = useVoiceCompanion()
  const items = SEQUENCES[difficulty]

  const [round, setRound] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)
  const roundStartRef = useRef<number>(Date.now())
  const responseTimesRef = useRef<number[]>([])

  const current = items[round]

  const handleChoice = (val: number) => {
    if (feedback) return
    const rt = Date.now() - roundStartRef.current
    responseTimesRef.current.push(rt)
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)

    const isCorrect = val === current.answer
    const nextCorrect = isCorrect ? correctCount + 1 : correctCount
    if (isCorrect) setCorrectCount(nextCorrect)

    const msg = isCorrect
      ? t.games.numberSequence.correctFeedback
      : t.games.numberSequence.tryAgainFeedback
    setFeedback({
      ok: isCorrect,
      msg,
    })
    speakGuidance(`${msg} ${current.answer}.`)

    setTimeout(() => {
      setFeedback(null)
      if (round + 1 >= items.length) {
        const accuracy = Math.round((nextCorrect / items.length) * 100)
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
          {t.games.round} {round + 1} {t.games.of} {items.length}
        </span>
        <span className="text-[17px] font-medium text-[#299C91]">
          {t.games.score}: {correctCount * 20}
        </span>
      </div>

      <div className="rounded-2xl bg-white border border-[#E8E5EF] p-6 sm:p-8 space-y-6 text-center">
        <h3 className="text-[20px] font-semibold text-[#252238]">
          {t.games.numberSequence.question}
        </h3>

        <div>
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={() =>
              speakGuidance(
                current.numbers.map((n) => (n === null ? 'missing number' : String(n))).join(', '),
                true
              )
            }
          >
            <Volume2 className="h-5 w-5 text-[#55418D]" aria-hidden="true" />
            <span>{t.voice.readAloud}</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {current.numbers.map((num, idx) => (
            <div
              key={idx}
              className={`flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl text-[24px] sm:text-[26px] font-bold ${
                num === null
                  ? 'border-2 border-dashed border-[#55418D] bg-[#EDE8F7]/60 text-[#55418D]'
                  : 'border border-[#E8E5EF] bg-[#F8F7FC] text-[#252238]'
              }`}
            >
              {num === null ? '?' : num}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {current.options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => handleChoice(opt)}
              disabled={Boolean(feedback)}
              className="min-h-[68px] rounded-2xl border-2 border-[#E8E5EF] bg-white hover:border-[#55418D] hover:bg-[#EDE8F7]/40 text-[24px] font-bold text-[#252238] transition-colors"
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
