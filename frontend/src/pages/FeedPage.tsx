import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PostCard from "../components/post/PostCard";
import Avatar from "../components/Avatar";
import { apiPostToPost, postApi } from "../api/postApi";
import { useAuth } from "../api/api";
import { useInterviewCooldown } from "../hooks/useInterviewCooldown";
import { useI18n } from "../i18n";
import type { Post } from "../types/posts";

// Backend: GET /posts?limit=&offset= (limit max 100), newest first.
const PAGE_SIZE = 20;

// Append a page, skipping ids we already show (a post published between two
// page loads shifts the offsets by one; this keeps the list duplicate-free).
function appendUnique(prev: Post[], next: Post[]): Post[] {
    const seen = new Set(prev.map((p) => p.id));
    return [...prev, ...next.filter((p) => !seen.has(p.id))];
}

export default function FeedPage() {
    const navigate = useNavigate();
    const user = useAuth();
    const { isFailed } = useInterviewCooldown();
    const { t } = useI18n();
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [offset, setOffset] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        postApi
            .feed(PAGE_SIZE, 0)
            .then((data) => {
                if (cancelled) return;
                setPosts(data.map(apiPostToPost));
                setOffset(data.length);
                setHasMore(data.length === PAGE_SIZE);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(err instanceof Error ? err.message : t("Failed to load posts"));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const loadMore = useCallback(() => {
        if (loadingMore || !hasMore) return;
        setLoadingMore(true);
        setLoadMoreError(null);
        postApi
            .feed(PAGE_SIZE, offset)
            .then((data) => {
                setPosts((prev) => appendUnique(prev, data.map(apiPostToPost)));
                setOffset((o) => o + data.length);
                setHasMore(data.length === PAGE_SIZE);
            })
            .catch((err) => {
                setLoadMoreError(err instanceof Error ? err.message : t("Failed to load posts"));
            })
            .finally(() => setLoadingMore(false));
    }, [loadingMore, hasMore, offset]);

    const handleDeleted = (postId: number) => {
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        // One row fewer on the server: keep the next page from skipping a post.
        setOffset((o) => Math.max(0, o - 1));
    };

    const handleWriteClick = () => {
        if (isFailed) return;
        navigate("/create");
    };

    return (
        <section className="mx-auto w-full max-w-4xl py-6">
            {/* Composer bar */}
            <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-5">
                <button
                    type="button"
                    disabled={isFailed}
                    onClick={handleWriteClick}
                    className={`flex flex-1 min-w-0 items-center gap-3.5 text-start group ${
                        isFailed ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                    }`}
                >
                    <Avatar
                        name={user?.username ?? t("Guest")}
                        src={user?.avatar_url}
                        size="w-9 h-9"
                    />
                    <span className="text-sm text-text-secondary group-hover:text-text-primary transition-colors truncate">
                        {t("Share an insight, question, or reflection...")}
                    </span>
                </button>

                <button
                    type="button"
                    disabled={isFailed}
                    title={isFailed ? t("Read-only mode: pass the verification interview to publish posts, comment, or message.") : undefined}
                    onClick={handleWriteClick}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                    <svg
                        className="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125"
                        />
                    </svg>
                    <span>{t("Write")}</span>
                </button>
            </div>

            {loading && <p className="py-8 text-sm text-text-secondary">{t("Loading posts...")}</p>}
            {error && <p className="py-8 text-sm text-[#EF4444]">{error}</p>}

            {!loading && !error && posts.length === 0 && (
                <p className="py-8 text-sm text-text-secondary">
                    {t("No posts yet. Create the first one!")}
                </p>
            )}

            <div>
                {posts.map((post) => (
                    <PostCard
                        key={post.id}
                        post={post}
                        variant="feed"
                        isOwner={user?.id === post.author.id}
                        onClick={() => navigate(`/post/${post.id}`)}
                        onCommentClick={() => navigate(`/post/${post.id}#comments`)}
                        onDeleted={handleDeleted}
                    />
                ))}
            </div>

            {!loading && !error && posts.length > 0 && (
                <div className="flex flex-col items-center gap-2 py-8">
                    {loadMoreError && <p className="text-sm text-[#EF4444]">{loadMoreError}</p>}
                    {hasMore ? (
                        <button
                            type="button"
                            onClick={loadMore}
                            disabled={loadingMore}
                            className="rounded-lg border border-border-subtle bg-bg-surface px-5 py-2 text-sm font-medium text-text-primary transition-colors hover:border-border-strong hover:bg-bg-elevated cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loadingMore ? t("Loading posts...") : loadMoreError ? t("Retry") : t("Load more")}
                        </button>
                    ) : (
                        <p className="text-xs text-text-muted">{t("You're all caught up.")}</p>
                    )}
                </div>
            )}
        </section>
    );
}