import { useEffect, useRef } from 'react';

// Frequencies for medical alarms (IEC 60601-1-8 standard loosely adapted)
const TONES = {
    MODERATE: [440], // Single low beep
    HIGH: [440, 523], // Two tone warning
    CRITICAL: [440, 523, 659] // Three tone urgent alarm
};

export const useSoundEngine = () => {
    const audioCtxRef = useRef(null);
    
    useEffect(() => {
        // Initialize on first user interaction to bypass browser auto-play blocks
        const initAudio = () => {
            if (!audioCtxRef.current) {
                audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
            }
        };
        window.addEventListener('click', initAudio, { once: true });
        return () => window.removeEventListener('click', initAudio);
    }, []);

    const playTone = (frequencies, duration, type = 'sine') => {
        if (!audioCtxRef.current) return;
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') ctx.resume();

        frequencies.forEach((freq, idx) => {
            setTimeout(() => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc.type = type;
                osc.frequency.setValueAtTime(freq, ctx.currentTime);
                
                // Attack and envelop for softer medical sound (not harsh)
                gain.gain.setValueAtTime(0, ctx.currentTime);
                gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

                osc.connect(gain);
                gain.connect(ctx.destination);
                
                osc.start();
                osc.stop(ctx.currentTime + duration);
            }, idx * 150); // cascading tones
        });
    };

    const playLowBeep = () => playTone(TONES.MODERATE, 0.4, 'sine');
    const playWarningTone = () => playTone(TONES.HIGH, 0.5, 'triangle');
    const playCriticalAlarm = () => {
        // Pulse sequence for critical
        playTone(TONES.CRITICAL, 0.3, 'square');
        setTimeout(() => playTone(TONES.CRITICAL, 0.3, 'square'), 400);
        setTimeout(() => playTone(TONES.CRITICAL, 0.3, 'square'), 800);
    };

    const triggerAlarm = (priority) => {
        if (priority === 'MODERATE') playLowBeep();
        else if (priority === 'HIGH') playWarningTone();
        else if (priority === 'CRITICAL' || priority === 'EMERGENCY') playCriticalAlarm();
    };

    return { triggerAlarm };
};
