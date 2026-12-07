import { useState } from "react";
import ConversationItem from "./ConversationItem";
import type { ConversationResponse } from "../../types/api";
import { useI18n } from "../../i18n";
import { useOnlineUsers } from "../../api/presence";


type ConversationListPaneProps = {
    conversations: ConversationResponse[]
    currentUserId: number | null
    selectedConversationId: number | null
    onSelectConversation: (id: number) => void
}

export function conversationName(
    conversation: ConversationResponse,
    currentUserId: number | null,
    t: (text: string, vars?: Record<string, string | number>) => string,
)
{
    const others = conversation.participants.filter((participant) => participant.user_id != currentUserId)

    const names = others.map((participant) => participant.username).filter(Boolean)
    return names.length > 0 ? names.join(", ") : t('Conversation {id}', { id: conversation.id })
}




export default function ConversationListPane({ conversations, currentUserId, selectedConversationId, onSelectConversation } : ConversationListPaneProps) {
    const { t } = useI18n()
    const onlineUsers = useOnlineUsers()
    const [searchQuery, setSearchQuery] = useState('')

    const filteredConversations = conversations.filter((conversation) => conversationName(conversation, currentUserId, t).toLowerCase().includes(searchQuery.toLowerCase()))


    return (
        <div className="flex flex-col h-full bg-[#14151C] p-4">
            <div className="mb-4">
                <input 
                    type="text"
                    placeholder={t('Search conversations...')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-[#1a1b22] border border-[#2a2b35] text-sm text-[#F4F4F7] placeholder-[#5D5E6B] focus:outline-none focus:border-[#6C63FF]"
                />
            </div>
            <div className="flex-1 overflow-y-auto space-y-1">
                {
                    filteredConversations.map((conversation) => {
                        const otherParticipants = conversation.participants.filter(
                            (participant) => participant.user_id !== currentUserId
                        )
                        const isAnyOtherOnline = otherParticipants.some((participant) =>
                            onlineUsers.has(participant.user_id)
                        )
                        return (
                            <ConversationItem
                                key={conversation.id}
                                name={conversationName(conversation, currentUserId, t)}
                                lastMessage={conversation.last_message}
                                unreadCount={conversation.unread_count}
                                updatedAt={new Date(conversation.updated_at).toLocaleDateString(undefined, {month: "short", day: "numeric"})}
                                isSelected={selectedConversationId === conversation.id}
                                online={otherParticipants.length > 0 ? isAnyOtherOnline : undefined}
                                onSelect={() => onSelectConversation(conversation.id)}
                            />
                        )
                    })}
                {
                    filteredConversations.length === 0 && (
                        <div className="text-center text-xs text-[#5D5E6B] py-8">
                            {conversations.length === 0 ? t("No conversations yet") : t("No conversation found")}
                        </div>
                    )}
            </div>
        </div>
    )
}