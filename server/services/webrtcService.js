import SOCKET_EVENTS from '../constants/socketEvents.js';
import socketService from './socketService.js';
import { updateVisitStatus } from './appointmentService.js';

let activeCalls = new Set(); // Track active videoRoomIds or unique call identifiers

export const getActiveCallCount = () => activeCalls.size;

export const handleSignaling = (socket) => {
    socket.on(SOCKET_EVENTS.CALL_USER, (data) => {
        console.log(`📞 Call from ${data.from} to ${data.userToCall}`);
        
        // Notify appointment started in DB if appointmentId is present
        if (data.appointmentId) {
            updateVisitStatus(data.appointmentId, 'in_progress', data.initiatorId)
                .catch(err => console.error('Error updating visit status:', err.message));
        }

        socketService.sendToUser(data.userToCall, SOCKET_EVENTS.CALL_USER, {
            signal: data.signalData,
            from: data.from,
            name: data.name,
            appointmentId: data.appointmentId,
            patientModelId: data.patientModelId
        });
    });

    socket.on(SOCKET_EVENTS.ANSWER_CALL, (data) => {
        console.log(`✅ Call accepted from ${socket.id} to ${data.to}`);
        if (data.room) activeCalls.add(data.room);
        socketService.sendToUser(data.to, SOCKET_EVENTS.CALL_ACCEPTED, data.signal);
    });

    socket.on(SOCKET_EVENTS.CALL_REJECTED, (data) => {
        console.log(`❌ Call rejected to ${data.to}`);
        socketService.sendToUser(data.to, SOCKET_EVENTS.CALL_REJECTED, null);
    });

    socket.on(SOCKET_EVENTS.CALL_ENDED, (data) => {
        const target = data.to || data.room;
        console.log(`🛑 Call ended for ${target}`);
        
        if (data.appointmentId) {
            updateVisitStatus(data.appointmentId, 'completed', data.userId)
                .catch(err => console.error('Error closing visit:', err.message));
        }

        if (data.to) {
            socketService.sendToUser(data.to, SOCKET_EVENTS.CALL_ENDED, null);
        } else if (data.room) {
            socketService.broadcastToRoom(data.room, SOCKET_EVENTS.CALL_ENDED, null);
        }
    });
};
