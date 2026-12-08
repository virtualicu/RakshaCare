# RakshaCare (VirtualICU)

A Smart ICU Patient Monitoring and Healthcare Management Platform for real-time patient telemetry, doctor consultations, medical records, AI-assisted clinical triage, and emergency alerts.

---

## Key Features

- **Role-Based Portals**: Dedicated dashboards and workflows for **Patients**, **Doctors**, and **Admins**.
- **Live ICU Monitoring**: Real-time vitals tracking (Heart Rate, SpO2, Blood Pressure, Temperature, Respiratory Rate), ECG waveform visualization, ICU radar view, and frontend vitals simulation (`client/src/data/vitals_sample.json`).
- **Telemedicine & Video Calls**: Peer-to-peer WebRTC video consultations (`simple-peer`) with TURN server support and Socket.IO signaling.
- **Real-Time Chat & Notifications**: Instant messaging between patients, doctors, and admins, plus live clinical/emergency notifications.
- **AI Clinical Assistance**: Gemini-powered vitals risk analysis, triage recommendations, and medical assistant endpoints.
- **Appointments & Medical Records**: Scheduling, appointment management, medical history timelines, and file/report uploads.

---

## Tech Stack

### Frontend (`client/`)
- **Framework**: React 19, Vite (`rolldown-vite`), React Router v7
- **Styling & Animation**: Tailwind CSS v4, Framer Motion, Lucide React
- **Data Visualization & Real-Time**: Recharts, Socket.IO Client, Simple-Peer (WebRTC)

### Backend (`server/`)
- **Runtime & Framework**: Node.js (ESM), Express
- **Database**: MongoDB with Mongoose
- **Real-Time & Auth**: Socket.IO, JWT (`jsonwebtoken`), `bcryptjs`
- **AI & Utilities**: Google Gemini (`@google/genai`, `@google/generative-ai`), Helmet, Express Rate Limit, Multer, Winston, Joi

---

## Project Structure

```text
RakshaCare/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Dashboards, ICU monitors, VideoCall, Chat, Admin panels
│   │   ├── context/         # AuthContext, SocketContext
│   │   ├── data/            # Local vitals dataset (vitals_sample.json)
│   │   ├── hooks/           # Custom hooks (e.g., sound engine)
│   │   └── utils/           # Auth helpers, frontendVitalsEngine
│   └── package.json
├── server/                  # Express + Socket.IO backend
│   ├── constants/           # Socket event constants
│   ├── controllers/         # Route controllers
│   ├── middleware/          # Auth, error handling, rate limiting, uploads
│   ├── models/              # Mongoose schemas
│   ├── routes/              # API routes
│   ├── scripts/             # Seed & utility scripts
│   ├── services/            # AI monitors, vitals, WebRTC, socket & activity services
│   ├── sockets/             # Socket.IO room/event handlers
│   ├── server.js            # Entry point
│   └── package.json
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** (local instance or MongoDB Atlas URI)

### 1. Backend Setup (`server/`)

```bash
cd server
npm install
```

Create a `server/.env` file:

```env
PORT=5002
MONGO_URI=mongodb://localhost:27017/virtualicu
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
CLIENT_URL=http://localhost:5173
CORS_ORIGINS=http://localhost:5173
NODE_ENV=development
```

Start the backend server:

```bash
npm run dev      # Development with nodemon
# or
npm start        # Production
```

Optional — seed sample users:

```bash
npm run seed:sample
```

### 2. Frontend Setup (`client/`)

```bash
cd client
npm install
```

Create a `client/.env` file:

```env
VITE_API_URL=http://localhost:5002
VITE_TURN_URLS=
VITE_TURN_USERNAME=
VITE_TURN_CREDENTIAL=
```

Start the frontend development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

---

## API Endpoints

All routes are mounted under `/api`:

| Base Path | Purpose |
| :--- | :--- |
| `/api/auth` | Registration, login, and user profile |
| `/api/patients` | Patient CRUD, details, and history |
| `/api/doctor` | Doctor portal patients and tools |
| `/api/admin` | Admin management, doctors, users, and logs |
| `/api/appointments` | Appointment booking and status updates |
| `/api/schedule` | Doctor availability and schedules |
| `/api/records` | Clinical notes and medical records |
| `/api/vitals` | Vitals history and records |
| `/api/ai` | AI vitals checks, triage, and insights |
| `/api/chat` | Real-time and persisted chat messages |
| `/api/notifications` | User notifications |
| `/api/files` | Medical report/file uploads |

---

## Team

- **Harshith** – Frontend
- **Akhil** – Frontend
- **Narendra** – Frontend
- **Sai** – Backend
- **Chaitanya** – Backend
- **Srinivas** – Backend
