import type { PostBlock } from "../../types/posts";
import ArticleBlocks from './ArticleBlocks'

type ArticleBodyProps = {
    body: PostBlock[]
}



export default function ArticleBody({ body }: ArticleBodyProps) {
    if (!body.length) return null

    return (
        <div className="space-y-6 text-text-light text-[17px] leading-[1.8] font-normal">
            {body.map((block, index) => (
                <ArticleBlocks key={index} block={block} />
            ))}
        </div>
    )
}