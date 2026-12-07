import type { ReactNode } from 'react'

type SectionHeaderProps = {
    title: string
    meta?: string
    children?: ReactNode
}


export default function SectionHeader({
    title,
    meta,
    children,
}: SectionHeaderProps) {
    return (
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#2A2B35]">
            <h2 className="font-['Newsreader', Georgia, serif] text-xl sm:text-2xl font-normal tracking-tight text-[#F4F4F7]">
                {title}
            </h2>
            {(meta || children) && (
                <div className="flex items-center gap-3 shrink-0">
                    {meta && (
                        <span className="text-xs text-[#5D5E6B]">{meta}</span>
                    )}
                    {children}
                </div>
            )}
        </div>
    )
}