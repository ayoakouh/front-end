import { useSyncExternalStore } from 'react'
import { api } from './api'
import { socketManager } from './socket'

let onlineUserIds = new Set<number>()
const listeners = new Set<() => void>()

function emitChange() {
    listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

function getSnapshot(): ReadonlySet<number> {
    return onlineUserIds
}

function setOnlineIds(ids: number[]) {
    onlineUserIds = new Set(ids)
    emitChange()
}

function updateUserOnline(userId: number, online: boolean) {
    const has = onlineUserIds.has(userId)
    if (online === has) return
    const next = new Set(onlineUserIds)
    if (online) {
        next.add(userId)
    } else {
        next.delete(userId)
    }
    onlineUserIds = next
    emitChange()
}

export function startPresence(currentUserId: number): () => void {
    let active = true

    socketManager.connect()

    const handleSnapshot = (payload: { online_user_ids?: unknown }) => {
        if (!active || !Array.isArray(payload?.online_user_ids)) return
        const ids = payload.online_user_ids.filter((id): id is number => typeof id === 'number')
        setOnlineIds(ids)
    }

    const handleUpdate = (payload: { user_id?: unknown; online?: unknown }) => {
        if (!active) return
        if (typeof payload?.user_id === 'number' && typeof payload?.online === 'boolean') {
            updateUserOnline(payload.user_id, payload.online)
        }
    }

    const handleConnect = () => {
        if (!active) return
        updateUserOnline(currentUserId, true)
        socketManager.emit('presence:sync', {})
    }

    socketManager.on('presence:snapshot', handleSnapshot)
    socketManager.on('presence:update', handleUpdate)
    socketManager.on('connect', handleConnect)

    if (socketManager.isConnected()) {
        handleConnect()
    }

    // Hydrate immediately via REST in case socket handshake is still completing.
    api('/chat/presence')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
            if (!active || !Array.isArray(data?.online_user_ids)) return
            const ids = data.online_user_ids.filter((id: unknown): id is number => typeof id === 'number')
            if (!ids.includes(currentUserId)) ids.push(currentUserId)
            setOnlineIds(ids)
        })
        .catch(() => { /* socket snapshot will still populate presence */ })

    return () => {
        active = false
        socketManager.off('presence:snapshot', handleSnapshot)
        socketManager.off('presence:update', handleUpdate)
        socketManager.off('connect', handleConnect)
        socketManager.disconnect()
        onlineUserIds = new Set<number>()
        emitChange()
    }
}

export function useOnlineUsers(): ReadonlySet<number> {
    return useSyncExternalStore(subscribe, getSnapshot)
}

export function useIsOnline(userId: number | null | undefined): boolean {
    const online = useOnlineUsers()
    if (typeof userId !== 'number') return false
    return online.has(userId)
}
