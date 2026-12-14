import { useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n'

interface NotFoundPageProps {
    title?: string
    description?: string
}

export default function NotFoundPage({
    title = 'Page not found',
    description = 'The page you are looking for does not exist or may have been moved.',
}: NotFoundPageProps) {
    const navigate = useNavigate()
    const { t } = useI18n()

    return (
        <section className="mx-auto max-w-2xl py-12 sm:py-16 px-4">
            <div className="relative overflow-hidden bg-bg-surface border border-border-subtle rounded-2xl p-8 sm:p-12 text-center shadow-xs">
                <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent"
                    aria-hidden="true"
                />
                <div
                    className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-48 rounded-full bg-brand/10 blur-3xl"
                    aria-hidden="true"
                />

                <div className="relative flex flex-col items-center space-y-5">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.16em] bg-brand/10 text-brand border border-brand/25">
                        {t('Error 404')}
                    </span>

                    <div className="font-serif text-6xl sm:text-7xl font-normal tracking-tight bg-gradient-to-r from-brand-start to-brand-end bg-clip-text text-transparent select-none">
                        404
                    </div>

                    <div className="space-y-2 max-w-md">
                        <h1 className="font-serif text-2xl sm:text-3xl font-normal tracking-tight text-text-primary">
                            {t(title)}
                        </h1>
                        <p className="text-sm sm:text-base text-text-secondary leading-relaxed">
                            {t(description)}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                        <button
                            type="button"
                            onClick={() => navigate('/feed')}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-brand hover:bg-brand-hover text-white transition-colors cursor-pointer shadow-sm"
                        >
                            {t('Go to Feed')}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-bg-surface hover:bg-bg-elevated border border-border-subtle text-text-primary transition-colors cursor-pointer"
                        >
                            {t('Go Back')}
                        </button>
                    </div>
                </div>
            </div>
        </section>
    )
}
