import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Send, User, Sparkles } from 'lucide-react';
import { getAuthHeaders } from '../utils/authToken';

const MedicalAssistant = () => {
    const [messages, setMessages] = useState([
        { id: 1, sender: 'ai', text: 'Hello Doctor. I am your Gemini Medical Assistant. How can I assist you with patient data today?' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const endOfMessagesRef = useRef(null);
    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    const scrollToBottom = () => {
        endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async (e) => {
        e?.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMsg = input.trim();
        setInput('');
        setMessages(prev => [...prev, { id: Date.now(), sender: 'user', text: userMsg }]);
        setIsLoading(true);

        try {
            const res = await fetch(`${API_URL}/api/ai/chat`, {
                method: 'POST',
                headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMsg, context: 'Medical ICU Assistant' })
            });

            if (res.ok) {
                const data = await res.json();
                setMessages(prev => [...prev, { id: Date.now(), sender: 'ai', text: data.response || data.reply || 'Analysis complete.' }]);
            } else {
                setMessages(prev => [...prev, { id: Date.now(), sender: 'ai', text: 'Error connecting to Gemini Service. Please try again later.' }]);
            }
        } catch (error) {
            console.error("Assistant error:", error);
            setMessages(prev => [...prev, { id: Date.now(), sender: 'ai', text: 'Network error. Could not reach AI service.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1e293b] rounded-[40px] p-6 text-white flex flex-col border border-slate-800 shadow-2xl h-[550px] relative overflow-hidden"
        >
            <div className="absolute top-0 right-0 p-8 w-64 h-64 bg-teal-500/10 blur-3xl text-teal-500">
                <Sparkles size={120} className="opacity-20 translate-x-12 -translate-y-12" />
            </div>

            <div className="flex items-center gap-4 border-b border-slate-800 pb-4 relative z-10">
                <div className="p-3 bg-teal-500/20 text-teal-400 rounded-2xl shadow-lg shadow-teal-500/10 border border-teal-500/30">
                    <Bot size={24} />
                </div>
                <div>
                    <h3 className="text-xl font-black italic uppercase tracking-tighter">Gemini Intelligence</h3>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-teal-500 mt-0.5">Online • Ready</p>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto mt-4 space-y-4 pr-2 custom-scrollbar relative z-10">
                <AnimatePresence>
                    {messages.map(msg => (
                        <motion.div 
                            key={msg.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} gap-3`}
                        >
                            {msg.sender === 'ai' && (
                                <div className="w-8 h-8 rounded-full bg-teal-900 border border-teal-500/30 text-teal-400 flex items-center justify-center shrink-0 mt-1 shadow-lg">
                                    <Bot size={14} />
                                </div>
                            )}
                            
                            <div className={`p-4 rounded-3xl max-w-[85%] text-sm leading-relaxed whitespace-pre-wrap
                                ${msg.sender === 'user' 
                                    ? 'bg-gradient-to-br from-slate-700 to-slate-800 text-white rounded-tr-sm border border-slate-600 shadow-lg' 
                                    : 'bg-[#0f172a] text-slate-300 rounded-tl-sm border border-slate-800 shadow-lg'}`}
                            >
                                {msg.text}
                            </div>
                            
                            {msg.sender === 'user' && (
                                <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-600 text-slate-400 flex items-center justify-center shrink-0 mt-1 shadow-lg">
                                    <User size={14} />
                                </div>
                            )}
                        </motion.div>
                    ))}
                    
                    {isLoading && (
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex justify-start gap-3"
                        >
                            <div className="w-8 h-8 rounded-full bg-teal-900 border border-teal-500/30 text-teal-400 flex items-center justify-center shrink-0">
                                <Bot size={14} />
                            </div>
                            <div className="p-4 rounded-3xl bg-[#0f172a] text-teal-500 rounded-tl-sm border border-slate-800 flex gap-2">
                                <motion.div animate={{ y:[0,-5,0] }} transition={{ repeat: Infinity, delay: 0 }} className="w-2 h-2 rounded-full bg-teal-500" />
                                <motion.div animate={{ y:[0,-5,0] }} transition={{ repeat: Infinity, delay: 0.1 }} className="w-2 h-2 rounded-full bg-teal-500" />
                                <motion.div animate={{ y:[0,-5,0] }} transition={{ repeat: Infinity, delay: 0.2 }} className="w-2 h-2 rounded-full bg-teal-500" />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                <div ref={endOfMessagesRef} />
            </div>

            <form onSubmit={handleSend} className="mt-4 flex items-center gap-3 relative z-10">
                <input 
                    type="text" 
                    value={input} 
                    onChange={e => setInput(e.target.value)}
                    placeholder="Ask Gemini about SpO2, Heart Rate..." 
                    className="flex-1 bg-[#0f172a] p-4 rounded-[20px] outline-none text-sm placeholder-slate-600 border border-slate-800 focus:border-teal-500/50 transition-colors font-bold text-slate-300"
                    disabled={isLoading}
                />
                <button 
                    type="submit" 
                    disabled={!input.trim() || isLoading}
                    className="p-4 bg-teal-600 text-white rounded-[20px] hover:bg-teal-500 disabled:opacity-50 disabled:hover:bg-teal-600 transition-all font-black"
                >
                    <Send size={20} />
                </button>
            </form>
        </motion.div>
    );
};

export default MedicalAssistant;
