import type { PostBlock } from '../../types/posts'
import { renderInlineMarkdown } from './renderInlineMarkdown'

type ArticlBlocksProps = {
    block: PostBlock
}

export default function ArticlBlocks({ block }: ArticlBlocksProps) {
    if (block.type === 'paragraph') {
        return (
            <p className="whitespace-pre-line text-[18px] text-[#e1e4ea] leading-relaxed font-normal">
                {renderInlineMarkdown(block.text)}
            </p>
        )
    }

    if (block.type === 'heading') {
        return (
            <h2 className="font-[Newsreader, Georgia, serif] pt-4 text-[26px] font-normal tracking-tight text-white">
                {renderInlineMarkdown(block.text)}
            </h2>
        )
    }

    if (block.type === 'quote') {
        return (
            <blockquote className="mt-4 border-s-2 border-[#2A2B35] ps-6 italic font-normal text-[#9E9EA7] leading-relaxed whitespace-pre-line">
                {renderInlineMarkdown(block.text)}
            </blockquote>
        )
    }

    return null
}