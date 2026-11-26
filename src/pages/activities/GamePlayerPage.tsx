import React, { useState, useRef } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Play, Volume2, VolumeX } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useLanguage } from '@/i18n'
import { useVoiceCompanion } from '@/hooks/useVoiceCompanion'
import { getGameInfo, getDifficultyLabel } from '@/lib/gameHelpers'
import { saveGameSession } from '@/services/dataService'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { GameCompletionScreen } from '@/components/games/GameCompletionScreen'
import { MemoryMatchGame } from '@/components/games/MemoryMatchGame'
import { PatternRecognitionGame } from '@/components/games/PatternRecognitionGame'
import { AttentionChallengeGame } from '@/components/games/AttentionChallengeGame'
import { NumberSequenceGame } from '@/components/games/NumberSequenceGame'
import { ObjectRecallGame } from '@/components/games/ObjectRecallGame'
import type { Difficulty, GameSlug } from '@/types'

const VALID_SLUGS: GameSlug[] = [
  'memory-match',
  'pattern-recognition',
  'attention-challenge',
  'number-sequence',
  'object-recall',
]

export const GamePlayerPage: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user, isDemoMode } = useAuth()
  const { t } = useLanguage()
  const { guidanceEnabled, setGuidanceEnabled, speakGuidance, stopSpeaking } = useVoiceCompanion()

  const slug: GameSlug = VALID_SLUGS.includes(gameId as GameSlug)
    ? (gameId as GameSlug)
    : 'memory-match'

  const initialDiff = searchParams.get('difficulty') as Difficulty | null
  const [difficulty, setDifficulty] = useState<Difficulty>(
    initialDiff && ['easy', 'medium', 'hard'].includes(initialDiff) ? initialDiff : 'easy'
  )
  const [stage, setStage] = useState<'intro' | 'playing' | 'complete'>('intro')
  const [runKey, setRunKey] = useState(0)
  const [result, setResult] = useState<{
    score: number
    accuracy: number
    responseTimeMs: number
    attempts: number
  } | null>(null)
  const [saved, setSaved] = useState(false)
  const startedAtRef = useRef<string>(new Date().toISOString())

  const info = getGameInfo(slug, t)
  const Icon = info.icon

  const handleStart = () => {
    startedAtRef.current = new Date().toISOString()
    setSaved(false)
    setRunKey((k) => k + 1)
    setStage('playing')
  }

  const handleComplete = async (res: {
    score: number
    accuracy: number
    responseTimeMs: number
    attempts: number
  }) => {
    setResult(res)
    setStage('complete')
    speakGuidance(`${t.games.greatJob} ${info.name}. ${t.games.accuracy}: ${Math.round(res.accuracy)}%.`)
    if (user) {
      await saveGameSession({
        patient_id: user.id,
        game_slug: slug,
        started_at: startedAtRef.current,
        completed_at: new Date().toISOString(),
        score: res.score,
        accuracy: res.accuracy,
        response_time_ms: res.responseTimeMs,
        attempts: res.attempts,
        difficulty,
        is_demo: isDemoMode,
      })
      setSaved(true)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          size="md"
          onClick={() => {
            stopSpeaking()
            navigate('/patient/activities')
          }}
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{t.games.backToLibrary}</span>
        </Button>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            onClick={() => {
              if (guidanceEnabled) stopSpeaking()
              setGuidanceEnabled(!guidanceEnabled)
            }}
            aria-pressed={guidanceEnabled}
          >
            {guidanceEnabled ? (
              <Volume2 className="h-5 w-5 text-[#299C91]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-5 w-5 text-[#777487]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {guidanceEnabled ? t.voice.voiceGuidanceOn : t.voice.voiceGuidanceOff}
            </span>
          </Button>
          <h1 className="text-[22px] sm:text-[26px] font-bold text-[#252238] truncate">
            {info.name}
          </h1>
        </div>
      </div>

      {stage === 'intro' && (
        <Card className="max-w-xl mx-auto">
          <CardContent className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${info.accentBg} ${info.accentText}`}
              >
                <Icon className="h-8 w-8" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[24px] font-bold text-[#252238]">{info.name}</h2>
                <p className="text-[16px] text-[#56526A]">{info.shortDesc}</p>
              </div>
            </div>

            <div className="rounded-xl bg-[#F8F7FC] border border-[#E8E5EF] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[17px] font-bold text-[#252238]">{t.games.instructions}</h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => speakGuidance(`${info.name}. ${info.instructions}`, true)}
                >
                  <Volume2 className="h-5 w-5 text-[#55418D]" aria-hidden="true" />
                  <span>{t.voice.readAloud}</span>
                </Button>
              </div>
              <p className="text-[17px] text-[#56526A] leading-relaxed">{info.instructions}</p>
            </div>

            <div className="space-y-2.5">
              <span className="block text-[16px] font-semibold text-[#252238]">
                {t.games.difficulty}
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    aria-pressed={difficulty === d}
                    className={`min-h-[48px] rounded-xl border-2 text-[16px] font-semibold transition-colors ${
                      difficulty === d
                        ? 'border-[#55418D] bg-[#EDE8F7] text-[#55418D]'
                        : 'border-[#E8E5EF] bg-white text-[#56526A] hover:border-[#55418D]/40'
                    }`}
                  >
                    {getDifficultyLabel(d, t)}
                  </button>
                ))}
              </div>
            </div>

            <Button size="xl" className="w-full" onClick={handleStart}>
              <Play className="h-6 w-6 fill-current" aria-hidden="true" />
              <span>{t.app.start}</span>
            </Button>
          </CardContent>
        </Card>
      )}

      {stage === 'playing' && (
        <div key={runKey}>
          {slug === 'memory-match' && (
            <MemoryMatchGame difficulty={difficulty} onComplete={handleComplete} />
          )}
          {slug === 'pattern-recognition' && (
            <PatternRecognitionGame difficulty={difficulty} onComplete={handleComplete} />
          )}
          {slug === 'attention-challenge' && (
            <AttentionChallengeGame difficulty={difficulty} onComplete={handleComplete} />
          )}
          {slug === 'number-sequence' && (
            <NumberSequenceGame difficulty={difficulty} onComplete={handleComplete} />
          )}
          {slug === 'object-recall' && (
            <ObjectRecallGame difficulty={difficulty} onComplete={handleComplete} />
          )}
        </div>
      )}

      {stage === 'complete' && result && (
        <GameCompletionScreen
          gameName={info.name}
          score={result.score}
          accuracy={result.accuracy}
          avgResponseMs={result.responseTimeMs}
          saved={saved}
          onRestart={handleStart}
          onBack={() => navigate('/patient/activities')}
        />
      )}
    </div>
  )
}
