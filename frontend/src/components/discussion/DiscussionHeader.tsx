import SortMenu, { type CommentSort } from './SortMenu'
import { useI18n } from '../../i18n'

type DiscussionHeaderProps = {
    count: number
    sort: CommentSort
    onSortChange: (sort: CommentSort) => void
}

export default function DiscussionHeader({ count, sort, onSortChange }: DiscussionHeaderProps) {
    const { t } = useI18n()
    return (
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle pb-4 mb-6">
            <div className="flex items-center gap-2">
                <h3 className="font-[Newsreader, Georgia, serif] text-xl font-medium text-text-primary">
                    {t('Discussion')}
                </h3>
                <span className="inline-flex items-center rounded-full border border-border-subtle bg-bg-elevated px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
                    {t('{n} comments', { n: count })}
                </span>
            </div>
            <SortMenu value={sort} onChange={onSortChange} />
        </div>
    )
}