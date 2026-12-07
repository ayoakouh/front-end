import type { ReactNode } from 'react'

type CategoryLabelProps = {
    children: ReactNode
    tone?: 'primary' | 'muted'
}

export default function CategoryLabel({
    children,
    tone = 'primary',
}: CategoryLabelProps) {
    return (
        <span
            className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${tone === 'primary' ? 'text-[#6C63FF]' : 'text-[#5D5E6B]'}`}>
            {children}
        </span>
    )
}