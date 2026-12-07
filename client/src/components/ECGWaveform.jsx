import React, { useRef, useEffect } from 'react';

const ECGWaveform = ({
    color = '#34495E',
    speed = 1.5,
    amplitude = 48,
    heartRate = 80,
    spo2 = 98,
    respiratoryRate = 16,
    showMultiWave = false,
}) => {
    const canvasRef = useRef(null);
    const paramsRef = useRef({ color, speed, amplitude, heartRate, spo2, respiratoryRate, showMultiWave });

    useEffect(() => {
        paramsRef.current = { color, speed, amplitude, heartRate, spo2, respiratoryRate, showMultiWave };
    }, [color, speed, amplitude, heartRate, spo2, respiratoryRate, showMultiWave]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;

        ctx.clearRect(0, 0, width, height);

        let x = 0;
        let ecgPhase = 0;
        let respPhase = 0;
        const gap = 28; // Erase gap ahead of the scanning line

        // Existing ECG Lead II PQRST wave
        const getECGValue = (t, amp, centerY) => {
            const cyclePhase = t % 100;
            let val = (Math.random() * 2 - 1) * 1.2;

            if (cyclePhase > 10 && cyclePhase <= 20) {
                val += Math.sin(((cyclePhase - 10) / 10) * Math.PI) * (amp * 0.15);
            } else if (cyclePhase > 25 && cyclePhase <= 28) {
                val -= amp * 0.15;
            } else if (cyclePhase > 28 && cyclePhase <= 31) {
                val += amp * 0.95;
            } else if (cyclePhase > 31 && cyclePhase <= 35) {
                val -= amp * 0.35;
            } else if (cyclePhase > 50 && cyclePhase <= 70) {
                val += Math.sin(((cyclePhase - 50) / 20) * Math.PI) * (amp * 0.25);
            }

            return centerY - val;
        };

        // SpO2 Plethysmograph pulse wave (systolic peak + dicrotic notch, delayed after R-spike)
        const getPlethValue = (t, spo2Val, bandHeight, baseY) => {
            // Shift phase ~18 units behind ECG R-spike for realistic pulse transit time
            const cyclePhase = (t + 82) % 100;
            const spo2Norm = Math.max(0.35, Math.min(1, (Number(spo2Val) - 82) / 18));
            const maxAmp = bandHeight * 0.68 * spo2Norm;

            let norm = 0;
            if (cyclePhase < 22) {
                // Fast systolic upstroke
                norm = Math.pow(Math.sin((cyclePhase / 22) * (Math.PI / 2)), 1.4);
            } else if (cyclePhase < 42) {
                // Descent to dicrotic notch
                const u = (cyclePhase - 22) / 20;
                norm = 1 - 0.58 * u;
            } else if (cyclePhase < 52) {
                // Dicrotic notch rebound
                const u = (cyclePhase - 42) / 10;
                norm = 0.42 + 0.1 * Math.sin(u * Math.PI);
            } else if (cyclePhase < 85) {
                // Diastolic runoff
                const u = (cyclePhase - 52) / 33;
                norm = 0.42 * Math.pow(1 - u, 1.5);
            }

            return baseY - norm * maxAmp;
        };

        // Respiration impedance wave (asymmetric inhale/exhale driven by respiratoryRate)
        const getRespValue = (t, rrVal, bandHeight, centerY) => {
            const cyclePhase = t % 100;
            const rrNorm = Math.max(0.6, Math.min(1.25, (Number(rrVal) || 16) / 16));
            const amp = bandHeight * 0.34 * Math.min(1.15, rrNorm);

            let norm = 0;
            if (cyclePhase < 42) {
                // Smooth inspiration
                norm = Math.sin((cyclePhase / 42) * Math.PI - Math.PI / 2) * 0.5 + 0.5;
                norm = norm * 2 - 1;
            } else {
                // Slightly longer expiration
                const u = (cyclePhase - 42) / 58;
                norm = Math.cos(u * Math.PI);
            }

            return centerY - norm * amp;
        };

        const ecgCenterY = showMultiWave ? height * 0.24 : height * 0.5;
        const ecgAmp = showMultiWave ? Math.min(amplitude, height * 0.19) : amplitude;
        const plethBaseY = height * 0.68;
        const plethBandH = height * 0.28;
        const respCenterY = height * 0.85;
        const respBandH = height * 0.22;

        let lastEcgY = getECGValue(ecgPhase, ecgAmp, ecgCenterY);
        let lastPlethY = getPlethValue(ecgPhase, paramsRef.current.spo2, plethBandH, plethBaseY);
        let lastRespY = getRespValue(respPhase, paramsRef.current.respiratoryRate, respBandH, respCenterY);
        let lastTime = performance.now();
        let animationFrameId;

        const drawSegment = (x1, y1, x2, y2, strokeColor, lineWidth = 2.1) => {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = lineWidth;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(x2, y2, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = strokeColor;
            ctx.fill();
        };

        const renderLoop = (now) => {
            const dtSec = Math.min((now - lastTime) / 1000, 0.05);
            lastTime = now;

            const {
                color: strokeColor,
                speed: rawSpeed,
                amplitude: amp,
                heartRate: hr,
                spo2: currentSpo2,
                respiratoryRate: currentRr,
                showMultiWave: multi,
            } = paramsRef.current;

            const validHr = Math.max(30, Math.min(220, Number(hr) || 75));
            const validRr = Math.max(6, Math.min(45, Number(currentRr) || 16));
            const pxPerSec = Math.max(55, Math.min(130, (rawSpeed || 1.5) * 45));
            const step = pxPerSec * dtSec;

            ctx.clearRect(x, 0, gap + step + 2, height);
            if (x + gap + step > width) {
                ctx.clearRect(0, 0, (x + gap + step) - width + 2, height);
            }

            const nextX = x + step;
            const currentEcgAmp = multi ? Math.min(amp, height * 0.19) : amp;
            const nextEcgY = getECGValue(ecgPhase, currentEcgAmp, ecgCenterY);
            drawSegment(x, lastEcgY, nextX, nextEcgY, strokeColor, 2.2);
            lastEcgY = nextEcgY;

            if (multi) {
                const nextPlethY = getPlethValue(ecgPhase, currentSpo2, plethBandH, plethBaseY);
                drawSegment(x, lastPlethY, nextX, nextPlethY, '#0284c7', 2.0);
                lastPlethY = nextPlethY;

                const nextRespY = getRespValue(respPhase, validRr, respBandH, respCenterY);
                drawSegment(x, lastRespY, nextX, nextRespY, '#2f6f4e', 2.0);
                lastRespY = nextRespY;
            }

            x = nextX;
            ecgPhase += 100 * (validHr / 60) * dtSec;
            respPhase += 100 * (validRr / 60) * dtSec;

            if (x >= width) {
                x = 0;
                lastEcgY = getECGValue(ecgPhase, currentEcgAmp, ecgCenterY);
                lastPlethY = getPlethValue(ecgPhase, currentSpo2, plethBandH, plethBaseY);
                lastRespY = getRespValue(respPhase, validRr, respBandH, respCenterY);
            }

            animationFrameId = requestAnimationFrame(renderLoop);
        };

        animationFrameId = requestAnimationFrame(renderLoop);

        return () => {
            cancelAnimationFrame(animationFrameId);
        };
    }, [showMultiWave]);

    return (
        <div className="relative w-full h-full bg-[#F7F5EF] overflow-hidden rounded-[14px] border border-[#34495E]/10">
            {/* Clinical Grid Background */}
            <div
                className="absolute inset-0 opacity-45 pointer-events-none"
                style={{
                    backgroundImage:
                        'linear-gradient(rgba(52, 73, 94, 0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(52, 73, 94, 0.14) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                }}
            />
            {showMultiWave && (
                <div className="absolute inset-y-0 left-3 z-20 flex flex-col justify-between py-2.5 pointer-events-none text-[10px] font-bold tracking-wider">
                    <span className="text-[#34495E] bg-white/80 px-1.5 py-0.5 rounded">ECG II • {Math.round(heartRate || 0)} bpm</span>
                    <span className="text-[#0284c7] bg-white/80 px-1.5 py-0.5 rounded">SpO₂ PLETH • {spo2 ?? '--'}%</span>
                    <span className="text-[#2f6f4e] bg-white/80 px-1.5 py-0.5 rounded">RESP • {respiratoryRate ?? '--'} br/min</span>
                </div>
            )}
            <canvas
                ref={canvasRef}
                className="w-full h-full block relative z-10"
                width={800}
                height={showMultiWave ? 260 : 200}
            />
        </div>
    );
};

export default ECGWaveform;
