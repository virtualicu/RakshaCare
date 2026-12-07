import { handleSignaling } from '../services/webrtcService.js';
import SOCKET_EVENTS from '../constants/socketEvents.js';
import logger from '../utils/logger.js';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

class SocketManager {
    init(io) {
        this.io = io;
        
        io.use((socket, next) => {
            const token = socket.handshake.auth.token || socket.handshake.query.token;
            if (!token) {
                return next(new Error("Unauthorized: No Token Provided"));
            }
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                socket.data.user = decoded; // Contains id and role
                next();
            } catch (err) {
                logger.error(`Socket Token Verification Failed: ${err.message}`);
                return next(new Error("Unauthorized: Invalid Token"));
            }
        });

        io.on('connection', (socket) => {
            const user = socket.data.user;
            logger.info(`🔐 Socket Auth Success: ${user.id} (${user.role}) joined.`);

            // 1. Standardized Role & System Rooms (Auto-join)
            socket.join(`user:${user.id}`);
            if (user.role) {
                const roleLower = user.role.toLowerCase();
                socket.join(`role:${roleLower}`);
                
                // Patients auto-join their own telemetry room
                if (roleLower === 'patient') {
                    socket.join(`patient:${user.id}`);
                    logger.info(`🏥 Patient ${user.id} auto-joined patient:${user.id} room.`);
                }
            } else {
                logger.warn(`⚠️ User ${user.id} connected without a defined role.`);
            }

            // 2. Explicit Assignment Rooms
            socket.on('join_patient', (patientId) => {
                const room = `patient:${patientId}`;
                if (!socket.rooms.has(room)) {
                    socket.join(room);
                    logger.info(`👤 User ${user.id} [${user.role}] mapped to ${room}`);
                }
            });

            socket.on('join_patient_room', ({ patientId }) => {
                const room = `patient:${patientId}`;
                if (!socket.rooms.has(room)) {
                    socket.join(room);
                    logger.info(`👤 Room Join: ${user.id} joining telemetry for ${room}`);
                }
            });

            // 3. Resync Strategy Hook (For Phase 5)
            socket.on('resync_request', () => {
                logger.info(`🔄 Resync requested for user:${user.id}`);
                // Will emit latest vitals, alerts, and messages here later
            });

            // Chat Routing (Upgraded structure)
            socket.on('join_chat', (conversationId) => {
                socket.join(conversationId);
                logger.info(`💬 User ${user.id} joined chat room: ${conversationId}`);
            });

            socket.on('send_message', (data) => {
                const { conversationId, receiverId, content } = data;
                logger.info(`💬 Message routed from ${user.id} -> ${receiverId} [Room: ${conversationId}]`);
                
                // Broadcast to the specific conversation room
                if (conversationId) {
                    io.to(conversationId).emit('receive_message', data);
                }
                
                // Also ensure receiver gets it even if not in the room
                io.to(`user:${receiverId}`).emit('receive_message', data);
            });

            // Modern SOS Trigger (supports manual button & voice source)
            socket.on('patient_sos', ({ patientId, patientName, bedNumber, source = 'manual', transcript = null }) => {
                const trigger = source === 'voice' ? '🎙️ VOICE' : '🔴 MANUAL';
                logger.error(`🚨 SOS EMERGENCY TRIGGERED (${trigger}) BY Patient ${patientId}${transcript ? ` — "${transcript}"` : ''}`);
                
                const sosPayload = { patientId, patientName, bedNumber, source, transcript };
                const alertMessage = source === 'voice'
                    ? `Voice SOS triggered — patient said: "${transcript || 'distress phrase'}"`
                    : 'Patient manually triggered SOS Button';

                // Broadcast to standard admin and doctor role rooms
                io.to('role:admin').to('role:doctor').emit('sos_emergency_triggered', sosPayload);
                
                // Trigger standard vital alert
                io.to('role:admin').to('role:doctor').emit('vital_alert', {
                    patientId, patientName, type: 'sos_emergency',
                    message: alertMessage, severity: 'CRITICAL', source
                });
            });

            // WebRTC Signaling
            handleSignaling(socket);

            socket.on('disconnect', () => {
                 logger.info(`🔌 Socket Disconnected: ${user.id}`);
                 // Broadcast cleanup logic for VideoCall rooms handled by WebRTC service or explicit events
            });
        });
    }

    getIO() {
        return this.io;
    }
}

const socketManager = new SocketManager();
export default socketManager;
