import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Gamepad2,
  TrendingUp,
  Bell,
  Settings,
  Users,
  Activity,
  Sparkles,
  LogOut,
  Brain,
  Mic,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useLanguage } from '@/i18n'
import { LanguageSelector } from '@/components/common/LanguageSelector'
import { DisclaimerBanner } from '@/components/common/DisclaimerBanner'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  end?: boolean
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, signOut, isDemoMode } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()

  if (!user) return <>{children}</>

  const patientNav: NavItem[] = [
    { to: '/patient', label: t.nav.dashboard, icon: LayoutDashboard, end: true },
    { to: '/patient/activities', label: t.nav.activities, icon: Gamepad2 },
    { to: '/patient/progress', label: t.nav.progress, icon: TrendingUp },
    { to: '/patient/voice', label: t.nav.voiceCompanion, icon: Mic },
    { to: '/patient/reminders', label: t.nav.reminders, icon: Bell },
    { to: '/patient/settings', label: t.nav.settings, icon: Settings },
  ]

  const caregiverNav: NavItem[] = [
    { to: '/caregiver', label: t.nav.overview, icon: Users, end: true },
    { to: '/caregiver/activity', label: t.nav.patientActivity, icon: Activity },
    { to: '/caregiver/trends', label: t.nav.performanceTrends, icon: TrendingUp },
    { to: '/caregiver/insights', label: t.nav.aiInsights, icon: Sparkles },
    { to: '/caregiver/voice', label: t.nav.voiceCompanion, icon: Mic },
    { to: '/caregiver/reminders', label: t.nav.reminders, icon: Bell },
    { to: '/caregiver/settings', label: t.nav.settings, icon: Settings },
  ]

  const navItems = user.role === 'caregiver' ? caregiverNav : patientNav

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[#F8F7FC] text-[#252238] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Primary Navigation"
        className="hidden md:flex md:w-72 md:flex-col md:fixed md:inset-y-0 border-r border-[#E8E5EF] bg-white z-20"
      >
        <div className="flex items-center gap-3 px-6 py-6 border-b border-[#E8E5EF]">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#55418D] text-white">
            <Brain className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-[20px] font-bold tracking-tight text-[#252238]">
              {t.app.name} 2.0
            </span>
            <span className="block text-[13px] text-[#777487]">{t.app.tagline}</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3.5 rounded-xl px-4 py-3.5 min-h-[48px] text-[17px] font-medium transition-colors',
                    isActive
                      ? 'bg-[#EDE8F7] text-[#55418D] font-semibold'
                      : 'text-[#56526A] hover:bg-[#F8F7FC] hover:text-[#252238]'
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="p-4 border-t border-[#E8E5EF] space-y-3">
          {isDemoMode && (
            <Badge variant="warning" className="w-full justify-center py-1.5 text-[13px]">
              {t.app.demoMode}
            </Badge>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 min-h-[44px] text-[16px] font-medium text-[#56526A] hover:bg-[#F8F7FC] hover:text-[#252238] transition-colors"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
            <span>{t.app.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-72 flex flex-col min-h-screen pb-24 md:pb-8">
        {/* Top Header */}
        <header className="sticky top-0 z-10 border-b border-[#E8E5EF] bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
            <div className="flex items-center gap-2.5 md:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#55418D] text-white">
                <Brain className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-[18px] font-bold text-[#252238]">{t.app.name}</span>
              {isDemoMode && (
                <Badge variant="warning" className="text-[12px] px-2 py-0.5">
                  DEMO
                </Badge>
              )}
            </div>

            <div className="hidden md:flex items-center gap-3">
              <span className="text-[16px] font-medium text-[#56526A]">
                {user.full_name}
              </span>
              <Badge variant={user.role === 'caregiver' ? 'teal' : 'lavender'}>
                {user.role === 'caregiver' ? t.auth.caregiverRole : t.auth.patientRole}
              </Badge>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <LanguageSelector />
              <button
                type="button"
                onClick={handleSignOut}
                aria-label={t.app.signOut}
                className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-[#E8E5EF] bg-white text-[#56526A] hover:bg-[#F8F7FC]"
              >
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          {children}
          <footer className="mt-10">
            <DisclaimerBanner compact />
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E8E5EF] bg-white px-1 py-1.5 flex items-center justify-around"
      >
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 min-h-[48px] min-w-[56px] text-[12px] font-medium transition-colors',
                  isActive ? 'text-[#55418D] bg-[#EDE8F7]' : 'text-[#777487]'
                )
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate max-w-[68px]">{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
