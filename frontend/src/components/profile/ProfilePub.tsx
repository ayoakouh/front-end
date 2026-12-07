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
      .catch(() => { if (!cancelled) setError('User not found') })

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
      <p className="rounded-xl border border-[#2A2B35] bg-[#14151C] p-7 text-sm text-[#9E9EA7]">
        {t(error)}
      </p>
    )
  }

  if (!profile) {
    return <p className="text-sm text-[#9E9EA7]">{t('Loading profile...')}</p>
  }

  return (
    <div className="rounded-xl border border-[#2A2B35] bg-[#14151C] p-7 flex flex-wrap items-center justify-between gap-5">
      <div className="flex items-center gap-5">
        <div className="w-[72px] h-[72px] rounded-full bg-[#1A1B22] border border-[#2A2B35] flex items-center justify-center text-xl font-semibold text-[#F4F4F7]">
          {profile.username.slice(0, 2).toUpperCase()}
        </div>
        <div className="space-y-1">
          <h1 className="font-serif text-2xl text-[#F4F4F7]">{profile.username}</h1>
          <p className="text-[13px] text-[#9E9EA7]">@{profile.username.toLowerCase()}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {status === 'loading' && <span className="text-[13px] text-[#5D5E6B]">…</span>}
        {status === 'friend' && <span className="text-[13px] text-[#9E9EA7]">{t('Connected')}</span>}
        {status === 'sent' && <span className="text-[13px] text-[#9E9EA7]">{t('Request sent')}</span>}
        {status === 'incoming' && (
          <Link to="/connections?tab=requests" className="px-4 py-2 rounded-md border border-[#6C63FF] text-[13px] text-[#6C63FF]">
            {t("Review their request")}
          </Link>
        )}
        {status === 'none' && (
          <button
            type="button"
            onClick={addFriend}
            disabled={sending}
            className="px-4 py-2 rounded-md bg-indigo-500 text-[13px] font-medium text-white hover:bg-indigo-600 disabled:opacity-60"
          >
            {sending ? t('Sending...') : t('Add friend')}
          </button>
        )}
      </div>
    </div>
  )
}