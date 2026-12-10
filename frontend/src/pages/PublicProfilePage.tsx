import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Avatar from '../components/Avatar'
import ExpertiseCards from '../components/profile/ExpertiseCard'
import PostsFeed from '../components/posts/PostsFeed'
// import CreatePostPage from './CreatePostPage'
import { searchApi } from '../api/searchApi'
import { chatApi } from '../api/chatApi'
import { useAuth } from '../api/api'
import { useIsOnline } from '../api/presence'
import { expertiseLabel } from '../api/functions'
import { useI18n } from '../i18n'
import { getConnections, getOutgoingRequests, getIncomingrequests, sendFriendRequest } from '../friends/api'
import type { PublicUserProfile } from '../types/search'

type FriendStatus = 'loading' | 'none' | 'sent' | 'friend' | 'incoming'

export default function PublicProfilePage() {
    const { username } = useParams<{ username: string }>()
    const { t } = useI18n()
    const navigate = useNavigate()
    const currentUser = useAuth()

    const [profile, setProfile] = useState<PublicUserProfile | null>(null)
    const [postCount, setPostCount] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [openingChat, setOpeningChat] = useState(false)
    const [friendStatus, setFriendStatus] = useState<FriendStatus>('loading')
    const [sendingFriend, setSendingFriend] = useState(false)
    const [friendError, setFriendError] = useState('')
    const liveOnline = useIsOnline(profile?.id)

    useEffect(() => {
        if (!username) return
        const controller = new AbortController()
        setLoading(true)
        setError(null)

        searchApi
            .getPublicProfile(username, controller.signal)
            .then((data) => {
                if (controller.signal.aborted) return
                setProfile(data)
                setPostCount(data.post_count)
            })
            .catch((err) => {
                if (controller.signal.aborted || err?.name === 'AbortError') return
                setError(err instanceof Error ? err.message : t('User not found.'))
                setProfile(null)
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false)
            })

        return () => controller.abort()
    }, [username])

    useEffect(() => {
        if (!profile || !currentUser || currentUser.id === profile.id) {
            setFriendStatus('none')
            return
        }
        let cancelled = false
        setFriendStatus('loading')
        Promise.all([getConnections(), getOutgoingRequests(), getIncomingrequests()])
            .then(([friends, sent, incoming]) => {
                if (cancelled) return
                if (friends.some((f) => f.other_user.id === profile.id)) setFriendStatus('friend')
                else if (sent.some((r) => r.other_user.id === profile.id)) setFriendStatus('sent')
                else if (incoming.some((r) => r.other_user.id === profile.id)) setFriendStatus('incoming')
                else setFriendStatus('none')
            })
            .catch(() => {
                if (!cancelled) setFriendStatus('none')
            })
        return () => { cancelled = true }
    }, [profile?.id, currentUser?.id])

    const handleAddFriend = async () => {
        if (!profile) return
        if (!currentUser) {
            navigate('/login')
            return
        }
        setSendingFriend(true)
        setFriendError('')
        try {
            await sendFriendRequest(profile.id)
            setFriendStatus('sent')
        } catch (err) {
            setFriendError(err instanceof Error ? err.message : t('Could not send request'))
        } finally {
            setSendingFriend(false)
        }
    }

    const handleMessage = async () => {
        if (!profile) return
        if (!currentUser) {
            navigate('/login')
            return
        }
        setOpeningChat(true)
        try {
            const conv = await chatApi.createConversation({ recipient_id: profile.id })
            navigate(`/messages?conversation=${conv.id}`)
        } catch (err) {
            console.error('Could not start conversation:', err)
        } finally {
            setOpeningChat(false)
        }
    }

    if (loading) {
        return (
            <section className="w-full max-w-[960px] mx-auto py-8 text-sm text-[#9E9EA7]">
                {t('Loading profile...')}
            </section>
        )
    }

    if (error || !profile) {
        return (
            <section className="w-full max-w-[960px] mx-auto py-12 text-center space-y-4">
                <p className="text-sm text-[#9E9EA7]">{error ?? t('User not found.')}</p>
                <Link
                    to="/feed"
                    className="inline-block px-4 py-2 rounded-md bg-[#252733] text-xs font-medium text-white hover:bg-[#2F3242]"
                >
                    {t('Back to feed')}
                </Link>
            </section>
        )
    }

    const isSelf = currentUser?.id === profile.id
    const isFailed = currentUser?.interview_status === 'failed'
    const isOnline = isSelf || (currentUser ? liveOnline : Boolean(profile.is_online))
    const handle = `@${profile.username.toLowerCase().replace(/\s+/g, '')}`
    const joinedDate = new Date(profile.created_at).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
    })

    return (
        <section className="w-full max-w-[960px] mx-auto py-8 space-y-7">
            <div className="bg-[#13141B] border border-[#202330] rounded-xl p-5 sm:p-7 shadow-xl">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                        <Avatar name={profile.username} src={profile.avatar_url} size="w-14 h-14 sm:w-[72px] sm:h-[72px] shrink-0" online={isOnline} />
                        <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                                <h1 className="text-2xl font-serif text-white tracking-tight">
                                    <bdi>{profile.username}</bdi>
                                </h1>
                                <span
                                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                                        isOnline
                                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                            : 'bg-[#1C1D26] text-[#9E9EA7] border-[#2A2B35]'
                                    }`}
                                >
                                    <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                            isOnline ? 'bg-emerald-500' : 'bg-[#5D5E6B]'
                                        }`}
                                        aria-hidden="true"
                                    />
                                    {isOnline ? t('Online') : t('Offline')}
                                </span>
                            </div>
                            <p className="text-[14px] text-gray-300 font-normal">
                                {profile.expertise ? t(expertiseLabel(profile.expertise)) : t('Member')}
                            </p>
                            <p className="text-[12px] text-gray-500 font-normal">
                                <bdi>{handle}</bdi> · {t('Joined {date}', { date: joinedDate })}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            {isSelf ? (
                                <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    to="/settings"
                                    className="inline-flex items-center gap-2 px-3.5 py-1.5 text-[13px] font-medium text-gray-200 bg-[#161822] hover:bg-[#1E212E] border border-[#2E3344] rounded-md transition-colors"
                                >
                                    {t('Edit profile')}
                                </Link>
                                <Link 
                                    to="/create"
                                    className="inline-flex items-center gap-2 px-3.5 py-1.5 text-[13px] font-medium text-gray-200 bg-[#161822] hover:bg-[#1E212E] border border-[#2E3344] rounded-md transition-colors"
                                >
                                    {t('Create Post')}
                                </Link>
                                </div>
                            ) : !isFailed ? (
                                <>
                                    {friendStatus === 'friend' && (
                                        <span className="inline-flex items-center px-3.5 py-2 text-[13px] font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-md">
                                            {t('Connected')}
                                        </span>
                                    )}
                                    {friendStatus === 'sent' && (
                                        <span className="inline-flex items-center px-3.5 py-2 text-[13px] font-medium text-gray-300 bg-[#161822] border border-[#2E3344] rounded-md">
                                            {t('Request sent')}
                                        </span>
                                    )}
                                    {friendStatus === 'incoming' && (
                                        <Link
                                            to="/connections?tab=requests"
                                            className="inline-flex items-center px-3.5 py-2 text-[13px] font-medium text-white bg-[#1E212E] hover:bg-[#262A3A] border border-[#2E3344] rounded-md transition-colors"
                                        >
                                            {t('Review their request')}
                                        </Link>
                                    )}
                                    {friendStatus === 'none' && (
                                        <button
                                            type="button"
                                            disabled={sendingFriend}
                                            onClick={handleAddFriend}
                                            className="inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium text-gray-200 bg-[#161822] hover:bg-[#1E212E] border border-[#2E3344] rounded-md transition-colors disabled:opacity-50 cursor-pointer"
                                        >
                                            {t('Add friend')}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        disabled={openingChat}
                                        onClick={handleMessage}
                                        className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium text-white bg-[#6C63FF] hover:bg-[#5B52EE] rounded-md transition-colors disabled:opacity-50 cursor-pointer"
                                    >
                                        {openingChat ? t('Opening...') : t('Message')}
                                    </button>
                                </>
                            ) : null}
                        </div>
                        {friendError && (
                            <p className="text-xs text-red-400">{friendError}</p>
                        )}
                    </div>
                </div>

                {profile.bio && (
                    <p className="mt-5 text-[13.5px] leading-relaxed text-gray-300 max-w-3xl whitespace-pre-line">
                        <bdi>{profile.bio}</bdi>
                    </p>
                )}

                <div className="my-5 border-t border-[#1F222F]" />

                <div className="flex items-center gap-x-8 text-[13px]">
                    <div>
                        <span className="font-bold text-gray-200">{postCount}</span>
                        <span className="text-gray-400 font-medium ms-1">{t('posts')}</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <div className="lg:col-span-2">
                    <PostsFeed
                        username={profile.username}
                        currentUserId={currentUser?.id ?? -1}
                        onCountChange={setPostCount}
                    />
                </div>
                <ExpertiseCards label={expertiseLabel(profile.expertise)} />
            </div>
        </section>
    )
}
