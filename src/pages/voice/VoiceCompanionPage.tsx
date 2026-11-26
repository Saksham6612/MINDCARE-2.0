import React, { useState } from 'react'
import {
  Mic,
  Square,
  Volume2,
  VolumeX,
  RotateCcw,
  PhoneOff,
  Send,
  Shield,
  Check,
  X,
} from 'lucide-react'
import { useLanguage } from '@/i18n'
import { useVoiceCompanion } from '@/hooks/useVoiceCompanion'
import { LanguageSelector } from '@/components/common/LanguageSelector'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

export const VoiceCompanionPage: React.FC = () => {
  const { t } = useLanguage()
  const {
    voiceState,
    sessionMode,
    sessionNotice,
    audioLevel,
    transcript,
    errorMessage,
    muted,
    saveTranscript,
    setSaveTranscript,
    pendingConfirmation,
    startListening,
    stopListening,
    retryConnection,
    sendTextMessage,
    stopSpeaking,
    repeatLastResponse,
    toggleMute,
    endConversation,
    confirmPendingAction,
    cancelPendingAction,
  } = useVoiceCompanion()

  const [textInput, setTextInput] = useState('')

  const stateBadge = () => {
    switch (voiceState) {
      case 'LISTENING':
        return <Badge variant="teal">{t.voice.listening}</Badge>
      case 'PROCESSING':
        return <Badge variant="lavender">{t.voice.processing}</Badge>
      case 'SPEAKING':
        return <Badge variant="success">{t.voice.speaking}</Badge>
      case 'ERROR':
        return <Badge variant="warning">{t.voice.error}</Badge>
      default:
        return <Badge variant="neutral">{t.voice.ready}</Badge>
    }
  }

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!textInput.trim()) return
    const msg = textInput
    setTextInput('')
    await sendTextMessage(msg)
  }

  const waveBars = [0.4, 0.75, 1, 0.85, 0.55, 0.9, 0.65]

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[28px] sm:text-[32px] font-bold text-[#252238]">
              {t.voice.title}
            </h1>
            <Badge variant={sessionMode === 'openai_realtime' ? 'teal' : 'warning'}>
              {sessionMode === 'openai_realtime' ? 'OpenAI Realtime' : 'DEMO PIPELINE'}
            </Badge>
          </div>
          <p className="text-[17px] text-[#56526A]">{t.voice.subtitle}</p>
        </div>
        <LanguageSelector />
      </div>

      {/* Main Voice Control Card */}
      <Card className="border-2 border-[#EDE8F7]">
        <CardContent className="p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
          <div className="flex items-center gap-2">{stateBadge()}</div>

          {/* Large Accessible Microphone Button */}
          <button
            type="button"
            onClick={voiceState === 'LISTENING' ? stopListening : startListening}
            aria-label={voiceState === 'LISTENING' ? t.voice.listening : t.voice.tapToSpeak}
            className={`relative flex h-32 w-32 items-center justify-center rounded-full text-white shadow-lg transition-all focus-visible:ring-4 focus-visible:ring-[#55418D]/40 ${
              voiceState === 'LISTENING'
                ? 'bg-[#299C91] scale-105'
                : 'bg-[#55418D] hover:bg-[#463477]'
            }`}
          >
            {voiceState === 'LISTENING' ? (
              <Square className="h-12 w-12 fill-current" aria-hidden="true" />
            ) : (
              <Mic className="h-14 w-14" aria-hidden="true" />
            )}
          </button>

          {/* Audio Waveform */}
          <div
            className="flex items-center justify-center gap-2 h-10"
            aria-hidden="true"
          >
            {waveBars.map((mult, idx) => {
              const activeHeight =
                voiceState === 'LISTENING'
                  ? Math.max(10, Math.round((audioLevel || 35) * mult * 0.4))
                  : voiceState === 'SPEAKING'
                  ? Math.round(14 + mult * 20)
                  : 8
              return (
                <span
                  key={idx}
                  className={`w-2 rounded-full transition-all ${
                    voiceState === 'LISTENING'
                      ? 'bg-[#299C91]'
                      : voiceState === 'SPEAKING'
                      ? 'bg-[#55418D]'
                      : 'bg-[#D8CFF0]'
                  }`}
                  style={{ height: `${activeHeight}px` }}
                />
              )
            })}
          </div>

          <p className="text-[18px] font-semibold text-[#252238]">
            {voiceState === 'LISTENING'
              ? t.voice.listening
              : voiceState === 'PROCESSING'
              ? t.voice.processing
              : voiceState === 'SPEAKING'
              ? t.voice.speaking
              : t.voice.tapToSpeak}
          </p>

          {/* Action Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <Button
              variant="outline"
              size="md"
              onClick={stopSpeaking}
              disabled={voiceState !== 'SPEAKING'}
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              <span>{t.voice.stopSpeaking}</span>
            </Button>

            <Button
              variant="outline"
              size="md"
              onClick={repeatLastResponse}
              disabled={transcript.filter((x) => x.speaker === 'assistant').length === 0}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t.voice.repeatResponse}</span>
            </Button>

            <Button variant="outline" size="md" onClick={toggleMute} aria-pressed={muted}>
              {muted ? (
                <VolumeX className="h-4 w-4 text-[#C94A4A]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#299C91]" aria-hidden="true" />
              )}
              <span>{muted ? t.voice.unmute : t.voice.mute}</span>
            </Button>

            <Button variant="outline" size="md" onClick={endConversation}>
              <PhoneOff className="h-4 w-4 text-[#C94A4A]" aria-hidden="true" />
              <span>{t.voice.endConversation}</span>
            </Button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="w-full rounded-xl border border-[#F2DCAD] bg-[#FDF4E3] px-4 py-3.5 text-[16px] font-medium text-[#6E470B] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <span>{errorMessage}</span>
              <Button variant="outline" size="md" onClick={retryConnection} className="shrink-0">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Try Again</span>
              </Button>
            </div>
          )}

          {pendingConfirmation && (
            <div className="w-full rounded-2xl border-2 border-[#55418D] bg-[#EDE8F7]/50 p-5 text-left space-y-3">
              <p className="text-[15px] font-bold uppercase tracking-wide text-[#55418D]">
                {t.voice.confirmAction}
              </p>
              <p className="text-[18px] font-semibold text-[#252238]">
                {pendingConfirmation.prompt}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button size="md" onClick={confirmPendingAction}>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>{t.app.confirm}</span>
                </Button>
                <Button variant="outline" size="md" onClick={cancelPendingAction}>
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>{t.app.cancel}</span>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Live Transcript & Alternative Text Input */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <h2 className="text-[20px] font-bold text-[#252238]">{t.voice.transcriptTitle}</h2>

          <div
            aria-live="polite"
            className="min-h-[160px] max-h-[320px] overflow-y-auto space-y-3 rounded-xl bg-[#F8F7FC] border border-[#E8E5EF] p-4"
          >
            {transcript.length === 0 ? (
              <p className="text-[16px] text-[#777487] text-center py-8">
                {t.voice.emptyTranscript}
              </p>
            ) : (
              transcript.map((item) => (
                <div
                  key={item.id}
                  className={`flex ${item.speaker === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-[17px] leading-relaxed ${
                      item.speaker === 'user'
                        ? 'bg-[#55418D] text-white'
                        : 'bg-white border border-[#E8E5EF] text-[#252238]'
                    }`}
                  >
                    {item.text}
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleTextSubmit} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={t.voice.typePlaceholder}
              aria-label={t.voice.typePlaceholder}
              className="flex-1 min-h-[48px] rounded-xl border border-[#E8E5EF] bg-white px-4 py-3 text-[17px] text-[#252238] placeholder:text-[#777487] focus:border-[#55418D] focus:outline-none"
            />
            <Button type="submit" size="lg">
              <Send className="h-5 w-5" aria-hidden="true" />
              <span>{t.voice.sendBtn}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Privacy & Optional Transcript Control */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-start gap-3 text-[15px] text-[#56526A]">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#299C91]" aria-hidden="true" />
            <div className="space-y-1">
              <p>{t.voice.privacyNote}</p>
              {sessionNotice && <p className="text-[14px] text-[#777487]">{sessionNotice}</p>}
            </div>
          </div>
          <label className="flex items-center gap-3 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={saveTranscript}
              onChange={(e) => setSaveTranscript(e.target.checked)}
              className="h-5 w-5 rounded border-[#E8E5EF] text-[#55418D]"
            />
            <span className="text-[15px] font-medium text-[#252238]">
              {t.voice.saveTranscriptToggle}
            </span>
          </label>
        </CardContent>
      </Card>
    </div>
  )
}
