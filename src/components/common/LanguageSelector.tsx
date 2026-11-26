import React from 'react'
import { Globe } from 'lucide-react'
import { useLanguage } from '@/i18n'
import type { Language } from '@/types'

const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'mr', label: 'मराठी' },
]

export const LanguageSelector: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { language, setLanguage, t } = useLanguage()

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <Globe className="h-4 w-4 text-[#55418D]" aria-hidden="true" />
      <label htmlFor="mc-language-select" className="sr-only">
        {t.app.language}
      </label>
      <select
        id="mc-language-select"
        value={language}
        onChange={(e) => setLanguage(e.target.value as Language)}
        aria-label={t.app.language}
        className="min-h-[44px] rounded-xl border border-[#E8E5EF] bg-white px-3 py-2 text-[15px] font-medium text-[#252238] hover:border-[#55418D]/50 focus:border-[#55418D] focus:outline-none"
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.label}
          </option>
        ))}
      </select>
    </div>
  )
}
