# Virtual ICU Platform Upgrade — Implementation Plan

Transform the existing demo MERN-stack Virtual ICU into a production-grade telemedicine platform by extending (not rewriting) the existing backend and frontend. The original 14-area plan below is now extended with features 15–29.

## Current State Summary

| Component | Current State | Gap |
|---|---|---|
| [VideoCall.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VideoCall.jsx) | Creates new `io()` per component, basic call/answer | No lifecycle states, no incoming call modal, no call timeout, socket leak |
| [VitalsMonitor.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VitalsMonitor.jsx) | Uses `Math.random()` interval — pure fake data | Must consume real `vitals_update` socket events + add waveform charts |
| [AdminDashboard.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/AdminDashboard.jsx) | Only creates doctors | No stats, no patient list, no doctor management, no audit logs |
| [PatientDashboard.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/PatientDashboard.jsx) | Requests appointment with raw date/time input | No slot picker, Join button not time-gated |
| [appointmentController.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/appointmentController.js) | Basic CRUD, no slot generation | No available slots API, no videoRoomId, no confirm endpoint |
| [server.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/server.js) | Vitals simulation runs but no alert detection | Add threshold checks → create Alert doc → emit `new_alert` |
| No `Alert` model | – | Must create `alertModel.js` |
| [userModel.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/models/userModel.js) | No `specialization`, no `isActive` | Doctors need these fields for admin management |

---

## Proposed Changes

### 1 — Backend: Schema Updates

#### [MODIFY] [userModel.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/models/userModel.js)
Add `specialization` (String, default `''`) and `isActive` (Boolean, default `true`) to `userSchema`. These are needed for doctor management in the Admin panel.

#### [NEW] [alertModel.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/models/alertModel.js)
New Mongoose model:
```js
{ patient: ObjectId, severity: 'info|warning|critical',
  message: String, timestamp: Date, acknowledged: Boolean }
```
Index on `{ patient: 1, timestamp: -1 }`.

#### [MODIFY] [appointmentModel.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/models/appointmentModel.js)
Add `videoRoomId` (String) field — generated as a UUID when appointment is created. Used by both doctor and patient to join the correct WebRTC room.

---

### 2 — Backend: Alert System

#### [NEW] [alertController.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/alertController.js)
- `getAlerts` — GET for doctor (all patients), or patient (own only)
- `acknowledgeAlert` — PUT `/api/alerts/:id/acknowledge`

#### [NEW] [alertRoutes.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/routes/alertRoutes.js)
- `GET /api/alerts`
- `PUT /api/alerts/:id/acknowledge`

#### [MODIFY] [server.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/server.js)
Extend the `setInterval` vitals simulation to run threshold checks after each vitals emit:
- `heartRate > 120` → severity `critical`
- `spo2 < 90` → severity `critical`
- `bpSystolic > 150` → severity `warning`

When triggered: `await Alert.create(...)` then `io.to(patientRoom).emit('new_alert', alert)`.

Also add:
- [registerUser](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/authController.js#51-87) socket event (`socket.on('registerUser', userId)`) — maps userId → socketId in a `Map` for targeted notifications
- `callEnded` emit to room on disconnect
- `appointment_notification` emit to doctor socket when patient books

---

### 3 — Backend: Appointment Scheduling

#### [MODIFY] [appointmentController.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/appointmentController.js)
Add 3 new functions:

**`getAvailableSlots`** — `GET /api/appointments/slots?doctorId=&date=`
- Fetch doctor's `Schedule` (days, shiftStart, shiftEnd)
- Generate 30-min slots from shiftStart → shiftEnd
- Filter out already-booked slots for that date
- Return `[{ time: '09:00' }, ...]`

**`confirmAppointment`** — `PUT /api/appointments/:id/confirm` (Doctor only)
- Sets `status = 'Approved'`
- Emits `appointment_notification` to patient socket

**[requestAppointment](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/appointmentController.js#3-35)** (upgrade existing)
- Generate `videoRoomId = crypto.randomUUID()` on creation
- Emit `appointment_notification` to doctor socket

#### [MODIFY] [appointmentRoutes.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/routes/appointmentRoutes.js)
Add:
- `GET /api/appointments/slots`
- `PUT /api/appointments/:id/confirm`

---

### 4 — Backend: Admin API

#### [NEW] [adminController.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/adminController.js)
- `getStats` — counts of doctors, patients, active alerts, in-progress appointments
- [getDoctors](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/authController.js#124-135) — all users with role Doctor, with `isActive`, `specialization`
- `updateDoctorStatus` — toggle `isActive`, set `specialization`
- `getPatients` — all patients with populated `primaryDoctor`
- `getAuditLogs` — all audit log entries

#### [NEW] [adminRoutes.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/routes/adminRoutes.js)
All routes protected by `protect` + `authorize('Admin')` middleware:
- `GET /api/admin/stats`
- `GET /api/admin/doctors`, `PUT /api/admin/doctors/:id`
- `GET /api/admin/patients`
- `GET /api/admin/auditlogs`

#### [MODIFY] [server.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/server.js)
Register `app.use('/api/admin', adminRoutes)`.

---

### 5 — Frontend: Shared Socket Context

#### [NEW] [SocketContext.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/context/SocketContext.jsx)
Single `io()` instance. Exposes `socket`, `notifications[]`, `alerts[]` via React context. On mount emits [registerUser](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/authController.js#51-87) with `user._id`. Subscribes to `new_alert` and `appointment_notification` globally. Consumed by VideoCall, VitalsMonitor, AlertBanner, toasts.

#### [MODIFY] [App.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/App.jsx)
Wrap routing tree with `<SocketProvider>`. Add `<ToastNotification />` at layout root.

---

### 6 — Frontend: Toast Notification Component

#### [NEW] [ToastNotification.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/ToastNotification.jsx)
- Reads `notifications` from `SocketContext`
- Renders Framer Motion animated toasts (slide-in top-right)
- Auto-dismiss after 5s
- Color-coded: teal for info, amber for warning, red for critical

---

### 7 — Frontend: VideoCall Upgrade

#### [MODIFY] [VideoCall.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VideoCall.jsx)
Major refactor — use socket from `SocketContext`, introduce a proper `callState` enum:

```
IDLE → CALLING → INCOMING → CONNECTING → CONNECTED → ENDED
```

**Doctor** calls [callUser(patientSocketId)](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VideoCall.jsx#129-176):
- State: CALLING; shows "Calling [patient name]..." overlay
- 30-second timeout auto-cancels with `socket.emit('callCancelled')`

**Patient** receives [callUser](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VideoCall.jsx#129-176) socket event from their incoming call modal (global, shown on any page via SocketContext):
- Shows modal: "Dr. [name] is calling you" with Accept / Reject buttons
- Accept → `socket.emit('answerCall')` → state: CONNECTING
- Reject → `socket.emit('callRejected')` → doctor gets ENDED state

**Video layout**:
- Main panel: remote stream (full width)
- PiP overlay bottom-right: local stream (small, 160×120)

**Peer cleanup**: `peer.destroy()` on ENDED + track stop on unmount.

---

### 8 — Frontend: VitalsMonitor Upgrade

**Install `recharts`** in client.

#### [MODIFY] [VitalsMonitor.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VitalsMonitor.jsx)
- Remove fake `Math.random()` interval
- Subscribe to `vitals_update` via SocketContext
- Maintain rolling 20-point history arrays for charts
- Add 3 `<LineChart>` panels:
  - ECG waveform (heartRate, red)
  - SpO2 trend (teal)
  - Blood pressure (systolic/diastolic, blue/purple dual line)
- Keep existing [VitalCard](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VitalsMonitor.jsx#9-28) numeric display

#### [NEW] [AlertBanner.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/AlertBanner.jsx)
- Reads `alerts` from SocketContext
- Renders sticky red/amber banner at top of doctor dashboard
- Each alert has an "Acknowledge" button → `PUT /api/alerts/:id/acknowledge`

---

### 9 — Frontend: Doctor Dashboard Upgrade

#### [MODIFY] [HomePage.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/HomePage.jsx) *(doctor branch)*
Add:
- Summary stats row: Active Patients | Today's Appointments | Critical Alerts
- `<AlertBanner />` at top
- Today's Appointments list (fetched from `/api/appointments`, filter by today's date)
- Quick actions: "Start Visit" button per appointment → opens [VideoCall](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VideoCall.jsx#12-348) with appointment's `videoRoomId`
- Upgraded live monitoring panel with `<VitalsMonitor />`

---

### 10 — Frontend: Patient Dashboard Upgrade

#### [MODIFY] [PatientDashboard.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/PatientDashboard.jsx)
- Replace raw date/time inputs with slot-picker using `GET /api/appointments/slots`
- "Join Visit" button: shown only if an `Approved` appointment exists within ±15 minutes of current time (compare `appt.time` to `Date.now()`)
- The incoming call modal (listening on socket) pops up globally from SocketContext regardless of which page the patient is on
- Add a vitals summary card (latest values from socket)

---

### 11 — Frontend: Appointment Booking Modal

#### [NEW] [BookAppointmentModal.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/BookAppointmentModal.jsx)
- Date picker → fetches available slots
- Slot grid (30-min buttons, grayed if booked)
- Confirms booking → `POST /api/appointments`
- On success: socket notification fires to doctor

---

### 12 — Frontend: Patient Medical Timeline

#### [NEW] [MedicalTimeline.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/MedicalTimeline.jsx)
- Fetches records from `/api/records?patientId=...`
- Groups entries by date
- Renders a vertical timeline with icons per event type (admission, consultation, note, anomaly)
- Add to [PatientDetailsPage.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/PatientDetailsPage.jsx) as a "History" tab

---

### 13 — Frontend: Admin Dashboard Upgrade

#### [MODIFY] [AdminDashboard.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/AdminDashboard.jsx)
Full rewrite to tabbed layout (keep Create Doctor form in Doctors tab):
- **Overview** tab: stats cards (total doctors, patients, active consultations, active alerts) from `GET /api/admin/stats`
- **Doctors** tab: table with approve/deactivate toggle, specialization edit form
- **Patients** tab: table with assigned doctor, status badge
- **Audit Logs** tab: paginated log table

#### [MODIFY] [App.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/App.jsx)
Add route `/admin` → `<AdminDashboard />` (protected, Admin-role check).

---

### 14 — Deployment Preparation

#### [NEW] [server/.env.example](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/.env.example)
```
MONGO_URI=
JWT_SECRET=
CLIENT_URL=http://localhost:5173
PORT=5002
TURN_SERVER_URL=
TURN_USERNAME=
TURN_CREDENTIAL=
```

#### [MODIFY] [server.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/server.js)
- Fall back to HTTP (`createServer(app)`) when [cert.pem](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/cert.pem)/[key.pem](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/key.pem) don't exist (for Render hosting)
- CORS: read `CLIENT_URL` env var instead of hardcoded localhost list

#### [MODIFY] [AuthContext.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/context/AuthContext.jsx)
Use `VITE_API_URL` env var: `const API_URL = import.meta.env.VITE_API_URL || 'https://...'`

#### [NEW] [client/.env.example](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/.env.example)
```
VITE_API_URL=https://your-backend.onrender.com
```

---

## Extended Features (15–29)

### 15 — Doctor Command Dashboard (`DoctorCommandPanel.jsx`)

#### [NEW] [DoctorCommandPanel.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/DoctorCommandPanel.jsx)
2×2 responsive grid layout replacing the simple stats row in the doctor dashboard:

| Panel | Content |
|---|---|
| **Critical Alert Center** | Active alerts sorted by severity; patient name, message, severity badge, timestamp, Acknowledge + Open Patient + Start Visit actions |
| **Live Vitals Stream** | Embeds `<VitalsMonitor />` connected to real socket data |
| **Active ICU Patients** | List with bed number, status badge, vitals summary, Start Visit button |
| **Upcoming Consultations** | Today’s appointments; Start Visit / View Patient / Cancel per row |

Integrated into [HomePage.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/HomePage.jsx) doctor branch replacing the old stats cards.

---

### 16 — Smart Alert Prioritization

#### [MODIFY] [alertController.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/alertController.js)
`getAlerts` query: `.sort({ severity: -1, timestamp: -1 })` — critical always first.

#### [MODIFY] [AlertBanner.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/AlertBanner.jsx)
Color-coded priority icons: 🔴 Critical (red), 🟠 Warning (amber), 🔵 Info (blue). Each row: Acknowledge + Open Patient Record + Start Visit shortcut.

---

### 17 — Doctor Availability System

#### [MODIFY] [userModel.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/models/userModel.js)
Add `availabilityStatus: { type: String, enum: ['Available','In Consultation','Off Duty','Emergency'], default: 'Available' }`.

#### [MODIFY] [server.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/server.js)
On `callStarted` socket event: set doctor `availabilityStatus = 'In Consultation'`. On `callEnded`: set back to `'Available'`.

Patient-facing doctor cards show an availability badge.

---

### 18 — Real ICU Waveform Visualization

**Install `recharts`** in client (`npm install recharts`).

#### [NEW] [ECGChart.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/ECGChart.jsx)
`<LineChart>` with rolling 20-point heartRate buffer, red stroke `#ff4d4d`, animated.

#### [NEW] [SpO2Chart.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/SpO2Chart.jsx)
SpO2 trend, teal stroke, threshold reference line at 90%.

#### [NEW] [BloodPressureChart.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/BloodPressureChart.jsx)
Dual-line: systolic (blue) + diastolic (purple), reference line at 150 systolic.

All three replace the static cards inside [VitalsMonitor.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VitalsMonitor.jsx).

---

### 19 — Doctor Activity Timeline

#### [NEW] [activitylogModel.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/models/activitylogModel.js)
```
{ userId, patientId, activityType, description, timestamp }
```
Logged on: call started, alert acknowledged, clinical note added, patient admitted.

#### [NEW] [ActivityTimeline.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/ActivityTimeline.jsx)
Vertical timeline with icon-per-event-type. Added to [PatientDetailsPage.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/PatientDetailsPage.jsx) History tab.

---

### 20 — Patient Health Summary Panel

#### [MODIFY] [PatientDashboard.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/PatientDashboard.jsx)
- Live vitals cards (heartRate, BP, SpO2, Temp) consuming socket data via SocketContext
- Doctor info block: primary doctor name, availability status badge, next appointment time
- Compact vitals history chart (reuses `ECGChart` + `SpO2Chart`)

---

### 21 — Global Notification Center

#### [NEW] [NotificationCenter.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/NotificationCenter.jsx)
Slide-out drawer (Framer Motion). Subscribes to `new_alert`, `appointment_notification`, `callIncoming`, `callCancelled`. Each notification auto-dismisses after 5s. Unread count badge.

#### [MODIFY] [Navbar.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/Navbar.jsx)
Add bell icon with unread count badge that opens `<NotificationCenter />`.

---

### 22 — Role-Based Navigation

#### [MODIFY] [Navbar.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/Navbar.jsx)
Role-specific nav links:
- **Doctor**: Dashboard • Patients • Schedule • Alerts • Settings
- **Patient**: Dashboard • Appointments • Medical History • Settings
- **Admin**: Overview • Doctors • Patients • Audit Logs • System Health

#### [MODIFY] [App.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/App.jsx)
Add routes: `/schedule`, `/alerts` (doctor); `/appointments`, `/history` (patient).

---

### 23 — System Health Panel (Admin)

#### [MODIFY] [adminController.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/adminController.js)
Add `getSystemHealth`: returns `{ activeUsers, activeCalls, alertsCount, socketConnections, uptime: process.uptime() }`.

#### [NEW] [SystemHealthPanel.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/SystemHealthPanel.jsx)
Stat cards for the 5 system metrics. Polled every 30s. Added as "System Health" tab in [AdminDashboard.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/AdminDashboard.jsx).

---

### 24 — Video Room Management

#### [MODIFY] [appointmentModel.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/models/appointmentModel.js)
Add `visitStatus` (`scheduled | in_progress | completed`), `startedAt`, `endedAt` Date fields.

#### [MODIFY] [server.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/server.js)
On `callStarted` socket event: set appointment `visitStatus = 'in_progress'`, `startedAt = Date.now()`. On `callEnded`: set `completed` + `endedAt`.

---

### 25 — Socket Stability

#### [MODIFY] [SocketContext.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/context/SocketContext.jsx)
- `io(URL, { reconnectionAttempts: 5, reconnectionDelay: 2000 })`
- On `reconnect` event: re-emit [registerUser](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/controllers/authController.js#51-87) to restore userId→socketId map
- 30s `setInterval` ping: `socket.emit('ping')` with server `pong` response to detect stale connections

---

### 26 — Deployment Configuration

_Covered under original Phase 14 — no duplication needed._

---

### 27 — Security Enhancements

#### [MODIFY] [server.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/server.js)
- Add `helmet()` middleware (install: `npm install helmet`)
- Add `compression()` middleware (install: `npm install compression`)
- Keep existing `express-rate-limit` — tighten auth limiter to 10 req/15min

---

### 28 — Performance Improvements

#### [MODIFY] [App.jsx](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/App.jsx)
Lazy-load with `React.lazy()` + `<Suspense>`: [VideoCall](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VideoCall.jsx#12-348), [AdminDashboard](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/AdminDashboard.jsx#6-137), [VitalsMonitor](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/client/src/components/VitalsMonitor.jsx#29-152), `DoctorCommandPanel`.

---

### 29 — Logging System

#### Install `winston` in server (`npm install winston`).

#### [NEW] [utils/logger.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/utils/logger.js)
Winston logger with Console transport (dev) + File transport (`logs/combined.log`, `logs/error.log`). Replace key `console.log/error` calls in [server.js](file:///c:/Users/goud1/Desktop/Projects/virtualicu/virtualicu/server/server.js) and controllers.

---

> [!NOTE]
> No automated tests exist in the project. All verification is manual via the running dev servers.

### Setup
```powershell
# Terminal 1 — Backend
cd c:\Users\goud1\Desktop\Projects\virtualicu\virtualicu\server
npm run dev

# Terminal 2 — Frontend
cd c:\Users\goud1\Desktop\Projects\virtualicu\virtualicu\client
npm run dev
```

### Test 1: Appointment Slot Booking
1. Log in as a **Patient**. Click "Request New" on the dashboard.
2. Select a date that matches the doctor's schedule (e.g., Monday).
3. Verify the slot grid shows 30-min slots from the doctor's shift hours.
4. Click a slot and confirm. Check MongoDB `appointments` collection for a new doc with `videoRoomId` set.
5. Log in as the **Doctor**, confirm the appointment appears in "Today's Appointments".
6. Doctor clicks "Confirm" — verify patient dashboard shows "Approved" status.

### Test 2: Critical Alert Detection
1. Edit the vitals simulation thresholds temporarily to always fire (e.g., `heartRate > 0`).
2. Wait 3 seconds for the simulation interval to run.
3. Verify MongoDB `alerts` collection gets a new document.
4. Verify the Doctor dashboard shows the red **AlertBanner** with the alert message.
5. Click "Acknowledge" — verify the banner dismisses and the alert doc's `acknowledged` field is `true`.
6. Restore thresholds.

### Test 3: WebRTC Call Lifecycle
1. Open two browser windows — Doctor logged in on Window 1, Patient on Window 2.
2. Doctor clicks "Start Visit" on an appointment card.
3. Verify Window 1 shows "Calling [patient name]..." overlay (CALLING state).
4. Verify Window 2 shows incoming call modal "Dr. [name] is calling you" (INCOMING state).
5. Patient clicks Accept. Verify both windows transition to CONNECTED with remote video visible.
6. Doctor clicks End Call. Verify both windows show ENDED state and peer is cleaned up.
7. Repeat but Patient clicks Reject — verify Doctor window returns to IDLE.

### Test 4: Admin Doctor Management
1. Log in as **Admin**, go to `/admin` → Doctors tab.
2. Verify all doctors are listed with their `specialization` and `isActive` status.
3. Click "Deactivate" on a doctor — verify `isActive` toggles to `false` in the DB.
4. Click "Approve" to re-activate — verify toggle back to `true`.

### Test 5: Socket Notifications
1. Log in as Patient + Doctor in two windows.
2. Patient books an appointment → verify Doctor window shows a toast notification "New appointment request".
3. Doctor confirms appointment → verify Patient window shows toast "Appointment confirmed".
