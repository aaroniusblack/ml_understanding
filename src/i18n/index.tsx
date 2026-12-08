import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { en, type Dict } from './en'
import { de } from './de'

export type Locale = 'en' | 'de'
export const LOCALES: Record<Locale, Dict> = { en, de }

const KEY = 'vsl-lang'
const isLocale = (v: unknown): v is Locale => v === 'en' || v === 'de'

function store(l: Locale) {
  try {
    localStorage.setItem(KEY, l)
  } catch {
    // storage can be blocked (private mode); the choice then lasts for this page only
  }
}

/** Precedence: `?lang=` in the URL, then localStorage, then the browser language, then English. */
function initialLocale(): Locale {
  const fromUrl = new URLSearchParams(location.search).get('lang')
  if (isLocale(fromUrl)) {
    store(fromUrl)
    return fromUrl
  }
  try {
    const saved = localStorage.getItem(KEY)
    if (isLocale(saved)) return saved
  } catch {
    // fall through to the browser language
  }
  return navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en'
}

const LocaleContext = createContext<{ locale: Locale; setLocale: (l: Locale) => void } | null>(null)

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, set] = useState(initialLocale)
  const setLocale = useCallback((l: Locale) => {
    store(l)
    // Keep a shared ?lang= link consistent with the switch, so a reload doesn't flip the language back.
    const url = new URL(location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', l)
      history.replaceState(history.state, '', url)
    }
    set(l)
  }, [])
  useLayoutEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale])
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('useLocale needs a LocaleProvider')
  return ctx
}

export const useT = (): Dict => LOCALES[useLocale().locale]
