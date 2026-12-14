import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PostCard from "../components/post/PostCard";
import { apiPostToPost, postApi } from "../api/postApi";
import { useI18n } from "../i18n";
import { useAuth } from "../api/api";
import type { Post } from "../types/posts";

const ALL_TOPICS = "All Topics";

export default function ExplorePage() {
    const navigate = useNavigate();
    const { t } = useI18n();
    const user = useAuth();
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedTopic, setSelectedTopic] = useState<string>(ALL_TOPICS);

    useEffect(() => {
        let cancelled = false;

        postApi
            .feed(50, 0)
            .then((data) => {
                if (!cancelled) setPosts(data.map(apiPostToPost));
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

    const topicTabs = useMemo(() => {
        const counts = new Map<string, number>();
        for (const post of posts) {
            counts.set(post.topic, (counts.get(post.topic) ?? 0) + 1);
        }
        return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
    }, [posts]);

    const filteredPosts = useMemo(() => {
        if (selectedTopic === ALL_TOPICS) return posts;
        return posts.filter((post) => post.topic === selectedTopic);
    }, [posts, selectedTopic]);

    return (
        <section className="mx-auto w-full max-w-4xl py-8">
            <h1 className="mb-6 font-[Newsreader,Georgia,serif] text-4xl sm:text-5xl font-normal tracking-tight text-text-primary">
                {t("Follow your curiosity.")}
            </h1>

            {/* Topic filter pills */}
            <div className="mb-10 flex items-center gap-2.5 overflow-x-auto pb-1">
                <button
                    type="button"
                    onClick={() => setSelectedTopic(ALL_TOPICS)}
                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer border ${
                        selectedTopic === ALL_TOPICS
                            ? "bg-bg-elevated text-text-primary border-border-strong"
                            : "bg-bg-surface text-text-secondary border-border-subtle hover:text-text-primary hover:border-border-strong"
                    }`}
                >
                    {t("All Topics")}
                </button>
                {topicTabs.map(({ name, count }) => {
                    const active = selectedTopic === name;
                    return (
                        <button
                            key={name}
                            type="button"
                            onClick={() => setSelectedTopic(name)}
                            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer border ${
                                active
                                    ? "bg-bg-elevated text-text-primary border-border-strong"
                                    : "bg-bg-surface text-text-secondary border-border-subtle hover:text-text-primary hover:border-border-strong"
                            }`}
                        >
                            <span>{t(name)}</span>
                            <span className="text-text-muted tabular-nums">{count}</span>
                        </button>
                    );
                })}
            </div>

            {/* Section subheader */}
            <div className="flex items-baseline justify-between gap-4 border-b border-border-subtle pb-4">
                <h2 className="font-[Newsreader,Georgia,serif] text-xl sm:text-2xl font-normal text-text-primary">
                    {t("Ideas worth your attention")}
                </h2>
                <span className="text-xs text-text-secondary shrink-0">
                    {t("Curated weekly")}
                </span>
            </div>

            {loading && <p className="py-8 text-sm text-text-secondary">{t("Loading posts...")}</p>}
            {error && <p className="py-8 text-sm text-[#EF4444]">{error}</p>}

            {!loading && !error && filteredPosts.length === 0 && (
                <p className="py-8 text-sm text-text-secondary">
                    {t("No posts yet.")}
                </p>
            )}

            <div>
                {filteredPosts.map((post) => (
                    <PostCard
                        key={post.id}
                        post={post}
                        variant="explore"
                        isOwner={user?.id === post.author.id}
                        onClick={() => navigate(`/post/${post.id}`)}
                        onDeleted={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
                    />
                ))}
            </div>
        </section>
    );
}