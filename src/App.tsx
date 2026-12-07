import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { CommonDashboardPage } from './pages/CommonDashboardPage';
import { KeyCheckInPage } from './pages/KeyCheckInPage';
import { ManagementDashboardPage } from './pages/ManagementDashboardPage';
import { PortariaDashboardPage } from './pages/PortariaDashboardPage';
import { PublicRoomSchedulePage } from './pages/PublicRoomSchedulePage';
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage';

/**
 * Redireciona automaticamente cada perfil para sua página correspondente:
 * - SUPER_ADMIN -> /admin (SuperAdminDashboardPage - painel global da plataforma)
 * - PORTARIA -> /portaria (PortariaDashboardPage - balcão de chaves e leitor QR)
 * - COMMON -> /portal (CommonDashboardPage - visualização e reservas)
 * - ADMIN / OWNER -> /gestao (ManagementDashboardPage - painel do workspace)
 */
const RoleHomeRedirect: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role === 'SUPER_ADMIN') {
    return <Navigate to="/admin" replace />;
  }
  if (user.role === 'PORTARIA') {
    return <Navigate to="/portaria" replace />;
  }
  return user.role === 'COMMON' ? (
    <Navigate to="/portal" replace />
  ) : (
    <Navigate to="/gestao" replace />
  );
};

const SuperAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== 'SUPER_ADMIN') {
    return <Navigate to="/painel" replace />;
  }
  return <>{children}</>;
};

const PortariaRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== 'PORTARIA' && user.role !== 'ADMIN' && user.role !== 'OWNER') {
    return <Navigate to="/painel" replace />;
  }
  return <>{children}</>;
};

const CommonRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role === 'SUPER_ADMIN') {
    return <Navigate to="/admin" replace />;
  }
  if (user.role === 'PORTARIA') {
    return <Navigate to="/portaria" replace />;
  }
  if (user.role !== 'COMMON') {
    return <Navigate to="/gestao" replace />;
  }
  return <>{children}</>;
};

const ManagementRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role === 'SUPER_ADMIN') {
    return <Navigate to="/admin" replace />;
  }
  if (user.role === 'PORTARIA') {
    return <Navigate to="/portaria" replace />;
  }
  if (user.role === 'COMMON') {
    return <Navigate to="/portal" replace />;
  }
  return <>{children}</>;
};

const AuthenticatedKeyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  if (!isAuthenticated || !user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  if (user.role === 'SUPER_ADMIN') {
    return <Navigate to="/admin" replace />;
  }
  return <>{children}</>;
};

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (isAuthenticated) {
    const params = new URLSearchParams(location.search);
    const redirect = params.get('redirect');
    if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
      return <Navigate to={redirect} replace />;
    }
    return <Navigate to="/painel" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <AuthPage />
              </PublicRoute>
            }
          />
          <Route
            path="/reset-password"
            element={
              <PublicRoute>
                <AuthPage initialMode="reset" />
              </PublicRoute>
            }
          />
          <Route path="/sala/:id" element={<PublicRoomSchedulePage />} />
          <Route
            path="/chave/:id"
            element={
              <AuthenticatedKeyRoute>
                <KeyCheckInPage />
              </AuthenticatedKeyRoute>
            }
          />
          <Route path="/painel" element={<RoleHomeRedirect />} />
          <Route
            path="/portal"
            element={
              <CommonRoute>
                <CommonDashboardPage />
              </CommonRoute>
            }
          />
          <Route
            path="/gestao"
            element={
              <ManagementRoute>
                <ManagementDashboardPage />
              </ManagementRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <SuperAdminRoute>
                <SuperAdminDashboardPage />
              </SuperAdminRoute>
            }
          />
          <Route
            path="/portaria"
            element={
              <PortariaRoute>
                <PortariaDashboardPage />
              </PortariaRoute>
            }
          />
          <Route path="*" element={<Navigate to="/painel" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
