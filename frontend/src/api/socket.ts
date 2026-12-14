import { io, Socket } from 'socket.io-client';
import { getAccessToken, tryRefresh as refreshSession } from '../api/api';
import { devLog } from '../utils/devLog';

type Listener = (data: any) => void;

// Transport-level failures: Socket.IO's own backoff handles these.
const TRANSPORT_ERRORS = new Set(['websocket error', 'xhr poll error', 'timeout']);


class SocketManager {
    private socket: Socket | null = null;
    private refreshingAuth = false;
    private authRetryUsed = false;

    // Every listener registered through on() is remembered here and attached to
    // whichever Socket instance is current. Without this, a disconnect() + new
    // socket (logout, StrictMode remount, token refresh) silently dropped the
    // handlers that pages had registered on the old instance.
    private listeners = new Map<string, Set<Listener>>();


    private createSocket(): Socket {
        const socket = io('/', {
            path: '/sockets',
            withCredentials: true,
            autoConnect: false,
            transports: ['websocket', 'polling'],
            // Dynamic auth callback ensures reconnects always use the latest access token.
            auth: (cb: (data: { token: string }) => void) =>
                cb({ token: getAccessToken() ?? '' }),
        });

        socket.on('connect', () => {
            this.authRetryUsed = false;
            devLog('[socket] connected');
        });
        socket.on('disconnect', (reason) => {
            devLog('[socket] disconnected:', reason);
            // The server kicks every socket of a user when their session changes
            // (password change, 2FA on/off, logout elsewhere). Socket.IO does not
            // reconnect by itself after a server kick, so try again once with the
            // current token: a tab that just got a new token stays live, and a tab
            // whose token is now stale gets a connect_error -> one refresh attempt,
            // then stays disconnected.
            if (reason === 'io server disconnect' && getAccessToken()) {
                this.authRetryUsed = false;
                socket.connect();
            }
        });
        socket.on('connect_error', (err) => {
            // Only log when there is something to say (the server's auth rejection
            // used to log an empty "Socket error:" line on every page load).
            if (err?.message) devLog('[socket] connect_error:', err.message);
            if (TRANSPORT_ERRORS.has(err?.message ?? '')) return;
            void this.recoverAuth();
        });

        for (const [event, callbacks] of this.listeners) {
            for (const cb of callbacks) socket.on(event, cb);
        }
        return socket;
    }

    // Auth rejection: refresh the access token and retry exactly once.
    private async recoverAuth(): Promise<void> {
        if (this.refreshingAuth || this.authRetryUsed) return;
        this.refreshingAuth = true;
        this.authRetryUsed = true;
        try {
            const refreshed = await refreshSession();
            if (refreshed && this.socket && getAccessToken()) {
                this.socket.disconnect();
                this.socket.connect();
            }
        } finally {
            this.refreshingAuth = false;
        }
    }


    /** Connects only once an access token exists, so the handshake never races auth. */
    connect(): void {
        if (!getAccessToken()) return;
        if (!this.socket) {
            this.socket = this.createSocket();
        }
        if (!this.socket.connected && !this.socket.active) {
            this.socket.connect();
        }
    }

    disconnect(): void {
        this.socket?.disconnect();
        this.socket = null;
        this.authRetryUsed = false;
    }


    /** Fire-and-forget emit. Dropped (not buffered) while disconnected. */
    emit(event: string, payload: any): void {
        if (!this.socket) this.connect();
        if (!this.socket?.connected) return;
        this.socket.emit(event, payload);
    }

    /**
     * Emit and wait for the server's acknowledgement.
     * Rejects immediately when offline (nothing is buffered, so a message is
     * never sent "later" behind the user's back) and after `timeoutMs` if the
     * server never answers.
     */
    async emitWithAck<T>(event: string, payload: any, timeoutMs = 8000): Promise<T> {
        if (!this.socket) this.connect();
        const socket = this.socket;
        if (!socket || !socket.connected) {
            throw new Error('offline');
        }
        return socket.timeout(timeoutMs).emitWithAck(event, payload) as Promise<T>;
    }


    on(event: string, callback: Listener): void {
        let set = this.listeners.get(event);
        if (!set) {
            set = new Set();
            this.listeners.set(event, set);
        }
        set.add(callback);
        this.socket?.on(event, callback);
    }


    off(event: string, callback?: Listener): void {
        if (callback) {
            this.listeners.get(event)?.delete(callback);
            this.socket?.off(event, callback);
        } else {
            this.listeners.delete(event);
            this.socket?.off(event);
        }
    }

    getSocket(): Socket | null {
        return this.socket;
    }

    isConnected(): boolean {
        return this.socket?.connected ?? false;
    }
}


export const socketManager = new SocketManager();
