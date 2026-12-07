import { io, Socket } from 'socket.io-client';
import { getAccessToken, tryRefresh as refreshSession } from '../api/api';


class SocketManager {
    private socket: Socket | null = null;
    private refreshingAuth = false;
    private lastAuthRefresh = 0;


    private createSocket(): Socket {
        const socket = io('/', {
            path: '/sockets',
            withCredentials: true,
            transports: ['websocket', 'polling'],
            // Dynamic auth callback ensures reconnects always use the latest access token.
            auth: (cb: (data: { token: string }) => void) =>
                cb({ token: getAccessToken() ?? '' }),
        });

        socket.on('connect', () => console.log('Socket connectd'));
        socket.on('disconnect', (reason) => console.log('Socket disconnected:', reason));
        socket.on('connect_error', (err) => {
            console.error('Socket error:', err.message);
            // Only refresh auth on application/auth rejections; let Socket.IO's
            // built-in backoff handle transport-level errors (e.g. websocket/poll).
            if (err.message === 'websocket error' || err.message === 'xhr poll error' || err.message === 'timeout') {
                return;
            }
            void this.recoverAuth();
        });
    return socket;
    }

    private async recoverAuth(): Promise<void> {
        if (this.refreshingAuth) return;
        if (Date.now() - this.lastAuthRefresh < 3000) return;

        this.refreshingAuth = true;
        this.lastAuthRefresh = Date.now();
        try {
            const refreshed = await refreshSession();
            if (refreshed && this.socket) {
                this.socket.disconnect();
                this.socket.connect();
            }
        } finally {
            this.refreshingAuth = false;
        }

    }


    connect(): void {
        if (!this.socket) {
            this.socket = this.createSocket();
        }
        if (!this.socket.connected) {
            this.socket.connect();
        }
    }

    disconnect(): void {
        this.socket?.disconnect();
        this.socket = null;
    }


    emit(event: string, payload: any): void {
        if (!this.socket) this.connect();
        this.socket?.emit(event, payload);
    }


    on(event: string, callback: (data: any) => void): void {
        this.socket?.on(event, callback);
    }


    off(event: string, callback?: (data: any) => void): void {
        this.socket?.off(event, callback);
    }

    getSocket(): Socket | null {
        return this.socket;
    }

    isConnected(): boolean {
        return this.socket?.connected ?? false;
    }
}


export const socketManager = new SocketManager();

