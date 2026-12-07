import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, X, User, MessageCircle, Clock, Check, CheckCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { getAuthHeaders } from '../utils/authToken';
import { getConversationId } from '../utils/chatUtils';

const ChatWindow = ({ receiverId, receiverName, onClose }) => {
    const { user } = useAuth();
    const socket = useSocket();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const messagesEndRef = useRef(null);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;
    const activeConversationId = getConversationId(user?._id, receiverId);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await fetch(`${API_URL}/api/chat/${activeConversationId}`, {
                    headers: getAuthHeaders()
                });
                const data = await res.json();
                if (Array.isArray(data)) {
                    setMessages(data);
                }
                setLoading(false);
                setTimeout(scrollToBottom, 100);

                // Mark as read
                fetch(`${API_URL}/api/chat/${activeConversationId}/read`, {
                    method: 'PUT',
                    headers: getAuthHeaders()
                }).catch(e => console.error(e));

            } catch (err) {
                console.error("Failed to fetch chat history", err);
                setLoading(false);
            }
        };

        fetchHistory();

        if (socket) {
            const handleReceive = (msg) => {
                if (msg.conversationId === activeConversationId) {
                    setMessages(prev => [...prev, msg]);
                    setTimeout(scrollToBottom, 50);
                }
            };
            socket.on('receive_message', handleReceive);
            return () => socket.off('receive_message', handleReceive);
        }
    }, [activeConversationId, socket, API_URL]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !socket || !user) return;

        const messageData = {
            conversationId: activeConversationId,
            senderId: user._id,
            senderModel: user.role === 'Patient' ? 'Patient' : 'User',
            receiverId,
            receiverModel: 'User', // Usually chatting with a User (Doctor/Admin) in this window
            content: newMessage
        };

        try {
            const res = await fetch(`${API_URL}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                body: JSON.stringify(messageData)
            });

            if (res.ok) {
                const savedMsg = await res.json();
                socket.emit('send_message', savedMsg);
                setMessages(prev => [...prev, savedMsg]);
                setNewMessage('');
                setTimeout(scrollToBottom, 50);
            }
        } catch (err) {
            console.error("Failed to send message", err);
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="flex flex-col h-full bg-white shadow-xl border border-[#34495E]/15 overflow-hidden"
        >
            {/* Header */}
            <div className="px-5 py-4 bg-[#DCECF5] text-[#34495E] flex justify-between items-center border-b border-[#34495E]/10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white border border-[#34495E]/10 rounded-[12px] flex items-center justify-center font-bold text-base text-[#34495E]">
                        {receiverName?.[0] || 'U'}
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-[#34495E] leading-tight">{receiverName || 'Support'}</h3>
                        <p className="text-[11px] font-medium text-[#64748B]">
                            {receiverName?.toLowerCase().includes('admin') ? 'System Support' : 'Care Team'}
                        </p>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="p-2 hover:bg-white/70 text-[#34495E] rounded-full transition-colors"
                    aria-label="Close chat"
                >
                    <X size={18} />
                </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F7F5EF] custom-scrollbar">
                {loading ? (
                    <div className="h-full flex items-center justify-center text-[#64748B] font-semibold text-xs">
                        Loading messages...
                    </div>
                ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-[#64748B] space-y-3">
                        <MessageCircle size={36} className="opacity-30" />
                        <p className="text-xs font-medium">No messages yet. Start the conversation.</p>
                    </div>
                ) : (
                    messages.map((msg, idx) => {
                        const isMe = msg.senderId === user._id;
                        const status = msg.status || (msg.read ? 'read' : 'sent');
                        return (
                            <div key={msg._id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] px-4 py-3 rounded-[14px] shadow-xs relative group
                                    ${isMe ? 'bg-[#34495E] text-white rounded-br-none' : 'bg-[#DDE9DC] text-[#34495E] border border-[#34495E]/10 rounded-bl-none'}`}>
                                    <p className="text-sm font-medium leading-relaxed">{msg.content || msg.message}</p>
                                    <div className={`mt-1 flex items-center gap-1.5 opacity-75 text-[10px] font-medium
                                        ${isMe ? 'justify-end text-white' : 'justify-start text-[#64748B]'}`}>
                                        <span>{new Date(msg.createdAt || msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        {isMe && (
                                            <div className="flex items-center">
                                                {status === 'read' ? <CheckCheck size={12} className="text-[#DDE9DC]" /> : <Check size={12} />}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={handleSendMessage} className="p-3.5 bg-white border-t border-[#34495E]/10 flex gap-2">
                <input 
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 px-4 py-2.5 bg-[#F7F5EF] border border-[#34495E]/15 rounded-[12px] outline-none focus:border-[#34495E] transition-all font-medium text-[#34495E] text-sm"
                />
                <button 
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="p-2.5 bg-[#34495E] text-white rounded-[12px] hover:bg-[#2a3b4d] disabled:opacity-50 transition-all active:scale-95"
                    aria-label="Send message"
                >
                    <Send size={18} />
                </button>
            </form>
        </motion.div>
    );
};

export default ChatWindow;
