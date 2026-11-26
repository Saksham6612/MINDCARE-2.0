import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Mic, Volume2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useLanguage } from '@/i18n'
import { useVoiceCompanion } from '@/hooks/useVoiceCompanion'

export const FloatingMicButton: React.FC = () => {
  const { user } = useAuth()
  const { t } = useLanguage()
  const { voiceState, stopSpeaking } = useVoiceCompanion()
  const navigate = useNavigate()
  const location = useLocation()

  if (!user) return null
  if (location.pathname.endsWith('/voice')) return null

  const targetRoute = user.role === 'caregiver' ? '/caregiver/voice' : '/patient/voice'

  return (
    <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 flex items-center gap-2">
      {voiceState === 'SPEAKING' && (
        <button
          type="button"
          onClick={stopSpeaking}
          aria-label={t.voice.stopSpeaking}
          className="min-h-[48px] rounded-full border border-[#E8E5EF] bg-white px-4 py-2 text-[15px] font-semibold text-[#55418D] shadow-md hover:bg-[#EDE8F7] flex items-center gap-2"
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" />
          <span>{t.voice.stopSpeaking}</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => navigate(targetRoute)}
        aria-label={t.nav.voiceCompanion}
        className="flex h-16 w-16 items-center justify-center rounded-full bg-[#55418D] text-white shadow-lg hover:bg-[#463477] active:bg-[#3A2B64] transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-[#55418D]/40"
      >
        <Mic className="h-7 w-7" aria-hidden="true" />
      </button>
    </div>
  )
}
