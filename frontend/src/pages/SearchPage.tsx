import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Avatar from '../components/Avatar'
import PostCard from '../components/post/PostCard'
import Pagination from '../components/ui/Pagination'
import { MAX_SEARCH_QUERY_LENGTH, sanitizeSearchQuery, searchApi } from '../api/searchApi'
import { ApiError } from '../api/client'
import { chatApi } from '../api/chatApi'
import { apiPostToPost } from '../api/postApi'
import { useAuth } from '../api/api'
import { useOnlineUsers } from '../api/presence'
import { EXPERTISE_LABELS, expertiseLabel } from '../api/functions'
import { useI18n } from '../i18n'
import type {
    DateRange,
    PaginatedSearchResponse,
    SearchSort,
    SearchType,
    SearchUserItem,
} from '../types/search'
import { devError } from '../utils/devLog'

const PAGE_SIZE = 10

function parseType(val: string | null): SearchType {
    if (val === 'posts' || val === 'users') return val
    return 'all'
}

function parseSort(val: string | null): SearchSort {
    if (val === 'recent' || val === 'popular') return val
    return 'relevance'
}

function parseDateRange(val: string | null): DateRange {
    if (val === '24h' || val === '7d' || val === '30d') return val
    return 'all'
}

function parsePage(val: string | null): number {
    const n = Number(val)
    return Number.isInteger(n) && n >= 1 ? n : 1
}

export default function SearchPage() {
    const { t } = useI18n()
    const navigate = useNavigate()
    const currentUser = useAuth()
    const onlineUsers = useOnlineUsers()
    const [searchParams, setSearchParams] = useSearchParams()

    const q = sanitizeSearchQuery(searchParams.get('q') ?? '')
    const type = parseType(searchParams.get('type'))
    const sort = parseSort(searchParams.get('sort'))
    const dateRange = parseDateRange(searchParams.get('date_range'))
    const expertise = searchParams.get('expertise') ?? ''
    const hasComments = searchParams.get('has_comments') === 'true'
    const page = parsePage(searchParams.get('page'))

    const [result, setResult] = useState<PaginatedSearchResponse | null>(null)
    const [loading, setLoading] = useState(false)
    const [errorKind, setErrorKind] = useState<'too_long' | 'generic' | null>(null)
    const [reloadKey, setReloadKey] = useState(0)
    const [messagingUserId, setMessagingUserId] = useState<number | null>(null)

    const isQueryTooLong = q.length > MAX_SEARCH_QUERY_LENGTH
    const displayQuery = isQueryTooLong ? `${q.slice(0, MAX_SEARCH_QUERY_LENGTH)}…` : q

    useEffect(() => {
        if (!q) {
            setResult(null)
            setErrorKind(null)
            setLoading(false)
            return
        }

        if (isQueryTooLong) {
            setResult(null)
            setErrorKind('too_long')
            setLoading(false)
            return
        }

        const controller = new AbortController()
        setLoading(true)
        setErrorKind(null)

        searchApi
            .search(
                {
                    q,
                    type,
                    sort,
                    date_range: dateRange,
                    expertise: expertise || undefined,
                    has_comments: hasComments,
                    page,
                    limit: PAGE_SIZE,
                },
                controller.signal
            )
            .then((data) => {
                if (controller.signal.aborted) return
                setResult(data)
            })
            .catch((err) => {
                if (controller.signal.aborted || err?.name === 'AbortError') return
                setResult(null)
                if (err instanceof ApiError && (err.status === 431 || err.status === 414)) {
                    setErrorKind('too_long')
                } else {
                    setErrorKind('generic')
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false)
            })

        return () => controller.abort()
    }, [q, isQueryTooLong, type, sort, dateRange, expertise, hasComments, page, reloadKey])

    const updateParams = (patch: Record<string, string | null>, resetPage = true) => {
        const next = new URLSearchParams(searchParams)
        for (const [k, v] of Object.entries(patch)) {
            if (!v || v === 'all' && (k === 'type' || k === 'date_range') || v === 'relevance' && k === 'sort' || v === 'false' && k === 'has_comments') {
                next.delete(k)
            } else {
                next.set(k, v)
            }
        }
        if (resetPage) next.delete('page')
        setSearchParams(next)
    }

    const handleMessageUser = async (targetUser: SearchUserItem) => {
        if (!currentUser) {
            navigate('/login')
            return
        }
        if (currentUser.interview_status === 'failed') return
        if (targetUser.id === currentUser.id) return
        setMessagingUserId(targetUser.id)
        try {
            const conv = await chatApi.createConversation({ recipient_id: targetUser.id })
            navigate(`/messages?conversation=${conv.id}`)
        } catch (err) {
            devError('Could not start conversation:', err)
        } finally {
            setMessagingUserId(null)
        }
    }

    const hasActiveFilters =
        sort !== 'relevance' || dateRange !== 'all' || expertise !== '' || hasComments

    const totalForActiveTab =
        type === 'users' ? result?.total_users ?? 0 : result?.total_posts ?? 0
    const itemsOnPage =
        type === 'users' ? result?.users.length ?? 0 : result?.posts.length ?? 0

    return (
        <section className="w-full min-w-0 mx-auto max-w-4xl py-8 space-y-6">
            <h1 className="font-[Newsreader,Georgia,serif] text-3xl font-normal tracking-tight text-text-primary break-words [overflow-wrap:anywhere]">
                {q ? t('Results for "{q}"', { q: displayQuery }) : t('Search')}
            </h1>

            {!q && (
                <div className="bg-bg-surface border border-border-subtle rounded-xl p-10 text-center text-sm text-text-secondary">
                    {t('Type a keyword, topic, or username to search Verity.')}
                </div>
            )}

            {q && (
                <>
                    {/* Tabs */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
                        <div className="flex items-center gap-2" role="tablist" aria-label={t('Search categories')}>
                            {(
                                [
                                    { id: 'all', label: t('All'), count: result ? result.total_posts + result.total_users : null },
                                    { id: 'posts', label: t('Posts'), count: result ? result.total_posts : null },
                                    { id: 'users', label: t('Users'), count: result ? result.total_users : null },
                                ] as const
                            ).map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={type === tab.id}
                                    onClick={() => updateParams({ type: tab.id })}
                                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                                        type === tab.id
                                            ? 'bg-bg-elevated text-text-primary border border-border-subtle/60'
                                            : 'text-text-secondary hover:text-text-primary border border-transparent'
                                    }`}
                                >
                                    {tab.label}
                                    {tab.count !== null && (
                                        <span dir="ltr" className="ms-1.5 text-[11px] text-text-secondary">({tab.count})</span>
                                    )}
                                </button>
                            ))}
                        </div>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={() =>
                                    updateParams({
                                        sort: null,
                                        date_range: null,
                                        expertise: null,
                                        has_comments: null,
                                    })
                                }
                                className="text-xs text-brand hover:text-brand-light font-medium cursor-pointer"
                            >
                                {t('Clear filters')}
                            </button>
                        )}
                    </div>

                    {/* Filters & Sort */}
                    <div className="flex flex-wrap items-center gap-3 bg-bg-surface border border-border-subtle rounded-xl p-3.5">
                        {type !== 'users' && (
                            <>
                                <label className="flex items-center gap-2 text-xs text-text-secondary">
                                    <span>{t('Sort by')}</span>
                                    <select
                                        value={sort}
                                        onChange={(e) => updateParams({ sort: e.target.value })}
                                        className="bg-bg-elevated border border-border-subtle rounded-md px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-brand"
                                    >
                                        <option value="relevance">{t('Relevance')}</option>
                                        <option value="recent">{t('Most recent')}</option>
                                        <option value="popular">{t('Most liked')}</option>
                                    </select>
                                </label>

                                <label className="flex items-center gap-2 text-xs text-text-secondary">
                                    <span>{t('Date')}</span>
                                    <select
                                        value={dateRange}
                                        onChange={(e) => updateParams({ date_range: e.target.value })}
                                        className="bg-bg-elevated border border-border-subtle rounded-md px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-brand"
                                    >
                                        <option value="all">{t('Any time')}</option>
                                        <option value="24h">{t('Past 24 hours')}</option>
                                        <option value="7d">{t('Past week')}</option>
                                        <option value="30d">{t('Past month')}</option>
                                    </select>
                                </label>
                            </>
                        )}

                        <label className="flex items-center gap-2 text-xs text-text-secondary">
                            <span>{t('Expertise')}</span>
                            <select
                                value={expertise}
                                onChange={(e) => updateParams({ expertise: e.target.value || null })}
                                className="bg-bg-elevated border border-border-subtle rounded-md px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-brand"
                            >
                                <option value="">{t('All expertise')}</option>
                                {Object.entries(EXPERTISE_LABELS).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {t(label)}
                                    </option>
                                ))}
                            </select>
                        </label>

                        {type !== 'users' && (
                            <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer sm:ms-auto">
                                <input
                                    type="checkbox"
                                    checked={hasComments}
                                    onChange={(e) =>
                                        updateParams({ has_comments: e.target.checked ? 'true' : null })
                                    }
                                    className="rounded border-border-subtle bg-bg-elevated accent-brand"
                                />
                                <span>{t('Has comments')}</span>
                            </label>
                        )}
                    </div>

                    {/* Error */}
                    {errorKind && (
                        <div className="bg-bg-surface border border-border-subtle rounded-xl p-8 text-center space-y-3">
                            <p className="text-sm text-[#EF4444]">
                                {errorKind === 'too_long'
                                    ? t('Search query must be {max} characters or fewer.', { max: MAX_SEARCH_QUERY_LENGTH })
                                    : t('Could not complete search.')}
                            </p>
                            {errorKind !== 'too_long' && (
                                <button
                                    type="button"
                                    onClick={() => setReloadKey((k) => k + 1)}
                                    className="px-4 py-1.5 rounded-md bg-bg-elevated text-xs font-medium text-text-primary hover:bg-bg-elevated cursor-pointer"
                                >
                                    {t('Retry')}
                                </button>
                            )}
                        </div>
                    )}

                    {/* Initial loading */}
                    {loading && !result && !errorKind && (
                        <div className="text-center text-sm text-text-secondary py-12">
                            {t('Searching...')}
                        </div>
                    )}

                    {/* Results */}
                    {result && !errorKind && (
                        <div className={`space-y-8 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
                            {/* Empty */}
                            {result.users.length === 0 && result.posts.length === 0 && (
                                <div className="bg-bg-surface border border-border-subtle rounded-xl p-10 text-center space-y-2">
                                    <p className="text-sm text-text-primary break-words [overflow-wrap:anywhere]">
                                        {t('No results found for "{q}"', { q: displayQuery })}
                                    </p>
                                    <p className="text-xs text-text-secondary">
                                        {t('Try different keywords or clear your active filters.')}
                                    </p>
                                </div>
                            )}

                            {/* Users section */}
                            {result.users.length > 0 && (
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                                            {t('Users')} ({result.total_users})
                                        </h2>
                                        {type === 'all' && result.total_users > result.users.length && (
                                            <button
                                                type="button"
                                                onClick={() => updateParams({ type: 'users' })}
                                                className="text-xs text-brand hover:text-brand-light font-medium cursor-pointer"
                                            >
                                                {t('See all users')} <span className="inline-block rtl:-scale-x-100">→</span>
                                            </button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {result.users.map((u) => {
                                            const isSelf = currentUser?.id === u.id
                                            return (
                                                <div
                                                    key={u.id}
                                                    className="flex items-center justify-between gap-3 p-4 rounded-xl bg-bg-surface border border-border-subtle hover:border-border-strong transition-colors"
                                                >                                                    <Link
                                                        to={`/profile/${u.username}`}
                                                        className="flex items-center gap-3 min-w-0 flex-1"
                                                    >
                                                        <Avatar
                                                            name={u.username}
                                                            src={u.avatar_url}
                                                            size="w-10 h-10"
                                                            online={isSelf || onlineUsers.has(u.id)}
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-medium text-text-primary truncate hover:text-brand transition-colors">
                                                                <bdi>{u.username}</bdi>
                                                            </p>
                                                            {u.expertise && (
                                                                <p className="text-xs text-text-secondary truncate">
                                                                    {t(expertiseLabel(u.expertise))}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </Link>

                                                    {!isSelf && currentUser?.interview_status !== 'failed' && (
                                                        <button
                                                            type="button"
                                                            disabled={messagingUserId === u.id}
                                                            onClick={() => handleMessageUser(u)}
                                                            className="shrink-0 px-3 py-1.5 rounded-md text-xs font-medium bg-bg-elevated hover:bg-bg-elevated border border-border-subtle text-text-primary transition-colors disabled:opacity-50 cursor-pointer"
                                                        >
                                                            {messagingUserId === u.id ? t('Opening...') : t('Message')}
                                                        </button>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Posts section */}
                            {result.posts.length > 0 && (
                                <div className="space-y-4">
                                    <h2 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                                        {t('Posts')} ({result.total_posts})
                                    </h2>

                                    <div className="space-y-6">
                                        {result.posts.map((post) => {
                                            const uiPost = apiPostToPost(post)
                                            if (post.author.expertise) {
                                                uiPost.topic = t(expertiseLabel(post.author.expertise))
                                            }
                                            uiPost.excerpt = post.snippet
                                            return (
                                                <PostCard
                                                    key={post.id}
                                                    post={uiPost}
                                                    variant="feed"
                                                    isOwner={currentUser?.id === post.author.id}
                                                    onClick={() => navigate(`/post/${post.id}`)}
                                                    onDeleted={() => setReloadKey((k) => k + 1)}
                                                />
                                            )
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Pagination */}
                            <Pagination
                                currentPage={result.page}
                                totalPages={result.total_pages}
                                totalItems={totalForActiveTab}
                                pageSize={result.limit}
                                itemsOnPage={itemsOnPage}
                                disabled={loading}
                                ariaLabel={t('Search results pagination')}
                                onPageChange={(nextPage) => {
                                    updateParams({ page: String(nextPage) }, false)
                                    window.scrollTo({ top: 0, behavior: 'smooth' })
                                }}
                            />
                        </div>
                    )}
                </>
            )}
        </section>
    )
}
