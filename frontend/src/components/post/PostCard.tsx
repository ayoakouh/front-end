import type { Post } from '../../types/posts'
import CategoryLabel from '../ui/CategoryLabel'
import PostActions from './PostActions'
import PostOwnerControls from './PostOwnerControls'
import { renderInlineMarkdown } from './renderInlineMarkdown'
import { useI18n } from '../../i18n'
import VerifiedBadge from '../ui/VerifiedBadge'

// The ONE post card. Used by the feed, explore, search and profile pages.
// (components/posts/PostCard.tsx is gone.)
//
//  - variant 'feed'    : header + title + excerpt + like/comment bar
//  - variant 'explore' : compact editorial row
//  - variant 'profile' : like 'feed' but shows the full body instead of the excerpt
//
// Pass isOwner when the signed-in user wrote the post: Edit / Delete then show
// on every variant. onDeleted lets the page drop the card from its list.
type PostCardProps = {
    post: Post
    variant: 'feed' | 'explore' | 'profile'
    isOwner?: boolean
    onClick?: () => void
    onCommentClick?: () => void
    onDeleted?: (postId: number) => void
}


function PostBody({ post }: { post: Post }) {
    const blocks = post.body.filter((block) => block.text.trim().length > 0)
    return (
        <div className="mb-5 max-w-2xl space-y-2.5 text-sm leading-relaxed text-text-secondary break-words">
            {blocks.map((block, index) => {
                if (block.type === 'heading') {
                    return (
                        <h4 key={index} dir="auto" className="font-[Newsreader,Georgia,serif] pt-1 text-[17px] font-normal text-text-primary">
                            {renderInlineMarkdown(block.text)}
                        </h4>
                    )
                }
                if (block.type === 'quote') {
                    return (
                        <blockquote key={index} dir="auto" className="border-s-2 border-border-subtle ps-4 italic whitespace-pre-line">
                            {renderInlineMarkdown(block.text)}
                        </blockquote>
                    )
                }
                return (
                    <p key={index} dir="auto" className="whitespace-pre-line">
                        {renderInlineMarkdown(block.text)}
                    </p>
                )
            })}
        </div>
    )
}


export default function PostCard({ post, variant, isOwner = false, onClick, onCommentClick, onDeleted }: PostCardProps) {
    const { t } = useI18n()

    if (variant === 'explore') {
        return (
            <article
                onClick={onClick}
                className={`group border-b border-border-subtle py-8 transition-colors ${
                    onClick ? 'cursor-pointer' : ''}`}
            >
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <CategoryLabel>{t(post.topic)}</CategoryLabel>
                        <span aria-hidden="true" className="text-xs text-text-muted">·</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-bg-elevated text-[10px] font-semibold tracking-wider text-text-primary">
                                {post.author.initials}
                            </span>
                            
                            {post.author.verified && (
                                <VerifiedBadge variant="author" size="w-3.5 h-3.5" />
                            )}
                        </span>
                        <span aria-hidden="true" className="text-xs text-text-muted">·</span>
                        <span className="text-xs text-text-secondary">{post.readMinutes} {t('min read')}</span>
                    </div>
                    {isOwner && <PostOwnerControls postId={post.id} onDeleted={onDeleted} />}
                </div>
                <h3 dir="auto" className="mb-2.5 font-[Newsreader,Georgia,serif] text-2xl md:text-3xl font-normal leading-snug tracking-tight text-text-primary transition-colors group-hover:text-brand">
                    {post.title}
                </h3>
                <p dir="auto" className="max-w-2xl text-sm leading-relaxed text-text-secondary">{post.excerpt}</p>
            </article>
        )
    }

    return (
        <article
            onClick={onClick}
            className={`group border-b border-border-subtle py-8 ${onClick ? 'cursor-pointer' : ''}`}
        >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-bg-elevated text-[10.5px] font-semibold tracking-wider text-text-primary">
                            {post.author.initials}
                        </span>
                        {post.author.name}
                        {post.author.verified && (
                            <VerifiedBadge variant="author" size="w-3.5 h-3.5" />
                        )}
                    </span>
                    <span aria-hidden="true" className="text-text-muted">·</span>
                    <span className="text-text-secondary">{t(post.topic)}</span>
                    <span aria-hidden="true" className="text-text-muted">·</span>
                    <span className="text-text-secondary">{post.readMinutes} {t('min read')}</span>
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-xs text-text-secondary">
                        {post.createdAtLabel}
                        {post.edited && <span className="ms-1.5 italic">· {t('edited')}</span>}
                    </span>
                    {isOwner && <PostOwnerControls postId={post.id} onDeleted={onDeleted} />}
                </div>
            </div>

            <h2 dir="auto" className="mb-2.5 font-[Newsreader,Georgia,serif] text-2xl sm:text-[26px] font-normal leading-snug tracking-tight text-text-primary transition-colors group-hover:text-brand">
                {post.title}
            </h2>
            {variant === 'profile' ? (
                <PostBody post={post} />
            ) : (
                <p dir="auto" className="mb-5 max-w-2xl text-sm leading-relaxed text-text-secondary">
                    {post.excerpt}
                </p>
            )}
            <div onClick={(event) => event.stopPropagation()}>
                <PostActions postId={post.id} likes={post.likes} initialLiked={post.likedByMe} comments={post.comments} onCommentClick={onCommentClick} />
            </div>
        </article>
    )
}