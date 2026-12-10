import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { deletePost, PostApiError, type Post } from '../../api/posts'
import { useInterviewCooldown } from '../../hooks/useInterviewCooldown'
import { parsePostContentForEdit } from '../../utils/postContent'
import { renderInlineMarkdown } from '../post/renderInlineMarkdown'
import VerifiedBadge from '../ui/VerifiedBadge'
type Props = {
  post: Post
  currentUserId: number
  onDeleted: (id: number) => void
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export default function PostCard({ post, currentUserId, onDeleted }: Props) {
  const location = useLocation()
  const { isFailed } = useInterviewCooldown()
  const owns = post.author.id === currentUserId
  const initials = post.author.username.substring(0, 2).toUpperCase()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const parsed = useMemo(() => parsePostContentForEdit(post.content), [post.content])
  const visibleBlocks = useMemo(
    () => parsed.blocks.filter((b) => b.text.trim().length > 0),
    [parsed.blocks],
  )

  async function remove() {
    if (busy) return
    if (!window.confirm('Are you sure you want to delete this post?')) return
    setBusy(true)
    setError(null)
    try {
      await deletePost(post.id)
      onDeleted(post.id)
    } catch (err) {
      setError(err instanceof PostApiError ? err.message : 'Could not delete the post.')
    } finally {
      setBusy(false)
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
              {post.author.verified && (
              <VerifiedBadge variant="author" size="w-3.5 h-3.5" />
              )}
            </p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {formatDate(post.created_at)}
              {post.edited_at && <span className="ml-1.5 italic">· edited</span>}
            </p>
          </div>
        </div>

        {owns && !isFailed && (
          <div className="flex items-center gap-2">
            <Link
              to={`/post/${post.id}/edit`}
              state={{ from: location.pathname }}
              className="px-2.5 py-1 text-[11.5px] text-gray-300 border border-[#2E3344] hover:bg-[#1E212E] rounded-md transition-colors"
            >
              Edit
            </Link>
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="px-2.5 py-1 text-[11.5px] text-red-400 border border-red-500/30 hover:bg-red-500/10 rounded-md disabled:opacity-40 transition-colors cursor-pointer"
            >
              {busy ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        )}
      </header>

      <div className="mt-4 space-y-2.5">
        {parsed.title && (
          <h3 className="font-[Newsreader,Georgia,serif] text-xl font-normal tracking-tight text-[#F4F4F7]">
            <Link to={`/post/${post.id}`} className="hover:text-[#8E87FF] transition-colors">
              {parsed.title}
            </Link>
          </h3>
        )}

        {visibleBlocks.length > 0 && (
          <div className="space-y-2.5 text-[13.5px] leading-relaxed text-gray-300 break-words">
            {visibleBlocks.map((block, index) => {
              if (block.type === 'heading') {
                return (
                  <h4
                    key={index}
                    className="font-[Newsreader,Georgia,serif] pt-1 text-[17px] font-normal text-white"
                  >
                    {renderInlineMarkdown(block.text)}
                  </h4>
                )
              }
              if (block.type === 'quote') {
                return (
                  <blockquote
                    key={index}
                    className="border-l-2 border-[#2A2B35] pl-4 italic text-[#9E9EA7] whitespace-pre-line"
                  >
                    {renderInlineMarkdown(block.text)}
                  </blockquote>
                )
              }
              return (
                <p key={index} className="whitespace-pre-line">
                  {renderInlineMarkdown(block.text)}
                </p>
              )
            })}
          </div>
        )}
      </div>

      {error && <p className="mt-3 text-[12px] text-[#ea5a65]">{error}</p>}
    </article>
  )
}
