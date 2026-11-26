import React from 'react'
import { ShieldCheck } from 'lucide-react'
import { useLanguage } from '@/i18n'

export const DisclaimerBanner: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { t } = useLanguage()
  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-xl border border-[#E8E5EF] bg-white px-4 ${
        compact ? 'py-2.5 text-[14px]' : 'py-3.5 text-[15px]'
      } text-[#56526A]`}
    >
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#299C91]" aria-hidden="true" />
      <p className="leading-relaxed">{t.app.disclaimer}</p>
    </div>
  )
}
