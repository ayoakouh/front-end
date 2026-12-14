// REPLACES: frontend/src/components/discussion/CommentComposer.tsx
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { FOCUS_RING, initialsOf } from './discussionUtils'
import type { Author } from './discussionUtils'
import { ShieldCheckIcon } from './icons'
import { translate, useI18n } from '../../i18n'

type CommentComposerProps = {
    /** root = top-level "Contribute" box, reply = inline reply box, edit = inline edit of my own comment */
    variant: 'root' | 'reply' | 'edit'
    onSubmit: (content: string) => Promise<void>
    onCancel?: () => void
    /** root: shown as "Posting as {initials} (Verified)" */
    currentUser?: Author | null
    /** reply: shown as "Reply to {name}..." */
    replyToName?: string
    initialValue?: string
    autoFocus?: boolean
    disabled?: boolean
}

const PRIMARY_BTN =
    'rounded-md bg-brand font-medium text-white shadow-sm transition hover:bg-brand-hover active:scale-[0.98] ' +
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-brand disabled:active:scale-100 cursor-pointer'

const GHOST_BTN =
    'rounded-md px-3 py-1 text-[12px] font-medium text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer'

function errorMessage(err: unknown): string {
    if (err instanceof Error && err.message) return err.message
    return translate('Something went wrong. Please try again.')
}

export default function CommentComposer({
    variant,
    onSubmit,
    onCancel,
    currentUser,
    replyToName,
    initialValue = '',
    autoFocus = false,
    disabled = false,
}: CommentComposerProps) {
    const { t } = useI18n()
    const [text, setText] = useState(initialValue)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const errorId = useId()

    const isRoot = variant === 'root'
    const canSubmit = text.trim().length > 0 && text.trim().length <= 2000 && !submitting && !disabled

    useEffect(() => {
        if (!autoFocus) return
        const el = textareaRef.current
        if (!el) return
        el.focus()
        // put the caret at the end (useful for edit)
        el.setSelectionRange(el.value.length, el.value.length)
    }, [autoFocus])

    const handleSubmit = async () => {
        const trimmed = text.trim()
        if (!trimmed || submitting || disabled) return
        setSubmitting(true)
        setError(null)
        try {
            await onSubmit(trimmed)
            if (variant !== 'edit') setText('')
        } catch (err) {
            setError(errorMessage(err))
        } finally {
            setSubmitting(false)
        }
    }

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault()
            void handleSubmit()
        } else if (e.key === 'Escape' && !isRoot && onCancel) {
            e.preventDefault()
            onCancel()
        }
    }

    const placeholder = isRoot
        ? t('Share your perspective, operational failure modes, or trade-offs...')
        : variant === 'reply'
          ? t('Reply to {name}...', { name: replyToName ?? t('comment') })
          : t('Edit your comment...')

    const ariaLabel = isRoot
        ? t('Write a comment')
        : variant === 'reply'
          ? t('Reply to {name}', { name: replyToName ?? t('comment') })
          : t('Edit comment')
    const submitLabel = isRoot ? t('Contribute') : variant === 'reply' ? t('Post reply') : t('Save')

    return (
        <div>
            <div
                className={`relative rounded-lg border border-border-subtle bg-bg-surface transition focus-within:border-brand/50 ${
                    isRoot ? 'p-4' : 'p-3'
                }`}
            >
                <textarea
                    ref={textareaRef}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={isRoot ? 3 : 2}
                    placeholder={placeholder}
                    aria-label={ariaLabel}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    maxLength={2000}
                    disabled={disabled}
                    className={`w-full resize-none border-0 bg-transparent p-1 text-text-primary placeholder-[#596274] outline-none focus:outline-none focus:ring-0 ${
                        isRoot ? 'text-[14px]' : 'text-[13.5px]'
                    }`}
                />

                {isRoot ? (
                    <div className="mt-2 flex items-center justify-between border-t border-border-subtle pt-3">
                        <div className="flex items-center space-x-3 text-[12px] text-text-muted">
                            {currentUser && (
                                <span className="inline-flex items-center">
                                    <ShieldCheckIcon className="me-1 h-3.5 w-3.5 text-brand" />
                                    {t('Posting as {name}', { name: initialsOf(currentUser) })}
                                    {currentUser.verified ? ` (${t('Verified')})` : ''}
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => void handleSubmit()}
                            disabled={!canSubmit}
                            className={`${PRIMARY_BTN} px-4 py-1.5 text-[13px] ${FOCUS_RING}`}
                        >
                            {submitting ? t('Posting...') : submitLabel}
                        </button>
                    </div>
                ) : (
                    <div className="mt-2 flex items-center justify-end space-x-2 border-t border-border-subtle pt-2.5">
                        <button type="button" onClick={onCancel} className={`${GHOST_BTN} ${FOCUS_RING}`}>
                            {t('Cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleSubmit()}
                            disabled={!canSubmit}
                            className={`${PRIMARY_BTN} px-3.5 py-1 text-[12px] ${FOCUS_RING}`}
                        >
                            {submitting ? (variant === 'edit' ? t('Saving...') : t('Posting...')) : submitLabel}
                        </button>
                    </div>
                )}
            </div>

            {error && (
                <p id={errorId} role="alert" className="mt-2 text-[12px] text-red-400">
                    {error}
                </p>
            )}
        </div>
    )
}
