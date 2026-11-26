import React, { useEffect, useState } from 'react'
import { Check, Shield, Users } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useLanguage } from '@/i18n'
import {
  getCaregiverLinks,
  linkCaregiverWithCode,
  revokeCaregiverLink,
} from '@/services/dataService'
import { LanguageSelector } from '@/components/common/LanguageSelector'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import type { PatientCaregiverLink } from '@/types'

export const SettingsPage: React.FC = () => {
  const { user, updateProfile } = useAuth()
  const { t } = useLanguage()

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [dailyGoal, setDailyGoal] = useState(String(user?.daily_goal || 2))
  const [savedMsg, setSavedMsg] = useState('')
  const [links, setLinks] = useState<PatientCaregiverLink[]>([])
  const [linkCodeInput, setLinkCodeInput] = useState('')
  const [linkFeedback, setLinkFeedback] = useState('')

  useEffect(() => {
    if (!user) return
    setFullName(user.full_name)
    setDailyGoal(String(user.daily_goal || 2))
    getCaregiverLinks(user.id, user.role).then(setLinks)
  }, [user])

  if (!user) return null

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateProfile({
      full_name: fullName.trim() || user.full_name,
      daily_goal: Math.max(1, Math.min(10, Number(dailyGoal) || 2)),
    })
    setSavedMsg(t.settings.savedSuccess)
    setTimeout(() => setSavedMsg(''), 2500)
  }

  const handleLinkPatient = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await linkCaregiverWithCode(user, linkCodeInput)
    setLinkFeedback(res.message)
    if (res.success) {
      setLinkCodeInput('')
      const updated = await getCaregiverLinks(user.id, user.role)
      setLinks(updated)
    }
  }

  const handleRevoke = async (linkId: string) => {
    await revokeCaregiverLink(linkId)
    const updated = await getCaregiverLinks(user.id, user.role)
    setLinks(updated)
  }

  return (
    <div className="space-y-7 max-w-3xl">
      <div className="space-y-1.5">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-[#252238]">{t.settings.title}</h1>
        <p className="text-[18px] text-[#56526A]">{t.settings.subtitle}</p>
      </div>

      {/* Profile */}
      <Card>
        <CardContent className="p-6 space-y-5">
          <h2 className="text-[21px] font-bold text-[#252238]">{t.settings.profileSection}</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              label={t.settings.nameLabel}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            {user.role === 'patient' && (
              <Input
                label={t.settings.dailyGoalLabel}
                type="number"
                min={1}
                max={10}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(e.target.value)}
              />
            )}
            <div className="flex items-center gap-3">
              <Button type="submit" size="lg">
                {t.app.save}
              </Button>
              {savedMsg && (
                <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#226B41]">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  {savedMsg}
                </span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Language */}
      <Card>
        <CardContent className="p-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-[21px] font-bold text-[#252238]">{t.settings.languageSection}</h2>
          <LanguageSelector />
        </CardContent>
      </Card>

      {/* Accessibility */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <h2 className="text-[21px] font-bold text-[#252238]">
            {t.settings.accessibilitySection}
          </h2>

          <label className="flex items-center justify-between gap-4 rounded-xl border border-[#E8E5EF] p-4 cursor-pointer">
            <div>
              <p className="text-[17px] font-semibold text-[#252238]">
                {t.settings.largeTextLabel}
              </p>
              <p className="text-[15px] text-[#777487]">{t.settings.largeTextDesc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(user.large_text)}
              onChange={(e) => updateProfile({ large_text: e.target.checked })}
              className="h-6 w-6 rounded border-[#E8E5EF] text-[#55418D]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 rounded-xl border border-[#E8E5EF] p-4 cursor-pointer">
            <div>
              <p className="text-[17px] font-semibold text-[#252238]">
                {t.settings.reducedMotionLabel}
              </p>
              <p className="text-[15px] text-[#777487]">{t.settings.reducedMotionDesc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(user.reduced_motion)}
              onChange={(e) => updateProfile({ reduced_motion: e.target.checked })}
              className="h-6 w-6 rounded border-[#E8E5EF] text-[#55418D]"
            />
          </label>
        </CardContent>
      </Card>

      {/* Linking & Consent */}
      <Card>
        <CardContent className="p-6 space-y-5">
          <h2 className="text-[21px] font-bold text-[#252238] flex items-center gap-2">
            <Users className="h-5 w-5 text-[#55418D]" aria-hidden="true" />
            <span>{t.settings.linkingSection}</span>
          </h2>

          {user.role === 'patient' && (
            <div className="rounded-xl bg-[#EDE8F7]/60 border border-[#D8CFF0] p-4 space-y-1.5">
              <p className="text-[15px] font-medium text-[#56526A]">{t.settings.yourLinkCode}</p>
              <p className="text-[28px] font-bold tracking-widest text-[#55418D]">
                {user.link_code || 'ASHA24'}
              </p>
              <p className="text-[14px] text-[#56526A]">{t.settings.shareCodeHelp}</p>
            </div>
          )}

          {user.role === 'caregiver' && (
            <form onSubmit={handleLinkPatient} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <Input
                    label={t.settings.enterLinkCode}
                    value={linkCodeInput}
                    onChange={(e) => setLinkCodeInput(e.target.value)}
                    placeholder="e.g., ASHA24"
                  />
                </div>
                <div className="sm:self-end">
                  <Button type="submit" size="lg" className="w-full sm:w-auto">
                    {t.settings.linkPatientBtn}
                  </Button>
                </div>
              </div>
              {linkFeedback && (
                <p className="text-[15px] font-medium text-[#55418D]">{linkFeedback}</p>
              )}
            </form>
          )}

          {links.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-[16px] font-semibold text-[#252238]">
                {t.settings.linkedCaregivers}
              </p>
              <ul className="divide-y divide-[#E8E5EF] rounded-xl border border-[#E8E5EF]">
                {links.map((l) => (
                  <li key={l.id} className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[17px] font-semibold text-[#252238]">
                        {user.role === 'patient' ? l.caregiver_name : l.patient_name}
                      </p>
                      <Badge variant="success">Active Consent</Badge>
                    </div>
                    <Button variant="outline" size="md" onClick={() => handleRevoke(l.id)}>
                      {t.settings.revokeAccess}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Privacy & Consent */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <h2 className="text-[21px] font-bold text-[#252238] flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#299C91]" aria-hidden="true" />
            <span>{t.settings.consentSection}</span>
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[16px] font-medium text-[#252238]">{t.settings.consentStatus}</p>
              <Badge variant={user.consent_accepted ? 'success' : 'warning'}>
                {user.consent_accepted ? t.settings.consentActive : t.settings.consentRevoked}
              </Badge>
            </div>
            <Button
              variant="outline"
              size="md"
              onClick={() =>
                updateProfile({
                  consent_accepted: !user.consent_accepted,
                  consent_updated_at: new Date().toISOString(),
                })
              }
            >
              {user.consent_accepted ? t.settings.withdrawConsent : t.settings.acceptConsent}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
