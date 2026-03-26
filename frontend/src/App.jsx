import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Home from './components/Home';
import Login from './components/Login';
import Register from './components/Register';
import Unauthorized from './components/Unauthorized';
import VentWall from './components/VentWall';
import Dashboard from './components/Dashboard';
import MyProfile from './components/MyProfile';
import Settings from './components/Settings';
import Journal from './components/Journal';
import MoodTracker from './components/MoodTracker';
import Resources from './components/Resources';
import StatusFeed from './components/StatusFeed';
import Sessions from './components/Sessions';
import Notifications from './components/Notifications';
import CounselorDashboard from './components/CounselorDashboard';
import CounselorSessions from './components/CounselorSessions';
import CounselorProfile from './components/CounselorProfile';
import PaymentVerify from './components/PaymentVerify';
import Messages from './components/Messages';
import SessionRecord from './components/SessionRecord';

const NO_NAVBAR_ROUTES = ['/login', '/register'];

function AppLayout() {
  const location = useLocation();
  const hideNavbar = NO_NAVBAR_ROUTES.includes(location.pathname);

  return (
    <>
      {!hideNavbar && <Navbar />}
      <div style={!hideNavbar ? { paddingTop: '3.5rem' } : undefined}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Shared: user + counselor */}
          <Route path="/ventwall" element={<ProtectedRoute allowedRoles={['user', 'counselor']}><VentWall /></ProtectedRoute>} />
          <Route path="/resources" element={<ProtectedRoute allowedRoles={['user', 'counselor']}><Resources /></ProtectedRoute>} />
          <Route path="/help" element={<ProtectedRoute allowedRoles={['user', 'counselor']}><Resources /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute allowedRoles={['user', 'counselor']}><Notifications /></ProtectedRoute>} />
          <Route path="/messages" element={<ProtectedRoute allowedRoles={['user', 'counselor']}><Messages /></ProtectedRoute>} />
          <Route path="/sessions/:id/record" element={<ProtectedRoute allowedRoles={['user', 'counselor']}><SessionRecord /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute allowedRoles={['user']}><MyProfile /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute allowedRoles={['user', 'counselor']}><Settings /></ProtectedRoute>} />

          {/* User-only */}
          <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['user']}><Dashboard /></ProtectedRoute>} />
          <Route path="/journal" element={<ProtectedRoute allowedRoles={['user']}><Journal /></ProtectedRoute>} />
          <Route path="/mood" element={<ProtectedRoute allowedRoles={['user']}><MoodTracker /></ProtectedRoute>} />
          <Route path="/status" element={<ProtectedRoute allowedRoles={['user']}><StatusFeed /></ProtectedRoute>} />
          <Route path="/sessions" element={<ProtectedRoute allowedRoles={['user']}><Sessions /></ProtectedRoute>} />
          <Route path="/payment/verify" element={<ProtectedRoute allowedRoles={['user']}><PaymentVerify /></ProtectedRoute>} />

          {/* Counselor-only */}
          <Route path="/counselor/dashboard" element={<ProtectedRoute allowedRoles={['counselor']}><CounselorDashboard /></ProtectedRoute>} />
          <Route path="/counselor/sessions" element={<ProtectedRoute allowedRoles={['counselor']}><CounselorSessions /></ProtectedRoute>} />
          <Route path="/counselor/profile" element={<ProtectedRoute allowedRoles={['counselor']}><CounselorProfile /></ProtectedRoute>} />
        </Routes>
      </div>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppLayout />
      </Router>
    </AuthProvider>
  );
}

export default App;
