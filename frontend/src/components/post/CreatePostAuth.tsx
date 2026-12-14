import type { AuthUser } from "../../api/api";
import { useI18n } from "../../i18n";
import Avatar from "../Avatar";
import VerifiedBadge from "../ui/VerifiedBadge";
interface CreatePostAuthorStripProps {
  user: AuthUser | null;
  topic: string;
}

export default function CreatePostAuthorStrip({ user, topic }: CreatePostAuthorStripProps) {
  const { t } = useI18n();
  const displayName = user?.username ?? t("Anonymous");

  return (
    <div className="flex items-center gap-3 mb-6">
      <Avatar name={displayName} src={user?.avatar_url} size="w-8 h-8" />
      <div className="flex items-center gap-1.5 text-xs">
        <span className="font-medium text-text-primary">{displayName}</span>
        {user?.interview_passed && (
          <span className="inline-flex items-center" title={t("Verified Expert")}>
            <VerifiedBadge variant="expert" size="w-3.5 h-3.5" />
          </span>
        )}
        <span className="text-text-muted">·</span>
        <span className="text-text-secondary">{t(topic)}</span>
      </div>
    </div>
  );
}