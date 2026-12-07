import os from 'os';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

// Models
import Patient from './models/patientModel.js';
import Vital from './models/vitalModel.js';

// Services
import socketService from './services/socketService.js';
import { handleSignaling } from './services/webrtcService.js';
import { analyzeVitalsTrend } from './services/aiRiskService.js';

// Constants
import SOCKET_EVENTS from './constants/socketEvents.js';
import socketManager from './sockets/socketManager.js';
import vitalsEngine from './services/vitalsEngine.js';
import aiVitalsMonitor from './services/aiVitalsMonitor.js';
// Utils
import logger from './utils/logger.js';

dotenv.config();

const app = express();

// Helper to find all local IPs for CORS
const getAllLocalIps = () => {
    const ips = ['localhost', '127.0.0.1', '::1'];
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                ips.push(iface.address);
            }
        }
    }
    return ips;
};

const configuredOrigins = (process.env.CORS_ORIGINS || process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const corsOriginHandler = (origin, callback) => {
    if (!origin) {
        return callback(null, true);
    }

    if (process.env.NODE_ENV !== 'production') {
        return callback(null, true);
    }

    if (configuredOrigins.includes(origin)) {
        return callback(null, true);
    }

    try {
        const { hostname } = new URL(origin);
        const normalizedHost = hostname.replace(/^\[|\]$/g, '');
        if (getAllLocalIps().includes(normalizedHost) || normalizedHost.endsWith('.local')) {
            return callback(null, true);
        }
    } catch {
        // Invalid origin URL falls through to rejection
    }

    return callback(new Error(`Origin ${origin} not allowed by CORS`));
};

const corsOptions = {
    origin: corsOriginHandler,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'ngrok-skip-browser-warning'],
};

// Server Configuration
const PORT = process.env.PORT || 5002;

// Middleware
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(compression());
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Serve static uploads directory
const __dirname = path.resolve();
app.use('/uploads', express.static(path.join(__dirname, '/uploads')));

// Database Connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu')
    .then(() => logger.info('✅ MongoDB Connected'))
    .catch(err => logger.error('❌ MongoDB Connection Error:', err));

// Routes
import authRoutes from './routes/authRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import recordRoutes from './routes/recordRoutes.js';
import vitalRoutes from './routes/vitalRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import fileRoutes from './routes/fileRoutes.js';

import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { apiLimiter, authLimiter } from './middleware/rateLimitMiddleware.js';

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/patients', apiLimiter, patientRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/vitals', vitalRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', apiLimiter, aiRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/doctor', apiLimiter, doctorRoutes);
app.use('/api/notifications', apiLimiter, notificationRoutes);
app.use('/api/files', fileRoutes);

app.get('/', (req, res) => {
    res.send('Virtual ICU API is running...');
});

// Error Handling
app.use(notFound);
app.use(errorHandler);

// In-memory cache for vitals history (last 20 per patient)
const vitalsHistoryMap = new Map();

// Start Vitals Telemetry Engine & 5-Minute AI Vitals Check
if (process.env.NODE_ENV !== 'test') {
    vitalsEngine.start();
    aiVitalsMonitor.start();
}

const server = app.listen(PORT, '0.0.0.0', () => {
    logger.info(`🚀 Server running on port ${PORT}`);
});

// Socket.io Initialization
const io = socketService.init(server, corsOriginHandler);
socketManager.init(io);
