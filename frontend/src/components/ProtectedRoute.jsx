import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * Wraps a route so only authenticated users with an allowed role can access it.
 *
 *  <ProtectedRoute allowedRoles={['user']}>         — user-only
 *  <ProtectedRoute allowedRoles={['counselor']}>    — counselor-only
 *  <ProtectedRoute allowedRoles={['admin']}>        — admin-only
 *  <ProtectedRoute allowedRoles={['user','counselor']}> — both
 *  <ProtectedRoute>                                  — any logged-in user
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const role = (user.role || 'user').toLowerCase();
    if (!allowedRoles.includes(role)) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return children;
}
