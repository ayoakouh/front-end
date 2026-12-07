import Avatar from "../ui/Avatar";
import VerifiedBadge from "../ui/VerifiedBadge";

type CommentHeaderProps = {
    comment: any
    postAuthorId?: number
}


export default function CommentHeader({ comment, postAuthorId} : CommentHeaderProps) {
    return (
        <div className="flex items-center gap-2.5 mb-1">
            <Avatar name={comment.author.initials} size="w-6 h-6"/>
            <div className="flex items-center gap-1.5">
                <span className="text-sm font-medium text-[#F4F4F7]">
                {comment.author.name}
                </span>
                {comment.author.verified && <VerifiedBadge size="xs" />}
                <span className="text-xs text-[#6D7689]">.</span>
                <span className="text-xs text-[#6D7689]">{comment.createdAtLabel}</span>
            </div>
            {comment.author.id === postAuthorId && (
                <span className="ml-auto text-[10px] font-medium text-[#818CF8]">Post author</span>
            )}
        </div>
    )
}