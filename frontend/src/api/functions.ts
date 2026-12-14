// ── NEW FILE: frontend/src/api/functions.ts
// ── CHANGED: copied verbatim from abrami's src/api/functions.ts.
import { translate } from '../i18n'

function translateApiMessage(raw: string): string
{
    const msg = raw.startsWith('Value error, ') ? raw.slice('Value error, '.length) : raw
    const direct = translate(msg)
    if (direct !== msg)
        return direct

    const minMatch = /^String should have at least (\d+) characters?$/.exec(msg)
    if (minMatch)
        return translate('String should have at least {n} characters', { n: minMatch[1] })

    const maxMatch = /^String should have at most (\d+) characters?$/.exec(msg)
    if (maxMatch)
        return translate('String should have at most {n} characters', { n: maxMatch[1] })

    if (/^value is not a valid email address(?::.*)?$/i.test(msg))
        return translate('Please enter a valid email address.')

    if (msg.startsWith("String should match pattern '^[a-zA-Z0-9_-]+$'"))
        return translate('Username may only contain letters, numbers, underscores, and hyphens.')

    if (msg.startsWith("String should match pattern '^\\d{6}$'"))
        return translate('Enter the 6-digit code from your authenticator app.')

    if (msg.startsWith('String should match pattern'))
        return translate('Invalid format.')

    return direct
}

export function apiError(body: {detail?: unknown}, fallback: string): string
{
    const d = body.detail
    if (typeof d === 'string')
        return translateApiMessage(d)
    if (Array.isArray(d) && typeof d[0]?.msg === 'string')
        return translateApiMessage(d[0].msg)
    return fallback
}



export const EXPERTISE_LABELS: Record<string, string> = {
    engineering: 'Engineering & Technology',
    product: 'Product & Design',
    datascience: 'Data Science & AI',
    business: 'Business & Strategy',
}

export function expertiseLabel(key: string | null | undefined): string
{
    const raw = key?.trim() ?? ''
    if (!raw) return ''
    return EXPERTISE_LABELS[raw.toLowerCase()] ?? raw
}