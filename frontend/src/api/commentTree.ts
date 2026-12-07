import type { Comment } from '../types/posts'

export const MAX_COMMENT_DEPTH = 1

export function findComment(comments: Comment[], commentId: number): Comment | null {
    for (const c of comments) {
        if (c.id === commentId) return c
        if (c.replies.length > 0) {
            const found = findComment(c.replies, commentId)
            if (found) return found
        }
    }
    return null
}

export function addReply(comments: Comment[], parentId: number, reply: Comment): Comment[] {
    return comments.map((c) => {
        if (c.id === parentId) {
            return { ...c, replies: [...c.replies, reply] }
        }
        if (c.replies.length > 0) {
            return { ...c, replies: addReply(c.replies, parentId, reply) }
        }
        return c
    })
}

export function editComment(comments: Comment[], commentId: number, body: string): Comment[] {
    return comments.map((c) => {
        if (c.id === commentId) {
            return { ...c, body }
        }
        if (c.replies.length > 0) {
            return { ...c, replies: editComment(c.replies, commentId, body) }
        }
        return c
    })
}

export function deleteComment(comments: Comment[], commentId: number): Comment[] {
    return comments
        .filter((c) => c.id !== commentId)
        .map((c) => (c.replies.length > 0 ? { ...c, replies: deleteComment(c.replies, commentId) } : c))
}

export function countComments(comments: Comment[]): number {
    return comments.reduce((sum, c) => sum + 1 + countComments(c.replies), 0)
}

export function buildCommentTree(flat: Array<Comment & { parentId?: number | null }>): Comment[] {
    const map = new Map<number, Comment>()
    const roots: Comment[] = []

    for (const item of flat) {
        map.set(item.id, { ...item, replies: [] })
    }

    for (const item of flat) {
        const node = map.get(item.id)!
        if (item.parentId != null && map.has(item.parentId)) {
            map.get(item.parentId)!.replies.push(node)
        } else {
            roots.push(node)
        }
    }

    return roots
}