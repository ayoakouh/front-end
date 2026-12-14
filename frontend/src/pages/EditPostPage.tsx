import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { expertiseToTopic, postApi, type ApiPost } from "../api/postApi";
import { ApiError } from "../api/client";
import { useAuth, useAuthReady } from "../api/api";
import { useInterviewCooldown } from "../hooks/useInterviewCooldown";
import PostComposer from "../components/post/PostComposer";
import { parsePostContentForEdit } from "../utils/postContent";
import { useI18n } from "../i18n";
import NotFoundPage from "./NotFoundPage";

export default function EditPostPage() {
  const { t } = useI18n();
  const { postId: paramPostId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const ready = useAuthReady();
  const user = useAuth();
  const { isFailed } = useInterviewCooldown();

  const postId =
    paramPostId && !Number.isNaN(Number(paramPostId)) ? Number(paramPostId) : undefined;
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [apiPost, setApiPost] = useState<ApiPost | null>(null);
  const [loading, setLoading] = useState(postId !== undefined);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(postId === undefined);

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

    postApi
      .get(postId)
      .then((data) => {
        if (!cancelled) {
          setApiPost(data);
          setError(null);
          setNotFound(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 404) {
            setNotFound(true);
            setError(null);
          } else {
            setError(err instanceof Error ? err.message : t("Failed to load post"));
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [postId]);

  const parsed = useMemo(
    () => (apiPost ? parsePostContentForEdit(apiPost.content) : null),
    [apiPost],
  );

  if (ready && isFailed) {
    return <Navigate to="/interview/failed" replace />;
  }

  if (loading) {
    return (
      <section className="w-full mx-auto max-w-3xl py-8 px-2 sm:px-4">
        <p className="text-sm text-text-secondary">{t("Loading post...")}</p>
      </section>
    );
  }

  if (notFound) {
    return (
      <NotFoundPage
        title="Post not found"
        description="The post you are looking for does not exist or may have been deleted."
      />
    );
  }

  if (error) {
    return (
      <section className="w-full mx-auto max-w-3xl py-8 px-2 sm:px-4 space-y-4">
        <p className="text-sm text-[#EF4444]">{error}</p>
        <Link
          to="/feed"
          className="inline-block px-3.5 py-1.5 text-xs font-medium text-text-primary bg-bg-surface hover:bg-bg-elevated border border-border-subtle rounded-md transition-colors"
        >
          {t("Back to feed")}
        </Link>
      </section>
    );
  }

  if (!apiPost || !parsed) {
    return (
      <NotFoundPage
        title="Post not found"
        description="The post you are looking for does not exist or may have been deleted."
      />
    );
  }

  if (user && apiPost.author.id !== user.id) {
    return (
      <section className="w-full mx-auto max-w-3xl py-8 px-2 sm:px-4 space-y-4">
        <p className="text-sm text-[#EF4444]">
          {t("You don't have permission to edit this post.")}
        </p>
        <Link
          to={`/post/${apiPost.id}`}
          className="inline-block px-3.5 py-1.5 text-xs font-medium text-text-primary bg-bg-surface hover:bg-bg-elevated border border-border-subtle rounded-md transition-colors"
        >
          {t("View post")}
        </Link>
      </section>
    );
  }

  const topic = expertiseToTopic(apiPost.author.expertise ?? user?.expertise);
  const cancelTarget = fromPath || `/post/${apiPost.id}`;

  return (
    <PostComposer
      key={apiPost.id}
      user={user}
      topic={topic}
      initialTitle={parsed.title}
      initialBlocks={parsed.blocks}
      backLabel="Cancel"
      onBack={() => navigate(cancelTarget)}
      submitLabel="Save changes"
      submittingLabel="Saving..."
      requireChange
      onSubmit={async (content) => {
        const updated = await postApi.update(apiPost.id, content);
        navigate(`/post/${updated.id}`, { replace: true });
      }}
    />
  );
}
