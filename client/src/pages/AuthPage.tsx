import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { warmUpBackend } from '../lib/api';
import BrandLogo from '../components/ui/BrandLogo';

const PENDING_SIGNUP_KEY = 'fitmaster_pending_signup';

interface PendingSignup {
  fullName: string;
  email: string;
  password: string;
}

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [step, setStep] = useState<'form' | 'verify'>('form');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [wakingServer, setWakingServer] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const { login, requestRegistrationOtp, verifyAndRegister } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectAfterAuth = (location.state as { from?: string } | null)?.from || '/dashboard';

  // Proactively warm up the cloud API as soon as the Auth page opens
  useEffect(() => {
    void warmUpBackend();
  }, []);

  // Show a reassuring status hint if a fresh server deploy takes > 2.5s to wake
  useEffect(() => {
    if (!submitting) {
      setWakingServer(false);
      return;
    }
    const timer = window.setTimeout(() => setWakingServer(true), 2500);
    return () => window.clearTimeout(timer);
  }, [submitting]);

  useEffect(() => {
    setMode(searchParams.get('mode') === 'register' ? 'register' : 'login');
  }, [searchParams]);

  // Countdown timer for Resend Verification button
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldown]);

  // Auto-complete registration if user clicked Supabase's confirmation link in Gmail
  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = hashParams.get('access_token');
    const tokenHash = searchParams.get('token_hash');

    if (!accessToken && !tokenHash) return;

    const rawPending = sessionStorage.getItem(PENDING_SIGNUP_KEY);
    if (!rawPending) {
      setMode('register');
      setInfoMsg(
        'Your email link was verified! Enter your Full Name and Password below to finish creating your account.'
      );
      return;
    }

    let pending: PendingSignup | null = null;
    try {
      pending = JSON.parse(rawPending) as PendingSignup;
    } catch {
      pending = null;
    }
    if (!pending) return;

    setMode('register');
    setFullName(pending.fullName);
    setEmail(pending.email);
    setPassword(pending.password);
    setSubmitting(true);
    setError(null);
    setInfoMsg('Confirming your verified email with Supabase...');

    verifyAndRegister({
      fullName: pending.fullName,
      email: pending.email,
      password: pending.password,
      ...(accessToken ? { supabaseAccessToken: accessToken } : {}),
      ...(tokenHash ? { tokenHash } : {}),
    })
      .then((createdUser) => {
        sessionStorage.removeItem(PENDING_SIGNUP_KEY);
        const dest = createdUser.profile?.assessmentCompleted ? '/dashboard' : '/assessment';
        window.history.replaceState({}, document.title, dest);
        navigate(dest, { replace: true });
      })
      .catch((err) => {
        setStep('verify');
        setInfoMsg(null);
        setError(
          err instanceof Error
            ? err.message
            : 'Could not verify the confirmation link. Try entering the code or resending.'
        );
      })
      .finally(() => {
        setSubmitting(false);
      });
  }, [searchParams, verifyAndRegister, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const loggedInUser = await login(email, password);
        const dest = loggedInUser.profile?.assessmentCompleted ? redirectAfterAuth : '/assessment';
        navigate(dest, { replace: true });
        return;
      }

      // Registration Step 1: Send real Supabase verification email / code
      if (step === 'form') {
        const res = await requestRegistrationOtp(fullName, email, password);
        sessionStorage.setItem(
          PENDING_SIGNUP_KEY,
          JSON.stringify({ fullName: fullName.trim(), email: email.trim().toLowerCase(), password })
        );
        setStep('verify');
        setOtpCode('');
        setResendCooldown(60);
        setInfoMsg(res.message);
        return;
      }

      // Registration Step 2: Verify code with Supabase and create account
      const createdUser = await verifyAndRegister({
        fullName,
        email,
        password,
        code: otpCode.trim(),
      });
      sessionStorage.removeItem(PENDING_SIGNUP_KEY);
      navigate(createdUser.profile?.assessmentCompleted ? '/dashboard' : '/assessment', {
        replace: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (resendCooldown > 0 || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await requestRegistrationOtp(fullName, email, password);
      setResendCooldown(60);
      setInfoMsg(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend verification email.');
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
            Verified Account · Save Your Spot
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-white">
            Pick up right where you stopped on every visit.
          </h2>
          <ul className="mt-8 space-y-3.5 text-sm text-[#E3F2FD]/90">
            {[
              'Real email verification via Supabase ensures every Gmail/email is genuine',
              'Tracks your exact workout day, completed sessions, and next lift up',
              'Preserves skipped & stretched schedules across your training cycle',
              'Keeps multiple user profiles, weigh-ins, progress photos, and PRs separate',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#90CAF9]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-mono text-xs text-[#AAC4F5]">
          VERIFIED CLOUD ACCOUNTS · SUPABASE + RENDER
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
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
            Account Required
          </span>
        </div>

        <div className="card w-full max-w-md p-7 sm:p-9">
          <div className="mb-6 grid grid-cols-2 rounded-lg border border-[#AAC4F5]/70 bg-[#E3F2FD]/60 p-1 dark:border-[#0D47A1] dark:bg-[#071426]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setStep('form');
                setError(null);
                setInfoMsg(null);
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
            {mode === 'login'
              ? 'Sign in to resume your plan'
              : step === 'verify'
              ? 'Verify your email address'
              : 'Create your FitMaster account'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#AAC4F5]">
            {mode === 'login'
              ? 'Jump straight back to the exact workout day where you stopped.'
              : step === 'verify'
              ? `We sent a Supabase verification email to ${email}. Confirm it to prove this inbox is real.`
              : 'We will send a quick Supabase verification email to confirm your Gmail/email is real.'}
          </p>

          {infoMsg && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#2196F3] bg-[#E3F2FD]/80 px-4 py-3 text-xs font-medium text-[#0D47A1] dark:border-[#2196F3]/60 dark:bg-[#0D47A1]/35 dark:text-[#E3F2FD]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2196F3]" />
              <span>{infoMsg}</span>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-[#0D47A1] bg-[#E3F2FD] px-4 py-3 text-sm font-medium text-[#0D47A1] dark:border-[#90CAF9]/60 dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && step === 'verify' ? (
              <>
                <div>
                  <label className="label-text">Verification Code (from your email)</label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#0D47A1]/50 dark:text-[#90CAF9]/70" />
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      minLength={6}
                      maxLength={10}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9a-zA-Z]/g, ''))}
                      placeholder="Enter 6-digit code"
                      className="input-field pl-10 font-mono text-base font-bold tracking-[0.22em]"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-[#AAC4F5]">
                    Got a confirmation button/link in your Gmail instead of a 6-digit code? Just click the link inside the email and FitMaster will verify you automatically.
                  </p>
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                  {submitting ? 'Verifying with Supabase...' : 'Verify Code & Create Account'}
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('form');
                      setError(null);
                      setInfoMsg(null);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-[#0D47A1] hover:text-[#2196F3] dark:text-[#90CAF9]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Change Email
                  </button>

                  <button
                    type="button"
                    disabled={resendCooldown > 0 || submitting}
                    onClick={handleResendCode}
                    className="inline-flex items-center gap-1 font-semibold text-[#2196F3] hover:text-[#0D47A1] disabled:opacity-50 dark:text-[#90CAF9]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Email'}
                  </button>
                </div>
              </>
            ) : (
              <>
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
                  <label className="label-text">Email Address (Gmail / Real Inbox)</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#0D47A1]/50 dark:text-[#90CAF9]/70" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@gmail.com"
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
                    ? wakingServer
                      ? 'Waking up server... almost ready'
                      : mode === 'register'
                      ? 'Sending Verification Email...'
                      : 'Signing in...'
                    : mode === 'register'
                    ? 'Send Verification Code'
                    : 'Sign In & Resume'}
                  <ArrowRight className="h-4 w-4" />
                </button>
                {submitting && wakingServer && (
                  <p className="text-center text-[11px] font-medium text-[#0D47A1]/80 dark:text-[#90CAF9]">
                    Connecting to the FitMaster cloud API — future sign-ins will be instant.
                  </p>
                )}
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
