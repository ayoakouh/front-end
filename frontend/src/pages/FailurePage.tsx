import { useLocation, useNavigate } from 'react-router-dom'
import LanguageToggle from '../components/ui/LanguageToggle'
import { useInterviewCooldown } from '../hooks/useInterviewCooldown'
import { useI18n } from '../i18n'

type FailureState = {
    reason?: string
    feedback?: string[]
    retryAfter?: string
    failCount?: number
}

export default function FailurePage() {
    const { t } = useI18n()
    const navigate = useNavigate()
    const location = useLocation()
    const state = (location.state ?? {}) as FailureState

    const {
        user,
        isLocked,
        hasActiveTimer,
        parts,
        compactCountdown,
        failCount,
        currentCooldownHours,
        nextCooldownHours,
    } = useInterviewCooldown({
        overrideRetryAfter: state.retryAfter,
        overrideFailCount: state.failCount,
    })

    const rawFeedback = Array.isArray(state.feedback) && state.feedback.length > 0
        ? state.feedback
        : user?.interview_last_feedback

    const feedbackList = Array.isArray(rawFeedback)
        ? rawFeedback.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        : []

    const defaultTips = [
        t('Walk through your reasoning step by step instead of jumping straight to the final answer.'),
        t('Back up your points with concrete examples from projects or systems you have worked on.'),
        t('Address trade-offs, edge cases, and failure modes when explaining your approach.'),
    ]

    const reasonText =
        state.reason ||
        user?.interview_last_reason ||
        t(
            'Your AI interview did not meet the verification threshold this time. While unverified, your account is in read-only mode—you can still browse posts, search, and manage your settings.'
        )

    const timeUnits = [
        ...(parts.days > 0 ? [{ value: parts.daysPadded, label: t('Days') }] : []),
        { value: parts.hoursPadded, label: t('Hours') },
        { value: parts.minutesPadded, label: t('Minutes') },
        { value: parts.secondsPadded, label: t('Seconds') },
    ]

    return (
        <div className="min-h-screen bg-[#0E0F13] text-[#F4F4F7]">
            <section className="w-full max-w-3xl mx-auto py-8 sm:py-12 px-4 sm:px-6 space-y-6 sm:space-y-8">
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                        <p className="text-xs tracking-[0.16em] uppercase font-semibold text-gray-500">
                            {t('VERIFICATION / INTERVIEW')}
                        </p>
                        <h1 className="text-3xl sm:text-4xl md:text-[42px] font-normal tracking-tight text-white font-serif pt-1">
                            {t('Interview Not Passed')}
                        </h1>
                    </div>
                    <LanguageToggle />
                </header>

                {/* Hero Status Card */}
                <div className="relative overflow-hidden bg-[#161820] border border-[#242834] rounded-2xl p-5 sm:p-10 text-center">
                    <div
                        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-500/50 to-transparent"
                        aria-hidden="true"
                    />
                    <div
                        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-56 rounded-full bg-red-500/10 blur-3xl"
                        aria-hidden="true"
                    />

                    <div className="relative flex flex-col items-center space-y-6">
                        <div className="w-20 h-20 rounded-2xl bg-red-500/10 border border-red-500/25 flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.12)]">
                            <svg
                                className="w-9 h-9 text-red-400"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                aria-hidden="true"
                            >
                                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2.5">
                            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/25">
                                <span className="w-2 h-2 rounded-full bg-red-400" aria-hidden="true" />
                                {t('Verification Unsuccessful')}
                            </span>
                            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/25">
                                {t('Read-Only Access')}
                            </span>
                        </div>

                        <p className="text-base text-[#A5AAB8] max-w-xl mx-auto leading-relaxed">
                            {reasonText}
                        </p>

                        {/* Live Retake Countdown */}
                        <div className="w-full max-w-lg rounded-xl bg-[#0E0F13] border border-[#242834] p-4 sm:p-6 space-y-4">
                            {hasActiveTimer ? (
                                <>
                                    <div className="flex items-center justify-center gap-2 text-sm font-medium text-[#9E9EA7]">
                                        <svg
                                            className="w-4 h-4 text-amber-400 shrink-0"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            aria-hidden="true"
                                        >
                                            <circle cx="12" cy="12" r="9" />
                                            <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                        <span>{t('Next retake unlocks in')}</span>
                                    </div>

                                    <div
                                        dir="ltr"
                                        role="timer"
                                        aria-live="off"
                                        className="flex flex-wrap items-center justify-center gap-2 sm:gap-3.5"
                                    >
                                        {timeUnits.map((unit, idx) => (
                                            <div key={unit.label} className="flex items-center gap-2 sm:gap-3.5">
                                                <div className="min-w-[60px] sm:min-w-[76px] rounded-lg bg-[#161820] border border-[#2A2E3D] px-2.5 sm:px-3.5 py-2.5 sm:py-3 text-center">
                                                    <div className="font-mono text-2xl sm:text-3xl font-semibold text-white tracking-wider">
                                                        {unit.value}
                                                    </div>
                                                    <div className="text-xs uppercase tracking-wider text-[#8E93A2] mt-1">
                                                        {unit.label}
                                                    </div>
                                                </div>
                                                {idx < timeUnits.length - 1 && (
                                                    <span className="font-mono text-2xl text-[#5D5E6B] font-bold">:</span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <div className="flex items-center justify-center gap-2 py-1 text-sm font-medium text-emerald-400">
                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
                                    <span>{t('Cooldown complete — you can retake the interview now.')}</span>
                                </div>
                            )}

                            <p className="text-xs text-[#7D8394] leading-relaxed border-t border-[#1E2230] pt-3">
                                {t(
                                    'Attempt #{count} · Current wait: {current}h (doubles to {next}h if failed again).',
                                    {
                                        count: failCount,
                                        current: currentCooldownHours,
                                        next: nextCooldownHours,
                                    }
                                )}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Feedback or Preparation Tips */}
                <div className="bg-[#13151C] border border-[#242834] rounded-2xl p-8 space-y-5">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#8E93A2]">
                            {feedbackList.length > 0
                                ? t('Feedback Summary')
                                : t('How to Prepare for Your Next Attempt')}
                        </h2>
                    </div>

                    <ul className="space-y-3.5">
                        {(feedbackList.length > 0 ? feedbackList : defaultTips).map((point, idx) => (
                            <li
                                key={idx}
                                className="flex items-start gap-3.5 p-4 rounded-xl bg-[#161820]/70 border border-[#242834]/70 text-base text-[#C9CEDB] leading-relaxed"
                            >
                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-500/15 border border-indigo-500/30 text-xs font-mono font-medium text-indigo-300">
                                    {idx + 1}
                                </span>
                                <span>{point}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <button
                        type="button"
                        disabled={isLocked}
                        className={`inline-flex items-center justify-center gap-2.5 w-full py-3.5 px-5 rounded-xl font-medium text-base transition-colors ${
                            isLocked
                                ? 'bg-[#1D202B] border border-[#2A2E3D] text-[#7D8394] cursor-not-allowed'
                                : 'bg-[#6366f1] hover:bg-[#5254e0] text-white cursor-pointer shadow-[0_8px_24px_rgba(99,102,241,0.25)]'
                        }`}
                        onClick={() => {
                            if (!isLocked) navigate('/interview')
                        }}
                    >
                        {isLocked ? (
                            <>
                                <svg
                                    className="w-4 h-4 shrink-0"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    aria-hidden="true"
                                >
                                    <rect x="5" y="11" width="14" height="10" rx="2" />
                                    <path d="M8 11V7a4 4 0 0 1 8 0v4" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                <span>{t('Locked ({time})', { time: compactCountdown })}</span>
                            </>
                        ) : (
                            <>
                                <svg
                                    className="w-4 h-4 shrink-0"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    aria-hidden="true"
                                >
                                    <path
                                        d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                                <span>{t('Retake Interview')}</span>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        className="inline-flex items-center justify-center gap-2.5 w-full py-3.5 px-5 bg-[#161820] hover:bg-[#1E212C] border border-[#242834] rounded-xl font-medium text-base text-[#E5E7EB] transition-colors cursor-pointer"
                        onClick={() => navigate('/feed')}
                    >
                        {t('Browse Feed (Read-Only)')}
                    </button>
                </div>
            </section>
        </div>
    )
}
