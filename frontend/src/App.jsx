/**
 * RailGuard - App Router
 * Defines all routes with protected and admin-only guards.
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SimProvider } from './context/SimContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';


// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import BookTicket from './pages/BookTicket';
import QRVerification from './pages/QRVerification';
import MapPage from './pages/MapPage';
import AdminPanel from './pages/admin/AdminPanel';

export default function App() {
  return (
    <SimProvider>
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Public */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Protected (authenticated users) */}
              <Route path="/dashboard" element={
                <ProtectedRoute><Dashboard /></ProtectedRoute>
              } />
              <Route path="/book" element={
                <ProtectedRoute><BookTicket /></ProtectedRoute>
              } />
              <Route path="/qr-verify" element={
                <ProtectedRoute><QRVerification /></ProtectedRoute>
              } />
              <Route path="/map" element={
                <ProtectedRoute><MapPage /></ProtectedRoute>
              } />

              {/* Admin only */}
              <Route path="/admin/*" element={
                <ProtectedRoute adminOnly><AdminPanel /></ProtectedRoute>
              } />

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>

        {/* Toast notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0c4a6e',
              color: '#e0f2fe',
              border: '1px solid rgba(14,165,233,0.3)',
              borderRadius: '12px',
            },
            success: {
              iconTheme: { primary: '#22c55e', secondary: '#0c4a6e' },
            },
            error: {
              iconTheme: { primary: '#ef4444', secondary: '#0c4a6e' },
            },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
    </SimProvider>
  );
}
