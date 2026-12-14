type MetaRowProps = {
    items : (string | null)[]
}


export default function MetaRow({ items }: MetaRowProps) {
    const visibleItems = items.filter((item): item is string => Boolean(item))

    return (
        <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
            {visibleItems.map((item, index) => (
                <span key={`${item}-${index}`} className="flex items-center gap-2">
                    {index > 0 && (
                        <span aria-hidden="true" className="text-text-muted">
                            .
                        </span>
                    )}
                    <span>{item}</span>
                </span>
            ))}
        </div>
    )
}