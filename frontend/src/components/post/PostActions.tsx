import { useEffect, useState } from 'react'
import { useInterviewCooldown } from '../../hooks/useInterviewCooldown'
import { useI18n } from '../../i18n'
import { postApi } from '../../api/postApi'

type PostActionsProps = {
    postId?: number
    likes: number
    comments: number
    onCommentClick?: () => void
}

export default function PostActions({ postId, likes, comments, onCommentClick }: PostActionsProps) {
    const { t } = useI18n()
    const { isFailed } = useInterviewCooldown()
    const [liked, setLiked] = useState(false)
    const [likeCount, setLikeCount] = useState(likes)

    useEffect(() => {
        setLikeCount(likes)
    }, [likes])

    useEffect(() => {
        if (postId === undefined) return
        let cancelled = false
        postApi
            .likeStatus(postId)
            .then((res) => {
                if (!cancelled) {
                    setLiked(Boolean(res.liked))
                    setLikeCount(Number(res.like_count))
                }
            })
            .catch(() => { })
        return () => {
            cancelled = true
        }
    }, [postId])

    const handleToggleLike = async (event: React.MouseEvent) => {
        event.stopPropagation()
        if (isFailed) return
        if (postId === undefined) {
            setLiked((value) => {
                setLikeCount((c) => c + (value ? -1 : 1))
                return !value
            })
            return
        }
        try {
            const res = await postApi.toggleLike(postId)
            setLiked(Boolean(res.liked))
            setLikeCount(Number(res.like_count))
        } catch {
            // ignore network error
        }
    }

    return (
        <div className="flex items-center justify-between text-xs text-[#9E9EA7]">
            <div className="flex items-center gap-6">
                <button
                    type="button"
                    disabled={isFailed}
                    title={isFailed ? t('Read-only mode: pass the verification interview to interact.') : undefined}
                    aria-label={liked ? t('Unlike') : t('Like')}
                    aria-pressed={liked}
                    onClick={handleToggleLike}
                    className={`flex items-center gap-1.5 transition-colors ${isFailed
                        ? 'opacity-50 cursor-not-allowed'
                        : liked
                            ? 'text-[#EF4444] cursor-pointer'
                            : 'hover:text-[#F4F4F7] cursor-pointer'
                        }`}
                >
                    <svg
                        className="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill={liked ? 'currentColor' : 'none'}
                        stroke="currentColor"
                        strokeWidth={1.8}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                        />
                    </svg>
                    <span>{likeCount}</span>
                </button>

                <button
                    type="button"
                    aria-label={t('View comments')}
                    onClick={(event) => {
                        event.stopPropagation()
                        onCommentClick?.()
                    }}
                    className="flex items-center gap-1.5 hover:text-[#F4F4F7] transition-colors cursor-pointer"
                >
                    <svg
                        className="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        />
                    </svg>
                    <span>{comments}</span>
                </button>
            </div>
        </div>
    )
}