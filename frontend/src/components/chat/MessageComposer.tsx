import { useState } from 'react'
import { useI18n } from '../../i18n'

// Keep in sync with MESSAGE_MAX_LENGTH in backend/app/modules/chat/schemas.py
export const MESSAGE_MAX_LENGTH = 4000


type MessageComposerProps = {
    onSendMessage: (text: string) => void
    /** Called on each keystroke that leaves non-empty text. */
    onTyping?: () => void
    /** Called on send, blur, or when the input is cleared. */
    onStopTyping?: () => void
}

export default function MessageComposer({ onSendMessage, onTyping, onStopTyping }: MessageComposerProps)
{
    const { t } = useI18n()
    const [text, setText] = useState('')

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        const content = text.trim()
        if (!content || content.length > MESSAGE_MAX_LENGTH) return
        onStopTyping?.()
        onSendMessage(content)
        setText('')
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value
        setText(value)
        if (value.trim()) onTyping?.()
        else onStopTyping?.()
    }


    return (
        <form onSubmit={handleSubmit} className="flex items-center gap-2 p-3 bg-bg-surface border-t border-border-subtle">
            <input
                type="text"
                value={text}
                onChange={handleChange}
                onBlur={() => onStopTyping?.()}
                maxLength={MESSAGE_MAX_LENGTH}
                placeholder={t('Type a message...')}
                className="flex-1 min-w-0 bg-bg-elevated border border-border-subtle rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-brand"
            />

            <button
                type="submit"
                disabled={!text.trim()}
                className="shrink-0 px-4 py-2.5 bg-brand hover:bg-brand-hover text-white text-sm font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
            {t('Send')}
            </button>
        </form>
    )
}
