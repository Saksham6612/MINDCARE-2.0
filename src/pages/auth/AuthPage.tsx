import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Brain,
  User,
  HeartHandshake,
  Eye,
  EyeOff,
  Sparkles,
  Globe,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useLanguage } from '@/i18n'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { LanguageSelector } from '@/components/common/LanguageSelector'
import { DisclaimerBanner } from '@/components/common/DisclaimerBanner'
import type { UserRole } from '@/types'

export const AuthPage: React.FC<{ initialMode?: 'login' | 'register' }> = ({
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<UserRole>('patient')
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { signIn, signUp, signInDemo, isDemoMode } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password.trim() || (mode === 'register' && !fullName.trim())) {
      setError(t.auth.errorRequired)
      return
    }
    if (mode === 'register' && !consent) {
      setError(t.auth.errorConsent)
      return
    }

    setSubmitting(true)
    if (mode === 'login') {
      const res = await signIn(email, password)
      setSubmitting(false)
      if (res.error) {
        setError(res.error)
      } else {
        navigate('/')
      }
    } else {
      const res = await signUp({
        email,
        password,
        fullName,
        role,
        consentAccepted: consent,
      })
      setSubmitting(false)
      if (res.error) {
        setError(res.error)
      } else {
        navigate(role === 'caregiver' ? '/caregiver' : '/patient')
      }
    }
  }

  const handleDemo = (demoRole: UserRole) => {
    signInDemo(demoRole)
    navigate(demoRole === 'caregiver' ? '/caregiver' : '/patient')
  }

  return (
    <div className="min-h-screen bg-[#F8F7FC] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[#E8E5EF] bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#55418D] text-white shadow-sm">
              <Brain className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-[21px] font-bold text-[#252238] leading-tight">
                {t.app.name} 2.0
              </span>
              <span className="block text-[13px] text-[#777487]">{t.app.tagline}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isDemoMode && (
              <Badge variant="warning" className="hidden sm:inline-flex">
                {t.app.demoMode}
              </Badge>
            )}
            <LanguageSelector />
          </div>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-8 py-8 sm:py-12 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Warm Welcome & Instant Demo */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <Badge variant="lavender">India • English • हिन्दी • मराठी</Badge>
              <h1 className="text-[30px] sm:text-[36px] font-bold tracking-tight text-[#252238] leading-tight">
                {t.auth.welcomeTitle}
              </h1>
              <p className="text-[18px] text-[#56526A] leading-relaxed">
                {t.auth.welcomeSubtitle}
              </p>
            </div>

            {/* 3 Clear Pillars */}
            <div className="space-y-3">
              <div className="flex items-start gap-3.5 rounded-2xl border border-[#E8E5EF] bg-white p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDE8F7] text-[#55418D]">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[17px] font-semibold text-[#252238]">
                    5 Calm Cognitive Activities
                  </p>
                  <p className="text-[15px] text-[#777487]">
                    Memory, patterns, attention, numbers, and familiar everyday object recall.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-[#E8E5EF] bg-white p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F5F3] text-[#299C91]">
                  <Globe className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[17px] font-semibold text-[#252238]">
                    Designed for Older Adults
                  </p>
                  <p className="text-[15px] text-[#777487]">
                    Large readable text, high contrast, and simple one-step navigation.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-[#E8E5EF] bg-white p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDE8F7] text-[#55418D]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[17px] font-semibold text-[#252238]">
                    Consent-Based Caregiver Insights
                  </p>
                  <p className="text-[15px] text-[#777487]">
                    Share activity trends only with trusted family members via a consent code.
                  </p>
                </div>
              </div>
            </div>

            {/* Instant Demo Mode Card */}
            <Card className="border-2 border-[#EDE8F7] bg-white">
              <CardContent className="p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[17px] font-bold text-[#252238]">
                    {t.auth.demoSectionTitle}
                  </p>
                  <Badge variant="warning">DEMO</Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    className="justify-between"
                    onClick={() => handleDemo('patient')}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <User className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t.auth.demoPatientBtn}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="justify-between"
                    onClick={() => handleDemo('caregiver')}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <HeartHandshake
                        className="h-5 w-5 shrink-0 text-[#299C91]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{t.auth.demoCaregiverBtn}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Sign In / Register Form */}
          <div className="lg:col-span-6">
            <Card className="border border-[#E8E5EF] shadow-[0_6px_24px_rgba(37,34,56,0.05)]">
              <CardContent className="p-6 sm:p-8 space-y-6">
                {/* Mode Tabs */}
                <div
                  className="grid grid-cols-2 gap-2 rounded-xl bg-[#F8F7FC] p-1.5 border border-[#E8E5EF]"
                  role="tablist"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => {
                      setError('')
                      setMode('login')
                    }}
                    className={`min-h-[44px] rounded-lg text-[16px] font-semibold transition-colors ${
                      mode === 'login'
                        ? 'bg-white text-[#55418D] shadow-sm'
                        : 'text-[#56526A] hover:text-[#252238]'
                    }`}
                  >
                    {t.auth.signInBtn}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'register'}
                    onClick={() => {
                      setError('')
                      setMode('register')
                    }}
                    className={`min-h-[44px] rounded-lg text-[16px] font-semibold transition-colors ${
                      mode === 'register'
                        ? 'bg-white text-[#55418D] shadow-sm'
                        : 'text-[#56526A] hover:text-[#252238]'
                    }`}
                  >
                    {t.auth.registerBtn}
                  </button>
                </div>

                <div>
                  <h2 className="text-[24px] font-bold text-[#252238]">
                    {mode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
                  </h2>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  {mode === 'register' && (
                    <>
                      <Input
                        label={t.auth.fullName}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Asha Deshmukh"
                        required
                      />

                      <div className="space-y-2">
                        <span className="block text-[16px] font-medium text-[#252238]">
                          {t.auth.selectRole}
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => setRole('patient')}
                            className={`flex flex-col items-start gap-1.5 rounded-xl border-2 p-4 text-left transition-colors min-h-[88px] ${
                              role === 'patient'
                                ? 'border-[#55418D] bg-[#EDE8F7]/60'
                                : 'border-[#E8E5EF] bg-white hover:border-[#55418D]/40'
                            }`}
                          >
                            <div className="flex items-center gap-2 font-semibold text-[16px] text-[#252238]">
                              <User className="h-5 w-5 text-[#55418D]" aria-hidden="true" />
                              <span>{t.auth.patientRole}</span>
                            </div>
                            <p className="text-[14px] text-[#777487]">{t.auth.patientRoleDesc}</p>
                          </button>

                          <button
                            type="button"
                            onClick={() => setRole('caregiver')}
                            className={`flex flex-col items-start gap-1.5 rounded-xl border-2 p-4 text-left transition-colors min-h-[88px] ${
                              role === 'caregiver'
                                ? 'border-[#299C91] bg-[#E6F5F3]/70'
                                : 'border-[#E8E5EF] bg-white hover:border-[#299C91]/40'
                            }`}
                          >
                            <div className="flex items-center gap-2 font-semibold text-[16px] text-[#252238]">
                              <HeartHandshake
                                className="h-5 w-5 text-[#299C91]"
                                aria-hidden="true"
                              />
                              <span>{t.auth.caregiverRole}</span>
                            </div>
                            <p className="text-[14px] text-[#777487]">{t.auth.caregiverRoleDesc}</p>
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <Input
                    label={t.auth.email}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                  />

                  <div className="space-y-1.5">
                    <label
                      htmlFor="mc-password-input"
                      className="block text-[16px] font-medium text-[#252238]"
                    >
                      {t.auth.password}
                    </label>
                    <div className="relative">
                      <input
                        id="mc-password-input"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="min-h-[48px] w-full rounded-xl border border-[#E8E5EF] bg-white pl-4 pr-12 py-3 text-[17px] text-[#252238] placeholder:text-[#777487] focus:border-[#55418D] focus:outline-none focus:ring-2 focus:ring-[#55418D]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-[#56526A] hover:bg-[#F8F7FC]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-5 w-5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {mode === 'register' && (
                    <label className="flex items-start gap-3 rounded-xl border border-[#E8E5EF] bg-[#F8F7FC] p-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        className="mt-1 h-5 w-5 rounded border-[#E8E5EF] text-[#55418D] focus:ring-[#55418D]"
                      />
                      <span className="text-[15px] text-[#252238] leading-relaxed">
                        {t.auth.consentLabel}
                      </span>
                    </label>
                  )}

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#C94A4A]/40 bg-[#FDF2F2] px-4 py-3 text-[15px] font-medium text-[#9B2C2C]"
                    >
                      {error}
                    </div>
                  )}

                  <Button type="submit" size="xl" className="w-full" loading={submitting}>
                    {mode === 'login' ? t.auth.signInBtn : t.auth.registerBtn}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mt-8">
          <DisclaimerBanner />
        </div>
      </main>
    </div>
  )
}
