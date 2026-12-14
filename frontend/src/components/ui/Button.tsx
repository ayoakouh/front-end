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
            ${variant === 'primary' ? 'bg-brand text-white hover:bg-brand-hover active:bg-brand-active border border-transparent' 
            : variant === 'ghost' ? 'bg-transparent text-text-primary border border-border-subtle hover:bg-bg-elevated hover:border-border-strong'
            : 'bg-bg-elevated text-text-primary border border-border-subtle hover:bg-border-subtle'}
            ${fullWidth ? 'w-full' : ''}
            `}>
            {children}
            </button>
    )
}