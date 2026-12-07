import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Peer from "simple-peer/simplepeer.min.js";
import {
    Phone,
    PhoneOff,
    Mic,
    MicOff,
    Video as VideoIcon,
    VideoOff,
    User,
    ShieldAlert,
    MonitorDot,
    ScreenShare,
    Maximize2,
    Minimize2,
    Settings,
    MoreVertical,
    X,
    RefreshCw,
    Terminal,
    Timer
} from "lucide-react";
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { motion, AnimatePresence } from 'framer-motion';

const CALL_STATES = {
    IDLE: 'IDLE',
    CALLING: 'CALLING',
    INCOMING: 'INCOMING',
    CONNECTING: 'CONNECTING',
    CONNECTED: 'CONNECTED',
    ENDED: 'ENDED'
};

const VideoCall = ({ patientId, targetId, incomingCall, onClose }) => {
    const { user } = useAuth();
    const socket = useSocket();

    const [callState, setCallState] = useState(CALL_STATES.IDLE);
    const [incomingCallData, setIncomingCallData] = useState(null);
    const [stream, setStream] = useState(null);
    const [micOn, setMicOn] = useState(true);
    const [cameraOn, setCameraOn] = useState(true);
    const [isSharing, setIsSharing] = useState(false);
    const [remoteName, setRemoteName] = useState("Patient");
    const [mediaError, setMediaError] = useState(null);
    const [debugLogs, setDebugLogs] = useState([]);
    const [remoteStream, setRemoteStream] = useState(null);
    const [facingMode, setFacingMode] = useState("user");
    const [callDuration, setCallDuration] = useState(0);
    const [showDebug, setShowDebug] = useState(true);

    const addLog = useCallback((msg, type = 'info') => {
        const timestamp = new Date().toLocaleTimeString();
        setDebugLogs(prev => [...prev.slice(-10), `[${timestamp}] ${type.toUpperCase()}: ${msg}`]);
        console[type === 'error' ? 'error' : 'log'](msg);
    }, []);

    // UI states
    const [pipMode, setPipMode] = useState(false);

    const myVideo = useRef();
    const userVideo = useRef();
    const connectionRef = useRef();
    const callTimeoutRef = useRef();
    const timerRef = useRef();
    const streamRef = useRef(null);
    const callStateRef = useRef(callState);

    useEffect(() => {
        streamRef.current = stream;
    }, [stream]);

    useEffect(() => {
        callStateRef.current = callState;
    }, [callState]);

    // Consultation Timer Logic
    useEffect(() => {
        if (callState === CALL_STATES.CONNECTED) {
            timerRef.current = setInterval(() => {
                setCallDuration(prev => prev + 1);
            }, 1000);
        } else {
            clearInterval(timerRef.current);
            if (callState === CALL_STATES.IDLE || callState === CALL_STATES.ENDED) {
                setCallDuration(0);
            }
        }
        return () => clearInterval(timerRef.current);
    }, [callState]);

    const formatDuration = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    // Robust STUN/TURN Config (Metered + Google Fallbacks)
    const iceServers = useMemo(() => {
        const turnUrls = (import.meta.env.VITE_TURN_URLS || '')
            .split(',')
            .map((u) => u.trim())
            .filter(Boolean);
        const turnUsername = import.meta.env.VITE_TURN_USERNAME;
        const turnCredential = import.meta.env.VITE_TURN_CREDENTIAL;

        return [
            { urls: 'stun:stun.relay.metered.ca:80' },
            { urls: 'stun:stun.l.google.com:19302' },
            ...(turnUsername && turnCredential
                ? turnUrls.map((urls) => ({
                    urls,
                    username: turnUsername,
                    credential: turnCredential,
                }))
                : []),
        ];
    }, []);

    const stopStreamTracks = useCallback((mediaStream) => {
        if (!mediaStream) return;
        mediaStream.getTracks().forEach((track) => {
            try {
                track.stop();
            } catch {
                // Ignore already-stopped tracks
            }
        });
    }, []);

    const cleanupMedia = useCallback(() => {
        clearTimeout(callTimeoutRef.current);
        clearInterval(timerRef.current);
        stopStreamTracks(streamRef.current);
        stopStreamTracks(myVideo.current?.srcObject);
        stopStreamTracks(userVideo.current?.srcObject);
        streamRef.current = null;
        setStream(null);
        setRemoteStream(null);
        setMicOn(false);
        setCameraOn(false);
        setIsSharing(false);
        if (connectionRef.current) {
            connectionRef.current.destroy();
            connectionRef.current = null;
        }
        if (myVideo.current) myVideo.current.srcObject = null;
        if (userVideo.current) userVideo.current.srcObject = null;
    }, [stopStreamTracks]);

    const getMediaDevices = useCallback(() => {
        if (!navigator.mediaDevices?.getUserMedia) {
            const reason = !window.isSecureContext
                ? "Camera/Mic requires HTTPS or localhost (insecure context)."
                : "MediaDevices API is not supported in this browser.";
            throw new Error(reason);
        }
        return navigator.mediaDevices;
    }, []);

    useEffect(() => {
        let isActive = true;
        const getMedia = async () => {
            try {
                addLog("Requesting Camera/Mic...");
                const currentStream = await getMediaDevices().getUserMedia({
                    video: true,
                    audio: true
                });
                if (!isActive) {
                    stopStreamTracks(currentStream);
                    return;
                }
                streamRef.current = currentStream;
                setStream(currentStream);
                addLog("Media acquired successfully", "info");
            } catch (err) {
                if (!isActive) return;
                addLog(`Media Error: ${err.message}`, "error");
                setMediaError(`Camera/Mic Error: ${err.message}`);
            }
        };
        getMedia();

        return () => {
            isActive = false;
            console.log("Cleaning up media tracks on unmount");
            cleanupMedia();
        };
    }, [cleanupMedia, stopStreamTracks, addLog, getMediaDevices]);

    const scrollRef = useRef(null);
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [debugLogs]);

    // Debug Panel (Rendered at the end of the JSX)
    const renderDebugPanel = () => {
        if (!showDebug) return null;
        return (
            <div
                ref={scrollRef}
                className="absolute top-24 left-6 z-[2000] w-72 max-h-56 glass-panel border-white/5 bg-black/60 backdrop-blur-xl text-[9px] text-medical-cyan font-mono p-5 rounded-3xl overflow-y-auto shadow-2xl"
            >
                <div className="flex justify-between items-center mb-3 border-b border-white/5 pb-2 sticky top-0 bg-black/20 backdrop-blur-md">
                    <p className="font-black uppercase tracking-widest text-white/50">Telemetry Stream</p>
                    <button onClick={() => setShowDebug(false)} className="hover:text-white transition-colors"><X size={10} /></button>
                </div>
                {debugLogs.map((log, i) => (
                    <div key={i} className={`mb-1.5 ${log.includes('ERROR') ? 'text-medical-critical' : ''}`}>
                        {log}
                    </div>
                ))}
            </div>
        );
    };

    const attachStreamToVideo = useCallback((videoEl, targetStream, label, onPlayed) => {
        if (!videoEl || !targetStream) return;
        if (videoEl.srcObject !== targetStream) {
            addLog(`Attaching ${label} stream to UI`);
            videoEl.srcObject = targetStream;
        }
        if (videoEl.paused) {
            videoEl.play()
                .then(() => onPlayed?.())
                .catch((e) => {
                    if (e.name !== 'AbortError') {
                        addLog(`${label} play failed: ${e.message}`, "error");
                    }
                });
        }
    }, [addLog]);

    // Reliably attach local stream
    useEffect(() => {
        if (stream && myVideo.current) {
            if (myVideo.current.srcObject !== stream) {
                const videoTrack = stream.getVideoTracks()[0];
                addLog(`Local Video: ${videoTrack?.label || 'none'} (${videoTrack?.readyState || 'unknown'})`);
            }
            attachStreamToVideo(myVideo.current, stream, 'local');
        }
    }, [stream, callState, attachStreamToVideo]); // Re-run when callState changes to ensure PiP mounting is handled

    // Reliably attach remote stream
    useEffect(() => {
        if (remoteStream && userVideo.current) {
            attachStreamToVideo(userVideo.current, remoteStream, 'remote', () => {
                addLog("Remote playback started");
            });
        }
    }, [remoteStream, callState, attachStreamToVideo]);

    useEffect(() => {
        if (incomingCall) {
            addLog(`Received incomingCall via props from: ${incomingCall.from}`);
            if (callState === CALL_STATES.IDLE) {
                addLog("Transitioning to INCOMING state from props");
                setCallState(CALL_STATES.INCOMING);
                setIncomingCallData(incomingCall);
                setRemoteName(incomingCall.name || "Remote Patient");
            } else {
                addLog(`Warning: Ignoring incomingCall prop because state is ${callState}`, "error");
            }
        }
    }, [incomingCall]);

    useEffect(() => {
        if (!socket) {
            addLog("Socket not initialized", "error");
            return;
        }

        const onConnect = () => addLog("Socket connected", "info");
        const onDisconnect = () => addLog("Socket disconnected", "error");

        if (socket.connected) onConnect();
        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);

        socket.on("callUser", (data) => {
            addLog(`Direct socket event: callUser from ${data.from}`);
            if (callState === CALL_STATES.IDLE) {
                setCallState(CALL_STATES.INCOMING);
                setIncomingCallData(data);
                setRemoteName(data.name || "Remote Patient");
            }
        });

        socket.on("callAccepted", (signal) => {
            setCallState(CALL_STATES.CONNECTING);
            if (connectionRef.current) {
                connectionRef.current.signal(signal);
            }
        });

        socket.on("callRejected", () => {
            addLog("Call was rejected by the remote user", "error");
            setMediaError("The remote user declined the consultation.");
            setTimeout(() => endCallLocally(false), 3000);
        });

        socket.on("callEnded", () => {
            addLog("Call ended by remote user");
            endCallLocally(false);
        });

        return () => {
            socket.off("connect", onConnect);
            socket.off("disconnect", onDisconnect);
            socket.off("callUser");
            socket.off("callAccepted");
            socket.off("callRejected");
            socket.off("callEnded");
        };
    }, [socket, callState]);

    const initiateCall = useCallback(() => {
        if (!stream) return;

        const finalTargetId = targetId || (user?.role === 'Patient' ? 'admin' : patientId);
        if (!finalTargetId) {
            addLog("Error: No target user ID provided for call", "error");
            return;
        }

        setCallState(CALL_STATES.CALLING);
        addLog(`Initiating peer connection to ${finalTargetId}...`);
        const peer = new Peer({
            initiator: true,
            trickle: false,
            stream: stream,
            config: { iceServers }
        });

        peer.on("signal", (data) => {
            addLog("Signal generated, emitting callUser");
            socket.emit("callUser", {
                userToCall: finalTargetId,
                signalData: data,
                from: user?._id,
                name: user?.name,
                patientModelId: patientId
            });
        });

        peer.on("stream", (newRemoteStream) => {
            addLog("Remote stream received (initiator)", "info");
            setRemoteStream(newRemoteStream);
            setCallState(CALL_STATES.CONNECTED);
        });

        peer.on("error", (err) => {
            addLog(`Peer Error: ${err.message}`, "error");
            setMediaError(`Connection Error: ${err.message}`);
            setTimeout(() => endCallLocally(), 5000);
        });

        connectionRef.current = peer;

        callTimeoutRef.current = setTimeout(() => {
            if (callState === CALL_STATES.CALLING) {
                endCallLocally();
            }
        }, 45000);
    }, [stream, patientId, socket, user, iceServers]);

    const answerCall = useCallback(() => {
        if (!stream || !incomingCallData) return;

        addLog("Answering incoming call...");
        setCallState(CALL_STATES.CONNECTING);
        const peer = new Peer({
            initiator: false,
            trickle: false,
            stream: stream,
            config: { iceServers }
        });

        peer.on("signal", (data) => {
            addLog("Signal generated, emitting answerCall");
            socket.emit("answerCall", { signal: data, to: incomingCallData.from });
        });

        peer.on("stream", (newRemoteStream) => {
            addLog("Remote stream received (answerer)", "info");
            setRemoteStream(newRemoteStream);
            setCallState(CALL_STATES.CONNECTED);
        });

        peer.signal(incomingCallData.signal);
        connectionRef.current = peer;

        peer.on("error", (err) => {
            addLog(`Peer Error: ${err.message}`, "error");
            setMediaError(`Connection Error: ${err.message}`);
            setTimeout(() => endCallLocally(), 5000);
        });
    }, [stream, incomingCallData, socket, iceServers]);

    // Auto-answer for patients
    useEffect(() => {
        if (callState === CALL_STATES.INCOMING && stream && incomingCallData && user?.role === 'Patient') {
            addLog("Auto-answering incoming call for patient...");
            answerCall();
        }
    }, [callState, stream, incomingCallData, user, answerCall, addLog]);

    const endCallLocally = (notifyRemote = true) => {
        const remoteTargetId = targetId || patientId || incomingCallData?.from;
        if (notifyRemote && remoteTargetId && socket) {
            socket.emit("callEnded", { to: remoteTargetId });
        }
        setCallState(CALL_STATES.ENDED);
        cleanupMedia();
        setTimeout(() => {
            if (typeof onClose === 'function') onClose();
        }, 2000);
    };

    const handleClose = () => {
        const remoteTargetId = targetId || patientId || incomingCallData?.from;
        if (
            remoteTargetId &&
            socket &&
            callStateRef.current !== CALL_STATES.IDLE &&
            callStateRef.current !== CALL_STATES.ENDED
        ) {
            socket.emit("callEnded", { to: remoteTargetId });
        }
        setCallState(CALL_STATES.ENDED);
        cleanupMedia();
        if (typeof onClose === 'function') onClose();
    };

    const toggleMic = () => {
        if (stream) {
            const track = stream.getAudioTracks()[0];
            track.enabled = !track.enabled;
            setMicOn(track.enabled);
        }
    };

    const toggleCamera = () => {
        if (stream) {
            const track = stream.getVideoTracks()[0];
            track.enabled = !track.enabled;
            setCameraOn(track.enabled);
        }
    };

    const switchCamera = async () => {
        if (!stream) return;
        try {
            const nextMode = facingMode === 'user' ? 'environment' : 'user';
            addLog(`Switching to ${nextMode} camera...`);

            const newStream = await getMediaDevices().getUserMedia({
                video: { facingMode: { exact: nextMode } }
            });

            const newVideoTrack = newStream.getVideoTracks()[0];
            const oldVideoTrack = stream.getVideoTracks()[0];

            if (connectionRef.current) {
                connectionRef.current.replaceTrack(oldVideoTrack, newVideoTrack, stream);
            }

            oldVideoTrack.stop();
            const newStreamCombined = new MediaStream([newVideoTrack, stream.getAudioTracks()[0]]);
            setStream(newStreamCombined);
            setFacingMode(nextMode);
            addLog("Camera switched successfully");
        } catch (err) {
            addLog(`Camera Switch Error: ${err.message}. Falling back to standard toggle.`, "warning");
            // If explicit switch fails (e.g. desktop), try just getting any secondary camera
            try {
                const devices = await getMediaDevices().enumerateDevices();
                const videoDevices = devices.filter(d => d.kind === 'videoinput');
                if (videoDevices.length > 1) {
                    // Primitive cycling
                    addLog("Cycling to next available video device...");
                }
            } catch (innerErr) {
                console.error(innerErr);
            }
        }
    };

    const shareScreen = async () => {
        try {
            if (!isSharing) {
                const screenStream = await navigator.mediaDevices.getDisplayMedia({ cursor: true });
                const screenTrack = screenStream.getVideoTracks()[0];

                if (connectionRef.current) {
                    connectionRef.current.replaceTrack(
                        stream.getVideoTracks()[0],
                        screenTrack,
                        stream
                    );
                }

                screenTrack.onended = () => {
                    setIsSharing(false);
                    if (connectionRef.current) {
                        connectionRef.current.replaceTrack(screenTrack, stream.getVideoTracks()[0], stream);
                    }
                };

                setIsSharing(true);
            } else {
                // Logic to switch back handled by onended or manual trigger
                setIsSharing(false);
            }
        } catch (err) {
            console.error("Screen share error:", err);
        }
    };

    const togglePip = () => setPipMode(!pipMode);

    return (
        <div className={`fixed inset-0 bg-slate-100 z-[1000] flex flex-col items-center justify-center overflow-hidden transition-all duration-500
            ${pipMode ? 'right-10 bottom-10 left-auto top-auto w-[400px] h-[250px] shadow-[0_20px_40px_rgba(0,0,0,0.2)] rounded-[24px] border-4 border-white' : ''}`}>

            {/* Top Bar */}
            <AnimatePresence>
                {!pipMode && (
                    <motion.div
                        initial={{ y: -100 }} animate={{ y: 0 }} exit={{ y: -100 }}
                        className="absolute top-0 inset-x-0 h-20 bg-white/90 backdrop-blur-md border-b border-slate-200 z-[1100] flex items-center justify-between px-8 shadow-sm"
                    >
                        <div className="flex items-center gap-6">
                            <div className="bg-red-100 text-red-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> Live
                            </div>
                            <div className="flex flex-col">
                                <h2 className="text-slate-800 font-bold text-lg leading-tight">Consultation: {remoteName}</h2>
                                <p className="text-xs font-medium text-slate-500">Secure Encrypted Connection</p>
                            </div>
                            {callState === CALL_STATES.CONNECTED && (
                                <div className="flex items-center gap-2 bg-[#DCECF5] px-3 py-1.5 rounded-lg border border-[#34495E]/10">
                                    <Timer size={14} className="text-[#34495E]" />
                                    <span className="text-slate-700 font-mono text-sm font-bold">{formatDuration(callDuration)}</span>
                                </div>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <button onClick={togglePip} title="Picture in Picture" className="p-2.5 bg-slate-50 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-100 transition-all"><Maximize2 size={18} /></button>
                            <button onClick={() => setShowDebug(!showDebug)} title="System Diagnostics" className={`p-2.5 rounded-xl transition-all border ${showDebug ? 'bg-[#34495E] text-white border-[#34495E] shadow-md' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}><Terminal size={18} /></button>
                            <button className="p-2.5 bg-slate-50 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-100 transition-all"><Settings size={18} /></button>
                            <button
                                onClick={handleClose}
                                className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all border border-red-100 ml-2"
                                title="Exit Consultation"
                            >
                                <X size={18} />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Stage */}
            <div className={`relative w-full h-full bg-slate-900 flex items-center justify-center`}>

                {/* Remote Stream */}
                <div className="absolute inset-0 z-0">
                    {/* Remote Video */}
                    {callState === CALL_STATES.CONNECTED && (
                        <video
                            playsInline
                            ref={userVideo}
                            autoPlay
                            className="w-full h-full bg-slate-900"
                            style={{ objectFit: 'contain' }}
                        />
                    )}
                    {/* Placeholder UI */}
                    {callState !== CALL_STATES.CONNECTED && (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500 bg-slate-100 gap-8">
                            <div className="relative">
                                <div className="w-40 h-40 bg-white rounded-full flex items-center justify-center text-slate-300 shadow-sm border border-slate-200">
                                    <User size={80} />
                                </div>
                                {callState === CALL_STATES.CALLING && (
                                    <>
                                        <div className="absolute inset-0 border-4 border-[#34495E] rounded-full animate-ping opacity-30" />
                                    </>
                                )}
                            </div>
                            <div className="text-center">
                                <p className="font-bold text-slate-700 text-lg">
                                    {callState === CALL_STATES.CALLING ? 'Calling Patient...' :
                                        callState === CALL_STATES.INCOMING ? 'Incoming Call' :
                                            mediaError ? 'Connection Interrupted' : 'Secure Call Inactive'}
                                </p>
                                {mediaError && (
                                    <p className="text-red-500 text-sm font-semibold max-w-sm mx-auto text-center mt-4 leading-relaxed bg-red-50 p-4 rounded-xl border border-red-100">
                                        Hardware Alert: {mediaError}
                                    </p>
                                )}
                            </div>
                            {callState === CALL_STATES.CALLING && (
                                <button
                                    onClick={endCallLocally}
                                    className="px-8 py-3 bg-red-50 text-red-600 rounded-xl font-bold border border-red-100 hover:bg-red-500 hover:text-white transition-all shadow-sm"
                                >
                                    Cancel Call
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Local PiP (Always visible when calling/connected) */}
                {(callState === CALL_STATES.CONNECTED || callState === CALL_STATES.CALLING) && (
                    <motion.div
                        drag={!pipMode}
                        dragConstraints={{ left: -500, right: 500, top: -500, bottom: 500 }}
                        className={`absolute z-40 bg-slate-900 rounded-2xl overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.3)] transition-all
                            ${pipMode ? 'top-4 right-4 w-32 h-24 border border-slate-700' : 'bottom-32 right-8 w-64 h-48 border-4 border-white'}`}
                    >
                        <video
                            playsInline
                            muted
                            ref={myVideo}
                            autoPlay
                            className={`w-full h-full bg-slate-800 ${facingMode === 'user' ? 'transform scale-x-[-1]' : ''}`}
                            style={{ objectFit: 'cover' }}
                        />
                        {!cameraOn && <div className="absolute inset-0 bg-slate-800 flex items-center justify-center"><VideoOff className="text-slate-500" size={32} /></div>}
                    </motion.div>
                )}

                {/* Incoming Call UI */}
                <AnimatePresence>
                    {callState === CALL_STATES.INCOMING && (
                        <motion.div
                            initial={{ y: 200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 200, opacity: 0 }}
                            className="absolute bottom-16 inset-x-8 z-[1200]"
                        >
                            <div className="max-w-md mx-auto bg-white p-8 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.15)] border border-slate-100 flex flex-col gap-8">
                                <div className="flex items-center gap-6">
                                    <div className="w-20 h-20 bg-[#DCECF5] rounded-full flex items-center justify-center text-[#34495E]">
                                        <Phone size={36} className="animate-bounce" />
                                    </div>
                                    <div className="text-left">
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="w-2 h-2 bg-[#34495E] rounded-full animate-ping" />
                                            <p className="text-[#34495E] font-bold text-xs">Incoming Call</p>
                                        </div>
                                        <h3 className="text-2xl font-bold text-slate-800">{remoteName}</h3>
                                    </div>
                                </div>
                                <div className="flex gap-4">
                                    {user?.role === 'Patient' ? (
                                        <div className="flex-1 py-4 bg-slate-50 text-slate-500 font-bold rounded-xl text-center border border-slate-200 animate-pulse">
                                            Auto-Connecting to Doctor...
                                        </div>
                                    ) : (
                                        <>
                                            <button onClick={endCallLocally} className="flex-1 py-4 bg-slate-50 text-slate-600 font-bold rounded-xl hover:bg-slate-100 transition-all border border-slate-200">Decline</button>
                                            <button onClick={answerCall} className="flex-1 py-4 bg-[#34495E] text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-[0_10px_20px_rgba(37,99,235,0.2)]">Accept</button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Idle UI */}
                {callState === CALL_STATES.IDLE && (
                    <div className="absolute inset-0 bg-slate-50 z-50 flex flex-col items-center justify-center gap-10">
                        <div className="w-40 h-40 bg-white border border-slate-200 shadow-sm rounded-full flex items-center justify-center text-slate-300 relative z-10 transition-transform hover:scale-105 duration-500">
                            <ShieldAlert size={80} />
                        </div>
                        <div className="text-center space-y-4">
                            <h2 className="text-4xl font-bold text-slate-800">Start Consultation</h2>
                            <p className="text-slate-500 font-medium">Connect securely with your patient.</p>
                        </div>
                        <div className="flex flex-col gap-4 items-center mt-4">
                            <button onClick={initiateCall} className="px-12 py-5 bg-[#34495E] text-white rounded-2xl font-bold hover:bg-blue-700 shadow-[0_10px_30px_rgba(37,99,235,0.2)] hover:-translate-y-1 transition-all flex items-center gap-3">
                                <Phone size={24} />
                                <span>Start Video Call</span>
                            </button>
                            <button onClick={handleClose} className="px-8 py-3 text-slate-500 font-semibold rounded-xl hover:bg-slate-100 transition-all">
                                Cancel
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Bottom Controls */}
            <AnimatePresence>
                {(callState === CALL_STATES.CONNECTED || callState === CALL_STATES.CONNECTING) && (
                    <motion.div
                        initial={{ y: 150 }} animate={{ y: 0 }} exit={{ y: 150 }}
                        className={`absolute bottom-8 inset-x-0 mx-auto w-fit z-[1100] transition-all
                            ${pipMode ? 'scale-75 -bottom-4' : ''}`}
                    >
                        <div className="bg-white/90 backdrop-blur-md border border-slate-200 px-8 py-5 rounded-[2rem] shadow-[0_20px_40px_rgba(0,0,0,0.1)] flex items-center gap-6">
                            <button onClick={toggleMic} className={`p-4 rounded-full transition-all border ${micOn ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-transparent' : 'bg-red-50 text-red-600 border-red-200'}`}>
                                {micOn ? <Mic size={24} /> : <MicOff size={24} />}
                            </button>
                            <button onClick={toggleCamera} className={`p-4 rounded-full transition-all border ${cameraOn ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-transparent' : 'bg-red-50 text-red-600 border-red-200'}`}>
                                {cameraOn ? <VideoIcon size={24} /> : <VideoOff size={24} />}
                            </button>

                            {/* Camera Switcher */}
                            {(callState === CALL_STATES.CONNECTED || callState === CALL_STATES.CONNECTING) && (
                                <button
                                    onClick={switchCamera}
                                    title="Switch Camera"
                                    className="p-4 bg-slate-100 text-[#34495E] rounded-full hover:bg-slate-200 transition-all flex items-center justify-center border border-transparent"
                                >
                                    <RefreshCw size={24} className={`${facingMode === 'environment' ? 'rotate-180 transition-transform' : ''}`} />
                                </button>
                            )}
                            <div className="w-[1px] h-8 bg-slate-200" />
                            <button onClick={shareScreen} className={`p-4 rounded-full transition-all border ${isSharing ? 'bg-[#34495E] text-white shadow-md border-transparent' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-transparent'}`}>
                                <ScreenShare size={24} />
                            </button>
                            {!pipMode && <button onClick={togglePip} className="p-4 bg-slate-100 text-slate-700 rounded-full hover:bg-slate-200 border border-transparent"><Minimize2 size={24} /></button>}

                            <div className="w-[1px] h-8 bg-slate-200" />
                            <button
                                onClick={endCallLocally}
                                className="p-4 bg-red-500 text-white rounded-[2rem] px-8 hover:bg-red-600 hover:-translate-y-1 active:translate-y-0 transition-all shadow-[0_10px_20px_rgba(239,68,68,0.3)] font-bold flex items-center gap-2"
                            >
                                <PhoneOff size={24} /> End Call
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Ending Call Overlay */}
            {callState === CALL_STATES.ENDED && (
                <div className="absolute inset-0 bg-slate-50 z-[2000] flex flex-col items-center justify-center gap-8">
                    <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center text-red-500 border border-red-100 shadow-sm">
                        <PhoneOff size={48} />
                    </div>
                    <div className="text-center space-y-2">
                        <h2 className="text-3xl font-bold text-slate-800">Call Ended</h2>
                        <p className="text-slate-500 font-medium">Consultation completed successfully.</p>
                    </div>
                </div>
            )}
            {renderDebugPanel()}
        </div>
    );
};

export default VideoCall;
