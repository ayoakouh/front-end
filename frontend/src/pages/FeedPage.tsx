import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PostCard from "../components/post/PostCard";
import Avatar from "../components/Avatar";
import { apiPostToPost, postApi } from "../api/postApi";
import { useAuth } from "../api/api";
import { useInterviewCooldown } from "../hooks/useInterviewCooldown";
import { useI18n } from "../i18n";
import type { Post } from "../types/posts";

export default function FeedPage() {
    const navigate = useNavigate();
    const user = useAuth();
    const { isFailed } = useInterviewCooldown();
    const { t } = useI18n();
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        postApi
            .feed()
            .then((data) => {
                if (!cancelled) setPosts(data.map(apiPostToPost));
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(err instanceof Error ? err.message : "Failed to load posts");
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const handleWriteClick = () => {
        if (isFailed) return;
        navigate("/create");
    };

    return (
        <section className="mx-auto w-full max-w-4xl py-6">
            {/* Composer bar */}
            <div className="flex items-center justify-between gap-4 border-b border-[#2A2B35] pb-5">
                <button
                    type="button"
                    disabled={isFailed}
                    onClick={handleWriteClick}
                    className={`flex flex-1 min-w-0 items-center gap-3.5 text-start group ${
                        isFailed ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                    }`}
                >
                    <Avatar
                        name={user?.username ?? "Guest"}
                        src={user?.avatar_url}
                        size="w-9 h-9"
                    />
                    <span className="text-sm text-[#9E9EA7] group-hover:text-[#F4F4F7] transition-colors truncate">
                        {t("Share an insight, question, or reflection...")}
                    </span>
                </button>

                <button
                    type="button"
                    disabled={isFailed}
                    title={isFailed ? t("Read-only mode: pass the verification interview to publish posts, comment, or message.") : undefined}
                    onClick={handleWriteClick}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#6C63FF] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#7F77FF] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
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

            {loading && <p className="py-8 text-sm text-[#9E9EA7]">{t("Loading posts...")}</p>}
            {error && <p className="py-8 text-sm text-[#EF4444]">{error}</p>}

            {!loading && !error && posts.length === 0 && (
                <p className="py-8 text-sm text-[#9E9EA7]">
                    {t("No posts yet. Create the first one!")}
                </p>
            )}

            <div>
                {posts.map((post) => (
                    <PostCard
                        key={post.id}
                        post={post}
                        variant="feed"
                        onClick={() => navigate(`/post/${post.id}`)}
                        onCommentClick={() => navigate(`/post/${post.id}#comments`)}
                    />
                ))}
            </div>
        </section>
    );
}