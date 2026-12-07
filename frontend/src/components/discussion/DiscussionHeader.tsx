import SortMenu, { type CommentSort } from './SortMenu'

type DiscussionHeaderProps = {
    count: number
    sort: CommentSort
    onSortChange: (sort: CommentSort) => void
}

export default function DiscussionHeader({ count, sort, onSortChange }: DiscussionHeaderProps) {
    return (
        <div className="flex items-center justify-between gap-3 border-b border-[#2A2B35] pb-4 mb-6">
            <div className="flex items-center gap-2">
                <h3 className="font-[Newsreader, Georgia, serif] text-xl font-medium text-[#F4F4F7]">
                    Discussion
                </h3>
                <span className="inline-flex items-center rounded-full border border-[#3A3B46] bg-[#202534] px-2.5 py-0.5 text-[11px] font-medium text-[#9E9EA7]">
                    {count} comments
                </span>
            </div>
            <SortMenu value={sort} onChange={onSortChange} />
        </div>
    )
}