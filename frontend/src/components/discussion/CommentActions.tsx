import type { Comment } from '../../types/posts'
import { useInterviewCooldown } from '../../hooks/useInterviewCooldown'
import { useI18n } from '../../i18n'

type CommentActionsProps = {
    comment: Comment
    onReply?: () => void
}

export default function CommentActions({ comment, onReply }: CommentActionsProps) {
    const { t } = useI18n()
    const { isFailed } = useInterviewCooldown()

    return (
        <div className="flex items-center gap-6">
            <button
                type="button"
                disabled={isFailed}
                className={`flex items-center gap-1 text-[11px] font-medium text-text-muted transition-colors ${
                    isFailed ? 'opacity-50 cursor-not-allowed' : 'hover:text-text-primary'
                }`}
            >
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M5 13l4 4L19 3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>{comment.likes}</span>
            </button>
            {!isFailed && (
                <button
                    type="button"
                    onClick={onReply}
                    className="text-[11px] font-medium text-text-muted hover:text-text-primary transition-colors cursor-pointer"
                >
                    {t('Reply')}
                </button>
            )}
        </div>
    )
}