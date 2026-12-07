import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);
    const { user } = useAuth();
    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    useEffect(() => {
        if (user) {
            const token = user?.token;
            // Initialize socket with reconnection logic and JWT Auth
            const newSocket = io(API_URL, {
                auth: { token },
                extraHeaders: {
                    'ngrok-skip-browser-warning': 'true',
                },
                reconnection: true,
                reconnectionAttempts: Infinity,
                reconnectionDelay: 2000,
                rejectUnauthorized: false 
            });

            newSocket.on('connect', () => {
                console.log('🔌 Connected to Socket.io server (Authenticated)');
            });

            newSocket.io.on('reconnect', () => {
                console.log('🔄 Reconnected, requesting state resync...');
                newSocket.emit("resync_request");
            });

            newSocket.on('connect_error', (err) => {
                console.error('Socket connection error:', err.message);
            });

            setSocket(newSocket);

            // Heartbeat to keep connection alive
            const heartbeat = setInterval(() => {
                if (newSocket.connected) {
                    newSocket.emit('ping');
                }
            }, 30000);

            return () => {
                clearInterval(heartbeat);
                newSocket.disconnect();
            };
        }
    }, [user, API_URL]);

    return (
        <SocketContext.Provider value={socket}>
            {children}
        </SocketContext.Provider>
    );
};
