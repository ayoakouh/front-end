type ProgressBarProps = {
    value: number
}

export default function ProgressBar({ value }: ProgressBarProps) {
    const percent = Math.min(100, Math.max(0, Math.round(value * 100)))

    return (
        <div
            className="w-full h-1 bg-[#1A1B22] rounded-full overflow-hidden"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            >
            <div
                className="h-full bg-[#6C63FF] rounded-full transition-all duration-300"
                style={{ width: `${percent}%`}}
            />
        </div>
    )
}