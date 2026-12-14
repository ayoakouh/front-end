import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { postApi } from '../../api/postApi'
import { useInterviewCooldown } from '../../hooks/useInterviewCooldown'
import { useI18n } from '../../i18n'

type PostOwnerControlsProps = {
    postId: number
    /** Called after the server confirmed the delete. */
    onDeleted?: (postId: number) => void
    size?: 'sm' | 'md'
}

// Edit / Delete for the post's author. Rendered by PostCard (feed, explore,
// profile, search) and by the post detail page, so every surface has the
// same controls. Hidden in read-only mode (failed interview), matching the
// backend's require_not_failed on PATCH/DELETE /posts/{id}.
export default function PostOwnerControls({ postId, onDeleted, size = 'sm' }: PostOwnerControlsProps) {
    const { t } = useI18n()
    const location = useLocation()
    const { isFailed } = useInterviewCooldown()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)

    if (isFailed) return null

    const pad = size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-[11.5px]'

    async function handleDelete(event: React.MouseEvent) {
        event.stopPropagation()
        if (busy) return
        if (!window.confirm(t('Are you sure you want to delete this post?'))) return
        setBusy(true)
        setError(null)
        try {
            await postApi.remove(postId)
            onDeleted?.(postId)
        } catch (err) {
            setError(err instanceof Error ? err.message : t('Could not delete the post.'))
            setBusy(false)
        }
    }

    return (
        <div className="flex flex-col items-end gap-1 shrink-0" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center gap-2">
                <Link
                    to={`/post/${postId}/edit`}
                    state={{ from: location.pathname }}
                    className={`${pad} font-medium text-text-light border border-border-subtle hover:bg-bg-elevated rounded-md transition-colors`}
                >
                    {t('Edit')}
                </Link>
                <button
                    type="button"
                    onClick={handleDelete}
                    disabled={busy}
                    className={`${pad} font-medium text-red-400 border border-red-500/30 hover:bg-red-500/10 rounded-md disabled:opacity-40 transition-colors cursor-pointer`}
                >
                    {busy ? t('Deleting...') : t('Delete')}
                </button>
            </div>
            {error && <p className="text-[11px] text-[#ea5a65]">{error}</p>}
        </div>
    )
}
