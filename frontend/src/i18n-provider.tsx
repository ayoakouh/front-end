import { useCallback, useLayoutEffect, useState, type ReactNode } from 'react'
import { LanguageContext, getLang, setActiveLang, translateWith, type Lang } from './i18n'

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<Lang>(getLang)

  useLayoutEffect(() => {
    setActiveLang(current)
    document.documentElement.lang = current
    document.documentElement.dir = current === 'ar' ? 'rtl' : 'ltr'
    localStorage.setItem('fd-lang', current)
  }, [current])

  const t = useCallback(
    (text: string, vars?: Record<string, string | number>) => translateWith(current, text, vars),
    [current],
  )

  return (
    <LanguageContext.Provider value={{ lang: current, dir: current === 'ar' ? 'rtl' : 'ltr', t, setLang: setCurrent }}>
      {children}
    </LanguageContext.Provider>
  )
}
