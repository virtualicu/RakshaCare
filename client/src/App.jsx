import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import ToastNotification from './components/ToastNotification';

// Lazy load components
const AuthPage = lazy(() => import('./components/AuthPage'));
const HomePage = lazy(() => import('./components/HomePage'));
const PatientsPage = lazy(() => import('./components/PatientsPage'));
const PatientForm = lazy(() => import('./components/PatientForm'));
const PatientDetailsPage = lazy(() => import('./components/PatientDetailsPage'));
const SettingsPage = lazy(() => import('./components/SettingsPage'));
const BookAppointmentPage = lazy(() => import('./components/BookAppointmentPage'));
const AppointmentsPage = lazy(() => import('./components/AppointmentsPage'));
const MedicalHistoryPage = lazy(() => import('./components/MedicalHistoryPage'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const AlertsPage = lazy(() => import('./components/AlertsPage'));
const ReportUpload = lazy(() => import('./components/ReportUpload'));
const MedicalHistory = lazy(() => import('./components/MedicalHistory'));
import LiveICUCommandCenter from './components/LiveICUCommandCenter';
import IncomingCallListener from './components/IncomingCallListener';

const LoadingFallback = () => (
  <div className="h-screen flex items-center justify-center bg-[#F7F5EF]">
    <div className="flex flex-col items-center gap-4">
      <div className="w-11 h-11 border-4 border-[#34495E] border-t-transparent rounded-full animate-spin" />
      <p className="text-xs font-semibold text-[#64748B] tracking-wide">Loading clinical workspace...</p>
    </div>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-[#F7F5EF]">
      <div className="w-11 h-11 border-4 border-[#34495E] border-t-transparent rounded-full animate-spin" />
    </div>
  );
  if (!user) return <Navigate to="/login" />;
  const isAdmin = user?.role === 'Admin';
  return (
    <div className="bg-[#DCECF5]/40 min-h-screen text-[#34495E] font-sans">
      <Navbar />
      <main className={isAdmin ? '' : 'pt-4 pb-20 md:pb-10'}>
        <Suspense fallback={<LoadingFallback />}>
          {children}
        </Suspense>
      </main>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <IncomingCallListener />
          <ToastNotification />
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <HomePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patients"
              element={
                <ProtectedRoute>
                  <PatientsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patients/new"
              element={
                <ProtectedRoute>
                  <PatientForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patients/:id"
              element={
                <ProtectedRoute>
                  <PatientDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/appointments"
              element={
                <ProtectedRoute>
                  <AppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/book-appointment"
              element={
                <ProtectedRoute>
                  <BookAppointmentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/medical-history"
              element={
                <ProtectedRoute>
                  <MedicalHistory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/medical-history/:patientId"
              element={
                <ProtectedRoute>
                  <MedicalHistory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/upload-report"
              element={
                <ProtectedRoute>
                  <ReportUpload />
                </ProtectedRoute>
              }
            />
            <Route
              path="/schedule"
              element={
                <ProtectedRoute>
                  <AppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/alerts"
              element={
                <ProtectedRoute>
                  <AlertsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/icu-command"
              element={
                <ProtectedRoute>
                  <LiveICUCommandCenter />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
