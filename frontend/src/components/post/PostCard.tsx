import type { Post } from '../../types/posts'
import CategoryLabel from '../ui/CategoryLabel'
import PostActions from './PostActions'
import { useI18n } from '../../i18n'
import VerifiedBadge from '../ui/VerifiedBadge'

type PostCardProps = {
    post: Post
    variant: 'feed' | 'explore'
    onClick?: () => void
    onCommentClick?: () => void
}


export default function PostCard({ post, variant, onClick, onCommentClick }: PostCardProps) {
    const { t } = useI18n()

    if (variant === 'explore') {
        return (
            <article
                onClick={onClick}
                className={`group border-b border-[#2A2B35] py-8 transition-colors ${
                    onClick ? 'cursor-pointer' : ''}`}
            >
                <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
                    <CategoryLabel>{post.topic}</CategoryLabel>
                    <span aria-hidden="true" className="text-xs text-[#5D5E6B]">·</span>
                    <span className="text-xs font-medium text-[#9E9EA7]">{post.author.name}</span>
                    <span>{post.author.verified && (
                        <VerifiedBadge variant="author" size="w-3.5 h-3.5" />)}
                    </span>
                    <span aria-hidden="true" className="text-xs text-[#5D5E6B]">·</span>
                    <span className="text-xs text-[#9E9EA7]">{post.readMinutes} {t('min read')}</span>
                </div>
                <h3 dir="auto" className="mb-2.5 font-[Newsreader,Georgia,serif] text-2xl md:text-3xl font-normal leading-snug tracking-tight text-[#F4F4F7] transition-colors group-hover:text-[#9B8BFF]">
                    {post.title}
                </h3>
                <p dir="auto" className="max-w-2xl text-sm leading-relaxed text-[#9E9EA7]">{post.excerpt}</p>
            </article>
        )
    }

    return (
        <article
            onClick={onClick}
            className={`group border-b border-[#2A2B35] py-8 ${onClick ? 'cursor-pointer' : ''}`}
        >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-[#F4F4F7]">
                        {post.author.name}
                        {post.author.verified && (
                        <VerifiedBadge variant="author" size="w-3.5 h-3.5" />
                        )}
                    </span>
                    <span aria-hidden="true" className="text-[#5D5E6B]">·</span>
                    <span className="text-[#9E9EA7]">{post.topic}</span>
                    <span aria-hidden="true" className="text-[#5D5E6B]">·</span>
                    <span className="text-[#9E9EA7]">{post.readMinutes} {t('min read')}</span>
                </div>
                <span className="text-xs text-[#9E9EA7]">
                    {post.createdAtLabel}
                </span>
            </div>

            <h2 dir="auto" className="mb-2.5 font-[Newsreader,Georgia,serif] text-2xl sm:text-[26px] font-normal leading-snug tracking-tight text-[#F4F4F7] transition-colors group-hover:text-[#9B8BFF]">
                {post.title}
            </h2>
            <p dir="auto" className="mb-5 max-w-2xl text-sm leading-relaxed text-[#9E9EA7]">
                {post.excerpt}
            </p>
            <div onClick={(event) => event.stopPropagation()}>
                <PostActions postId={post.id} likes={post.likes} comments={post.comments} onCommentClick={onCommentClick} />
            </div>
        </article>
    )
}

