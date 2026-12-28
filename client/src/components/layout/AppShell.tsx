import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Apple,
  BookOpen,
  ClipboardList,
  Download,
  Dumbbell,
  LayoutDashboard,
  Library,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  TrendingUp,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { formatLevelLabel } from '../../types';
import { usePwaInstall } from '../../lib/pwaInstall';
import BrandLogo from '../ui/BrandLogo';
import InstallPwaModal from '../pwa/InstallPwaModal';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workouts', label: 'Workout Plan', icon: Dumbbell },
  { to: '/exercises', label: 'Exercise Library', icon: Library },
  { to: '/nutrition', label: 'Nutrition', icon: Apple },
  { to: '/lifestyle', label: 'Lifestyle & Tips', icon: BookOpen },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/settings', label: 'Profile & Settings', icon: Settings },
];

const MOBILE_BOTTOM_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/exercises', label: 'Exercises', icon: Library },
  { to: '/nutrition', label: 'Nutrition', icon: Apple },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { canPromptNatively, isInstalled, triggerNativeInstall } = usePwaInstall();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);
  const [showInstallModal, setShowInstallModal] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleDownloadAppClick = async () => {
    if (canPromptNatively) {
      const outcome = await triggerNativeInstall();
      if (outcome !== 'unavailable') return;
    }
    setShowInstallModal(true);
  };

  return (
    <div className="min-h-screen bg-[#F4F9FE] text-[#0B1F3A] dark:bg-[#071426] dark:text-[#E3F2FD]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#AAC4F5]/70 bg-white dark:border-[#0D47A1]/50 dark:bg-[#0B1B36] lg:flex">
        <Link to="/" className="flex h-16 items-center border-b border-[#AAC4F5]/60 px-5 dark:border-[#0D47A1]/50">
          <BrandLogo size="md" />
        </Link>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#E3F2FD] text-[#0D47A1] font-semibold before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r before:bg-[#2196F3] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]'
                    : 'text-[#0B1F3A]/75 hover:bg-[#E3F2FD]/60 hover:text-[#0D47A1] dark:text-[#AAC4F5] dark:hover:bg-[#0D47A1]/25 dark:hover:text-[#E3F2FD]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#AAC4F5]/60 p-4 dark:border-[#0D47A1]/50 space-y-2">
          <div className="flex items-center justify-between rounded-lg border border-[#AAC4F5]/60 bg-[#E3F2FD]/55 px-3 py-2.5 dark:border-[#0D47A1]/50 dark:bg-[#071426]/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#0D47A1] dark:text-[#E3F2FD]">{user?.fullName}</p>
              <p className="truncate font-mono text-[10px] text-[#2196F3] dark:text-[#90CAF9]">
                {user?.isGuest ? 'Guest Mode' : 'Saved Account'} · {formatLevelLabel(user?.profile?.experienceLevel)}
              </p>
            </div>
            <button
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="rounded-md p-2 text-[#0D47A1] hover:bg-[#AAC4F5]/40 dark:text-[#90CAF9] dark:hover:bg-[#0D47A1]/50"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <Link
            to="/assessment"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#AAC4F5] py-2 text-xs font-semibold text-[#0D47A1] transition-colors hover:border-[#2196F3] hover:bg-[#E3F2FD]/60 dark:border-[#0D47A1]/60 dark:text-[#E3F2FD] dark:hover:bg-[#0D47A1]/40"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Fitness Assessment
          </Link>

          {!isInstalled && (
            <button
              onClick={handleDownloadAppClick}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#2196F3] bg-[#E3F2FD] py-2 text-xs font-semibold text-[#0D47A1] transition-colors hover:bg-[#90CAF9]/40 dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]"
            >
              <Download className="h-3.5 w-3.5" />
              Download App (PWA)
            </button>
          )}

          {user?.isGuest ? (
            <Link
              to="/auth?mode=register"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0D47A1] py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2196F3] dark:bg-[#2196F3]"
            >
              <LogIn className="h-3.5 w-3.5" />
              Save Account / Sign In
            </Link>
          ) : (
            <button
              onClick={() => logout()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#AAC4F5]/70 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-[#0D47A1] hover:bg-[#E3F2FD] hover:text-[#0D47A1] dark:border-[#0D47A1]/60 dark:text-[#AAC4F5]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Switch / Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#AAC4F5]/70 bg-white/95 px-4 backdrop-blur-sm dark:border-[#0D47A1]/50 dark:bg-[#0B1B36]/95 lg:hidden">
        <Link to="/" className="flex items-center">
          <BrandLogo size="sm" />
        </Link>
        <div className="flex items-center gap-1.5">
          {!isInstalled && (
            <button
              onClick={handleDownloadAppClick}
              className="inline-flex items-center gap-1 rounded-lg border border-[#2196F3] bg-[#E3F2FD] px-2.5 py-1.5 text-xs font-bold text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]"
              title="Download FitMaster App"
            >
              <Download className="h-3.5 w-3.5 text-[#2196F3]" />
              <span>App</span>
            </button>
          )}
          <button
            onClick={toggleTheme}
            className="rounded-lg p-2 text-[#0D47A1] dark:text-[#90CAF9]"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-lg p-2 text-[#0D47A1] dark:text-[#90CAF9]"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer (opens from the right edge, aligned with the burger menu button) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#071426]/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex h-full w-72 flex-col justify-between overflow-y-auto border-l border-[#AAC4F5]/70 bg-white p-4 shadow-2xl dark:border-[#0D47A1]/60 dark:bg-[#0B1B36]"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="mb-4 flex items-center justify-between border-b border-[#AAC4F5]/60 pb-3 dark:border-[#0D47A1]/50">
                <span className="font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">Navigation</span>
                <button onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-[#E3F2FD] text-[#0D47A1] font-semibold dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]'
                          : 'text-[#0B1F3A]/80 dark:text-[#AAC4F5]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="space-y-2 border-t border-[#AAC4F5]/60 pt-4 dark:border-[#0D47A1]/50">
              <div className="rounded-lg border border-[#AAC4F5]/60 bg-[#E3F2FD]/55 px-3 py-2 dark:border-[#0D47A1]/50 dark:bg-[#071426]/60">
                <p className="truncate text-sm font-semibold text-[#0D47A1] dark:text-[#E3F2FD]">{user?.fullName}</p>
                <p className="truncate font-mono text-[10px] text-[#2196F3] dark:text-[#90CAF9]">
                  {user?.isGuest ? 'Guest Mode' : 'Saved Account'} · {formatLevelLabel(user?.profile?.experienceLevel)}
                </p>
              </div>

              <Link
                to="/assessment"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-lg border border-[#AAC4F5] py-2 text-xs font-semibold text-[#0D47A1] dark:border-[#0D47A1]/60 dark:text-[#E3F2FD]"
              >
                <ClipboardList className="h-3.5 w-3.5" />
                Fitness Assessment
              </Link>

              {!isInstalled && (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleDownloadAppClick();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#2196F3] bg-[#E3F2FD] py-2 text-xs font-semibold text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download App (PWA)
                </button>
              )}

              {user?.isGuest ? (
                <Link
                  to="/auth?mode=register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0D47A1] py-2 text-xs font-semibold text-white dark:bg-[#2196F3]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Save Account / Sign In
                </Link>
              ) : (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#AAC4F5] py-2 text-xs font-semibold text-[#0D47A1] dark:border-[#0D47A1]/60 dark:text-[#AAC4F5]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Switch / Sign Out
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="lg:pl-64">
        {isOffline && (
          <div className="flex items-center justify-center gap-2 bg-[#0D47A1] px-4 py-2 text-xs font-semibold text-[#E3F2FD]">
            <WifiOff className="h-3.5 w-3.5 text-[#90CAF9]" />
            Offline Gym Mode active — workouts, timers, plate calculator, and logs continue saving locally.
          </div>
        )}
        <div className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
          <Outlet key={user?.id ?? 'loading'} />
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-[#AAC4F5]/70 bg-white/95 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-sm dark:border-[#0D47A1]/50 dark:bg-[#0B1B36]/95 lg:hidden">
        {MOBILE_BOTTOM_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold ${
                isActive ? 'text-[#0D47A1] dark:text-[#90CAF9]' : 'text-slate-500 dark:text-[#AAC4F5]/70'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {showInstallModal && <InstallPwaModal onClose={() => setShowInstallModal(false)} />}
    </div>
  );
}
