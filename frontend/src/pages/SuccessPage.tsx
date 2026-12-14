import { useNavigate } from 'react-router-dom'
import { useAuth } from '../api/api'
import { expertiseLabel } from '../api/functions'
import { useI18n } from '../i18n'

export default function SuccessPage() {
    const { t } = useI18n()
    const navigate = useNavigate()
    const user = useAuth()

    const unlockedPerks = [
        t('Publish posts, share insights, and contribute to discussions in your field.'),
        t('Comment, react, and connect directly with other verified experts.'),
        t('Send direct messages and build your professional network.'),
    ]

    return (
        <section className="w-full max-w-3xl mx-auto py-12 space-y-8">
            <header className="space-y-1.5">
                <p className="text-xs tracking-[0.16em] uppercase font-semibold text-text-muted">
                    {t('VERIFICATION / INTERVIEW')}
                </p>
                <h1 className="text-4xl sm:text-[42px] font-normal tracking-tight text-text-primary font-serif pt-1">
                    {t('Interview Complete')}
                </h1>
            </header>

            {/* Hero Status Card */}
            <div className="relative overflow-hidden bg-bg-surface border border-border-subtle rounded-2xl p-6 sm:p-10 text-center">
                <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent"
                    aria-hidden="true"
                />
                <div
                    className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-56 rounded-full bg-emerald-500/10 blur-3xl"
                    aria-hidden="true"
                />

                <div className="relative flex flex-col items-center space-y-6">
                    <div className="w-20 h-20 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.14)]">
                        <svg
                            className="w-9 h-9 text-emerald-600 dark:text-emerald-400"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            aria-hidden="true"
                        >
                            <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" aria-hidden="true" />
                            {t('Verified')}
                        </span>
                        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-brand/10 text-brand border border-brand/25">
                            {t('Full Access Unlocked')}
                        </span>
                        {user?.expertise && (
                            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-bg-elevated text-text-light border border-border-subtle">
                                {expertiseLabel(user.expertise)}
                            </span>
                        )}
                    </div>

                    <p className="text-base text-text-secondary max-w-xl mx-auto leading-relaxed">
                        {t(
                            'Your AI interview has been verified successfully. Your account now has full access across the platform.'
                        )}
                    </p>
                </div>
            </div>

            {/* What's Unlocked */}
            <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5 sm:p-8 space-y-5">
                <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-muted">
                    {t('What You Can Do Now')}
                </h2>

                <ul className="space-y-3.5">
                    {unlockedPerks.map((perk, idx) => (
                        <li
                            key={idx}
                            className="flex items-start gap-3.5 p-4 rounded-xl bg-bg-elevated/60 border border-border-subtle text-base text-text-primary leading-relaxed"
                        >
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300">
                                <svg
                                    className="w-3.5 h-3.5"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    aria-hidden="true"
                                >
                                    <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </span>
                            <span>{perk}</span>
                        </li>
                    ))}
                </ul>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <button
                    type="button"
                    className="inline-flex items-center justify-center gap-2.5 w-full py-3.5 px-5 rounded-xl font-medium text-base bg-brand hover:bg-brand-hover text-white transition-colors cursor-pointer shadow-[0_8px_24px_rgba(129,140,248,0.25)]"
                    onClick={() => navigate('/feed')}
                >
                    <svg
                        className="w-4 h-4 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                    >
                        <path d="M5 12h14M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>{t('Browse Feed')}</span>
                </button>

                <button
                    type="button"
                    className="inline-flex items-center justify-center gap-2.5 w-full py-3.5 px-5 bg-bg-surface hover:bg-bg-elevated border border-border-subtle rounded-xl font-medium text-base text-text-primary transition-colors cursor-pointer"
                    onClick={() => navigate('/create')}
                >
                    <svg
                        className="w-4 h-4 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                    >
                        <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>{t('Create Post')}</span>
                </button>
            </div>
        </section>
    )
}