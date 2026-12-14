import { useI18n } from '../../i18n'

type TypingIndicatorProps = {
    
    names: string[]
}

const DOT = 'w-1.5 h-1.5 rounded-full bg-[#9E9EA7] animate-bounce'

export default function TypingIndicator({ names }: TypingIndicatorProps) {
    const { t } = useI18n()

    let label = ''
    if (names.length === 1) label = t('{name} is typing', { name: names[0] })
    else if (names.length > 1) label = t('{names} are typing', { names: names.join(', ') })

    return (
        <div className="h-6 px-4 shrink-0 flex items-center gap-2 text-xs text-text-secondary" aria-live="polite">
            {label && (
                <>
                    <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                        <span className={DOT} />
                        <span className={`${DOT} [animation-delay:150ms]`} />
                        <span className={`${DOT} [animation-delay:300ms]`} />
                    </span>
                    <span className="truncate">{label}</span>
                </>
            )}
        </div>
    )
}
