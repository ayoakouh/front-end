import type { ReactNode } from 'react'

type ButtonProps = {
    children: ReactNode
    variant?: 'primary' | 'ghost' | 'subtle'
    size?: 'sm' | 'md'
    type?: 'button' | 'submit'
    fullWidth?: boolean
    disabled?: boolean
    onClick?: () => void
}


export default function Button({
    children,
    variant = 'primary',
    size = 'md',
    type = 'button',
    fullWidth = false,
    disabled = false,
    onClick,
}: ButtonProps ) {
    return (
        <button
            type={type}
            disabled={disabled}
            onClick={onClick}
            className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors
            cursor-pointer focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed
            ${size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'}
            ${variant === 'primary' ? 'bg-[#6C63FF] text-white hover:bg-[#7F77FF] border border-transparent' 
            : variant === 'ghost' ? 'bg-transparent text-[#F4F4F7] border border-[#2A2B35] hover:bg-[#1A1B22] hover:border-[#3F404E]'
            : 'bg-[#1A1B22] text-[#F4F4F7] border border-[#2A2B35] hover:bg-[#2A2B35]'}
            ${fullWidth ? 'w-full' : ''}
            `}>
            {children}
            </button>
    )
}