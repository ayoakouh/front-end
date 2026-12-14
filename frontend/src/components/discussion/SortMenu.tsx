import { useI18n } from '../../i18n'

export type CommentSort = 'newest' | 'oldest' | 'author'

type SortMenuProps = {
    value: CommentSort
    onChange: (value: CommentSort) => void
}

export default function SortMenu({ value, onChange }: SortMenuProps) {
    const { t } = useI18n()
    return (
        <div className="flex items-center gap-2">
            <label htmlFor="comment-sort" className="text-xs text-text-muted">
                {t('Sort by:')}
            </label>
            <select
                id="comment-sort"
                value={value}
                onChange={(e) => onChange(e.target.value as CommentSort)}
                className="rounded border border-border-subtle bg-bg-elevated px-2 py-1 text-xs text-text-primary hover:border-brand focus:outline-none transition-colors cursor-pointer"
            >
                <option value="newest">{t('Newest')}</option>
                <option value="oldest">{t('Oldest')}</option>
                <option value="author">{t('Author first')}</option>
            </select>
        </div>
    )
}