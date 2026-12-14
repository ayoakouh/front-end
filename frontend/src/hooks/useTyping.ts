import { useCallback, useEffect, useRef, useState } from 'react'
import { socketManager } from '../api/socket'


export const TYPING_IDLE_MS = 2500

export const TYPING_KEEPALIVE_MS = 3000

export const TYPING_EXPIRE_MS = 6000

type Timer = ReturnType<typeof setTimeout>

type TypingEvent = { conversation_id?: number; user_id?: number; is_typing?: boolean }
type NewMessageEvent = { conversation_id?: number; sender_id?: number }


export function useTypingEmitter(conversationId: number | null) {
    const conversationRef = useRef<number | null>(conversationId)
    const typingRef = useRef(false)
    const lastStartRef = useRef(0)
    const idleTimerRef = useRef<Timer | null>(null)

    const stop = useCallback(() => {
        if (idleTimerRef.current) {
            clearTimeout(idleTimerRef.current)
            idleTimerRef.current = null
        }
        if (!typingRef.current) return
        typingRef.current = false
        lastStartRef.current = 0
        const id = conversationRef.current
        if (id !== null) socketManager.emit('typing:stop', { conversation_id: id })
    }, [])

    const ping = useCallback(() => {
        const id = conversationRef.current
        if (id === null) return
        const now = Date.now()
        if (!typingRef.current || now - lastStartRef.current >= TYPING_KEEPALIVE_MS) {
            typingRef.current = true
            lastStartRef.current = now
            socketManager.emit('typing:start', { conversation_id: id })
        }
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
        idleTimerRef.current = setTimeout(stop, TYPING_IDLE_MS)
    }, [stop])

    useEffect(() => {
        conversationRef.current = conversationId
        // Cleanup runs before the next effect, so stop() still sees the old id.
        return () => stop()
    }, [conversationId, stop])

    // Hiding the tab counts as stopping (the input may keep focus).
    useEffect(() => {
        const onVisibility = () => {
            if (document.visibilityState === 'hidden') stop()
        }
        document.addEventListener('visibilitychange', onVisibility)
        return () => document.removeEventListener('visibilitychange', onVisibility)
    }, [stop])

    return { ping, stop }
}

/**
 * Returns the ids of the other users currently typing in `conversationId`.
 * Ignores the current user (their other tabs are in the same room).
 * An indicator is cleared by typing:stop, by a message from that user,
 * by a socket disconnect, or after TYPING_EXPIRE_MS with no news.
 */
export function useTypingUsers(conversationId: number | null, currentUserId: number | null): number[] {
    const [state, setState] = useState<{ conversationId: number | null; userIds: number[] }>({
        conversationId: null,
        userIds: [],
    })
    const timersRef = useRef(new Map<number, Timer>())

    useEffect(() => {
        const timers = timersRef.current
        if (conversationId === null || currentUserId === null) return

        const remove = (userId: number) => {
            const timer = timers.get(userId)
            if (timer) clearTimeout(timer)
            timers.delete(userId)
            setState((prev) =>
                prev.conversationId === conversationId && prev.userIds.includes(userId)
                    ? { conversationId, userIds: prev.userIds.filter((id) => id !== userId) }
                    : prev
            )
        }

        const clearAll = () => {
            for (const timer of timers.values()) clearTimeout(timer)
            timers.clear()
            setState({ conversationId, userIds: [] })
        }

        const onTyping = (payload: TypingEvent) => {
            if (!payload || payload.conversation_id !== conversationId) return
            const userId = payload.user_id
            if (typeof userId !== 'number' || userId === currentUserId) return
            if (!payload.is_typing) {
                remove(userId)
                return
            }
            const old = timers.get(userId)
            if (old) clearTimeout(old)
            timers.set(userId, setTimeout(() => remove(userId), TYPING_EXPIRE_MS))
            setState((prev) => {
                const ids = prev.conversationId === conversationId ? prev.userIds : []
                return ids.includes(userId) ? prev : { conversationId, userIds: [...ids, userId] }
            })
        }

        const onNewMessage = (msg: NewMessageEvent) => {
            if (msg?.conversation_id === conversationId && typeof msg.sender_id === 'number') {
                remove(msg.sender_id)
            }
        }

        socketManager.on('typing', onTyping)
        socketManager.on('message:new', onNewMessage)
        socketManager.on('disconnect', clearAll)
        return () => {
            socketManager.off('typing', onTyping)
            socketManager.off('message:new', onNewMessage)
            socketManager.off('disconnect', clearAll)
            for (const timer of timers.values()) clearTimeout(timer)
            timers.clear()

            setState({ conversationId: null, userIds: [] })
        }
    }, [conversationId, currentUserId])


    return state.conversationId === conversationId ? state.userIds : []
}
