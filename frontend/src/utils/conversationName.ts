import type { ConversationResponse } from '../types/api'

export function conversationName(
  conversation: ConversationResponse,
  currentUserId: number | null,
  t: (text: string, vars?: Record<string, string | number>) => string,
) {
  const others = conversation.participants.filter((participant) => participant.user_id != currentUserId)

  const names = others.map((participant) => participant.username).filter(Boolean)
  return names.length > 0 ? names.join(', ') : t('Conversation {id}', { id: conversation.id })
}
