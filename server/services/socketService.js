import { Server } from 'socket.io';
import SOCKET_EVENTS from '../constants/socketEvents.js';
import ChatMessage from '../models/chatMessageModel.js';

class SocketService {
    constructor() {
        this.io = null;
        this.userSocketMap = new Map(); // userId -> socketId
    }

    init(httpServer, allowedOrigins) {
        this.io = new Server(httpServer, {
            cors: {
                origin: allowedOrigins,
                methods: ["GET", "POST"],
                allowedHeaders: ["Content-Type", "Authorization", "ngrok-skip-browser-warning"],
                credentials: true
            }
        });

        this.io.on(SOCKET_EVENTS.CONNECTION, (socket) => {
            console.log('🔌 User connected:', socket.id);
            // Rooms are handled by SocketManager.js
        });

        return this.io;
    }

    getIo() {
        if (!this.io) {
            throw new Error('Socket.io not initialized');
        }
        return this.io;
    }

    sendToUser(userId, event, data) {
        if (this.io && userId) {
            // Using the standardized room structure: user:USERID
            this.io.to(`user:${userId}`).emit(event, data);
            return true;
        }
        return false;
    }

    broadcastToRoom(room, event, data) {
        this.io.to(room).emit(event, data);
    }

    getConnectedUserCount() {
        return this.userSocketMap.size;
    }

    getSocketCount() {
        return this.io?.engine.clientsCount || 0;
    }
}

export default new SocketService();
