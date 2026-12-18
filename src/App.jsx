import React, { useState, useEffect, useContext } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { UpdaterProvider } from './context/UpdaterContext';
import { AdminMessagesProvider } from './context/AdminMessagesContext';
import SetupWizard from './pages/SetupWizard';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import ClientProfile from './pages/ClientProfile';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import AppShell from './components/layout/AppShell';
import UpdateNotification from './components/UpdateNotification';
import AppGate from './app/AppGate';
import logo from './assets/branding/watar-logo-primary.png';
import watarMonogram from './assets/branding/watar-monogram.png';
import { authApi } from './services/api/authApi';
import { backupApi } from './services/api/backupApi';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  
  if (loading) {
    return <div className="min-h-screen bg-[#111111] flex items-center justify-center">Loading...</div>;
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

const OwnerRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  
  if (loading) {
    return <div className="min-h-screen bg-[#111111] flex items-center justify-center">Loading...</div>;
  }

  const isOwner = user?.role?.toLowerCase() === 'owner';
  if (!isOwner) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

const AppEntry = () => {
  const [checking, setChecking] = useState(true);
  const [imageError, setImageError] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const checkSetup = async () => {
      try {
        const result = await authApi.checkOwnerExists();
        if (!result.exists) {
          navigate('/setup', { replace: true });
        } else {
          navigate('/login', { replace: true });
        }
      } catch (err) {
        console.error("Failed to check setup:", err);
      } finally {
        setChecking(false);
      }
    };
    checkSetup();
  }, [navigate]);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#111111] flex flex-col items-center justify-center">
        {!imageError ? (
          <img
            src={logo}
            alt="WATAR"
            onError={() => setImageError(true)}
            className="h-14 w-auto mb-4 object-contain"
          />
        ) : (
          <img
            src={watarMonogram}
            alt="WATAR"
            className="w-16 h-16 mb-4 object-contain"
          />
        )}
        <p className="text-[#868989] text-sm">Initializing WATAR...</p>
      </div>
    );
  }

  return null;
};

function App() {
  useEffect(() => {
    const handleOnline = () => {
      backupApi.retryPendingSync?.().catch(() => {});
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  return (
    <LanguageProvider>
      <UpdaterProvider>
        <AdminMessagesProvider>
          <AppGate>
            <UpdateNotification />
            <Routes>
              <Route path="/" element={<AppEntry />} />
              <Route path="/setup" element={<SetupWizard />} />
              <Route path="/login" element={<Login />} />
              
              {/* Protected App Shell Routes */}
              <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/clients" element={<Clients />} />
                <Route path="/clients/:id" element={<ClientProfile />} />
                <Route path="/reports" element={<OwnerRoute><Reports /></OwnerRoute>} />
                <Route path="/settings" element={<Settings />} />
              </Route>
              
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppGate>
        </AdminMessagesProvider>
      </UpdaterProvider>
    </LanguageProvider>
  );
}

export default App;
