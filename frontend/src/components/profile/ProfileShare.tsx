import { useState } from 'react'
import { useI18n } from '../../i18n'

type Props = { userId: number }

export default function ProfileShare({ userId }: Props) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const shareUrl = `${window.location.origin}/profile/${userId}`

  async function share() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard needs https/localhost; the input below stays selectable.
    }
  }

  return (
    <div className="flex items-center gap-3">
      {/* <input
        readOnly
        aria-label={t('Share profile link')}
        value={shareUrl}
        onFocus={(e) => e.currentTarget.select()}
        className="w-[260px] rounded-md border border-[#2A2B35] bg-[#14151C] px-3 py-1.5 text-[13px] text-[#C4C9D5]"
      /> */}
      <button
        type="button"
        onClick={share}
        className="px-3.5 py-1.5 text-[13px] font-medium text-[#C4C9D5] bg-[#1A1B22] hover:bg-[#1E212E] border border-[#2A2B35] rounded-md"
      >
        {copied ? t('Link copied') : t('Share profile')}
      </button>
    </div>
  )
}