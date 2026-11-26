import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LanguageProvider } from '@/i18n'
import { AuthProvider, useAuth } from '@/hooks/useAuth'
import { VoiceCompanionProvider } from '@/hooks/useVoiceCompanion'
import { FloatingMicButton } from '@/components/voice/FloatingMicButton'
import { AppShell } from '@/components/layout/AppShell'
import { VoiceCompanionPage } from '@/pages/voice/VoiceCompanionPage'
import { AuthPage } from '@/pages/auth/AuthPage'
import { PatientDashboard } from '@/pages/patient/PatientDashboard'
import { ActivitiesPage } from '@/pages/activities/ActivitiesPage'
import { GamePlayerPage } from '@/pages/activities/GamePlayerPage'
import { ProgressPage } from '@/pages/progress/ProgressPage'
import { RemindersPage } from '@/pages/reminders/RemindersPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { CaregiverOverviewPage } from '@/pages/caregiver/CaregiverOverviewPage'
import { CaregiverActivityPage } from '@/pages/caregiver/CaregiverActivityPage'
import { CaregiverTrendsPage } from '@/pages/caregiver/CaregiverTrendsPage'
import { CaregiverInsightsPage } from '@/pages/caregiver/CaregiverInsightsPage'
import type { UserRole } from '@/types'

const ProtectedRoute: React.FC<{ role?: UserRole; children: React.ReactNode }> = ({
  role,
  children,
}) => {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F7FC] text-[18px] text-[#56526A]">
        Loading MindCare...
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'caregiver' ? '/caregiver' : '/patient'} replace />
  }
  return <AppShell>{children}</AppShell>
}

const HomeRedirect: React.FC = () => {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.role === 'caregiver' ? '/caregiver' : '/patient'} replace />
}

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <VoiceCompanionProvider>
            <Routes>
              <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="/register" element={<AuthPage initialMode="register" />} />

            {/* Patient Portal */}
            <Route
              path="/patient"
              element={
                <ProtectedRoute role="patient">
                  <PatientDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/activities"
              element={
                <ProtectedRoute role="patient">
                  <ActivitiesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/games/:gameId"
              element={
                <ProtectedRoute role="patient">
                  <GamePlayerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/progress"
              element={
                <ProtectedRoute role="patient">
                  <ProgressPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/reminders"
              element={
                <ProtectedRoute role="patient">
                  <RemindersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/settings"
              element={
                <ProtectedRoute role="patient">
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/voice"
              element={
                <ProtectedRoute role="patient">
                  <VoiceCompanionPage />
                </ProtectedRoute>
              }
            />

            {/* Caregiver Portal */}
            <Route
              path="/caregiver"
              element={
                <ProtectedRoute role="caregiver">
                  <CaregiverOverviewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/caregiver/activity"
              element={
                <ProtectedRoute role="caregiver">
                  <CaregiverActivityPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/caregiver/trends"
              element={
                <ProtectedRoute role="caregiver">
                  <CaregiverTrendsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/caregiver/insights"
              element={
                <ProtectedRoute role="caregiver">
                  <CaregiverInsightsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/caregiver/reminders"
              element={
                <ProtectedRoute role="caregiver">
                  <RemindersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/caregiver/settings"
              element={
                <ProtectedRoute role="caregiver">
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/caregiver/voice"
              element={
                <ProtectedRoute role="caregiver">
                  <VoiceCompanionPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <FloatingMicButton />
          </VoiceCompanionProvider>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  )
}

export default App
