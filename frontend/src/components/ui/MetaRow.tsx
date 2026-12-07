type MetaRowProps = {
    items : (string | null)[]
}


export default function MetaRow({ items }: MetaRowProps) {
    const visibleItems = items.filter((item): item is string => Boolean(item))

    return (
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#9E9EA7]">
            {visibleItems.map((item, index) => (
                <span key={`${item}-${index}`} className="flex items-center gap-2">
                    {index > 0 && (
                        <span aria-hidden="true" className="text-[#5D5E6B]">
                            .
                        </span>
                    )}
                    <span>{item}</span>
                </span>
            ))}
        </div>
    )
}