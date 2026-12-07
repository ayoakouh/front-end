import type { AuthUser } from "../../api/api";
import Avatar from "../ui/Avatar";
import VerifiedBadge from "../ui/VerifiedBadge";

interface CreatePostAuthorStripProps {
  user: AuthUser | null;
  topic: string;
}

export default function CreatePostAuthorStrip({ user, topic }: CreatePostAuthorStripProps) {
  const displayName = user?.username ?? "Anonymous";

  return (
    <div className="flex items-center gap-3 mb-8">
      <Avatar name={displayName} src={user?.avatar_url} size="w-8 h-8" />
      <div className="flex items-center gap-2 text-xs">
        <span className="font-medium text-white">{displayName}</span>
        <span className="text-[#63687b]">·</span>
        <span className="text-[#8c92a4]">{topic}</span>
        {user?.interview_passed && (
          <span className="ml-0.5" title="Verified Expert">
            <VerifiedBadge variant="expert" size="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    </div>
  );
}