import { useI18n } from '../../i18n'

function getPageNumbers(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, i) => i + 1)
    }

    const pages: (number | 'ellipsis')[] = [1]

    if (currentPage > 3) {
        pages.push('ellipsis')
    }

    const start = Math.max(2, currentPage - 1)
    const end = Math.min(totalPages - 1, currentPage + 1)

    for (let i = start; i <= end; i++) {
        pages.push(i)
    }

    if (currentPage < totalPages - 2) {
        pages.push('ellipsis')
    }

    pages.push(totalPages)
    return pages
}

type PaginationProps = {
    currentPage: number
    totalPages: number
    totalItems: number
    pageSize: number
    itemsOnPage: number
    onPageChange: (page: number) => void
    disabled?: boolean
    ariaLabel?: string
}

export default function Pagination({
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    itemsOnPage,
    onPageChange,
    disabled = false,
    ariaLabel = 'Pagination',
}: PaginationProps) {
    const { t } = useI18n()

    if (totalPages <= 1) return null

    const safePage = Math.max(1, Math.min(currentPage, totalPages))
    const startIndex = (safePage - 1) * pageSize
    const showingStart = totalItems === 0 ? 0 : startIndex + 1
    const showingEnd = Math.min(startIndex + itemsOnPage, totalItems)
    const pageNumbers = getPageNumbers(safePage, totalPages)

    return (
        <nav
            aria-label={t(ariaLabel)}
            className="pt-4 mt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3"
        >
            <span className="text-xs text-text-secondary">
                {t('Showing {start}-{end} of {total}', {
                    start: showingStart,
                    end: showingEnd,
                    total: totalItems,
                })}
            </span>

            <div className="flex flex-wrap items-center justify-center gap-1">
                <button
                    type="button"
                    onClick={() => onPageChange(safePage - 1)}
                    disabled={disabled || safePage <= 1}
                    className="px-2.5 py-1.5 rounded-md text-xs font-medium transition border border-border-subtle text-text-light hover:bg-bg-elevated hover:text-text-primary disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                >
                    {t('Previous')}
                </button>

                {pageNumbers.map((item, idx) =>
                    item === 'ellipsis' ? (
                        <span key={`ellipsis-${idx}`} className="px-2 text-xs text-text-muted select-none">
                            ...
                        </span>
                    ) : (
                        <button
                            key={item}
                            type="button"
                            disabled={disabled}
                            onClick={() => onPageChange(item)}
                            aria-current={item === safePage ? 'page' : undefined}
                            className={`min-w-[28px] px-2 py-1.5 rounded-md text-xs font-medium transition cursor-pointer disabled:pointer-events-none ${
                                item === safePage
                                    ? 'bg-bg-elevated text-text-primary border border-border-subtle/60'
                                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-elevated/50 border border-transparent'
                            }`}
                        >
                            {item}
                        </button>
                    )
                )}

                <button
                    type="button"
                    onClick={() => onPageChange(safePage + 1)}
                    disabled={disabled || safePage >= totalPages}
                    className="px-2.5 py-1.5 rounded-md text-xs font-medium transition border border-border-subtle text-text-light hover:bg-bg-elevated hover:text-text-primary disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                >
                    {t('Next')}
                </button>
            </div>
        </nav>
    )
}
