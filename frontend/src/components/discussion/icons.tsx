// Inline SVG icons copied from the code.html design reference.
// NEW FILE: frontend/src/components/discussion/icons.tsx

type IconProps = { className?: string }

const SHIELD_PATH =
    'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z'

const HEART_PATH =
    'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z'

export function ShieldCheckIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
    return (
        <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <path d={SHIELD_PATH} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

export function HeartIcon({ className = 'h-4 w-4', filled = false }: IconProps & { filled?: boolean }) {
    return (
        <svg
            className={className}
            fill={filled ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={1.8}
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <path d={HEART_PATH} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

export function ChevronDownIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
    return (
        <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

export function ChevronUpIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
    return (
        <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 15l7-7 7 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

export function DotsIcon({ className = 'h-4 w-4' }: IconProps) {
    return (
        <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="1" />
            <circle cx="19" cy="12" r="1" />
            <circle cx="5" cy="12" r="1" />
        </svg>
    )
}
