import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { getUser, getConnections, getOutgoingRequests, getIncomingrequests, sendFriendRequest} from '../../friends/api'
import type { Person } from '../../friends/types/friends'

type LinkStatus = 'loading' | 'none' | 'sent' | 'friend' | 'incoming'
type Props = { userId: number }

export default function PublicProfile({ userId }: Props) {
  const { t } = useI18n()
  const [profile, setProfile] = useState<Person | null>(null)
  const [status, setStatus] = useState<LinkStatus>('loading')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getUser(userId)
      .then((person) => { if (!cancelled) setProfile(person) })
      .catch(() => { if (!cancelled) setError(t('User not found')) })

    Promise.all([getConnections(), getOutgoingRequests(), getIncomingrequests()])
      .then(([friends, sent, incoming]) => {
        if (cancelled) return
        if (friends.some((f) => f.other_user.id === userId)) setStatus('friend')
        else if (sent.some((r) => r.other_user.id === userId)) setStatus('sent')
        else if (incoming.some((r) => r.other_user.id === userId)) setStatus('incoming')
        else setStatus('none')
      })
      .catch(() => { if (!cancelled) setStatus('none') })

    return () => { cancelled = true }
  }, [userId])

  async function addFriend() {
    setSending(true)
    setError('')
    try {
      await sendFriendRequest(userId)
      setStatus('sent')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Could not send request'))
    } finally {
      setSending(false)
    }
  }

  if (error) {
    return (
      <p className="rounded-xl border border-border-subtle bg-bg-surface p-7 text-sm text-text-secondary">
        {t(error)}
      </p>
    )
  }

  if (!profile) {
    return <p className="text-sm text-text-secondary">{t('Loading profile...')}</p>
  }

  return (
    <div className="rounded-xl border border-border-subtle bg-bg-surface p-7 flex flex-wrap items-center justify-between gap-5">
      <div className="flex items-center gap-5">
        <div className="w-[72px] h-[72px] rounded-full bg-bg-elevated border border-border-subtle flex items-center justify-center text-xl font-semibold text-text-primary">
          {profile.username.slice(0, 2).toUpperCase()}
        </div>
        <div className="space-y-1">
          <h1 className="font-serif text-2xl text-text-primary">{profile.username}</h1>
          <p className="text-[13px] text-text-secondary">@{profile.username.toLowerCase()}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {status === 'loading' && <span className="text-[13px] text-text-muted">…</span>}
        {status === 'friend' && <span className="text-[13px] text-text-secondary">{t('Connected')}</span>}
        {status === 'sent' && <span className="text-[13px] text-text-secondary">{t('Request sent')}</span>}
        {status === 'incoming' && (
          <Link to="/connections?tab=requests" className="px-4 py-2 rounded-md border border-brand text-[13px] text-brand">
            {t("Review their request")}
          </Link>
        )}
        {status === 'none' && (
          <button
            type="button"
            onClick={addFriend}
            disabled={sending}
            className="px-4 py-2 rounded-md bg-brand text-[13px] font-medium text-white hover:bg-brand-hover disabled:opacity-60"
          >
            {sending ? t('Sending...') : t('Add friend')}
          </button>
        )}
      </div>
    </div>
  )
}