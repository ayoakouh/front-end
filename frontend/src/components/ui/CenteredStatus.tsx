import type { ReactNode } from 'react'

type CenteredStatusProps = {
    icon?: ReactNode
    eyebrow?: ReactNode
    title: string
    description?: string
    children?: ReactNode
}


export default function CenteredStatus({
    icon,
    eyebrow,
    title,
    description,
    children,
}: CenteredStatusProps) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center w-full px-6 py-16 text-center text-text-primary">
            <div className="w-full max-w-md">
                {icon && (
                    <div className="mb-6 flex items-center justify-center">
                        {icon}
                    </div>
                )}

                {eyebrow && (
                    <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-text-muted">
                        {eyebrow}
                    </div>
                )}

                <h1 className="font-['Newsreader', Georgia, serif] text-[32px] sm:text-[40px] font-normal leading-[1.15] tracking-tight">
                    {title}
                </h1>

                {description && (
                    <p className="mt-4 text-base sm:text-lg leading-relaxed text-text-secondary">
                        {description}
                    </p>
                )}

                {children && (
                    <div className="mt-8 flex flex-col items-center gap-4">
                        {children}
                    </div>
                )}
            </div>
        </div>
    )
}
