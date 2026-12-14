import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Avatar from '../Avatar'
import { MAX_SEARCH_QUERY_LENGTH, sanitizeSearchQuery, searchApi } from '../../api/searchApi'
import { expertiseLabel } from '../../api/functions'
import { timeAgo } from '../../api/datetime'
import { useI18n } from '../../i18n'
import type { SearchPostItem, SearchUserItem } from '../../types/search'

type DropdownEntry =
    | { kind: 'user'; user: SearchUserItem }
    | { kind: 'post'; post: SearchPostItem }
    | { kind: 'all'; query: string }

export default function SearchBar() {
    const { t } = useI18n()
    const navigate = useNavigate()
    const location = useLocation()
    const listboxId = useId()

    const [query, setQuery] = useState('')
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [users, setUsers] = useState<SearchUserItem[]>([])
    const [posts, setPosts] = useState<SearchPostItem[]>([])
    const [activeIndex, setActiveIndex] = useState(-1)

    const containerRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)

    // Sync input value when landing on /search?q=...
    useEffect(() => {
        if (location.pathname === '/search') {
            const params = new URLSearchParams(location.search)
            const q = sanitizeSearchQuery(params.get('q') ?? '').slice(0, MAX_SEARCH_QUERY_LENGTH)
            setQuery(q)
        }
    }, [location.pathname, location.search])

    // Focus shortcut: "/" or Cmd/Ctrl+K
    useEffect(() => {
        const handleGlobalKey = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null
            const isEditable =
                target?.tagName === 'INPUT' ||
                target?.tagName === 'TEXTAREA' ||
                target?.isContentEditable

            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault()
                inputRef.current?.focus()
                setOpen(true)
            } else if (!isEditable && event.key === '/') {
                event.preventDefault()
                inputRef.current?.focus()
                setOpen(true)
            }
        }
        window.addEventListener('keydown', handleGlobalKey)
        return () => window.removeEventListener('keydown', handleGlobalKey)
    }, [])

    // Click outside to close
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    // Debounced live suggestions with AbortController
    useEffect(() => {
        const trimmed = sanitizeSearchQuery(query)
        if (!trimmed || trimmed.length > MAX_SEARCH_QUERY_LENGTH) {
            setUsers([])
            setPosts([])
            setLoading(false)
            setActiveIndex(-1)
            return
        }  

        const controller = new AbortController()
        setLoading(true)

        const timer = window.setTimeout(() => {
            searchApi
                .suggest(trimmed, controller.signal)
                .then((data) => {
                    if (controller.signal.aborted) return
                    setUsers(data.users)
                    setPosts(data.posts)
                    setActiveIndex(-1)
                })
                .catch((err) => {
                    if (controller.signal.aborted || err?.name === 'AbortError') return
                    setUsers([])
                    setPosts([])
                })
                .finally(() => {
                    if (!controller.signal.aborted) setLoading(false)
                })
        }, 300)

        return () => {
            window.clearTimeout(timer)
            controller.abort()
        }
    }, [query])

    const entries = useMemo<DropdownEntry[]>(() => {
        const trimmed = sanitizeSearchQuery(query).slice(0, MAX_SEARCH_QUERY_LENGTH)
        if (!trimmed) return []
        const list: DropdownEntry[] = [
            ...users.map((user) => ({ kind: 'user' as const, user })),
            ...posts.map((post) => ({ kind: 'post' as const, post })),
            { kind: 'all' as const, query: trimmed },
        ]
        return list
    }, [query, users, posts])

    const goToEntry = (entry: DropdownEntry) => {
        setOpen(false)
        if (entry.kind === 'user') {
            navigate(`/profile/${encodeURIComponent(entry.user.username)}`)
        } else if (entry.kind === 'post') {
            navigate(`/post/${entry.post.id}`)
        } else {
            navigate(`/search?q=${encodeURIComponent(entry.query)}`)
        }
    }

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault()
        if (activeIndex >= 0 && entries[activeIndex]) {
            goToEntry(entries[activeIndex])
            return
        }
        const trimmed = sanitizeSearchQuery(query).slice(0, MAX_SEARCH_QUERY_LENGTH)
        if (!trimmed) return
        setOpen(false)
        navigate(`/search?q=${encodeURIComponent(trimmed)}`)
    }

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            setOpen(true)
            return
        }
        if (event.key === 'Escape') {
            setOpen(false)
            inputRef.current?.blur()
            return
        }
        if (event.key === 'ArrowDown') {
            event.preventDefault()
            setActiveIndex((prev) => (entries.length === 0 ? -1 : (prev + 1) % entries.length))
        } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            setActiveIndex((prev) =>
                entries.length === 0 ? -1 : prev <= 0 ? entries.length - 1 : prev - 1
            )
        }
    }

    const trimmedQuery = sanitizeSearchQuery(query)
    const showDropdown = open && trimmedQuery.length > 0

    return (
        <div ref={containerRef} className="relative flex-1 min-w-0 max-w-md mx-0 sm:mx-4">
            <form onSubmit={handleSubmit} role="search">
                <div className="relative flex items-center">
                    <svg
                        className="w-4 h-4 text-text-muted absolute start-3 pointer-events-none"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 103.5 10.5a7.5 7.5 0 0013.15 6.15z"
                        />
                    </svg>

                    <input
                        ref={inputRef}
                        type="text"
                        role="combobox"
                        aria-expanded={showDropdown}
                        aria-controls={listboxId}
                        aria-autocomplete="list"
                        aria-label={t('Search posts and users')}
                        placeholder={t('Search posts and users...')}
                        maxLength={MAX_SEARCH_QUERY_LENGTH}
                        value={query}
                        onFocus={() => setOpen(true)}
                        onChange={(e) => {
                            setQuery(e.target.value)
                            setOpen(true)
                        }}
                        onKeyDown={handleKeyDown}
                        className="w-full min-w-0 ps-8 sm:ps-9 pe-7 sm:pe-14 py-1.5 rounded-lg bg-bg-elevated border border-border-subtle text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-brand transition-colors"
                    />

                    {query ? (
                        <button
                            type="button"
                            aria-label={t('Clear search')}
                            onClick={() => {
                                setQuery('')
                                setUsers([])
                                setPosts([])
                                inputRef.current?.focus()
                            }}
                            className="absolute end-2.5 text-text-muted hover:text-text-primary p-0.5 cursor-pointer"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    ) : (
                        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-text-muted bg-bg-surface border border-border-subtle rounded absolute end-2.5 pointer-events-none">
                            /
                        </kbd>
                    )}
                </div>
            </form>

            {showDropdown && (
                <div
                    id={listboxId}
                    role="listbox"
                    className="fixed sm:absolute top-16 sm:top-11 inset-x-3 sm:inset-x-auto sm:start-0 sm:end-0 bg-bg-surface border border-border-subtle rounded-xl shadow-2xl overflow-hidden z-50"
                >
                    {loading && (
                        <div className="px-4 py-3 text-xs text-text-secondary">
                            {t('Searching...')}
                        </div>
                    )}

                    {!loading && users.length === 0 && posts.length === 0 && (
                        <div className="px-4 py-4 text-xs text-text-secondary text-center break-words [overflow-wrap:anywhere]">
                            {t('No results found for "{q}"', { q: trimmedQuery })}
                        </div>
                    )}

                    {!loading && users.length > 0 && (
                        <div>
                            <div className="px-3.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-text-muted bg-bg-elevated border-b border-border-subtle">
                                {t('Users')}
                            </div>
                            {users.map((user, idx) => {
                                const isActive = activeIndex === idx
                                return (
                                    <button
                                        key={user.id}
                                        type="button"
                                        role="option"
                                        aria-selected={isActive}
                                        onMouseEnter={() => setActiveIndex(idx)}
                                        onClick={() => goToEntry({ kind: 'user', user })}
                                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-start transition-colors cursor-pointer ${
                                            isActive ? 'bg-bg-elevated' : 'hover:bg-bg-elevated'
                                        }`}
                                    >
                                        <Avatar name={user.username} src={user.avatar_url} size="w-7 h-7" />
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-text-primary truncate">
                                                <bdi>{user.username}</bdi>
                                            </p>
                                            {user.expertise && (
                                                <p className="text-[11px] text-text-secondary truncate">
                                                    {t(expertiseLabel(user.expertise))}
                                                </p>
                                            )}
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                    )}

                    {!loading && posts.length > 0 && (
                        <div>
                            <div className="px-3.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-text-muted bg-bg-elevated border-y border-border-subtle">
                                {t('Posts')}
                            </div>
                            {posts.map((post, idx) => {
                                const entryIdx = users.length + idx
                                const isActive = activeIndex === entryIdx
                                return (
                                    <button
                                        key={post.id}
                                        type="button"
                                        role="option"
                                        aria-selected={isActive}
                                        onMouseEnter={() => setActiveIndex(entryIdx)}
                                        onClick={() => goToEntry({ kind: 'post', post })}
                                        className={`w-full block px-3.5 py-2.5 text-start transition-colors cursor-pointer ${
                                            isActive ? 'bg-bg-elevated' : 'hover:bg-bg-elevated'
                                        }`}
                                    >
                                        <p dir="auto" className="text-xs text-text-primary line-clamp-2">
                                            {post.snippet}
                                        </p>
                                        <p className="mt-1 text-[11px] text-text-muted">
                                            <bdi>{post.author.username}</bdi> · {timeAgo(post.created_at)}
                                        </p>
                                    </button>
                                )
                            })}
                        </div>
                    )}

                    <button
                        type="button"
                        role="option"
                        aria-selected={activeIndex === entries.length - 1}
                        onMouseEnter={() => setActiveIndex(entries.length - 1)}
                        onClick={() => goToEntry({ kind: 'all', query: trimmedQuery })}
                        className={`w-full px-3.5 py-2.5 text-xs font-medium text-brand border-t border-border-subtle text-start truncate transition-colors cursor-pointer ${
                            activeIndex === entries.length - 1 ? 'bg-bg-elevated' : 'hover:bg-bg-elevated'
                        }`}
                    >
                        {t('View all results for "{q}"', { q: trimmedQuery })} <span className="inline-block rtl:-scale-x-100">→</span>
                    </button>
                </div>
            )}
        </div>
    )
}
