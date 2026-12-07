import { useState, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { getAuthHeaders } from '../utils/authToken';
import { Send, User as UserIcon, Shield, Check, CheckCheck } from 'lucide-react';
import { getConversationId } from '../utils/chatUtils';

const ChatPanel = ({ patientRecord }) => {
    const { user } = useAuth();
    const socket = useSocket();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [receiver, setReceiver] = useState('Doctor'); // 'Doctor' or 'Admin'
    const messagesEndRef = useRef(null);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    // The conversation ID binds the current user and the target (Either the specific doctor or the generic admin)
    const targetId = receiver === 'Doctor' 
        ? (patientRecord?.primaryDoctor?._id || 'unassigned_doctor') 
        : 'system_admin_id';

    const activeConversationId = getConversationId(user?._id, targetId);

    // Fetch history
    useEffect(() => {
        if (!activeConversationId) return;

        const fetchMessages = async () => {
            try {
                const res = await fetch(`${API_URL}/api/chat/${activeConversationId}`, {
                    headers: getAuthHeaders()
                });
                if (res.ok) {
                    const data = await res.json();
                    setMessages(data);
                }
                
                // Mark incoming as read
                fetch(`${API_URL}/api/chat/${activeConversationId}/read`, {
                    method: 'PUT',
                    headers: getAuthHeaders()
                }).catch(e => console.error(e));

            } catch (err) {
                console.error("Failed to fetch chat history");
            }
        };

        fetchMessages();

        // Join the conversation room over sockets
        if (socket) {
            socket.emit('join_chat', activeConversationId);
        }
    }, [activeConversationId, socket]);

    // Listen for new messages
    useEffect(() => {
        if (!socket) return;
        
        const handleReceive = (message) => {
            if (message.conversationId === activeConversationId) {
                setMessages(prev => [...prev, message]);
            }
        };

        socket.on('receive_message', handleReceive);
        return () => {
            socket.off('receive_message', handleReceive);
        };
    }, [socket, activeConversationId]);

    // Scroll tracking
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim() || !user || (!patientRecord && user.role !== 'Patient')) return;

        // No change logic-wise, just ensure it uses the computed activeConversationId
        const targetModel = receiver === 'Doctor' ? 'User' : 'Admin';

        const messageData = {
            conversationId: activeConversationId,
            senderId: user._id,
            senderModel: user.role === 'Patient' ? 'Patient' : 'User',
            receiverId: targetId,
            receiverModel: targetModel,
            content: input
        };

        try {
            const res = await fetch(`${API_URL}/api/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                },
                body: JSON.stringify(messageData)
            });

            if (res.ok) {
                const savedMsg = await res.json();
                socket.emit('send_message', savedMsg);
                setInput('');
            }
        } catch (err) {
            console.error("Failed to send message", err);
        }
    };

    return (
        <div className="flex flex-col h-[500px] bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
            {/* Header / Selector */}
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex gap-2">
                <button
                    onClick={() => setReceiver('Doctor')}
                    className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-widest transition-all ${receiver === 'Doctor' ? 'bg-[#34495E] text-white shadow-md shadow-blue-100' : 'bg-white text-slate-500 hover:bg-slate-100'}`}
                >
                    <UserIcon size={16} /> Assigned Doctor
                </button>
                <button
                    onClick={() => setReceiver('Admin')}
                    className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-widest transition-all ${receiver === 'Admin' ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-500 hover:bg-slate-100'}`}
                >
                    <Shield size={16} /> Admin Support
                </button>
            </div>

            {/* Message Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400">
                        <p className="text-xs font-bold uppercase tracking-widest">No messages yet</p>
                        <p className="text-[10px] mt-1">Start the conversation</p>
                    </div>
                ) : (
                    messages.map((m, i) => {
                        const isMe = m.senderId === user?._id;
                        const status = m.status || 'sent';
                        
                        return (
                            <div key={i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[75%] rounded-2xl p-4 flex flex-col gap-1 shadow-sm ${isMe ? 'bg-[#34495E] text-white rounded-tr-sm shadow-blue-200' : 'bg-white border border-slate-100 text-slate-800 rounded-tl-sm shadow-slate-200/50'}`}>
                                    <p className="text-sm font-medium leading-relaxed">{m.content}</p>
                                    
                                    <div className={`flex items-center justify-end gap-1.5 mt-1 ${isMe ? 'text-blue-200' : 'text-slate-400'}`}>
                                        <span className="text-[9px] font-bold uppercase tracking-widest opacity-80">
                                            {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'}
                                        </span>
                                        {isMe && (
                                            <div className="flex items-center" title={`Status: ${status}`}>
                                                {status === 'read' ? (
                                                    <CheckCheck size={14} className="text-emerald-300 drop-shadow-sm" />
                                                ) : status === 'delivered' ? (
                                                    <CheckCheck size={14} className="opacity-70" />
                                                ) : (
                                                    <Check size={14} className="opacity-70" />
                                                )}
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

            {/* Input Form */}
            <form onSubmit={handleSend} className="p-4 bg-white border-t border-slate-100 flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={`Message ${receiver}...`}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-[#34495E] transition-colors text-sm font-semibold text-slate-800 placeholder:text-slate-400"
                />
                <button 
                    type="submit"
                    disabled={!input.trim()}
                    className="bg-[#34495E] text-white p-3 rounded-xl disabled:opacity-50 hover:bg-blue-600 transition-colors shadow-md shadow-blue-100 flex items-center justify-center w-14"
                >
                    <Send size={18} />
                </button>
            </form>
        </div>
    );
};

export default ChatPanel;
