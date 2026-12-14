// REPLACES: frontend/src/pages/PostDetailPage.tsx
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import ArticleHeader from "../components/post/ArticleHeader";
import ArticleBody from "../components/post/ArticleBody";
import AuthorBlock from "../components/post/AuthorBlock";
import PostActions from "../components/post/PostActions";
import PostOwnerControls from "../components/post/PostOwnerControls";
import DiscussionSection from "../components/discussion/DiscussionSection";
import {
    buildTree,
    countComments,
    insertComment,
    removeComment,
    sortComments,
    updateComment,
} from "../components/discussion/discussionUtils";
import type { Author, CommentNode, CommentSort, FlatComment } from "../components/discussion/discussionUtils";
import { apiCommentToFlat, apiPostToPost, postApi } from "../api/postApi";
import { ApiError } from "../api/client";
import { useAuth } from "../api/api";
import { expertiseLabel } from "../api/functions";
import { useInterviewCooldown } from "../hooks/useInterviewCooldown";
import { getInitials } from "../utils/initials";
import type { Post } from "../types/posts";
import { useI18n } from "../i18n";
import NotFoundPage from "./NotFoundPage";

function flatToNode({ parent_id: _parentId, ...rest }: FlatComment): CommentNode {
    void _parentId;
    return { ...rest, replies: [] };
}

export default function PostDetailPage() {
    const { t } = useI18n();
    const { postId: paramPostId } = useParams<{ postId: string }>();
    const { hash } = useLocation();
    const navigate = useNavigate();
    const postId = paramPostId && !Number.isNaN(Number(paramPostId)) ? Number(paramPostId) : undefined;
    const authUser = useAuth();
    const { isFailed } = useInterviewCooldown();

    const [post, setPost] = useState<Post | null>(null);
    const [comments, setComments] = useState<CommentNode[]>([]);
    const [sort, setSort] = useState<CommentSort>("insightful");
    const [loading, setLoading] = useState(postId !== undefined);
    const [error, setError] = useState<string | null>(null);
    const [notFound, setNotFound] = useState(postId === undefined);

    const currentUser: Author | null = useMemo(
        () =>
            authUser
                ? {
                      id: authUser.id,
                      username: authUser.username,
                      initials: getInitials(authUser.username),
                      title: expertiseLabel(authUser.expertise) || undefined,
                      verified: Boolean(authUser.interview_passed),
                      avatarUrl: authUser.avatar_url,
                  }
                : null,
        [authUser],
    );

    const sortedComments = useMemo(() => sortComments(comments, sort), [comments, sort]);
    const totalCount = useMemo(() => countComments(comments), [comments]);

    useEffect(() => {
        if (postId === undefined || !Number.isSafeInteger(postId) || postId < 1 || postId > 2_147_483_647) {
            setNotFound(true);
            setError(null);
            setLoading(false);
            return;
        }
        let cancelled = false;
        setLoading(true);
        setNotFound(false);
        setError(null);

        Promise.all([postApi.get(postId), postApi.comments(postId)])
            .then(([apiPost, apiComments]) => {
                if (cancelled) return;
                setPost(apiPostToPost(apiPost));
                setComments(buildTree(apiComments.map(apiCommentToFlat)));
                setError(null);
                setNotFound(false);
            })
            .catch((err) => {
                if (cancelled) return;
                if (err instanceof ApiError && err.status === 404) {
                    setNotFound(true);
                    setError(null);
                } else {
                    setError(err instanceof Error ? err.message : t("Failed to load post"));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [postId]);

    useEffect(() => {
        if (loading || !post || hash !== "#comments") return;
        const el = document.getElementById("comments");
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        const textarea = el.querySelector("textarea");
        if (textarea instanceof HTMLTextAreaElement) {
            textarea.focus({ preventScroll: true });
        }
    }, [loading, post, hash]);

    // Each handler resolves only after local state reflects the server, and
    // re-throws on failure so the component can show its inline error / roll back.

    const handleCreate = async (content: string, parentId: number | null) => {
        if (!post) return;
        const created = await postApi.addComment(post.id, content, parentId ?? undefined);
        setComments((prev) => insertComment(prev, parentId, flatToNode(apiCommentToFlat(created))));
    };

    const handleLike = async (commentId: number) => {
        if (!post) return;
        const res = await postApi.toggleCommentLike(post.id, commentId);
        setComments((prev) =>
            updateComment(prev, commentId, (c) => ({ ...c, liked_by_me: res.liked, like_count: res.like_count })),
        );
    };

    const handleEdit = async (commentId: number, content: string) => {
        if (!post) return;
        const updated = await postApi.editComment(post.id, commentId, content);
        setComments((prev) =>
            updateComment(prev, commentId, (c) => ({
                ...c,
                content: updated.content,
                edited_at: updated.edited_at ?? new Date().toISOString(),
            })),
        );
    };

    const handleDelete = async (commentId: number) => {
        if (!post) return;
        await postApi.deleteComment(post.id, commentId);
        setComments((prev) => removeComment(prev, commentId));
    };

    if (loading) return <section className="w-full mx-auto max-w-3xl py-8"><p className="text-sm text-text-secondary">{t("Loading post...")}</p></section>;
    if (notFound) {
        return (
            <NotFoundPage
                title="Post not found"
                description="The post you are looking for does not exist or may have been deleted."
            />
        );
    }
    if (error) return <section className="w-full mx-auto max-w-3xl py-8"><p className="text-sm text-[#EF4444]">{error}</p></section>;
    if (!post) {
        return (
            <NotFoundPage
                title="Post not found"
                description="The post you are looking for does not exist or may have been deleted."
            />
        );
    }

    const isOwner = authUser?.id === post.author.id;

    return (
        <section className="w-full mx-auto max-w-3xl space-y-12 py-8">
            <div>
                <div className="flex items-center justify-between gap-4">
                    <ArticleHeader topic={post.topic} createdAtLabel={post.createdAtLabel} readMinutes={post.readMinutes} />
                    {isOwner && (
                        <PostOwnerControls
                            postId={post.id}
                            size="md"
                            onDeleted={() => navigate("/feed", { replace: true })}
                        />
                    )}
                </div>
                <h1 className="my-4 font-['Newsreader',Georgia,serif] text-3xl sm:text-4xl font-normal leading-tight tracking-tight text-text-primary">
                    {post.title}
                </h1>
                <ArticleBody body={post.body} />
                <AuthorBlock
                    authorId={post.author.id}
                    avatarInitials={post.author.initials}
                    name={post.author.name}
                    role={post.author.role}
                    verified={post.author.verified}
                    key={post.author.id}
                    authorUsername={post.author.name}
                />
                <div className="mt-6">
                    <PostActions postId={post.id} likes={post.likes} initialLiked={post.likedByMe} comments={totalCount} />
                </div>
            </div>
            <DiscussionSection
                comments={sortedComments}
                totalCount={totalCount}
                currentUser={currentUser}
                postAuthorId={post.author.id}
                readOnly={isFailed}
                sort={sort}
                onSortChange={setSort}
                onCreate={handleCreate}
                onLike={handleLike}
                onEdit={handleEdit}
                onDelete={handleDelete}
            />
        </section>
    );
}