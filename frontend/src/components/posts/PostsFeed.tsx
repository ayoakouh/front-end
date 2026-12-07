// ── NEW FILE: frontend/src/components/posts/PostsFeed.tsx
// ── CHANGED: ported from abrami's src/components/posts/PostsFeed.tsx.
//    Accent #6663FD -> our #6C63FF. Otherwise identical.
import { useEffect, useState } from "react";
import { listUserPosts, listPosts, type Post } from "../../api/posts";
import PostCard from "./PostCard";

type Props = { currentUserId: number; username?: string; refreshKey?: number; onCountChange?: (count: number) => void}

export default function PostsFeed({currentUserId, username, refreshKey  = 0, onCountChange}: Props){
    const [posts, setPosts] = useState<Post[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)

    const request = username ? listUserPosts(username) : listPosts()

    request
      .then((data) => {
        if (!alive)
            return
        setPosts(data)
        onCountChange?.(data.length)
      })
      .catch((err) => {
        if (alive)
          setError(err instanceof Error ? err.message : 'Could not load posts.')
      })
      .finally(() => {
        if (alive)
          setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [username, refreshKey, reloadKey, onCountChange])

  function handleChange(updated: Post)
  {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
  }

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
        <div className="bg-[#13141B] border border-[#202330] rounded-xl p-10 text-center text-[13px] text-gray-500">
            Loading posts
        </div>
    )
  }

  if (error)
  {
    return (
        <div className="bg-[#13141B] border border-[#202330] rounded-xl p-10 text-center space-y-3">
            <p className="text-[13px] text-[#ea5a65]">{error}</p>
            <button type="button" onClick={() => setReloadKey(k => k + 1)} className="px-4 py-2 rounded-md bg-[#6C63FF] hover:bg-[#5854f0] text-white text-[12.5px] font-medium transition-colors">
                Try again
            </button>
        </div>
    )
  }

  if (posts.length === 0)
  {
    return (
        <div className="bg-[#13141B] border border-[#202330] rounded-xl p-10 flex flex-col items-center justify-center text-center min-h-[240px]">
            <h3 className="text-2xl font-['Newsreader', Georgia, serif] text-white tracking-tight font-medium">
               {username ? 'Nothing published yet.' : 'No posts yet.'}
            </h3>
            <p className="mt-2 text-[13px] text-gray-400 leading-relaxed max-w-sm">
                {username ? 'Your perspective starts here. Write your first post above and it will appear on your profile.' : 'Be the first to share something worth reading.'}
            </p>
        </div>
    )
  }
  return (
    <div className="space-y-4">
        {posts.map((post) => (
            <PostCard key={post.id} post={post} currentUserId={currentUserId} onChanged={handleChange} onDeleted={handleDeleted} />
        ))}
    </div>
  )
}
