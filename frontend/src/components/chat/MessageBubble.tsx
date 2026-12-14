import type { MessageResponse } from "../../types/api"
import { formatTime } from "../../api/datetime"
import { useI18n } from "../../i18n"


// A message as the chat page keeps it: server messages have no status;
// optimistic ones (sent by this tab, not yet confirmed) carry one.
export type ChatMessage = MessageResponse & {
    client_id?: string | null
    status?: 'sending' | 'failed'
    error?: string
}

type MessageBubbleProps = {
    message: ChatMessage
    isCurrentUser: boolean
    onRetry?: (message: ChatMessage) => void
    onDiscard?: (message: ChatMessage) => void
}


export default function MessageBubble({ message, isCurrentUser, onRetry, onDiscard } : MessageBubbleProps)
{
    const { t } = useI18n()
    const failed = message.status === 'failed'
    const sending = message.status === 'sending'

    return (
        <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'}`}>
            <div
                className={`max-w-[70%] px-4 py-2 rounded-2xl text-sm leading-relaxed ${
                    isCurrentUser ? 'bg-brand text-white rounded-ee-none' : 'bg-border-subtle text-text-primary rounded-es-none'
                } ${sending ? 'opacity-60' : ''} ${failed ? 'opacity-70 ring-1 ring-red-400/70' : ''}`}
            >
                <p dir="auto" className="whitespace-pre-wrap wrap-break-word">{message.content}</p>
                <div className={`flex justify-end items-center gap-1 mt-1 text-[10px] ${isCurrentUser ? 'text-white/70' : 'text-text-muted'}`}>
                    <span>{sending ? t('Sending...') : formatTime(message.created_at)}</span>
                </div>
            </div>

            {failed && (
                <div className="mt-1 flex items-center gap-2 text-[11px]">
                    <span className="text-red-400">{message.error ?? t('Not delivered')}</span>
                    {onRetry && (
                        <button
                            type="button"
                            onClick={() => onRetry(message)}
                            className="font-medium text-brand hover:text-text-primary underline underline-offset-2 cursor-pointer"
                        >
                            {t('Retry')}
                        </button>
                    )}
                    {onDiscard && (
                        <button
                            type="button"
                            onClick={() => onDiscard(message)}
                            className="text-text-secondary hover:text-text-primary cursor-pointer"
                        >
                            {t('Delete')}
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}
