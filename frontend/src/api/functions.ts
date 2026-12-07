// ── NEW FILE: frontend/src/api/functions.ts
// ── CHANGED: copied verbatim from abrami's src/api/functions.ts.
import { translate } from '../i18n'

export function apiError(body: {detail?: unknown}, fallback: string): string
{
    const d = body.detail
    if (typeof d === 'string')
        return translate(d)
    if (Array.isArray(d) && typeof d[0]?.msg === 'string')
        return translate(d[0].msg)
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
    return EXPERTISE_LABELS[key ?? ''] ?? (key ?? 'Expertise')
}