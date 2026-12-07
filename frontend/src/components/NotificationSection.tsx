import NotificationItem from "./NotificationItem"
import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { chatApi } from "../api/chatApi"
import { useAuth } from "../api/api"
import type { NotificationResponse } from "../types/api"
import { parseServerDate, timeAgo } from "../api/datetime"
import { useI18n } from "../i18n"

const PAGE_SIZE = 7

function getPageNumbers(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, i) => i + 1)
    }

    const pages: (number | 'ellipsis')[] = [1]

    if (currentPage > 3) {
        pages.push('ellipsis')
    }

    const start = Math.max(2, currentPage - 1)
    const end = Math.min(totalPages - 1, currentPage + 1)

    for (let i = start; i <= end; i++) {
        pages.push(i)
    }

    if (currentPage < totalPages - 2) {
        pages.push('ellipsis')
    }

    pages.push(totalPages)
    return pages
}


type SectionLabelProps = {
    label: string
    withTopBorder?: boolean
}

function SectionLabel({ label, withTopBorder = false }: SectionLabelProps) {
    const { t } = useI18n()
    return (
        <div className={`px-4 sm:px-6 py-2.5 bg-[#111218] border-b border-[#2A2B35]/80 ${withTopBorder ? 'border-t border-[#2A2B35]/80' : ''} text-[11px] font-semibold text-[#9E9EA7] uppercase tracking-wider`}>
            {t(label)}
        </div>
    )
}

function parseNotification(content: string) {

    const match = content.match(/^New message from ([^:]+): ([\s\S]*)$/)

    if (match) {
        return {
            actorName: match[1],
            actionText: "sent you a message",
            context: "message",
            quote: match[2],
        }
    }

    return {
        actorName: "System",
        actionText: content,
        context: "notification",
        quote: undefined,
    }
}


function isToday(value: string) {
    const date = parseServerDate(value)
    const now = new Date()

    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
}


export default function NotificationSection() {
    const { t } = useI18n()
    const navigate = useNavigate()
    const user = useAuth()

    const [notifications, setNotifications] = useState<NotificationResponse[]>([])

    const [filter, setFilter] = useState<'all' | 'unread'>('all')

    const [loading, setLoading] = useState(true)

    const [error, setError] = useState<string | null>(null)

    const [reloadKey, setReloadKey] = useState(0)

    const [currentPage, setCurrentPage] = useState(1)

    const [totalNotifications, setTotalNotifications] = useState(0)

    const [totalPages, setTotalPages] = useState(1)

    const [unreadCount, setUnreadCount] = useState(0)

    const sectionRef = useRef<HTMLElement | null>(null)


    useEffect(() => {
        let cancelled = false
        setLoading(true)

        chatApi.fetchNotifications(currentPage, PAGE_SIZE, filter === 'unread').then((data) => {
            if (cancelled) return
            setNotifications(data.items)
            setTotalNotifications(data.total)
            setTotalPages(data.total_pages)
            setUnreadCount(data.unread_count)
            if (data.page !== currentPage) {
                setCurrentPage(data.page)
            }
            setError(null)
        }).catch((err) => {
            console.error('Could not load notifications:', err)
            if (!cancelled) setError(t('Could not load notifications.'))
        }).finally(() => {
            if (!cancelled) setLoading(false)    
        })
        return () => { cancelled = true}
    }, [currentPage, filter, reloadKey])


    const handleMarkAllAsRead = async () => {
        if (unreadCount === 0) return

        try {
            await chatApi.markAllNotificationsAsRead()
            setUnreadCount(0)
            window.dispatchEvent(new CustomEvent('notifications:updated'))
            if (filter === 'unread') {
                setNotifications([])
                setTotalNotifications(0)
                setTotalPages(1)
                setCurrentPage(1)
            } else {
                setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true})))
            }
        } catch (err) {
            console.error('Could not mark all notifications as read:', err)
        }
    }

    const handleMarkAsRead = async (id: number) => {
        const target = notifications.find((n) => n.id === id)
        if (!target || target.is_read) return


        try {
            await chatApi.markNotificationAsRead(id)
            setUnreadCount((prev) => Math.max(0, prev - 1))
            window.dispatchEvent(new CustomEvent('notifications:updated'))
            if (filter === 'unread') {
                setReloadKey((key) => key + 1)
            } else {
                setNotifications((prev) => prev.map((n) => (n.id === id ? {...n, is_read: true} : n)))
            }
        } catch (err) {
            console.error('Could not mark notification as read:', err)
        }
    }

    const safePage = Math.min(currentPage, totalPages)
    const startIndex = (safePage - 1) * PAGE_SIZE
    const showingStart = totalNotifications === 0 ? 0 : startIndex + 1
    const showingEnd = Math.min(startIndex + notifications.length, totalNotifications)
    const pageNumbers = getPageNumbers(safePage, totalPages)

    const handleFilterChange = (nextFilter: 'all' | 'unread') => {
        setFilter(nextFilter)
        setCurrentPage(1)
    }

    const handlePageChange = (page: number) => {
        const clamped = Math.max(1, Math.min(page, totalPages))
        if (clamped === safePage) return
        setCurrentPage(clamped)
        sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }

    const todayNotifications = notifications.filter((n) => isToday(n.created_at))
    const earlierNotifications = notifications.filter((n) => !isToday(n.created_at))

    const handleNotificationClick = async (n: NotificationResponse, context: string, actorName: string) => {
        if (!n.is_read) {
            await handleMarkAsRead(n.id)
        }
        if (context !== 'message') return

        try {
            const conversations = await chatApi.fetchConversations()
            const match =
                conversations.find((c) =>
                    c.participants.some((p) => p.username === actorName && p.user_id !== user?.id)
                ) ??
                conversations.find((c) =>
                    c.participants.some((p) => p.username === actorName)
                )
            navigate(match ? `/messages?conversation=${match.id}` : '/messages')
        } catch (err) {
            console.error('Could not open conversation from notification:', err)
            navigate('/messages')
        }
    }

    const renderNotification = (n: NotificationResponse) => {
        const { actorName, actionText, context, quote} = parseNotification(n.content)
        const isClickable = !n.is_read || context === 'message'

        return (
            <NotificationItem
                key={n.id}
                actorName={t(actorName)}
                actionText={t(actionText)}
                context={t(context)}
                time={timeAgo(n.created_at)}
                unread={!n.is_read}
                quote={quote}
                onClick={isClickable ? () => handleNotificationClick(n, context, actorName) : undefined}
            />
        )
    }

    return (
        <section ref={sectionRef} className="bg-[#14151C] border border-[#2A2B35] rounded-xl shadow-xl overflow-hidden w-full flex-1 flex flex-col">
            <header className="px-4 sm:px-6 py-4 border-b border-[#2A2B35] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3">
                    <h1 className="text-base sm:text-lg font-semibold text-[#F4F4F7] tracking-tight">
                        {t('Notifications')}
                    </h1>

                    <div className="inline-flex items-center p-1 rounded-lg bg-[#0E0F13] border border-[#2A2B35]">
                        <button
                            type="button"
                            onClick={() => handleFilterChange('all')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                                filter === 'all'
                                    ? 'bg-[#252733] text-white shadow-sm'
                                    : 'text-[#9E9EA7] hover:text-white'
                            }`}
                        >
                            {t('All')}
                        </button>
                        <button
                            type="button"
                            onClick={() => handleFilterChange('unread')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                                filter === 'unread'
                                    ? 'bg-[#252733] text-white shadow-sm'
                                    : 'text-[#9E9EA7] hover:text-white'
                            }`}
                        >
                            {t('Unread . {n}', { n: unreadCount })}
                        </button>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    disabled={unreadCount === 0}
                    className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-medium transition border border-[#2A2B35] text-indigo-400 hover:bg-[#1E202B] hover:text-indigo-300 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                >
                    <svg aria-hidden="true" className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L7 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M22 10l-7.5 7.5L13 16" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {t('Mark all as read')}
                </button>
            </header>

            <div className="flex-1 flex flex-col">
                {loading && (
                    <div className="flex-1 flex items-center justify-center text-xs text-[#9E9EA7] py-16">
                        {t('Loading notification...')}
                    </div>
                )}

                {!loading && error && (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-xs text-[#9E9EA7] py-16 px-4 space-y-3">
                        <p>{error}</p>
                        <button
                            type="button"
                            onClick={() => setReloadKey((key) => key + 1)}
                            className="px-3 py-1.5 rounded-md border border-[#2A2B35] text-indigo-400 hover:bg-[#1E202B] hover:text-indigo-300 font-medium cursor-pointer"
                        >
                            {t('Retry')}
                        </button>
                    </div>
                )}

                {!loading && !error && notifications.length === 0 && (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-xs text-[#6E7080] py-16 px-4 gap-2">
                        <svg aria-hidden="true" className="w-8 h-8 text-[#3F404E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M10.268 21a2 2 0 0 0 3.464 0" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>{filter === 'unread' ? t('No unread notifications') : t('No notifications yet')}</span>
                    </div>
                )}

                {!loading && !error && todayNotifications.length > 0 && (
                    <div>
                        <SectionLabel label="TODAY" />
                        <div className="divide-y divide-[#2A2B35]/70">{todayNotifications.map(renderNotification)}</div>
                    </div>
                )}

                {!loading && !error && earlierNotifications.length > 0 && (
                    <div>
                        <SectionLabel label="EARLIER" withTopBorder={todayNotifications.length > 0} />
                        <div className="divide-y divide-[#2A2B35]/70">{earlierNotifications.map(renderNotification)}</div>
                    </div>
                )}
            </div>

            {!loading && !error && totalPages > 1 && (
                <nav aria-label="Notifications pagination" className="mt-auto px-4 sm:px-6 py-3.5 border-t border-[#2A2B35] bg-[#14151C] flex flex-col sm:flex-row items-center justify-between gap-3">
                    <span className="text-xs text-[#9E9EA7]">
                        {t('Showing {start}-{end} of {total}', {
                            start: showingStart,
                            end: showingEnd,
                            total: totalNotifications,
                        })}
                    </span>

                    <div className="flex flex-wrap items-center justify-center gap-1">
                        <button
                            type="button"
                            onClick={() => handlePageChange(safePage - 1)}
                            disabled={safePage <= 1}
                            className="px-2.5 py-1.5 rounded-md text-xs font-medium transition border border-[#2A2B35] text-gray-300 hover:bg-[#252733] hover:text-white disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                        >
                            {t('Previous')}
                        </button>

                        {pageNumbers.map((item, idx) =>
                            item === 'ellipsis' ? (
                                <span key={`ellipsis-${idx}`} className="px-2 text-xs text-[#5D5E6B] select-none">
                                    ...
                                </span>
                            ) : (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => handlePageChange(item)}
                                    aria-current={item === safePage ? 'page' : undefined}
                                    className={`min-w-[28px] px-2 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                                        item === safePage
                                            ? 'bg-[#252733] text-white border border-[#353744]/60'
                                            : 'text-gray-400 hover:text-gray-200 hover:bg-[#252733]/50 border border-transparent'
                                    }`}
                                >
                                    {item}
                                </button>
                            )
                        )}

                        <button
                            type="button"
                            onClick={() => handlePageChange(safePage + 1)}
                            disabled={safePage >= totalPages}
                            className="px-2.5 py-1.5 rounded-md text-xs font-medium transition border border-[#2A2B35] text-gray-300 hover:bg-[#252733] hover:text-white disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                        >
                            {t('Next')}
                        </button>
                    </div>
                </nav>
            )}
        </section>
    )
}