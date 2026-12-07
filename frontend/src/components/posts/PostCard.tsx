// ── NEW FILE: frontend/src/components/posts/PostCard.tsx
// ── CHANGED: ported from abrami's src/components/posts/PostCard.tsx.
//    Accent #6663FD -> our #6C63FF. Otherwise identical.
import { useState } from 'react'
import { deletePost, updatePost, PostApiError, type Post } from '../../api/posts'
import { useInterviewCooldown } from '../../hooks/useInterviewCooldown'

const MIN = 10
const MAX = 5000

type Props = { post: Post; currentUserId: number; onChanged: (post: Post) => void; onDeleted: (id: number) => void}

function formatDate(iso: string)
{
    return new Date(iso).toLocaleString(undefined, {dateStyle: 'medium', timeStyle: 'short'})
}


export default function PostCard({post, currentUserId, onChanged, onDeleted}: Props){
    const { isFailed } = useInterviewCooldown()
    const owns = post.author.id === currentUserId
    const initials = post.author.username.substring(0,2).toUpperCase()
    const [editing, setEditing] = useState(false)
    const [draft, setDraft] = useState(post.content)
    const [busy, setBusy] = useState<null | 'save' | 'delete'>(null)
    const [error, setError] = useState<string | null>(null)
    const trimmed = draft.trim()
    const invalid = trimmed.length < MIN || trimmed.length > MAX


    function startEdit()
    {
        setDraft(post.content)
        setError(null)
        setEditing(true)
    }
    async function save() {
        if (busy || invalid)
            return
        setBusy('save')
        setError(null)
        try
        {
            const updated = await updatePost(post.id, trimmed)
            onChanged(updated)
            setEditing(false)
        }
        catch (err)
        {
            setError(err instanceof PostApiError ? err.message: 'Could not save your changes.')
        }
        finally
        {
            setBusy(null)
        }
    }

    async function remove() {
        if (busy)
            return
        if (!window.confirm('Are you sure , Delete this post'))
            return
        setBusy('delete')
        setError(null)
        try
        {
            await deletePost(post.id)
            onDeleted(post.id)
        }
        catch (err)
        {
            setError(err instanceof PostApiError ? err.message: 'Could not delete the post.')
        }
        finally
        {
            setBusy(null)

        }
    }


      return (
    <article className="bg-[#13141B] border border-[#202330] rounded-xl p-6">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#181A24] border border-[#2A2E3D] flex items-center justify-center text-[11px] font-semibold tracking-wider text-gray-200 shrink-0">
            {initials}
          </div>
          <div>
            <p className="text-[13px] font-medium text-white leading-tight">
              {post.author.username}
            </p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {formatDate(post.created_at)}
              {post.edited_at && <span className="ml-1.5 italic">· edited</span>}
            </p>
          </div>
        </div>

        {owns && !editing && !isFailed && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startEdit}
              className="px-2.5 py-1 text-[11.5px] text-gray-300 border border-[#2E3344] hover:bg-[#1E212E] rounded-md transition-colors"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={remove}
              disabled={busy !== null}
              className="px-2.5 py-1 text-[11.5px] text-red-400 border border-red-500/30 hover:bg-red-500/10 rounded-md disabled:opacity-40 transition-colors"
            >
              {busy === 'delete' ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        )}
      </header>

      {editing ? (
        <div className="mt-4 space-y-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={4}
            className="w-full resize-y bg-[#0F1117] text-[13.5px] leading-relaxed text-gray-200 border border-[#232733] rounded-md px-4 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
          />
          <div className="flex items-center justify-end gap-2">
            <span className={`text-[11px] mr-auto ${invalid ? 'text-[#ea5a65]' : 'text-gray-500'}`}>
              {trimmed.length}/{MAX}
            </span>
            <button
              type="button"
              onClick={() => setEditing(false)}
              disabled={busy !== null}
              className="px-3 py-1.5 text-[12px] text-gray-300 border border-[#2E3344] hover:bg-[#1E212E] rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={save}
              disabled={busy !== null || invalid}
              className="px-3.5 py-1.5 text-[12px] text-white bg-[#6C63FF] hover:bg-[#5854f0] rounded-md disabled:opacity-40 transition-colors"
            >
              {busy === 'save' ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-[13.5px] leading-relaxed text-gray-300 whitespace-pre-wrap break-words">
          {post.content}
        </p>
      )}

      {error && <p className="mt-3 text-[12px] text-[#ea5a65]">{error}</p>}
    </article>
  )

}
