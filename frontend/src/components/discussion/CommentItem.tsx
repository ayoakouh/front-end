// REPLACES: frontend/src/components/discussion/CommentItem.tsx
import { useEffect, useId, useRef, useState } from 'react'
import CommentComposer from './CommentComposer'
import { FOCUS_RING, initialsOf, timeAgo } from './discussionUtils'
import type { Author, CommentNode } from './discussionUtils'
import { ChevronDownIcon, ChevronUpIcon, DotsIcon, HeartIcon, ShieldCheckIcon } from './icons'
import { translate, useI18n } from '../../i18n'

export type CommentItemProps = {
    comment: CommentNode
    /** 0 = top-level card */
    depth?: number
    /** how many levels get their own indented rail; deeper replies stay on the last rail */
    maxDepth?: number
    /** set for replies deeper than maxDepth: shows "Replying to @username" */
    replyingTo?: string
    currentUser: Author | null
    postAuthorId: number
    readOnly?: boolean
    openReplyId: number | null
    onOpenReply: (commentId: number | null) => void
    onCreate: (content: string, parentId: number | null) => Promise<void>
    onLike: (commentId: number) => Promise<void>
    onEdit: (commentId: number, content: string) => Promise<void>
    onDelete: (commentId: number) => Promise<void>
}

const INITIAL_VISIBLE_REPLIES = 2

const RAIL = 'mt-4 ml-4 pl-4 border-l-2 border-border-subtle transition-colors hover:border-brand/40'

function errorMessage(err: unknown, fallback: string): string {
    return err instanceof Error && err.message ? err.message : fallback
}

function CommentAvatar({ author, small }: { author: Author; small: boolean }) {
    const size = small ? 'h-8 w-8' : 'h-9 w-9'
    if (author.avatarUrl) {
        return (
            <img
                src={author.avatarUrl}
                alt=""
                className={`${size} shrink-0 rounded-full object-cover ring-1 ring-[#2a3042]`}
            />
        )
    }
    return (
        <div
            aria-hidden="true"
            className={`${size} flex shrink-0 items-center justify-center rounded-full bg-bg-elevated text-[12px] font-semibold text-text-primary ring-1 ring-[#2a3042]`}
        >
            {initialsOf(author)}
        </div>
    )
}

function OwnerMenu({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => Promise<void> }) {
    const [open, setOpen] = useState(false)
    const [confirming, setConfirming] = useState(false)
    const [busy, setBusy] = useState(false)
    const wrapperRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const menuId = useId()

    useEffect(() => {
        if (!open) return
        const onPointer = (e: MouseEvent) => {
            if (!wrapperRef.current?.contains(e.target as Node)) {
                setOpen(false)
                setConfirming(false)
            }
        }
        const onKey = (e: globalThis.KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false)
                setConfirming(false)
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

    const { t } = useI18n()
    const item = `block w-full rounded px-3 py-1.5 text-left text-[12.5px] transition-colors cursor-pointer ${FOCUS_RING}`

    return (
        <div ref={wrapperRef} className="relative">
            <button
                ref={triggerRef}
                type="button"
                aria-label={t('More options')}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={() => {
                    setOpen((v) => !v)
                    setConfirming(false)
                }}
                className={`rounded text-text-secondary transition-colors hover:text-text-primary cursor-pointer ${FOCUS_RING}`}
            >
                <DotsIcon className="h-4 w-4" />
            </button>

            {open && (
                <div
                    id={menuId}
                    role="menu"
                    className="absolute right-0 top-full z-20 mt-1 w-40 rounded-md border border-border-subtle bg-bg-surface p-1 shadow-lg"
                >
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            setOpen(false)
                            onEdit()
                        }}
                        className={`${item} text-text-light hover:bg-bg-elevated hover:text-text-primary`}
                    >
                        {t('Edit')}
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        disabled={busy}
                        onClick={async () => {
                            if (!confirming) {
                                setConfirming(true)
                                return
                            }
                            setBusy(true)
                            try {
                                await onDelete()
                                setOpen(false)
                            } finally {
                                setBusy(false)
                                setConfirming(false)
                            }
                        }}
                        className={`${item} text-red-400 hover:bg-red-500/10 disabled:opacity-50`}
                    >
                        {busy ? t('Deleting...') : confirming ? t('Confirm delete') : t('Delete')}
                    </button>
                </div>
            )}
        </div>
    )
}

export default function CommentItem({
    comment,
    depth = 0,
    maxDepth = 3,
    replyingTo,
    currentUser,
    postAuthorId,
    readOnly = false,
    openReplyId,
    onOpenReply,
    onCreate,
    onLike,
    onEdit,
    onDelete,
}: CommentItemProps) {
    const [collapsed, setCollapsed] = useState(true)
    const [showAll, setShowAll] = useState(false)
    const [editing, setEditing] = useState(false)
    const [actionError, setActionError] = useState<string | null>(null)
    // Optimistic like: shown until onLike settles, then the parent's data takes over again.
    const [likeOverride, setLikeOverride] = useState<{ liked: boolean; count: number } | null>(null)
    const repliesId = useId()

    const isTop = depth === 0
    const isMine = currentUser !== null && currentUser.id === comment.author.id
    const canInteract = currentUser !== null && !readOnly
    const isReplyOpen = openReplyId === comment.id
    const indentChildren = depth < maxDepth

    const liked = likeOverride?.liked ?? comment.liked_by_me
    const likeCount = likeOverride?.count ?? comment.like_count

    const replies = comment.replies
    const visibleReplies = showAll ? replies : replies.slice(0, INITIAL_VISIBLE_REPLIES)
    const hiddenCount = replies.length - visibleReplies.length

    const handleLike = async () => {
        if (!canInteract || likeOverride) return
        setActionError(null)
        setLikeOverride({ liked: !liked, count: likeCount + (liked ? -1 : 1) })
        try {
            await onLike(comment.id)
        } catch (err) {
            setActionError(errorMessage(err, translate('Could not update the like.')))
        } finally {
            setLikeOverride(null) // success: parent state is now the truth; error: rolls back
        }
    }

    const handleDelete = async () => {
        setActionError(null)
        try {
            await onDelete(comment.id)
        } catch (err) {
            setActionError(errorMessage(err, translate('Could not delete this comment.')))
        }
    }

    const handleReply = async (content: string) => {
        await onCreate(content, comment.id) // rejects -> composer shows the error
        setCollapsed(false)
        setShowAll(true)
        onOpenReply(null)
    }

    const childProps = {
        maxDepth,
        currentUser,
        postAuthorId,
        readOnly,
        openReplyId,
        onOpenReply,
        onCreate,
        onLike,
        onEdit,
        onDelete,
    }

    const { t } = useI18n()
    const actionText = isTop ? 'text-[12.5px]' : 'text-[12px]'
    const actionBtn = `rounded transition-colors hover:text-text-primary cursor-pointer ${FOCUS_RING}`

    return (
        <article
            aria-label={t('Comment by {name}', { name: comment.author.username })}
            className={isTop ? 'space-y-3 rounded-lg border border-border-subtle bg-bg-base p-5' : 'space-y-3'}
        >
            {/* Header */}
            <div className="flex items-start justify-between">
                <div className="flex min-w-0 items-center space-x-3">
                    <CommentAvatar author={comment.author} small={!isTop} />
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className={`font-semibold text-text-primary ${isTop ? 'text-[14px]' : 'text-[13px]'}`}>
                                {comment.author.username}
                            </span>
                            {comment.author.verified && (
                                <>
                                    <ShieldCheckIcon className="h-3.5 w-3.5 text-[#eab308]" />
                                    <span className="sr-only">{t('Verified')}</span>
                                </>
                            )}
                            {comment.author.id === postAuthorId && (
                                <span className="rounded bg-bg-elevated px-1.5 py-px text-[10px] font-medium text-brand">
                                    {t('Author')}
                                </span>
                            )}
                            {comment.author.title && (
                                <>
                                    <span className="text-xs text-text-muted" aria-hidden="true">
                                        ·
                                    </span>
                                    <span className={`truncate text-text-secondary ${isTop ? 'text-[12px]' : 'text-[11.5px]'}`}>
                                        {t(comment.author.title)}
                                    </span>
                                </>
                            )}
                        </div>
                        <p className={`text-text-muted ${isTop ? 'text-[11.5px]' : 'text-[11px]'}`}>
                            <time dateTime={comment.created_at}>{timeAgo(comment.created_at)}</time>
                            {comment.edited_at && <span> · {t('edited')}</span>}
                        </p>
                    </div>
                </div>

                {isMine && !readOnly && !editing && (
                    <OwnerMenu
                        onEdit={() => {
                            setEditing(true)
                            onOpenReply(null)
                        }}
                        onDelete={handleDelete}
                    />
                )}
            </div>

            {/* Body */}
            {replyingTo && (
                <p className="text-[12px] text-text-muted">
                    {t('Replying to')} <span className="font-medium text-brand">@{replyingTo}</span>
                </p>
            )}

            {editing ? (
                <CommentComposer
                    variant="edit"
                    autoFocus
                    initialValue={comment.content}
                    onCancel={() => setEditing(false)}
                    onSubmit={async (content) => {
                        if (content !== comment.content) await onEdit(comment.id, content)
                        setEditing(false)
                    }}
                />
            ) : (
                <p
                    className={`whitespace-pre-wrap break-words leading-relaxed text-text-light ${
                        isTop ? 'text-[14.5px]' : 'text-[14px]'
                    }`}
                >
                    {comment.content}
                </p>
            )}

            {/* Actions */}
            <div className={`flex items-center space-x-5 text-text-secondary ${actionText} ${isTop ? 'pt-1' : ''}`}>
                <button
                    type="button"
                    onClick={() => void handleLike()}
                    disabled={!canInteract}
                    aria-pressed={liked}
                    aria-label={
                        liked
                            ? t('Unlike comment by {name} ({count} likes)', { name: comment.author.username, count: likeCount })
                            : t('Like comment by {name} ({count} likes)', { name: comment.author.username, count: likeCount })
                    }
                    className={`group flex items-center space-x-1.5 disabled:cursor-default disabled:hover:text-text-secondary ${actionBtn}`}
                >
                    <HeartIcon
                        filled={liked}
                        className={`${isTop ? 'h-4 w-4' : 'h-3.5 w-3.5'} transition-colors ${
                            liked ? 'text-red-400' : canInteract ? 'text-text-secondary group-hover:text-red-400' : 'text-text-secondary'
                        }`}
                    />
                    <span aria-hidden="true">{likeCount}</span>
                </button>

                {canInteract && (
                    <button
                        type="button"
                        onClick={() => onOpenReply(isReplyOpen ? null : comment.id)}
                        aria-expanded={isReplyOpen}
                        className={actionBtn}
                    >
                        {t('Reply')}
                    </button>
                )}

                {replies.length > 0 && (
                    <button
                        type="button"
                        onClick={() => setCollapsed((v) => !v)}
                        aria-expanded={!collapsed}
                        aria-controls={repliesId}
                        className={`inline-flex items-center space-x-1.5 text-text-secondary ${actionBtn}`}
                    >
                        {collapsed ? <ChevronDownIcon /> : <ChevronUpIcon />}
                        <span>
                            {collapsed
                                ? replies.length === 1
                                    ? t('Show {count} reply', { count: replies.length })
                                    : t('Show {count} replies', { count: replies.length })
                                : replies.length === 1
                                  ? t('Hide {count} reply', { count: replies.length })
                                  : t('Hide {count} replies', { count: replies.length })}
                        </span>
                    </button>
                )}
            </div>

            {actionError && <p role="alert" className="text-[12px] text-red-400">{actionError}</p>}

            {/* Reply composer */}
            {isReplyOpen && canInteract && (
                <div
                    className={
                        indentChildren
                            ? 'mt-4 ml-4 border-l-2 border-border-subtle pl-5 transition-colors hover:border-brand/40'
                            : 'mt-3'
                    }
                >
                    <CommentComposer
                        variant="reply"
                        autoFocus
                        replyToName={comment.author.username}
                        onCancel={() => onOpenReply(null)}
                        onSubmit={handleReply}
                    />
                </div>
            )}

            {/* Replies */}
            {replies.length > 0 && !collapsed && (
                <div id={repliesId} className={indentChildren ? `${RAIL} space-y-5` : 'space-y-5 pt-2'}>
                    {visibleReplies.map((reply) => (
                        <CommentItem
                            key={reply.id}
                            comment={reply}
                            depth={depth + 1}
                            replyingTo={indentChildren ? undefined : comment.author.username}
                            {...childProps}
                        />
                    ))}

                    {hiddenCount > 0 && (
                        <button
                            type="button"
                            onClick={() => setShowAll(true)}
                            className={`text-[12.5px] font-medium text-brand hover:text-text-primary ${actionBtn}`}
                        >
                            {hiddenCount === 1
                                ? t('Show {count} more reply', { count: hiddenCount })
                                : t('Show {count} more replies', { count: hiddenCount })}
                        </button>
                    )}
                </div>
            )}
        </article>
    )
}
