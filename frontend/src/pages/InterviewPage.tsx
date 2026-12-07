import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { loadCurrentUser, useAuth, useAuthReady } from '../api/api'
import { useInterviewCooldown } from '../hooks/useInterviewCooldown'
import { EXPERTISE_LABELS, expertiseLabel } from '../api/functions'
import { InterviewApiError, interviewApi, type SessionOut } from '../api/interviewApi'
import Button from '../components/ui/Button'
import ProgressBar from '../components/ui/ProgressBar'
import SectionHeader from '../components/ui/SectionHeader'

const SESSION_STORAGE_KEY = 'interview_session_id'

export default function InterviewPage() {
    const user = useAuth()
    const ready = useAuthReady()
    const navigate = useNavigate()
    const { isLocked } = useInterviewCooldown()

    const [field, setField] = useState<string>(user?.expertise || 'engineering')
    const [session, setSession] = useState<SessionOut | null>(null)
    const [currentStep, setCurrentStep] = useState(0)
    const [answers, setAnswers] = useState<Record<number, string>>({})
    const [loadingSession, setLoadingSession] = useState(true)
    const [starting, setStarting] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (!ready) return
        if (!user) {
            navigate('/login')
            return
        }
        if (user.interview_passed) {
            sessionStorage.removeItem(SESSION_STORAGE_KEY)
            navigate('/feed')
            return
        }
        if (user.expertise) {
            setField(user.expertise)
        }

        const savedId = Number(sessionStorage.getItem(SESSION_STORAGE_KEY))
        if (!Number.isInteger(savedId) || savedId <= 0) {
            setLoadingSession(false)
            return
        }

        let cancelled = false
        interviewApi
            .getSession(savedId)
            .then((existing) => {
                if (cancelled) return
                if (existing.status === 'passed') {
                    sessionStorage.removeItem(SESSION_STORAGE_KEY)
                    void loadCurrentUser().then(() => {
                        if (!cancelled) navigate('/interview/success')
                    })
                    return
                }
                // ADD: clear closed failed session so user can start a fresh one
                if (existing.status === 'failed') {
                    sessionStorage.removeItem(SESSION_STORAGE_KEY)
                    return
                }
                if (existing.questions.length > 0) {
                    const prefilled: Record<number, string> = {}
                    for (const q of existing.questions) {
                        if (q.answer?.answer_text) {
                            prefilled[q.id] = q.answer.answer_text
                        }
                    }
                    const firstUnanswered = existing.questions.findIndex((q) => !q.answer)
                    setSession(existing)
                    setAnswers(prefilled)
                    setCurrentStep(firstUnanswered === -1 ? 0 : firstUnanswered)
                }
            })
            .catch(() => {
                sessionStorage.removeItem(SESSION_STORAGE_KEY)
            })
            .finally(() => {
                if (!cancelled) setLoadingSession(false)
            })

        return () => {
            cancelled = true
        }
    }, [ready, user, navigate])

    const handleStart = async () => {
        setError(null)
        setStarting(true)
        try {
            const topic = expertiseLabel(field)
            const created = await interviewApi.startSession(topic)
            sessionStorage.setItem(SESSION_STORAGE_KEY, String(created.id))
            setSession(created)
            setAnswers({})
            setCurrentStep(0)
        } catch (err) {
            if (err instanceof InterviewApiError && err.status === 429) {
                const detail = err.detail as { retry_after?: string } | null
                await loadCurrentUser()
                navigate('/interview/failed', {
                    replace: true,
                    state: {
                        retryAfter: detail?.retry_after ?? undefined,
                    },
                })
                return
            }
            setError(err instanceof Error ? err.message : 'Failed to start interview')
        } finally {
            setStarting(false)
        }
    }

    if (ready && isLocked) {
        return <Navigate to="/interview/failed" replace />
    }

    if (!ready || loadingSession) {
        return (
            <section className="mx-auto max-w-3xl py-8">
                <p className="text-sm text-[#9E9EA7]">Loading interview...</p>
            </section>
        )
    }

    if (!session) {
        return (
            <section className="mx-auto max-w-3xl py-8 space-y-6">
                <SectionHeader title="AI Expertise Interview" />

                <div className="bg-[#1A1B22] border border-[#2A2B35] rounded-lg p-6 space-y-5">
                    <p className="text-sm text-[#C4C9D5] leading-relaxed">
                        You will be asked 3 tailored questions based on your area of expertise.
                        Your answers are saved after each step.
                    </p>
                    <div>
                        <label htmlFor="interview-field" className="block text-sm font-medium text-[#F4F4F7] mb-2">
                            Area of expertise
                        </label>
                        <select
                            id="interview-field"
                            value={field}
                            onChange={(e) => setField(e.target.value)}
                            disabled={starting}
                            className="w-full bg-[#14151C] border border-[#2A2B35] rounded-lg px-4 py-3 text-[#F4F4F7] focus:border-[#6C63FF] focus:outline-none transition-colors"
                        >
                            {Object.entries(EXPERTISE_LABELS).map(([key, label]) => (
                                <option key={key} value={key}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>
                    {error && (
                        <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
                            {error}
                        </div>
                    )}
                    <Button type="button" onClick={() => void handleStart()} disabled={starting}>
                        {starting ? 'Generating questions...' : 'Start Interview'}
                    </Button>
                </div>
            </section>
        )
    }

    const questions = session.questions
    const currentQuestion = questions[currentStep]
    const progress = (currentStep + 1) / questions.length

    const handleAnswerChange = (text: string) => {
        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: text }))
    }

    const handleNext = async () => {
        const trimmed = (answers[currentQuestion.id] || '').trim()
        if (!trimmed || submitting) return

        setError(null)
        setSubmitting(true)
        try {
            const res = await interviewApi.submitAnswer(session.id, currentQuestion.id, trimmed)
            if (res.session_status === 'passed') {
                sessionStorage.removeItem(SESSION_STORAGE_KEY)
                await loadCurrentUser()
                navigate('/interview/success')
            } else if (res.session_status === 'failed') {
                sessionStorage.removeItem(SESSION_STORAGE_KEY)
                await loadCurrentUser()
                navigate('/interview/failed', {
                    replace: true,
                    state: {
                        reason: res.reason ?? undefined,
                        feedback: res.feedback && res.feedback.length > 0 ? res.feedback : undefined,
                        retryAfter: res.retry_after ?? undefined,
                        failCount: typeof res.fail_count === 'number' ? res.fail_count : undefined,
                    },
                })
            } else {
                setCurrentStep((prev) => prev + 1)
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save answer')
        } finally {
            setSubmitting(false)
        }
    }

    const handleBack = () => {
        if (currentStep > 0 && !submitting) {
            setError(null)
            setCurrentStep((prev) => prev - 1)
        }
    }

    return (
        <section className="mx-auto max-w-3xl py-8 space-y-6">
            <ProgressBar value={progress} />

            <SectionHeader
                title={`Interview - Question ${currentStep + 1} of ${questions.length}`}
                meta={session.field}
            />

            {error && (
                <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
                    {error}
                </div>
            )}

            <div className="space-y-6">
                <div className="bg-[#1A1B22] border border-[#2A2B35] rounded-lg p-6">
                    <p className="text-lg leading-relaxed text-[#F4F4F7]">
                        {currentQuestion.question_text}
                    </p>
                </div>
                <div>
                    <label htmlFor="answer" className="block text-sm font-medium text-[#F4F4F7] mb-2">
                        Your answer
                    </label>
                    <textarea
                        id="answer"
                        value={answers[currentQuestion.id] || ''}
                        onChange={(e) => handleAnswerChange(e.target.value)}
                        disabled={submitting}
                        className="w-full min-h-[160px] resize-none bg-[#14151C] border border-[#2A2B35] rounded-lg px-4 py-3 text-[#F4F4F7] placeholder:text-[#6D7689] focus:border-[#6C63FF] focus:outline-none transition-colors"
                        placeholder="Type your answer here"
                        rows={6}
                    />
                </div>
                <div className="flex justify-between pt-4 border-t border-[#2A2B35]">
                    {currentStep > 0 ? (
                        <Button type="button" variant="ghost" onClick={handleBack} disabled={submitting}>
                            Back
                        </Button>
                    ) : (
                        <div />
                    )}
                    <Button
                        type="button"
                        onClick={() => void handleNext()}
                        disabled={submitting || !answers[currentQuestion.id]?.trim()}
                    >
                        {submitting
                            ? 'Saving...'
                            : currentStep === questions.length - 1
                                ? 'Submit Interview'
                                : 'Next'}
                    </Button>
                </div>
            </div>
        </section>
    )
}