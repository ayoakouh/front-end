// Profile post list. Uses the same PostCard as feed / explore / search
// (components/post/PostCard.tsx), with variant="profile" so the full body shows.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PostCard from "./PostCard";
import { apiPostToPost, postApi } from "../../api/postApi";
import type { Post } from "../../types/posts";
import { useI18n } from "../../i18n";

type Props = { currentUserId: number; username?: string; refreshKey?: number; onCountChange?: (count: number) => void}

export default function PostsFeed({currentUserId, username, refreshKey  = 0, onCountChange}: Props){
    const { t } = useI18n()
    const navigate = useNavigate()
    const [posts, setPosts] = useState<Post[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)

    const request = username ? postApi.userPosts(username) : postApi.feed(50, 0)

    request
      .then((data) => {
        if (!alive)
            return
        setPosts(data.map(apiPostToPost))
        onCountChange?.(data.length)
      })
      .catch((err) => {
        if (alive)
          setError(err instanceof Error ? err.message : t('Could not load posts.'))
      })
      .finally(() => {
        if (alive)
          setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [username, refreshKey, reloadKey, onCountChange])

  function handleDeleted(id: number){
    setPosts((prev) => {
        const next = prev.filter((p) => p.id !== id)
        onCountChange?.(next.length)
        return next
    })
  }

  if (loading)
  {
    return  (
        <div className="bg-bg-surface border border-border-subtle rounded-xl p-10 text-center text-[13px] text-text-muted">
            {t('Loading posts')}
        </div>
    )
  }

  if (error)
  {
    return (
        <div className="bg-bg-surface border border-border-subtle rounded-xl p-10 text-center space-y-3">
            <p className="text-[13px] text-[#ea5a65]">{error}</p>
            <button type="button" onClick={() => setReloadKey(k => k + 1)} className="px-4 py-2 rounded-md bg-brand hover:bg-brand-hover text-white text-[12.5px] font-medium transition-colors">
                {t('Try again')}
            </button>
        </div>
    )
  }

  if (posts.length === 0)
  {
    return (
        <div className="bg-bg-surface border border-border-subtle rounded-xl p-10 flex flex-col items-center justify-center text-center min-h-[240px]">
            <h3 className="text-2xl font-['Newsreader', Georgia, serif] text-text-primary tracking-tight font-medium">
               {username ? t('Nothing published yet.') : t('No posts yet.')}
            </h3>
            <p className="mt-2 text-[13px] text-text-secondary leading-relaxed max-w-sm">
                {username ? t('Your perspective starts here. Write your first post above and it will appear on your profile.') : t('Be the first to share something worth reading.')}
            </p>
        </div>
    )
  }
  return (
    <div>
        {posts.map((post) => (
            <PostCard
                key={post.id}
                post={post}
                variant="profile"
                isOwner={post.author.id === currentUserId}
                onClick={() => navigate(`/post/${post.id}`)}
                onCommentClick={() => navigate(`/post/${post.id}#comments`)}
                onDeleted={handleDeleted}
            />
        ))}
    </div>
  )
}
