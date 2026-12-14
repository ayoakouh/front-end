import { useEffect, useRef, useState } from 'react'
import { LANGUAGES, useI18n } from '../../i18n'

export default function LanguageToggle() {
  const { lang, t, setLang } = useI18n()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const currentLang = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0]

  useEffect(() => {
    if (!open) return

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative inline-block shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('Language')}
        title={t('Language')}
        className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-surface px-2.5 sm:px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-elevated hover:border-border-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 transition-all cursor-pointer"
      >
        <svg aria-hidden="true" className="w-4 h-4 text-text-secondary shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.4 3.8 5.6 3.8 9s-1.3 6.6-3.8 9c-2.5-2.4-3.8-5.6-3.8-9S9.5 5.4 12 3z" />
        </svg>
        <span className="truncate">{currentLang.label}</span>
        <svg
          aria-hidden="true"
          className={`w-3.5 h-3.5 text-text-secondary shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
        >
          <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t('Language')}
          className="absolute top-full end-0 mt-1.5 w-40 rounded-lg border border-border-subtle bg-bg-surface shadow-xl py-1 z-50"
        >
          {LANGUAGES.map((l) => {
            const isSelected = l.code === lang
            return (
              <li key={l.code} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    setLang(l.code)
                    setOpen(false)
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs text-start transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-bg-elevated text-text-primary font-medium'
                      : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                  }`}
                >
                  <span>{l.label}</span>
                  {isSelected && (
                    <svg aria-hidden="true" className="w-3.5 h-3.5 text-brand shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 10.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
