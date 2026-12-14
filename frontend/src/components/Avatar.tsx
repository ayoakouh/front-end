import { useState } from 'react'
import { getInitials } from '../utils/initials'
import { useI18n } from '../i18n'

type AvatarProps = {
  name: string
  src?: string | null
  size?: string
  online?: boolean
}

export default function Avatar({ name, src, size = "w-10 h-10", online }: AvatarProps) {
  const { t } = useI18n()
  const [imgError, setImgError] = useState(false)
  const initials = getInitials(name)
  const baseClasses = `${size} rounded-full flex items-center justify-center font-medium text-xs shrink-0 overflow-hidden`

  const avatarEl = src && !imgError ? (
    <img
      src={src}
      alt={name}
      onError={() => setImgError(true)}
      className={`${baseClasses} object-cover border border-border-subtle`}
    />
  ) : (
    <div
      className={`${baseClasses} bg-bg-elevated border border-border-subtle text-text-primary`}
      aria-label={t('Avatar for {name}', { name })}
    >
      {initials}
    </div>
  )

  if (online === undefined) {
    return avatarEl
  }

  return (
    <span className="relative inline-flex shrink-0">
      {avatarEl}
      <span
        title={online ? t('Online') : t('Offline')}
        aria-label={online ? t('Online') : t('Offline')}
        className={`absolute bottom-0 end-0 w-2.5 h-2.5 rounded-full ring-2 ring-bg-surface ${
          online ? 'bg-emerald-500' : 'bg-text-muted'
        }`}
      />
    </span>
  )
}