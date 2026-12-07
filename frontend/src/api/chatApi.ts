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

    fetchConversations: () =>
        client.get<ConversationResponse[]>('/chat/conversations'),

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