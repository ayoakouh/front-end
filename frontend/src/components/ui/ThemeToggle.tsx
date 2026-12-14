import { useTheme } from '../../theme'
import { useI18n } from '../../i18n'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const { t } = useI18n()
  const isDark = theme === 'dark'
  const label = isDark ? t('Switch to light mode') : t('Switch to dark mode')

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="inline-flex items-center justify-center rounded-lg border border-border-subtle bg-bg-surface p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium text-text-secondary hover:bg-bg-elevated hover:text-text-primary hover:border-border-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 transition-all cursor-pointer shrink-0"
    >
      {isDark ? (
        <svg
          aria-hidden="true"
          className="w-4 h-4 text-amber-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          className="w-4 h-4 text-brand"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      )}
    </button>
  )
}
