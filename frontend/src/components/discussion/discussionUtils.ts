// Types + pure helpers for the nested discussion components.
// NEW FILE: frontend/src/components/discussion/discussionUtils.ts
import { formatDate } from '../../api/datetime'
import { translate } from '../../i18n'

export type Author = {
    id: number
    username: string
    initials?: string
    title?: string
    verified?: boolean
    avatarUrl?: string | null
}

export type CommentNode = {
    id: number
    content: string
    created_at: string // ISO date
    edited_at?: string | null
    author: Author
    like_count: number
    liked_by_me: boolean
    replies: CommentNode[] // recursive
}

/** A comment as it comes from GET /posts/{id}/comments (flat, with parent_id). */
export type FlatComment = Omit<CommentNode, 'replies'> & { parent_id: number | null }

export type CommentSort = 'insightful' | 'newest' | 'oldest'

export const SORT_LABELS: Record<CommentSort, string> = {
    insightful: 'Most insightful',
    newest: 'Newest',
    oldest: 'Oldest',
}

/** Shared keyboard-focus ring for every interactive element. */
export const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40'

// ─── time ────────────────────────────────────────────────────────────────────

/** FastAPI can send datetimes without a timezone; treat those as UTC. */
function parseIso(iso: string): Date {
    const hasTimezone = /Z$|[+-]\d{2}:?\d{2}$/.test(iso)
    return new Date(hasTimezone ? iso : `${iso}Z`)
}

/** "just now", "45m ago", "3h ago", "2d ago", then "Dec 5". */
export function timeAgo(iso: string, now: number = Date.now()): string {
    const date = parseIso(iso)
    const seconds = Math.max(0, Math.floor((now - date.getTime()) / 1000))
    if (seconds < 60) return translate('just now')
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return translate('{n}m ago', { n: minutes })
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return translate('{n}h ago', { n: hours })
    const days = Math.floor(hours / 24)
    if (days < 7) return translate('{n}d ago', { n: days })
    return formatDate(iso)
}

// ─── authors ─────────────────────────────────────────────────────────────────

export function initialsOf(author: Pick<Author, 'username' | 'initials'>): string {
    if (author.initials) return author.initials
    const parts = author.username.split(/[\s._-]+/).filter(Boolean)
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
    return author.username.slice(0, 2).toUpperCase() || '?'
}

// ─── tree building ───────────────────────────────────────────────────────────

/**
 * Turns a flat list with parent_id into a CommentNode[] tree.
 * Orphans (parent missing or deleted) become top-level comments.
 * Replies keep the order of the input list (the API sends oldest first).
 */
export function buildTree(flat: FlatComment[]): CommentNode[] {
    const byId = new Map<number, CommentNode>()
    const roots: CommentNode[] = []

    for (const item of flat) {
        const { parent_id: _parentId, ...rest } = item
        void _parentId
        byId.set(item.id, { ...rest, replies: [] })
    }

    for (const item of flat) {
        const node = byId.get(item.id)!
        const parent = item.parent_id != null ? byId.get(item.parent_id) : undefined
        if (parent && parent !== node) parent.replies.push(node)
        else roots.push(node)
    }

    return roots
}

/** Sorts top-level comments only; replies stay in conversation (oldest-first) order. */
export function sortComments(comments: CommentNode[], sort: CommentSort): CommentNode[] {
    const time = (c: CommentNode) => parseIso(c.created_at).getTime()
    const copy = [...comments]
    switch (sort) {
        case 'newest':
            return copy.sort((a, b) => time(b) - time(a))
        case 'oldest':
            return copy.sort((a, b) => time(a) - time(b))
        case 'insightful':
            return copy.sort(
                (a, b) =>
                    b.like_count - a.like_count ||
                    countComments(b.replies) - countComments(a.replies) ||
                    time(b) - time(a),
            )
    }
}

// ─── immutable tree updates (for the page that owns the state) ───────────────

export function countComments(comments: CommentNode[]): number {
    return comments.reduce((sum, c) => sum + 1 + countComments(c.replies), 0)
}

export function findComment(comments: CommentNode[], id: number): CommentNode | null {
    for (const c of comments) {
        if (c.id === id) return c
        const found = findComment(c.replies, id)
        if (found) return found
    }
    return null
}

export function updateComment(
    comments: CommentNode[],
    id: number,
    update: (c: CommentNode) => CommentNode,
): CommentNode[] {
    return comments.map((c) => {
        if (c.id === id) return update(c)
        if (c.replies.length === 0) return c
        return { ...c, replies: updateComment(c.replies, id, update) }
    })
}

/** Adds a comment at the top level (parentId null) or under its parent. */
export function insertComment(comments: CommentNode[], parentId: number | null, node: CommentNode): CommentNode[] {
    if (parentId === null) return [...comments, node]
    return updateComment(comments, parentId, (p) => ({ ...p, replies: [...p.replies, node] }))
}

/** Removes a comment and its whole subtree (the backend cascades the same way). */
export function removeComment(comments: CommentNode[], id: number): CommentNode[] {
    return comments
        .filter((c) => c.id !== id)
        .map((c) => (c.replies.length > 0 ? { ...c, replies: removeComment(c.replies, id) } : c))
}
