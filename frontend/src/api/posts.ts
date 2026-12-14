// ── NEW FILE: frontend/src/utils/posts.ts
// ── CHANGED: copied verbatim from abrami's src/utils/posts.ts.
//    Uses the auth-aware `api()` helper, so every call carries the Bearer token.
import { api } from './api'
import { apiError } from './functions'
import { translate } from '../i18n'

export type PostAuthor = {id: number; username: string; verified?: boolean}
export type Post = {id: number; content: string;created_at: string; edited_at:string | null; author: PostAuthor}

export class PostApiError extends Error {
    status: number

    constructor(message: string, status: number)
    {
        super(message)
        this.name = 'PostApiError'
        this.status = status
    }
}

async function fail(res: Response, fallback: string): Promise<never>
{
    const body = await res.json().catch(() => ({}))
    throw new PostApiError(apiError(body, fallback), res.status)
}

export async function listPosts(limit = 50): Promise<Post[]>
{
    const res = await api(`/posts?limit=${limit}`)
    if (!res.ok)
        await fail(res, translate('Could not load posts.'))
    return res.json()
}

export async function listUserPosts(username: string, limit = 50): Promise<Post[]>
{
    const res = await api(`/posts/user/${encodeURIComponent(username)}?limit=${limit}`)
    if (!res.ok)
        await fail(res, translate('Could not load the user posts.'))
    return res.json()
}

export async function createPost(content: string): Promise<Post>
{
    const res = await api('/posts', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({content})})
    if (!res.ok)
        await fail(res, translate('Could not publish the post.'))
    return res.json()
}


export async function updatePost(id: number, content: string): Promise<Post>
{
    const res = await api(`/posts/${id}`, {method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content })})
    if (!res.ok)
        await fail(res, translate('Could not save the changes.'))
    return res.json()
}

export async function deletePost(id: number): Promise<void>
{
    const res = await api(`/posts/${id}`, { method: 'DELETE' })
    if (res.status === 204)
        return
    await fail(res, translate('Could not delete this post.'))

}
