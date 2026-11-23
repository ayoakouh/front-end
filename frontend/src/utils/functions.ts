
export function apiError(body: {detail?: unknown}, fallback:string): string
{
    const d = body.detail
    if (typeof d === 'string')
        return d
    if (Array.isArray(d) && typeof d[0]?.msg === 'string')
        return d[0].msg
    return fallback
}

