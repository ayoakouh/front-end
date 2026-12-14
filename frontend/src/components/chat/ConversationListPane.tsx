import { useState } from "react";
import ConversationItem from "./ConversationItem";
import type { ConversationResponse } from "../../types/api";
import { useI18n } from "../../i18n";
import { useOnlineUsers } from "../../api/presence";
import { conversationName } from "../../utils/conversationName";


type ConversationListPaneProps = {
    conversations: ConversationResponse[]
    currentUserId: number | null
    selectedConversationId: number | null
    onSelectConversation: (id: number) => void
    // Paging: the inbox is loaded one page at a time.
    hasMore?: boolean
    loadingMore?: boolean
    onLoadMore?: () => void
}

export default function ConversationListPane({ conversations, currentUserId, selectedConversationId, onSelectConversation, hasMore = false, loadingMore = false, onLoadMore } : ConversationListPaneProps) {
    const { t } = useI18n()
    const onlineUsers = useOnlineUsers()
    const [searchQuery, setSearchQuery] = useState('')

    const filteredConversations = conversations.filter((conversation) => conversationName(conversation, currentUserId, t).toLowerCase().includes(searchQuery.toLowerCase()))


    return (
        <div className="flex flex-col h-full bg-bg-surface p-4">
            <div className="mb-4">
                <input 
                    type="text"
                    placeholder={t('Search conversations...')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-bg-elevated border border-border-subtle text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-brand"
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
                        <div className="text-center text-xs text-text-muted py-8">
                            {conversations.length === 0 ? t("No conversations yet") : t("No conversation found")}
                        </div>
                    )}
                {
                    hasMore && onLoadMore && (
                        <button
                            type="button"
                            onClick={onLoadMore}
                            disabled={loadingMore}
                            className="w-full mt-2 py-2 rounded-md text-xs text-text-secondary hover:text-text-primary hover:bg-bg-elevated disabled:opacity-60 cursor-pointer"
                        >
                            {loadingMore ? t("Loading...") : t("Load more")}
                        </button>
                    )}
            </div>
        </div>
    )
}