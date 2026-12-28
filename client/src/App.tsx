import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AppShell from './components/layout/AppShell';

import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import AssessmentPage from './pages/AssessmentPage';
import DashboardPage from './pages/DashboardPage';
import WorkoutPlanPage from './pages/WorkoutPlanPage';
import ExerciseLibraryPage from './pages/ExerciseLibraryPage';
import NutritionPage from './pages/NutritionPage';
import LifestylePage from './pages/LifestylePage';
import ProgressPage from './pages/ProgressPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function FullscreenAuthLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F9FE] dark:bg-[#071426]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-[#2196F3] border-t-transparent" />
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#0D47A1] dark:text-[#90CAF9]">
          Loading FitMaster...
        </p>
      </div>
    </div>
  );
}

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullscreenAuthLoader />;
  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname + location.search }} replace />;
  }
  return <Outlet />;
}

function PublicOnlyAuthRoute() {
  const { user, loading } = useAuth();
  if (loading) return <FullscreenAuthLoader />;
  if (user) {
    return (
      <Navigate
        to={user.profile?.assessmentCompleted ? '/dashboard' : '/assessment'}
        replace
      />
    );
  }
  return <AuthPage />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<PublicOnlyAuthRoute />} />

            {/* Mandatory authenticated area — no Guest Mode */}
            <Route element={<RequireAuth />}>
              <Route path="/assessment" element={<AssessmentPage />} />
              <Route element={<AppShell />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/workouts" element={<WorkoutPlanPage />} />
                <Route path="/exercises" element={<ExerciseLibraryPage />} />
                <Route path="/nutrition" element={<NutritionPage />} />
                <Route path="/lifestyle" element={<LifestylePage />} />
                <Route path="/progress" element={<ProgressPage />} />
                <Route path="/settings" element={<ProfileSettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
