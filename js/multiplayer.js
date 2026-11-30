/**
 * TRUCO BRASIL — REIS DA MESA
 * js/multiplayer.js — Arquitetura de Rede e Fallback Offline
 */

export class MultiplayerManager {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.currentRoom = null;
        this.listeners = new Map();
        this.serverUrl = null;
    }

    /**
     * Tenta conexão com servidor WebSocket / Socket.IO
     */
    async connect(url = 'ws://localhost:3000') {
        this.serverUrl = url;

        return new Promise((resolve) => {
            try {
                if (typeof window.io !== 'undefined') {
                    // Socket.IO
                    this.socket = window.io(url, {
                        transports: ['websocket'],
                        timeout: 3000,
                        reconnection: false
                    });

                    this.socket.on('connect', () => {
                        this.isConnected = true;
                        this.emit('connection_changed', { connected: true });
                        resolve({ success: true });
                    });

                    this.socket.on('connect_error', () => {
                        this.isConnected = false;
                        this.emit('connection_changed', { connected: false, reason: 'Servidor offline' });
                        resolve({ success: false, reason: 'Não foi possível conectar ao servidor' });
                    });

                    this.socket.on('game_event', (data) => {
                        this.emit('game_event', data);
                    });
                } else {
                    // Fallback nativo: quando não há servidor WebSocket ativo no ambiente
                    this.isConnected = false;
                    resolve({
                        success: false,
                        reason: 'Modo Offline Ativo. Partidas locais com inteligência artificial operando perfeitamente!'
                    });
                }
            } catch (e) {
                this.isConnected = false;
                resolve({ success: false, reason: e.message });
            }
        });
    }

    disconnect() {
        if (this.socket) {
            try {
                this.socket.disconnect();
            } catch (e) {}
            this.socket = null;
        }
        this.isConnected = false;
        this.currentRoom = null;
    }

    createRoom(roomName = 'Mesa de Truco') {
        if (!this.isConnected) {
            return {
                success: false,
                offline: true,
                message: 'Servidor multiplayer não encontrado. Você está jogando no modo offline local!'
            };
        }

        const roomCode = 'TRUCO-' + Math.floor(1000 + Math.random() * 9000);
        this.currentRoom = roomCode;
        this.socket.emit('create_room', { code: roomCode, name: roomName });
        return { success: true, roomCode };
    }

    joinRoom(roomCode) {
        if (!this.isConnected) {
            return {
                success: false,
                offline: true,
                message: 'Servidor multiplayer não encontrado. Modo offline ativo com IA!'
            };
        }

        this.currentRoom = roomCode;
        this.socket.emit('join_room', { code: roomCode });
        return { success: true, roomCode };
    }

    sendGameAction(action, payload) {
        if (this.isConnected && this.socket) {
            this.socket.emit('action', { room: this.currentRoom, action, payload });
        }
    }

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    emit(event, data) {
        const cbs = this.listeners.get(event);
        if (cbs) {
            for (const cb of cbs) cb(data);
        }
    }
}
