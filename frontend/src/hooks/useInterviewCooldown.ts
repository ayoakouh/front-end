import { useEffect, useSyncExternalStore } from 'react'
import { useAuth } from '../api/api'

type CooldownOptions = {
    overrideRetryAfter?: string | null
    overrideFailCount?: number
}

// Shared 1-second clock store so multiple mounted components (Shell banner,
// Sidebar, FailurePage) share a single timer and run zero timers when idle.
let currentNowMs = Date.now()
let intervalId: number | null = null
const listeners = new Set<() => void>()
const activeDeadlines = new Map<symbol, number>()

function syncTicker() {
    const now = Date.now()
    let hasFutureDeadline = false
    for (const deadline of activeDeadlines.values()) {
        if (deadline > now) {
            hasFutureDeadline = true
            break
        }
    }

    if (hasFutureDeadline && intervalId === null && listeners.size > 0) {
        intervalId = window.setInterval(() => {
            currentNowMs = Date.now()
            listeners.forEach((listener) => listener())
            syncTicker()
        }, 1000)
    } else if ((!hasFutureDeadline || listeners.size === 0) && intervalId !== null) {
        window.clearInterval(intervalId)
        intervalId = null
    }
}

function subscribeClock(listener: () => void) {
    listeners.add(listener)
    syncTicker()
    return () => {
        listeners.delete(listener)
        syncTicker()
    }
}

function getClockSnapshot() {
    return currentNowMs
}

function pad2(n: number): string {
    return String(n).padStart(2, '0')
}

export function useInterviewCooldown(options: CooldownOptions = {}) {
    const user = useAuth()
    const isFailed = user?.interview_status === 'failed'
    const canInteract = !isFailed

    const retryAfterIso = options.overrideRetryAfter ?? user?.interview_retry_after ?? null
    const parsedMs = retryAfterIso ? Date.parse(retryAfterIso) : NaN
    const retryAfterMs = Number.isFinite(parsedMs) ? parsedMs : null

    const now = useSyncExternalStore(subscribeClock, getClockSnapshot, getClockSnapshot)

    useEffect(() => {
        if (retryAfterMs === null) return
        const token = Symbol('cooldown-deadline')
        currentNowMs = Date.now()
        activeDeadlines.set(token, retryAfterMs)
        syncTicker()
        return () => {
            activeDeadlines.delete(token)
            syncTicker()
        }
    }, [retryAfterMs])

    const remainingMs = retryAfterMs !== null ? Math.max(0, retryAfterMs - now) : 0
    const totalSeconds = Math.ceil(remainingMs / 1000)
    const hasActiveTimer = totalSeconds > 0
    const isLocked = (isFailed || options.overrideRetryAfter !== undefined) && hasActiveTimer

    const days = Math.floor(totalSeconds / 86400)
    const hours = Math.floor((totalSeconds % 86400) / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60

    const compactCountdown =
        days > 0
            ? `${days}d ${pad2(hours)}h ${pad2(minutes)}m`
            : hours > 0
              ? `${pad2(hours)}h ${pad2(minutes)}m ${pad2(seconds)}s`
              : `${pad2(minutes)}m ${pad2(seconds)}s`

    const clockCountdown =
        days > 0
            ? `${pad2(days)}:${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
            : `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`

    const rawFailCount = options.overrideFailCount ?? user?.interview_fail_count ?? (isFailed ? 1 : 0)
    const failCount = Math.max(0, rawFailCount)
    const effectiveAttempt = Math.max(1, failCount)
    const exponent = Math.min(effectiveAttempt - 1, 10)
    const nextExponent = Math.min(effectiveAttempt, 10)
    const currentCooldownHours = user?.interview_current_cooldown_hours ?? 24 * Math.pow(2, exponent)
    const nextCooldownHours = user?.interview_next_cooldown_hours ?? 24 * Math.pow(2, nextExponent)

    return {
        user,
        isFailed,
        canInteract,
        isLocked,
        hasActiveTimer,
        retryAfterIso,
        retryAfterDate: retryAfterMs !== null ? new Date(retryAfterMs) : null,
        remainingMs,
        totalSeconds,
        parts: {
            days,
            hours,
            minutes,
            seconds,
            daysPadded: pad2(days),
            hoursPadded: pad2(hours),
            minutesPadded: pad2(minutes),
            secondsPadded: pad2(seconds),
        },
        compactCountdown,
        clockCountdown,
        failCount: effectiveAttempt,
        currentCooldownHours,
        nextCooldownHours,
    }
}
