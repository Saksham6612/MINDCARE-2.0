import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateStr: string, lang: 'en' | 'hi' | 'mr' = 'en'): string {
  const localeMap = {
    en: 'en-IN',
    hi: 'hi-IN',
    mr: 'mr-IN',
  }
  try {
    return new Intl.DateTimeFormat(localeMap[lang], {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(dateStr))
  } catch {
    return dateStr
  }
}

export function formatShortDate(dateStr: string, lang: 'en' | 'hi' | 'mr' = 'en'): string {
  const localeMap = {
    en: 'en-IN',
    hi: 'hi-IN',
    mr: 'mr-IN',
  }
  try {
    return new Intl.DateTimeFormat(localeMap[lang], {
      day: 'numeric',
      month: 'short',
    }).format(new Date(dateStr))
  } catch {
    return dateStr
  }
}

export function formatResponseTime(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`
  return `${(ms / 1000).toFixed(1)}s`
}
