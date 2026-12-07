import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, X, AlertTriangle, CheckCircle, Volume2 } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

// ───────── Keyword banks ─────────
const EN_KEYWORDS = [
    "help", "help me", "emergency", "doctor",
    "i need help", "call doctor", "i need a doctor",
    "sos", "save me", "please help", "urgent"
];
const HI_KEYWORDS = ["madad", "doctor bulao", "help karo", "bachao", "madad karo"];
const ALL_KEYWORDS = [...EN_KEYWORDS, ...HI_KEYWORDS];

// ───────── Audio feedback ─────────
const speak = (text) => {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        window.speechSynthesis.speak(utterance);
    }
};

// ───────── Main Component ─────────
const VoiceAssistant = ({ patientId, patientName, bedNumber }) => {
    const socket = useSocket();

    const [isListening, setIsListening] = useState(false);
    const [status, setStatus] = useState('idle'); // idle | listening | detected | confirming | triggered
    const [transcript, setTranscript] = useState('');
    const [showConfirm, setShowConfirm] = useState(false);
    const [sosCooldown, setSosCooldown] = useState(false);
    const [cooldownRemaining, setCooldownRemaining] = useState(0);
    const [error, setError] = useState(null);
    const [autoConfirmCountdown, setAutoConfirmCountdown] = useState(null);
    const [lang, setLang] = useState('en-US');

    const recognitionRef = useRef(null);
    const cooldownTimerRef = useRef(null);
    const autoConfirmTimerRef = useRef(null);
    const autoConfirmIntervalRef = useRef(null);
    const lastTriggerRef = useRef(0);

    // ── Check browser support
    const isSupported = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;

    // ── SOS trigger function
    const triggerSOS = useCallback((detectedTranscript) => {
        if (!socket || !patientId) return;

        socket.emit('patient_sos', {
            patientId,
            patientName,
            bedNumber,
            source: 'voice',
            transcript: detectedTranscript
        });

        setStatus('triggered');
        setShowConfirm(false);
        lastTriggerRef.current = Date.now();

        // Audio feedback
        speak("Help is on the way. Please stay calm. Emergency services have been notified.");

        // Cooldown activation (30 seconds)
        setSosCooldown(true);
        setCooldownRemaining(30);
        cooldownTimerRef.current = setInterval(() => {
            setCooldownRemaining(prev => {
                if (prev <= 1) {
                    clearInterval(cooldownTimerRef.current);
                    setSosCooldown(false);
                    setStatus(isListening ? 'listening' : 'idle');
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    }, [socket, patientId, patientName, bedNumber, isListening]);

    // ── Show confirmation modal with 5s auto-confirm
    const handleVoiceTrigger = useCallback((detectedTranscript) => {
        if (sosCooldown) return;
        if (Date.now() - lastTriggerRef.current < 30000) return;

        setTranscript(detectedTranscript);
        setStatus('detected');
        setShowConfirm(true);
        setAutoConfirmCountdown(5);

        // Auto-confirm countdown
        autoConfirmIntervalRef.current = setInterval(() => {
            setAutoConfirmCountdown(prev => {
                if (prev <= 1) {
                    clearInterval(autoConfirmIntervalRef.current);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        // Auto-confirm after 5 seconds
        autoConfirmTimerRef.current = setTimeout(() => {
            triggerSOS(detectedTranscript);
        }, 5000);
    }, [sosCooldown, triggerSOS]);

    // ── Cancel confirmation
    const handleCancel = () => {
        clearTimeout(autoConfirmTimerRef.current);
        clearInterval(autoConfirmIntervalRef.current);
        setShowConfirm(false);
        setAutoConfirmCountdown(null);
        setStatus(isListening ? 'listening' : 'idle');
        setTranscript('');
    };

    // ── Confirm SOS manually
    const handleConfirm = () => {
        clearTimeout(autoConfirmTimerRef.current);
        clearInterval(autoConfirmIntervalRef.current);
        setAutoConfirmCountdown(null);
        triggerSOS(transcript);
    };

    // ── Start / stop recognition
    const startListening = useCallback(() => {
        if (!isSupported) {
            setError('Voice recognition is not supported in this browser.');
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = lang;
        recognition.maxAlternatives = 3;

        recognition.onstart = () => {
            setStatus('listening');
            setError(null);
        };

        recognition.onresult = (event) => {
            const lastResult = event.results[event.results.length - 1];
            const confidence = lastResult[0].confidence;

            // ── False-positive protection: confidence threshold
            if (confidence < 0.55) return;

            const detectedText = lastResult[0].transcript.toLowerCase().trim();

            // ── Ignore very short / noise fragments
            if (detectedText.split(' ').length < 1 || detectedText.length < 3) return;

            const matched = ALL_KEYWORDS.some(kw => detectedText.includes(kw));
            if (matched) {
                handleVoiceTrigger(detectedText);
            }
        };

        recognition.onerror = (e) => {
            if (e.error === 'no-speech') return; // benign
            if (e.error === 'aborted') return;
            setError(`Mic error: ${e.error}`);
        };

        recognition.onend = () => {
            // Auto-restart if still in listening mode
            if (recognitionRef.current && isListening) {
                try { recognition.start(); } catch (_) {}
            }
        };

        recognitionRef.current = recognition;
        try { recognition.start(); } catch (e) {
            setError('Could not start voice recognition. Check microphone permissions.');
        }
    }, [isSupported, lang, isListening, handleVoiceTrigger]);

    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            recognitionRef.current.onend = null; // prevent auto-restart
            recognitionRef.current.stop();
            recognitionRef.current = null;
        }
        setStatus('idle');
    }, []);

    // ── Toggle
    const toggleListening = () => {
        if (isListening) {
            setIsListening(false);
            stopListening();
        } else {
            setIsListening(true);
        }
    };

    // ── Effect: start/stop based on isListening flag
    useEffect(() => {
        if (isListening) {
            startListening();
        } else {
            stopListening();
        }
        return () => stopListening();
    }, [isListening]); // eslint-disable-line

    // ── Cleanup on unmount
    useEffect(() => {
        return () => {
            stopListening();
            clearInterval(cooldownTimerRef.current);
            clearTimeout(autoConfirmTimerRef.current);
            clearInterval(autoConfirmIntervalRef.current);
        };
    }, []); // eslint-disable-line

    if (!isSupported) return null;

    return (
        <>
            {/* ── Main Panel ── */}
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className={`w-full rounded-[2rem] border p-6 transition-all duration-300 shadow-sm relative overflow-hidden
                    ${status === 'triggered' ? 'bg-emerald-50 border-emerald-200' :
                      status === 'detected' ? 'bg-amber-50 border-amber-200' :
                      isListening ? 'bg-[#DCECF5]/60 border-blue-200' :
                      'bg-white border-slate-100'}`}
            >
                {/* Animated listening ring */}
                {isListening && status === 'listening' && (
                    <div className="absolute top-4 right-4 w-3 h-3">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75 animate-ping" />
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-[#DCECF5]0" />
                    </div>
                )}

                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className={`p-3 rounded-2xl transition-colors ${
                            isListening ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400'
                        }`}>
                            {isListening ? <Mic size={20} className="animate-pulse" /> : <MicOff size={20} />}
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Voice SOS Assist</p>
                            <p className={`text-sm font-bold transition-colors ${
                                status === 'triggered' ? 'text-emerald-600' :
                                status === 'detected' ? 'text-amber-600' :
                                isListening ? 'text-blue-600' : 'text-slate-600'
                            }`}>
                                {status === 'triggered' ? '✅ Alert Dispatched' :
                                 status === 'detected' ? '⚠️ Voice Alert Detected' :
                                 isListening ? 'Listening for distress commands...' :
                                 'Voice assist is disabled'}
                            </p>
                        </div>
                    </div>

                    {/* Lang selector */}
                    {!isListening && (
                        <select
                            value={lang}
                            onChange={e => setLang(e.target.value)}
                            className="text-[10px] font-bold text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none cursor-pointer uppercase"
                        >
                            <option value="en-US">EN-US</option>
                            <option value="en-IN">EN-IN</option>
                            <option value="hi-IN">हिंदी</option>
                        </select>
                    )}
                </div>

                {/* Cooldown bar */}
                {sosCooldown && (
                    <div className="mb-4">
                        <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cooldown Active</span>
                            <span className="text-[10px] font-black text-slate-500">{cooldownRemaining}s</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <motion.div
                                className="h-full bg-gradient-to-r from-red-400 to-amber-400 rounded-full"
                                initial={{ width: '100%' }}
                                animate={{ width: `${(cooldownRemaining / 30) * 100}%` }}
                                transition={{ duration: 1, ease: 'linear' }}
                            />
                        </div>
                    </div>
                )}

                {/* Error */}
                {error && (
                    <p className="text-[10px] text-red-500 font-bold mb-3 bg-red-50 px-3 py-2 rounded-xl border border-red-100">
                        {error}
                    </p>
                )}

                {/* Toggle button */}
                <button
                    onClick={toggleListening}
                    disabled={sosCooldown}
                    className={`w-full py-3.5 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2
                        ${sosCooldown ? 'bg-slate-100 text-slate-300 cursor-not-allowed' :
                          isListening ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 hover:bg-blue-700' :
                          'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'}`}
                >
                    {isListening ? <><MicOff size={16} /> Stop Listening</> : <><Mic size={16} /> Enable Voice Assist</>}
                </button>

                {/* Keyword hint */}
                {isListening && (
                    <p className="mt-3 text-[9px] text-center text-slate-400 font-bold uppercase tracking-widest">
                        Say: "help", "emergency", "doctor", "I need help"
                    </p>
                )}
            </motion.div>

            {/* ── Confirmation Modal ── */}
            <AnimatePresence>
                {showConfirm && (
                    <motion.div
                        key="sos-confirm-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998] flex items-center justify-center p-4"
                    >
                        <motion.div
                            key="sos-confirm-modal"
                            initial={{ scale: 0.8, opacity: 0, y: 40 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.8, opacity: 0, y: 40 }}
                            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                            className="bg-white rounded-[2.5rem] p-10 max-w-md w-full shadow-[0_30px_80px_rgba(0,0,0,0.25)] border-4 border-red-100 relative overflow-hidden"
                        >
                            {/* Auto-confirm progress ring */}
                            <div className="absolute top-6 right-6 w-12 h-12 flex items-center justify-center">
                                <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 44 44">
                                    <circle cx="22" cy="22" r="18" fill="none" stroke="#fee2e2" strokeWidth="3" />
                                    <motion.circle
                                        cx="22" cy="22" r="18" fill="none"
                                        stroke="#ef4444" strokeWidth="3"
                                        strokeDasharray={`${2 * Math.PI * 18}`}
                                        strokeDashoffset={`${2 * Math.PI * 18 * ((5 - (autoConfirmCountdown ?? 5)) / 5)}`}
                                        strokeLinecap="round"
                                        transition={{ duration: 1, ease: 'linear' }}
                                    />
                                </svg>
                                <span className="text-sm font-black text-red-600 relative z-10">{autoConfirmCountdown}</span>
                            </div>

                            {/* Icon */}
                            <div className="w-20 h-20 bg-red-50 border-4 border-red-100 rounded-[1.5rem] flex items-center justify-center mx-auto mb-6">
                                <AlertTriangle size={40} className="text-red-500 animate-pulse" />
                            </div>

                            <h2 className="text-2xl font-black text-slate-800 text-center mb-2">Distress Detected</h2>
                            <p className="text-slate-500 font-bold text-xs text-center uppercase tracking-widest mb-6">
                                Voice command recognized
                            </p>

                            {/* Transcript */}
                            <div className="bg-red-50 border border-red-100 rounded-2xl p-4 mb-6 flex items-start gap-3">
                                <Volume2 size={16} className="text-red-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-1">Transcript</p>
                                    <p className="text-red-700 font-bold italic">"{transcript}"</p>
                                </div>
                            </div>

                            <p className="text-center text-slate-500 text-sm mb-8">
                                Do you want to call <span className="font-black text-red-600">emergency assistance</span>?<br />
                                <span className="text-xs text-slate-400">Auto-confirming in {autoConfirmCountdown}s if no response</span>
                            </p>

                            <div className="flex gap-4">
                                <button
                                    onClick={handleCancel}
                                    className="flex-1 py-4 bg-slate-100 text-slate-700 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-slate-200 transition-all flex items-center justify-center gap-2"
                                >
                                    <X size={16} /> Cancel
                                </button>
                                <button
                                    onClick={handleConfirm}
                                    className="flex-1 py-4 bg-red-500 text-white rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-red-600 transition-all shadow-xl shadow-red-200 flex items-center justify-center gap-2"
                                >
                                    <CheckCircle size={16} /> YES, SEND SOS
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default VoiceAssistant;
