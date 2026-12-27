import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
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

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<LandingPage />} />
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

            <Route path="/auth" element={<AuthPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
