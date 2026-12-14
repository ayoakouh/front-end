// REPLACES: frontend/src/components/discussion/DiscussionSection.tsx
import { useEffect, useId, useRef, useState } from 'react'
import CommentComposer from './CommentComposer'
import CommentItem from './CommentItem'
import { FOCUS_RING, SORT_LABELS } from './discussionUtils'
import type { Author, CommentNode, CommentSort } from './discussionUtils'
import { ChevronDownIcon } from './icons'
import { useI18n } from '../../i18n'

export type DiscussionSectionProps = {
    comments: CommentNode[]
    totalCount: number
    currentUser: Author | null
    postAuthorId: number
    sort: CommentSort
    onSortChange: (sort: CommentSort) => void
    onCreate: (content: string, parentId: number | null) => Promise<void>
    onLike: (commentId: number) => Promise<void>
    onEdit: (commentId: number, content: string) => Promise<void>
    onDelete: (commentId: number) => Promise<void>
    /** e.g. failed-interview users: can read, cannot post/like/reply */
    readOnly?: boolean
    maxDepth?: number
}

const SORT_ORDER: CommentSort[] = ['insightful', 'newest', 'oldest']

function SortDropdown({ value, onChange }: { value: CommentSort; onChange: (s: CommentSort) => void }) {
    const { t } = useI18n()
    const [open, setOpen] = useState(false)
    const wrapperRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const listId = useId()
    const labelId = useId()

    useEffect(() => {
        if (!open) return
        const onPointer = (e: MouseEvent) => {
            if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false)
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false)
                triggerRef.current?.focus()
            }
        }
        document.addEventListener('mousedown', onPointer)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onPointer)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])

    return (
        <div ref={wrapperRef} className="relative flex items-center space-x-2 text-[12px] text-text-secondary">
            <span id={labelId}>{t('Sort by:')}</span>
            <button
                ref={triggerRef}
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-labelledby={labelId}
                aria-controls={open ? listId : undefined}
                onClick={() => setOpen((v) => !v)}
                className={`inline-flex items-center space-x-1 rounded px-2 py-1 text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer ${FOCUS_RING}`}
            >
                <span className="font-medium">{t(SORT_LABELS[value])}</span>
                <ChevronDownIcon className="h-3.5 w-3.5 text-text-secondary" />
            </button>

            {open && (
                <ul
                    id={listId}
                    role="listbox"
                    aria-labelledby={labelId}
                    className="absolute right-0 top-full z-20 mt-1 w-44 rounded-md border border-border-subtle bg-bg-surface p-1 shadow-lg"
                >
                    {SORT_ORDER.map((option) => (
                        <li key={option} role="option" aria-selected={option === value}>
                            <button
                                type="button"
                                onClick={() => {
                                    onChange(option)
                                    setOpen(false)
                                    triggerRef.current?.focus()
                                }}
                                className={`block w-full rounded px-3 py-1.5 text-left text-[12.5px] transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer ${FOCUS_RING} ${
                                    option === value ? 'text-text-primary' : 'text-text-secondary'
                                }`}
                            >
                                {t(SORT_LABELS[option])}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

export default function DiscussionSection({
    comments,
    totalCount,
    currentUser,
    postAuthorId,
    sort,
    onSortChange,
    onCreate,
    onLike,
    onEdit,
    onDelete,
    readOnly = false,
    maxDepth = 3,
}: DiscussionSectionProps) {
    const { t } = useI18n()
    // Only one reply composer open in the whole discussion.
    const [openReplyId, setOpenReplyId] = useState<number | null>(null)

    return (
        <section
            id="comments"
            aria-labelledby="discussion-heading"
            data-purpose="discussion-container"
            className="mx-auto max-w-3xl space-y-8 text-text-primary"
        >
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <h3 id="discussion-heading" className="text-lg font-medium text-text-primary">
                        {t('Discussion')}
                    </h3>
                    <span
                        className="rounded-full bg-bg-elevated px-2.5 py-0.5 text-[12px] font-medium text-text-secondary"
                        aria-label={t('{count} comments', { count: totalCount })}
                    >
                        {totalCount}
                    </span>
                </div>
                <SortDropdown value={sort} onChange={onSortChange} />
            </div>

            {/* Top-level composer */}
            {currentUser && !readOnly && (
                <CommentComposer variant="root" currentUser={currentUser} onSubmit={(content) => onCreate(content, null)} />
            )}

            {/* Comments */}
            {comments.length === 0 ? (
                <div className="rounded-lg border border-border-subtle bg-bg-base p-8 text-center text-[13px] text-text-secondary">
                    {t('No comments yet. Start the discussion.')}
                </div>
            ) : (
                <div className="space-y-6 pt-2">
                    {comments.map((comment) => (
                        <CommentItem
                            key={comment.id}
                            comment={comment}
                            depth={0}
                            maxDepth={maxDepth}
                            currentUser={currentUser}
                            postAuthorId={postAuthorId}
                            readOnly={readOnly}
                            openReplyId={openReplyId}
                            onOpenReply={setOpenReplyId}
                            onCreate={onCreate}
                            onLike={onLike}
                            onEdit={onEdit}
                            onDelete={onDelete}
                        />
                    ))}
                </div>
            )}
        </section>
    )
}
