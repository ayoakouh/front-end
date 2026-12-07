export type CommentSort = 'newest' | 'oldest' | 'author'

type SortMenuProps = {
    value: CommentSort
    onChange: (value: CommentSort) => void
}

export default function SortMenu({ value, onChange }: SortMenuProps) {
    return (
        <div className="flex items-center gap-2">
            <label htmlFor="comment-sort" className="text-xs text-[#6D7689]">
                Sort by:
            </label>
            <select
                id="comment-sort"
                value={value}
                onChange={(e) => onChange(e.target.value as CommentSort)}
                className="rounded border border-[#3A3B46] bg-[#202534] px-2 py-1 text-xs text-[#F4F4F7] hover:border-[#6C63FF] focus:outline-none transition-colors cursor-pointer"
            >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="author">Author first</option>
            </select>
        </div>
    )
}