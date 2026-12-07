import type { ReactNode} from 'react'

type IconButtonProps = {
    label: string
    onClick?: () => void
    children: ReactNode
    className?: string
}


export default function IconButton({
    label,
    onClick,
    children,
    className = ''
}: IconButtonProps) {
    return (
        <button
            type="button"
            aria-label={label}
            onClick={onClick}
            className={`inline-flex items-center justify-center w-9 h-9 shrink-0 rounded-lg text-[#9E9EA7] hover:text-[#F4F4F7] hover:bg-[#1A1B22] transition-colors
                cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C63FF] ${className}`}>
                    {children}
                </button>
    )
}