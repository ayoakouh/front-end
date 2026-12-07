import { getLang, translate } from '../i18n'

export function parseServerDate(value: string): Date
{
    const hasTimezone = /Z$|[+-]\d{2}:\d{2}$/.test(value)
    return new Date(hasTimezone ? value : `${value}Z`)
}

function locale(): string
{
    const lang = getLang()
    return lang === 'ar' ? 'ar' : lang === 'fr' ? 'fr-FR' : 'en-US'
}

export function formatTime(value: string): string {
    return parseServerDate(value).toLocaleTimeString(locale(), { hour : '2-digit', minute: '2-digit'})
}


export function formatDate(value: string) : string {
    return parseServerDate(value).toLocaleDateString(locale(), { month: 'short', day: 'numeric'})
}


export function timeAgo(value: string): string
{
    const seconds = Math.floor((Date.now() - parseServerDate(value).getTime()) / 1000)

    if (seconds < 60)
        return translate('just now')

    const minute = Math.floor(seconds / 60)
    if (minute < 60)
        return translate('{n}m ago', { n: minute })

    const hours = Math.floor(minute / 60)
    if (hours < 24)
        return translate('{n}h ago', { n: hours })

    const days = Math.floor(hours / 24)
    if (days < 7)
        return translate('{n}d ago', { n: days })

    return formatDate(value)
}
