import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Lock, Mail, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/ui/BrandLogo';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  useEffect(() => {
    setMode(searchParams.get('mode') === 'register' ? 'register' : 'login');
  }, [searchParams]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(fullName, email, password);
        navigate('/dashboard');
      } else {
        await login(email, password);
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await login('alex@fitmaster.app', 'FitMaster123!');
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo account unavailable.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#F4F9FE] dark:bg-[#071426] lg:grid-cols-12">
      {/* Left Architectural Brand Panel */}
      <div className="hidden flex-col justify-between bg-[#0D47A1] p-12 text-[#E3F2FD] lg:col-span-5 lg:flex">
        <Link to="/" className="inline-flex w-fit items-center">
          <BrandLogo size="md" onDarkBg />
        </Link>

        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#90CAF9]">
            Save Your Spot
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-white">
            Pick up right where you stopped on every visit.
          </h2>
          <ul className="mt-8 space-y-3.5 text-sm text-[#E3F2FD]/90">
            {[
              'Tracks your exact workout day, completed sessions, and next lift up',
              'Preserves skipped & stretched schedules across your training cycle',
              'Keeps multiple user profiles, weigh-ins, and PRs completely separate',
              'Creating an account automatically carries over your current guest plan',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#90CAF9]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-mono text-xs text-[#AAC4F5]">
          DEMO ACCOUNT: alex@fitmaster.app / FitMaster123!
        </p>
      </div>

      {/* Right Clean Light Form */}
      <div className="flex flex-col items-center justify-center px-4 py-12 sm:px-8 lg:col-span-7">
        <Link to="/" className="mb-6 inline-flex items-center lg:hidden">
          <BrandLogo size="md" />
        </Link>
        <div className="mb-6 flex w-full max-w-md items-center justify-between text-xs">
          <Link to="/" className="font-semibold text-[#0D47A1] hover:text-[#2196F3] dark:text-[#90CAF9]">
            ← Back to Home
          </Link>
          <Link to="/dashboard" className="font-semibold text-[#0D47A1] hover:text-[#2196F3] dark:text-[#90CAF9]">
            Continue as Guest →
          </Link>
        </div>

        <div className="card w-full max-w-md p-7 sm:p-9">
          <div className="mb-6 grid grid-cols-2 rounded-lg border border-[#AAC4F5]/70 bg-[#E3F2FD]/60 p-1 dark:border-[#0D47A1] dark:bg-[#071426]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-md py-2 text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                  : 'text-[#0D47A1]/75 hover:text-[#0D47A1] dark:text-[#AAC4F5]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-md py-2 text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                  : 'text-[#0D47A1]/75 hover:text-[#0D47A1] dark:text-[#AAC4F5]'
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="font-display text-2xl font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
            {mode === 'login' ? 'Sign in to resume your plan' : 'Create your FitMaster account'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#AAC4F5]">
            {mode === 'login'
              ? 'Jump straight back to the exact workout day where you stopped.'
              : 'Your active plan, workout days, and logged progress will be saved to your account.'}
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-[#0D47A1] bg-[#E3F2FD] px-4 py-3 text-sm font-medium text-[#0D47A1] dark:border-[#90CAF9]/60 dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="label-text">Full Name</label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#0D47A1]/50 dark:text-[#90CAF9]/70" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jordan Taylor"
                    className="input-field pl-10"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="label-text">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#0D47A1]/50 dark:text-[#90CAF9]/70" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="label-text">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#0D47A1]/50 dark:text-[#90CAF9]/70" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting
                ? 'Please wait...'
                : mode === 'register'
                ? 'Create Account & Save Progress'
                : 'Sign In & Resume'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-[#E3F2FD] pt-5 dark:border-[#0D47A1]/50">
            <button
              type="button"
              disabled={submitting}
              onClick={handleDemoLogin}
              className="btn-secondary w-full"
            >
              Sign In as Demo Athlete (Alex Rivera)
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-500 dark:text-[#AAC4F5]/75">
              Pre-loaded with Day 1 completed so you can test Resume Tracking immediately
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
