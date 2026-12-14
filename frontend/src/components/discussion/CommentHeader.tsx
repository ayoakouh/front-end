import Avatar from "../ui/Avatar";
import VerifiedBadge from "../ui/VerifiedBadge";
import { useI18n } from "../../i18n";

type CommentHeaderProps = {
    comment: any
    postAuthorId?: number
}


export default function CommentHeader({ comment, postAuthorId} : CommentHeaderProps) {
    const { t } = useI18n()
    return (
        <div className="flex items-center gap-2.5 mb-1">
            <Avatar name={comment.author.initials} size="w-6 h-6"/>
            <div className="flex items-center gap-1.5">
                <span className="text-sm font-medium text-text-primary">
                {comment.author.name}
                </span>
                {comment.author.verified && <VerifiedBadge size="xs" />}
                <span className="text-xs text-text-muted">.</span>
                <span className="text-xs text-text-muted">{comment.createdAtLabel}</span>
            </div>
            {comment.author.id === postAuthorId && (
                <span className="ml-auto text-[10px] font-medium text-brand">{t('Post author')}</span>
            )}
        </div>
    )
}