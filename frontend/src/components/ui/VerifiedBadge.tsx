import { useI18n } from '../../i18n'

type VerifiedBadgeProps = {
    variant?: 'expert' | 'author'
    size?: string
}



export default function VerifiedBadge({
    variant = 'expert',
    size = 'w-3.5 h-3.5',
}: VerifiedBadgeProps) {
    const { t } = useI18n()
    const color = 'text-[#EAB308]'
    const label = variant === 'expert' ? t('Verified Expert') : t('Verified author')


    return (
        <svg 
            className={`${size} ${color} shrink-0`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            role="img"
            aria-label={label}
        >
            <path 
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
        </svg>
    )
}