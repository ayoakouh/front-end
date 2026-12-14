import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ConversationListPane from '../components/chat/ConversationListPane'
import { conversationName } from '../utils/conversationName'
import MessageBubble, { type ChatMessage } from '../components/chat/MessageBubble'
import MessageComposer from '../components/chat/MessageComposer'
import TypingIndicator from '../components/chat/TypingIndicator'
import { useTypingEmitter, useTypingUsers } from '../hooks/useTyping'
import { chatApi } from '../api/chatApi'
import { socketManager } from '../api/socket'
import { useOnlineUsers } from '../api/presence'
import type { ConversationResponse, MessageResponse } from '../types/api'
import { useAuth } from '../api/api'
import { useI18n } from '../i18n'
import { devError } from '../utils/devLog'

// What the server pushes on `message:new` and returns in the send ack.
type ServerMessage = MessageResponse & { client_id?: string | null; sender_username?: string | null }

type SendAck =
    | { ok: true; message: ServerMessage }
    | { ok: false; code?: string; detail?: string }

// Inbox page size (the server allows up to 100 per request).
const CONVERSATIONS_PAGE_SIZE = 30
const MAX_CONVERSATIONS_PAGE = 100

function byRecentActivity(a: ConversationResponse, b: ConversationResponse): number {
    return Date.parse(b.updated_at) - Date.parse(a.updated_at) || b.id - a.id
}

// Insert or replace one conversation, keeping the server's order (newest activity first).
function upsertConversation(prev: ConversationResponse[], conv: ConversationResponse): ConversationResponse[] {
    return [conv, ...prev.filter((c) => c.id !== conv.id)].sort(byRecentActivity)
}

type UnreadUpdate = { conversation_id?: number; user_id?: number; unread_count?: number }
type MessageErrorPayload = { detail?: string; client_id?: string | null }

function newClientId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

// Put a server-confirmed message into the list: replace the optimistic copy
// (matched by client_id) or append it, never duplicate it.
function upsertServerMessage(prev: ChatMessage[], msg: ServerMessage): ChatMessage[] {
    const confirmed: ChatMessage = { ...msg, status: undefined, error: undefined }
    if (msg.client_id) {
        const i = prev.findIndex((m) => m.status !== undefined && m.client_id === msg.client_id)
        if (i >= 0) {
            if (prev.some((m) => m.id === msg.id)) return prev.filter((_, j) => j !== i)
            const next = [...prev]
            next[i] = confirmed
            return next
        }
    }
    if (prev.some((m) => m.id === msg.id)) return prev
    return [...prev, confirmed]
}

export default function MessagesPage() {
    const { t } = useI18n()
    const user = useAuth()
    const messagesContainerRef = useRef<HTMLDivElement>(null)
    const onlineUsers = useOnlineUsers()
    const [searchParams] = useSearchParams()
    const currentUserId = user?.id ?? null
    const [conversations, setConversations] = useState<ConversationResponse[]>([])
    const urlConvId = Number(searchParams.get('conversation'))
    const urlConversationId = Number.isInteger(urlConvId) && urlConvId > 0 ? urlConvId : null
    const [pickedConversation, setPickedConversation] = useState<{ from: number | null; id: number | null } | null>(null)
    const selectedConversationId =
        pickedConversation?.from === urlConversationId ? pickedConversation.id : urlConversationId
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [sendError, setSendError] = useState<string | null>(null)
    const [connected, setConnected] = useState(socketManager.isConnected())
    const joinedConversationId = useRef<number | null>(null)
    const conversationsRef = useRef<ConversationResponse[]>([])
    const [hasMoreConversations, setHasMoreConversations] = useState(false)
    const [loadingMoreConversations, setLoadingMoreConversations] = useState(false)
    const [conversationsLoaded, setConversationsLoaded] = useState(false)
    // Conversation ids already fetched one by one (or being fetched), so a 403/404 is not retried in a loop.
    const requestedConversationIds = useRef<Set<number>>(new Set())
    const isFailed = user?.interview_status === 'failed'
    // Typing indicator: what we send, and who else is typing in the open conversation.
    const typingEmitter = useTypingEmitter(isFailed ? null : selectedConversationId)
    const typingUserIds = useTypingUsers(selectedConversationId, currentUserId)

    // (Re)load the top of the inbox. Keeps as many rows as are already shown (up to the
    // server's max page) so a refresh does not collapse pages the user has loaded.
    const loadConversations = useCallback(() => {
        const wanted = Math.min(
            MAX_CONVERSATIONS_PAGE,
            Math.max(CONVERSATIONS_PAGE_SIZE, conversationsRef.current.length)
        )
        chatApi
            .fetchConversations(wanted, 0)
            .then((page) => {
                setConversations(page)
                setHasMoreConversations(page.length === wanted)
                setConversationsLoaded(true)
            })
            .catch((err) => devError('Could not load conversations:', err))
    }, [])

    const loadMoreConversations = useCallback(() => {
        setLoadingMoreConversations(true)
        chatApi
            .fetchConversations(CONVERSATIONS_PAGE_SIZE, conversationsRef.current.length)
            .then((page) => {
                setConversations((prev) => {
                    const known = new Set(prev.map((c) => c.id))
                    return [...prev, ...page.filter((c) => !known.has(c.id))]
                })
                setHasMoreConversations(page.length === CONVERSATIONS_PAGE_SIZE)
            })
            .catch((err) => devError('Could not load more conversations:', err))
            .finally(() => setLoadingMoreConversations(false))
    }, [])

    // Fetch one conversation that is not in the loaded pages (new chat, old chat
    // opened by URL) instead of reloading the whole inbox.
    const ensureConversation = useCallback((conversationId: number) => {
        if (conversationsRef.current.some((c) => c.id === conversationId)) return
        if (requestedConversationIds.current.has(conversationId)) return
        requestedConversationIds.current.add(conversationId)
        chatApi
            .fetchConversation(conversationId)
            .then((conv) => setConversations((prev) => upsertConversation(prev, conv)))
            .catch((err) => devError('Could not load conversation:', err))
            .finally(() => requestedConversationIds.current.delete(conversationId))
    }, [])

    useEffect(() => {
        conversationsRef.current = conversations
    }, [conversations])

    useEffect(() => {
        if (currentUserId === null) return
        loadConversations()
    }, [currentUserId, loadConversations])

    // Live updates. message:new is delivered to every participant (not only to
    // the open conversation), so the matching row is patched in place here.
    useEffect(() => {
        if (currentUserId === null) return
        socketManager.connect()

        const handleNewMessage = (msg: ServerMessage) => {
            if (!msg || typeof msg.conversation_id !== 'number') return
            const isOpen = msg.conversation_id === joinedConversationId.current
            const fromMe = msg.sender_id === currentUserId

            if (isOpen) {
                setMessages((prev) => upsertServerMessage(prev, msg))
                if (!fromMe) {
                    // Persist the read receipt so it survives a reload.
                    socketManager.emit('message:read', {
                        conversation_id: msg.conversation_id,
                        last_message_id: msg.id,
                    })
                }
            }

            if (!conversationsRef.current.some((c) => c.id === msg.conversation_id)) {
                // A conversation that is not on the loaded pages: fetch just that one
                // (its last message and unread count already include this message).
                ensureConversation(msg.conversation_id)
                return
            }
            setConversations((prev) => {
                const index = prev.findIndex((c) => c.id === msg.conversation_id)
                if (index < 0) return prev
                const current = prev[index]
                const updated: ConversationResponse = {
                    ...current,
                    last_message: msg.content,
                    updated_at: msg.created_at ?? current.updated_at,
                    unread_count: isOpen || fromMe ? current.unread_count : current.unread_count + 1,
                }
                // Most recent conversation first, like the server orders them.
                return [updated, ...prev.slice(0, index), ...prev.slice(index + 1)]
            })
        }

        const handleUnreadUpdate = (payload: UnreadUpdate) => {
            if (payload?.user_id !== currentUserId || typeof payload.conversation_id !== 'number') return
            const count = typeof payload.unread_count === 'number' ? payload.unread_count : 0
            setConversations((prev) =>
                prev.map((c) => (c.id === payload.conversation_id ? { ...c, unread_count: count } : c))
            )
        }

        const handleNewConversation = (payload: { conversation_id?: number }) => {
            if (typeof payload?.conversation_id === 'number') ensureConversation(payload.conversation_id)
        }

        const handleConnect = () => {
            setConnected(true)
            const openId = joinedConversationId.current
            if (openId === null) return
            socketManager.emit('conversation:join', { conversation_id: openId })
            // Catch up on anything that arrived while the connection was down,
            // keeping our own unsent / failed bubbles.
            chatApi
                .fetchMessages(openId)
                .then((history) => {
                    if (joinedConversationId.current !== openId) return
                    setMessages((prev) => [...history, ...prev.filter((m) => m.status !== undefined)])
                })
                .catch((err) => devError('Could not reload messages:', err))
            loadConversations()
        }

        const handleDisconnect = () => setConnected(false)

        const handleMessageError = (payload: MessageErrorPayload) => {
            const detail = payload?.detail || t('Message could not be sent.')
            if (payload?.client_id) {
                // The ack handler marks that bubble as failed; nothing else to do.
                return
            }
            setSendError(detail)
        }

        socketManager.on('message:new', handleNewMessage)
        socketManager.on('unread:update', handleUnreadUpdate)
        socketManager.on('conversation:new', handleNewConversation)
        socketManager.on('connect', handleConnect)
        socketManager.on('disconnect', handleDisconnect)
        socketManager.on('message:error', handleMessageError)
        return () => {
            socketManager.off('message:new', handleNewMessage)
            socketManager.off('unread:update', handleUnreadUpdate)
            socketManager.off('conversation:new', handleNewConversation)
            socketManager.off('connect', handleConnect)
            socketManager.off('disconnect', handleDisconnect)
            socketManager.off('message:error', handleMessageError)
        }
    }, [currentUserId, t, loadConversations, ensureConversation])

    // A conversation selected by URL (?conversation=ID) may be older than the loaded pages.
    useEffect(() => {
        if (!conversationsLoaded || selectedConversationId === null) return
        ensureConversation(selectedConversationId)
    }, [conversationsLoaded, selectedConversationId, ensureConversation])

    useEffect(() => {
        if (selectedConversationId === null) return
        joinedConversationId.current = selectedConversationId
        socketManager.emit('conversation:join', { conversation_id: selectedConversationId })
        chatApi
            .fetchMessages(selectedConversationId)
            .then((history) => {
                // GET .../messages also writes the read receipts server-side.
                setMessages(history)
                setConversations((prev) =>
                    prev.map((c) => (c.id === selectedConversationId ? { ...c, unread_count: 0 } : c))
                )
                window.dispatchEvent(new CustomEvent('messages:updated'))
            })
            .catch((err) => devError('Could not load messages:', err))
        return () => {
            joinedConversationId.current = null
            socketManager.emit('conversation:leave', { conversation_id: selectedConversationId })
            setMessages([])
            setSendError(null)
        }
    }, [selectedConversationId])

    useEffect(() => {
        const el = messagesContainerRef.current
        if (el) el.scrollTop = el.scrollHeight
    }, [messages.length, selectedConversationId])

    // Optimistic send with a server ack. The bubble shows "Sending..." until the
    // server confirms; on no ack / offline / rejection it turns into a failed
    // bubble with Retry and Delete, so nothing is ever lost silently.
    const deliver = useCallback(
        async (conversationId: number, content: string, clientId: string) => {
            const markFailed = (error: string) =>
                setMessages((prev) =>
                    prev.map((m) =>
                        m.client_id === clientId && m.status !== undefined ? { ...m, status: 'failed', error } : m
                    )
                )
            try {
                const ack = await socketManager.emitWithAck<SendAck>('message:send', {
                    conversation_id: conversationId,
                    content,
                    client_id: clientId,
                })
                if (ack?.ok) {
                    if (joinedConversationId.current === conversationId) {
                        setMessages((prev) => upsertServerMessage(prev, ack.message))
                    }
                } else {
                    markFailed(ack?.detail ? t(ack.detail) : t('Message could not be sent.'))
                }
            } catch (err) {
                const offline = err instanceof Error && err.message === 'offline'
                markFailed(
                    offline
                        ? t("You're offline. Message not sent.")
                        : t('No response from the server. Message not sent.')
                )
            }
        },
        [t]
    )

    const handleSend = (text: string) => {
        if (selectedConversationId === null || currentUserId === null) return
        setSendError(null)
        const clientId = newClientId()
        const optimistic: ChatMessage = {
            id: -Date.now(),
            conversation_id: selectedConversationId,
            sender_id: currentUserId,
            content: text,
            created_at: new Date().toISOString(),
            client_id: clientId,
            status: 'sending',
        }
        setMessages((prev) => [...prev, optimistic])
        void deliver(selectedConversationId, text, clientId)
    }

    const handleRetry = (msg: ChatMessage) => {
        if (!msg.client_id) return
        setMessages((prev) =>
            prev.map((m) => (m.client_id === msg.client_id ? { ...m, status: 'sending', error: undefined } : m))
        )
        // Same client_id: if the first attempt actually reached the server, it
        // answers with that message instead of storing a duplicate.
        void deliver(msg.conversation_id, msg.content, msg.client_id)
    }

    const handleDiscard = (msg: ChatMessage) => {
        setMessages((prev) => prev.filter((m) => !(m.client_id === msg.client_id && m.status !== undefined)))
    }

    if (!user) return <p className="p-6 text-sm text-text-secondary">{t('Sign in to view messages.')}</p>

    const selectedConversation = conversations.find((c) => c.id === selectedConversationId)
    const conversationTitle = selectedConversation ? conversationName(selectedConversation, currentUserId, t) : null
    const otherParticipants = selectedConversation
        ? selectedConversation.participants.filter((p) => p.user_id !== currentUserId)
        : []
    const isPeerOnline = otherParticipants.some((p) => onlineUsers.has(p.user_id))
    const conversationMessages = messages.filter((msg) => msg.conversation_id === selectedConversationId)
    const typingNames = typingUserIds.map(
        (id) => otherParticipants.find((p) => p.user_id === id)?.username ?? t('Someone')
    )

    return (
        <div className="flex flex-col md:flex-row h-[calc(100vh-4rem)] overflow-hidden -mx-4 sm:-mx-6">
            <div
                className={`${selectedConversationId ? 'hidden md:block' : 'flex-1 md:flex-none'} w-full md:w-80 h-full overflow-y-auto shrink-0 min-h-0 border-b md:border-b-0 md:border-e border-border-subtle`}
            >
                <ConversationListPane
                    conversations={conversations}
                    currentUserId={currentUserId}
                    selectedConversationId={selectedConversationId}
                    onSelectConversation={(id) => setPickedConversation({ from: urlConversationId, id })}
                    hasMore={hasMoreConversations}
                    loadingMore={loadingMoreConversations}
                    onLoadMore={loadMoreConversations}
                />
            </div>
            <div
                className={`${selectedConversationId ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 min-h-0 flex-col h-full bg-bg-surface`}
            >
                <div className="p-4 shrink-0 border-b border-border-subtle bg-bg-elevated flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                        <button
                            type="button"
                            onClick={() => setPickedConversation({ from: urlConversationId, id: null })}
                            aria-label={t('Back to conversations')}
                            className="md:hidden p-1.5 -ms-1.5 rounded-md text-text-secondary hover:text-text-primary hover:bg-bg-elevated cursor-pointer"
                        >
                            <svg className="w-4 h-4 rtl:rotate-180" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <h1 className="text-sm font-semibold text-text-primary truncate">
                            {conversationTitle ?? t('Select a conversation')}
                        </h1>
                    </div>
                    {selectedConversation && otherParticipants.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary shrink-0">
                            <span
                                className={`w-2 h-2 rounded-full ${isPeerOnline ? 'bg-emerald-400' : 'bg-[#5D5E6B]'}`}
                                aria-hidden="true"
                            />
                            {isPeerOnline ? t('Online') : t('Offline')}
                        </span>
                    )}
                </div>

                {!connected && selectedConversationId && (
                    <div className="px-4 py-2 shrink-0 text-xs font-medium text-amber-900 dark:text-amber-300 bg-amber-500/10 border-b border-amber-500/35 dark:border-amber-500/20">
                        {t('Connection lost. Reconnecting... Messages cannot be sent until the connection is back.')}
                    </div>
                )}

                <div ref={messagesContainerRef} className="flex-1 min-h-0 p-4 overflow-y-auto space-y-3">
                    {conversationMessages.map((msg) => (
                        <MessageBubble
                            key={msg.client_id ?? msg.id}
                            message={msg}
                            isCurrentUser={msg.sender_id === currentUserId}
                            onRetry={handleRetry}
                            onDiscard={handleDiscard}
                        />
                    ))}
                    {conversationMessages.length === 0 && (
                        <div className="text-center text-xs text-text-muted py-8">
                            {t('NO messages yet. Start the conversation!')}
                        </div>
                    )}
                </div>

                {sendError && (
                    <div className="px-4 py-2 shrink-0 text-xs text-red-700 dark:text-red-400 bg-red-500/10 border-t border-red-500/30 dark:border-red-500/20">
                        {sendError}
                    </div>
                )}

                {selectedConversationId && <TypingIndicator names={typingNames} />}

                {selectedConversationId && (
                    <div className="shrink-0">
                        {isFailed ? (
                            <div className="p-4 border-t border-border-subtle bg-bg-elevated text-xs font-medium text-amber-900 dark:text-amber-300 text-center">
                                {t('Read-only mode: pass the verification interview to send messages.')}
                            </div>
                        ) : (
                            <MessageComposer
                                key={selectedConversationId}
                                onSendMessage={handleSend}
                                onTyping={typingEmitter.ping}
                                onStopTyping={typingEmitter.stop}
                            />
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}