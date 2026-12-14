import { client } from "./client";

import type {
    ConversationResponse,
    MessageResponse,
    ConversationCreate,
    NotificationResponse,
    PaginatedNotificationsResponse,
    MarkAllNotificationsReadResponse,
} from "../types/api";


export const chatApi = {

    // The inbox is paged (newest activity first); the server caps limit at 100.
    fetchConversations: (limit = 30, offset = 0) =>
        client.get<ConversationResponse[]>(`/chat/conversations?limit=${limit}&offset=${offset}`),

    // Total unread messages for the sidebar badge, without loading the inbox.
    fetchUnreadCount: () =>
        client.get<{ unread_count: number }>('/chat/unread-count'),

    fetchConversation: (id: number) =>
        client.get<ConversationResponse>(`/chat/conversations/${id}`),

    fetchMessages: (conversationId: number, limit = 50, offset = 0) =>
        client.get<MessageResponse[]>(`/chat/conversations/${conversationId}/messages?limit=${limit}&offset=${offset}`),

    createConversation: (payload: ConversationCreate) =>
        client.post<ConversationResponse>('/chat/conversations', payload),

    markNotificationAsRead: (notificationId: number) =>
        client.post<NotificationResponse>(`/chat/notifications/${notificationId}/read`),

    markAllNotificationsAsRead: () =>
        client.post<MarkAllNotificationsReadResponse>('/chat/notifications/read-all'),

    fetchNotifications: (page = 1, limit = 10, unreadOnly = false) =>
        client.get<PaginatedNotificationsResponse>(
            `/chat/notifications?page=${page}&limit=${limit}&unread_only=${unreadOnly}`
        ),
}