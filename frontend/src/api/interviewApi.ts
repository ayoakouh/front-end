import { api } from './api'

export type AnswerOut = {
    id: number
    question_id: number
    answer_text: string
    submitted_at: string
}

export type QuestionOut = {
    id: number
    question_text: string
    order: number
    answer: AnswerOut | null
}

export type SessionOut = {
    id: number
    user_id: number
    field: string
    // EDIT: added 'failed'
    status: 'in_progress' | 'passed' | 'failed'
    started_at: string
    finished_at: string | null
    questions: QuestionOut[]
}

export type SessionResultOut = {
    message: string
    session_status: 'in_progress' | 'passed' | 'failed'
    answer: AnswerOut
    retry_after?: string | null
    fail_count?: number | null
    feedback?: string[]
    reason?: string | null
}

export class InterviewApiError extends Error {
    status: number
    detail: unknown

    constructor(message: string, status: number, detail: unknown) {
        super(message)
        this.name = 'InterviewApiError'
        this.status = status
        this.detail = detail
    }
}

async function jsonOrThrow<T>(res: Response): Promise<T> {
    const data = await res.json().catch(() => null)
    if (!res.ok) {
        const rawDetail = data?.detail
        const message =
            typeof rawDetail === 'string'
                ? rawDetail
                : typeof rawDetail?.message === 'string'
                  ? rawDetail.message
                  : res.statusText || 'Request failed'
        throw new InterviewApiError(message, res.status, rawDetail)
    }
    return data as T
}

export const interviewApi = {
    startSession: async (field: string) =>
        jsonOrThrow<SessionOut>(
            await api('/interview/sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ field }),
            }),
        ),

    getSession: async (sessionId: number) =>
        jsonOrThrow<SessionOut>(await api(`/interview/sessions/${sessionId}`)),

    submitAnswer: async (sessionId: number, question_id: number, answer_text: string) =>
        jsonOrThrow<SessionResultOut>(
            await api(`/interview/sessions/${sessionId}/answers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question_id, answer_text }),
            }),
        ),
}