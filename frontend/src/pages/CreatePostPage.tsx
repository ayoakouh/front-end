import { Navigate, useNavigate } from "react-router-dom";
import { expertiseToTopic, postApi } from "../api/postApi";
import { useAuth, useAuthReady } from "../api/api";
import { useInterviewCooldown } from "../hooks/useInterviewCooldown";
import PostComposer from "../components/post/PostComposer";

export default function CreatePostPage() {
  const navigate = useNavigate();
  const ready = useAuthReady();
  const user = useAuth();
  const { isFailed } = useInterviewCooldown();
  const topic = expertiseToTopic(user?.expertise);

  if (ready && isFailed) {
    return <Navigate to="/interview/failed" replace />;
  }

  return (
    <PostComposer
      user={user}
      topic={topic}
      backLabel="Back to feed"
      onBack={() => navigate("/feed")}
      submitLabel="Publish"
      submittingLabel="Publishing..."
      onSubmit={async (content) => {
        const created = await postApi.create(content);
        navigate(`/post/${created.id}`);
      }}
    />
  );
}
