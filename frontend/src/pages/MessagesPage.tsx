import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ConversationListPane, { conversationName } from '../components/chat/ConversationListPane'
import MessageBubble from '../components/chat/MessageBubble'
import MessageComposer from '../components/chat/MessageComposer'
import { chatApi } from '../api/chatApi'
import { socketManager } from '../api/socket'
import { useOnlineUsers } from '../api/presence'
import type { ConversationResponse, MessageResponse } from '../types/api'
import { useAuth } from '../api/api'
import { useI18n } from '../i18n'

export default function MessagesPage() {
    const { t } = useI18n()
    const user = useAuth()
    const messagesContainerRef = useRef<HTMLDivElement>(null)
    const onlineUsers = useOnlineUsers()
    const [searchParams] = useSearchParams()
    const currentUserId = user?.id ?? null
    const [conversations, setConversations] = useState<ConversationResponse[]>([])
    const initialConvId = Number(searchParams.get('conversation'))
    const [selectedConversationId, setSelectedConversationId] = useState<number | null>(
        Number.isInteger(initialConvId) && initialConvId > 0 ? initialConvId : null
    )
    const [messages, setMessages] = useState<MessageResponse[]>([])
    const [sendError, setSendError] = useState<string | null>(null)
    const joinedConversationId = useRef<number | null>(null)
    const isFailed = user?.interview_status === 'failed'

    useEffect(() => {
        const paramId = Number(searchParams.get('conversation'))
        if (Number.isInteger(paramId) && paramId > 0) {
            setSelectedConversationId(paramId)
        }
    }, [searchParams])

    useEffect(() => {
        if (currentUserId === null) return
        chatApi.fetchConversations().then(setConversations).catch(console.error)
    }, [currentUserId])

    useEffect(() => {
        if (currentUserId === null) return
        socketManager.connect()
        const handleNewMessage = (newMessage: MessageResponse) => {
            const isOpen = newMessage.conversation_id === joinedConversationId.current
            if (isOpen) setMessages((prev) => (prev.some((m) => m.id === newMessage.id) ? prev : [...prev, newMessage]))
            chatApi.fetchConversations().then(setConversations).catch(console.error)
        }
        const handleNewConversation = () => {
            chatApi.fetchConversations().then(setConversations).catch(console.error)
        }
        const handleConnect = () => {
            if (joinedConversationId.current !== null) {
                socketManager.emit('conversation:join', { conversation_id: joinedConversationId.current })
            }
        }
        const handleMessageError = (payload: { detail?: string }) => {
            setSendError(payload?.detail || t('Read-only mode: pass the verification interview to send messages.'))
        }
        socketManager.on('message:new', handleNewMessage)
        socketManager.on('conversation:new', handleNewConversation)
        socketManager.on('connect', handleConnect)
        socketManager.on('message:error', handleMessageError)
        return () => {
            socketManager.off('message:new', handleNewMessage)
            socketManager.off('conversation:new', handleNewConversation)
            socketManager.off('connect', handleConnect)
            socketManager.off('message:error', handleMessageError)
        }
    }, [currentUserId, t])

    useEffect(() => {
        if (selectedConversationId === null) return
        joinedConversationId.current = selectedConversationId
        socketManager.emit('conversation:join', { conversation_id: selectedConversationId })
        chatApi
            .fetchMessages(selectedConversationId)
            .then((history) => {
                setMessages(history)
                chatApi
                    .fetchConversations()
                    .then((convs) => {
                        setConversations(convs)
                        window.dispatchEvent(new CustomEvent('messages:updated'))
                    })
                    .catch(console.error)
            })
            .catch(console.error)
        return () => {
            joinedConversationId.current = null
            socketManager.emit('conversation:leave', { conversation_id: selectedConversationId })
            setMessages([])
        }
    }, [selectedConversationId])

    useEffect(() => {
        const el = messagesContainerRef.current
        if (el) el.scrollTop = el.scrollHeight
    }, [messages.length, selectedConversationId])

    if (!user) return <p className="p-6 text-sm text-[#9E9EA7]">{t('Sign in to view messages.')}</p>

    const selectedConversation = conversations.find((c) => c.id === selectedConversationId)
    const conversationTitle = selectedConversation ? conversationName(selectedConversation, currentUserId, t) : null
    const otherParticipants = selectedConversation
        ? selectedConversation.participants.filter((p) => p.user_id !== currentUserId)
        : []
    const isPeerOnline = otherParticipants.some((p) => onlineUsers.has(p.user_id))
    const conversationMessages = messages.filter((msg) => msg.conversation_id === selectedConversationId)

    return (
        <div className="flex flex-col md:flex-row h-[calc(100vh-4rem)] overflow-hidden -mx-4 sm:-mx-6">
            <div
                className={`${selectedConversationId ? 'hidden md:block' : 'flex-1 md:flex-none'} w-full md:w-80 h-full overflow-y-auto shrink-0 min-h-0 border-b md:border-b-0 md:border-e border-[#2A2B35]`}
            >
                <ConversationListPane
                    conversations={conversations}
                    currentUserId={currentUserId}
                    selectedConversationId={selectedConversationId}
                    onSelectConversation={setSelectedConversationId}
                />
            </div>
            <div
                className={`${selectedConversationId ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 min-h-0 flex-col h-full bg-[#14151C]`}
            >
                <div className="p-4 shrink-0 border-b border-[#2A2B35] bg-[#1A1B22] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSelectedConversationId(null)}
                            aria-label={t('Back to conversations')}
                            className="md:hidden p-1.5 -ms-1.5 rounded-md text-[#9E9EA7] hover:text-[#F4F4F7] hover:bg-[#23242E] cursor-pointer"
                        >
                            <svg className="w-4 h-4 rtl:rotate-180" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <h1 className="text-sm font-semibold text-[#F4F4F7] truncate">
                            {conversationTitle ?? t('Select a conversation')}
                        </h1>
                    </div>
                    {selectedConversation && otherParticipants.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#9E9EA7] shrink-0">
                            <span
                                className={`w-2 h-2 rounded-full ${isPeerOnline ? 'bg-emerald-400' : 'bg-[#5D5E6B]'}`}
                                aria-hidden="true"
                            />
                            {isPeerOnline ? t('Online') : t('Offline')}
                        </span>
                    )}
                </div>

                <div ref={messagesContainerRef} className="flex-1 min-h-0 p-4 overflow-y-auto space-y-3">
                    {conversationMessages.map((msg) => (
                        <MessageBubble key={msg.id} message={msg} isCurrentUser={msg.sender_id === currentUserId} />
                    ))}
                    {conversationMessages.length === 0 && (
                        <div className="text-center text-xs text-[#5D5E6B] py-8">
                            {t('NO messages yet. Start the conversation!')}
                        </div>
                    )}
                </div>

                {sendError && (
                    <div className="px-4 py-2 shrink-0 text-xs text-red-400 bg-red-500/10 border-t border-red-500/20">
                        {sendError}
                    </div>
                )}

                {selectedConversationId && (
                    <div className="shrink-0">
                        {isFailed ? (
                            <div className="p-4 border-t border-[#2A2B35] bg-[#1A1B22] text-xs text-amber-300 text-center">
                                {t('Read-only mode: pass the verification interview to send messages.')}
                            </div>
                        ) : (
                            <MessageComposer
                                onSendMessage={(text) => {
                                    setSendError(null)
                                    socketManager.emit('message:send', {
                                        conversation_id: selectedConversationId,
                                        content: text,
                                    })
                                }}
                            />
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}