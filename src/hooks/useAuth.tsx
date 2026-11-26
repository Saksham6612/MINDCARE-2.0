import React, { createContext, useContext, useState, useEffect } from 'react'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import {
  DEMO_PATIENT_PROFILE,
  DEMO_CAREGIVER_PROFILE,
} from '@/services/demoData'
import { initDemoStorage } from '@/services/dataService'
import type { UserProfile, UserRole } from '@/types'

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  isDemoMode: boolean
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (params: {
    email: string
    password: string
    fullName: string
    role: UserRole
    consentAccepted: boolean
  }) => Promise<{ error?: string }>
  signInDemo: (role: UserRole) => void
  signOut: () => Promise<void>
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const CURRENT_USER_KEY = 'mindcare_current_user'
const DEMO_PROFILES_KEY = 'mindcare_demo_profiles'

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    initDemoStorage()

    const bootstrap = async () => {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession()
        if (data.session?.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.session.user.id)
            .single()
          if (profile) {
            setUser(profile as UserProfile)
            setLoading(false)
            return
          }
        }
      }

      const saved = localStorage.getItem(CURRENT_USER_KEY)
      if (saved) {
        try {
          setUser(JSON.parse(saved) as UserProfile)
        } catch {
          localStorage.removeItem(CURRENT_USER_KEY)
        }
      }
      setLoading(false)
    }

    bootstrap()
  }, [])

  // Sync accessibility classes on <html>
  useEffect(() => {
    if (user?.large_text) {
      document.documentElement.classList.add('large-text')
    } else {
      document.documentElement.classList.remove('large-text')
    }
    if (user?.reduced_motion) {
      document.documentElement.classList.add('reduced-motion')
    } else {
      document.documentElement.classList.remove('reduced-motion')
    }
  }, [user?.large_text, user?.reduced_motion])

  const persistDemoUser = (profile: UserProfile) => {
    setUser(profile)
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile))
  }

  const signIn = async (email: string, password: string): Promise<{ error?: string }> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) return { error: error.message }
      if (data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single()
        if (profile) {
          setUser(profile as UserProfile)
          return {}
        }
      }
    }

    // Local demo fallback sign-in
    const raw = localStorage.getItem(DEMO_PROFILES_KEY)
    const profiles: UserProfile[] = raw
      ? JSON.parse(raw)
      : [DEMO_PATIENT_PROFILE, DEMO_CAREGIVER_PROFILE]
    const found = profiles.find((p) => p.email.toLowerCase() === email.trim().toLowerCase())
    if (!found) {
      return { error: 'Account not found in local demo mode. Try registering or using Demo Sign-In.' }
    }
    persistDemoUser(found)
    return {}
  }

  const signUp = async (params: {
    email: string
    password: string
    fullName: string
    role: UserRole
    consentAccepted: boolean
  }): Promise<{ error?: string }> => {
    if (!params.consentAccepted) {
      return { error: 'Consent is required.' }
    }

    const linkCode =
      params.role === 'patient'
        ? `${params.fullName.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'M')}${Math.floor(
            100 + Math.random() * 900
          )}`
        : undefined

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: params.email,
        password: params.password,
      })
      if (error) return { error: error.message }
      if (data.user) {
        const newProfile: UserProfile = {
          id: data.user.id,
          email: params.email,
          full_name: params.fullName,
          role: params.role,
          language: 'en',
          daily_goal: 2,
          large_text: false,
          reduced_motion: false,
          consent_accepted: true,
          consent_updated_at: new Date().toISOString(),
          link_code: linkCode,
          created_at: new Date().toISOString(),
        }
        await supabase.from('profiles').insert(newProfile)
        setUser(newProfile)
        return {}
      }
    }

    const newProfile: UserProfile = {
      id: `local-${Date.now()}`,
      email: params.email.trim(),
      full_name: params.fullName.trim(),
      role: params.role,
      language: 'en',
      daily_goal: 2,
      large_text: false,
      reduced_motion: false,
      consent_accepted: true,
      consent_updated_at: new Date().toISOString(),
      link_code: linkCode,
      created_at: new Date().toISOString(),
    }
    const raw = localStorage.getItem(DEMO_PROFILES_KEY)
    const profiles: UserProfile[] = raw
      ? JSON.parse(raw)
      : [DEMO_PATIENT_PROFILE, DEMO_CAREGIVER_PROFILE]
    localStorage.setItem(DEMO_PROFILES_KEY, JSON.stringify([...profiles, newProfile]))
    persistDemoUser(newProfile)
    return {}
  }

  const signInDemo = (role: UserRole) => {
    const profile = role === 'patient' ? DEMO_PATIENT_PROFILE : DEMO_CAREGIVER_PROFILE
    persistDemoUser(profile)
  }

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut()
    }
    localStorage.removeItem(CURRENT_USER_KEY)
    setUser(null)
  }

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return
    const updated = { ...user, ...updates }
    if (isSupabaseConfigured && supabase) {
      await supabase.from('profiles').update(updates).eq('id', user.id)
    }
    const raw = localStorage.getItem(DEMO_PROFILES_KEY)
    if (raw) {
      const profiles: UserProfile[] = JSON.parse(raw)
      localStorage.setItem(
        DEMO_PROFILES_KEY,
        JSON.stringify(profiles.map((p) => (p.id === user.id ? updated : p)))
      )
    }
    persistDemoUser(updated)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode: !isSupabaseConfigured,
        signIn,
        signUp,
        signInDemo,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
