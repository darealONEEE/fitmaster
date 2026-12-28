import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Download,
  Moon,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { usePwaInstall } from '../lib/pwaInstall';
import BrandLogo from '../components/ui/BrandLogo';
import InstallPwaModal from '../components/pwa/InstallPwaModal';

const PREVIEW_TABS = {
  upper: {
    label: 'Upper A',
    subtitle: 'Monday • Push & Pull Strength • 60 min',
    rows: [
      { lift: 'Barbell Bench Press', muscle: 'Chest', rx: '4 × 6–10', rest: '120s', rpe: 'RPE 8' },
      { lift: 'Seated Cable Row', muscle: 'Back', rx: '4 × 8–12', rest: '90s', rpe: 'RPE 8' },
      { lift: 'Seated Dumbbell Shoulder Press', muscle: 'Shoulders', rx: '3 × 8–12', rest: '90s', rpe: 'RPE 8' },
      { lift: 'Wide-Grip Lat Pulldown', muscle: 'Back', rx: '3 × 8–12', rest: '90s', rpe: 'RPE 8' },
      { lift: 'Cable Tricep Rope Pushdown', muscle: 'Triceps', rx: '3 × 10–15', rest: '60s', rpe: 'RPE 8.5' },
    ],
    footer: 'Double progression: add 2.5 kg once all 4 sets reach the top of the rep range cleanly.',
  },
  lower: {
    label: 'Lower A',
    subtitle: 'Tuesday • Quad & Glute Focus • 60 min',
    rows: [
      { lift: 'Barbell Back Squat', muscle: 'Quads', rx: '4 × 6–8', rest: '150s', rpe: 'RPE 8' },
      { lift: 'Barbell Romanian Deadlift', muscle: 'Hamstrings', rx: '3 × 8–10', rest: '120s', rpe: 'RPE 8' },
      { lift: 'Barbell Hip Thrust', muscle: 'Glutes', rx: '3 × 8–12', rest: '105s', rpe: 'RPE 8.5' },
      { lift: 'Seated Leg Extension', muscle: 'Quads', rx: '3 × 12–15', rest: '60s', rpe: 'RPE 9' },
      { lift: 'Dead Bug Core Brace', muscle: 'Core', rx: '3 × 10/side', rest: '45s', rpe: 'Controlled' },
    ],
    footer: 'Lower-back sensitivity flagged? Automatically swaps Squat & RDL for Leg Press & Glute Bridge.',
  },
  nutrition: {
    label: 'Fueling',
    subtitle: 'Lean Muscle Building • 76.5 kg Intermediate',
    rows: [
      { lift: 'Daily Energy Target', muscle: 'TDEE +300', rx: '2,740 kcal', rest: 'BMR 1,755', rpe: 'Lean Surplus' },
      { lift: 'Protein Intake', muscle: '2.0 g / kg', rx: '153 g', rest: '22% kcal', rpe: 'Priority' },
      { lift: 'Carbohydrates', muscle: 'Training Fuel', rx: '361 g', rest: '53% kcal', rpe: 'Glycogen' },
      { lift: 'Dietary Fats', muscle: 'Hormonal', rx: '76 g', rest: '25% kcal', rpe: 'Balanced' },
      { lift: 'Daily Hydration', muscle: 'Baseline', rx: '3.2 L', rest: '13 glasses', rpe: '+Electrolytes' },
    ],
    footer: 'Educational estimates paired with affordable staples: eggs, oats, rice, chicken, lentils, yogurt.',
  },
} as const;

const PILLARS = [
  {
    num: '01',
    title: 'Rule-Based Programming, Not Random Lists',
    body: 'Split selection, weekly set volume, rest periods, and exercise order are computed from your training age, weekly availability, session length, equipment, and recovery capacity.',
    detail: 'Injury flags automatically filter contraindicated lifts and surface joint-safe substitutions.',
  },
  {
    num: '02',
    title: 'Live Exercise Database & Form Reference',
    body: 'Search by movement, muscle group, equipment, or difficulty across our curated strength library synced with the WGER REST API — cached locally so offline gym sessions never break your plan.',
    detail: 'Every lift includes execution steps, coaching cues, and one-click swaps inside your schedule.',
  },
  {
    num: '03',
    title: 'Practical, Affordable Nutrition Targets',
    body: 'Mifflin-St Jeor calorie and macro estimates matched to bulking, cutting, or recomposition, paired with real grocery staples and a USDA FoodData Central lookup.',
    detail: 'Clear educational guidance tailored to omnivore, vegetarian, vegan, dairy-free, or budget preferences.',
  },
  {
    num: '04',
    title: 'Closed-Loop Strength & Body Analytics',
    body: 'Log completed sessions with actual weights and reps to track estimated 1RM curves, automatic Personal Records, body weight trends, tape measurements, and optional private check-in photos.',
    detail: 'All goals are unrestricted by gender so every lifter trains toward the exact physique they want.',
  },
];

const SPLIT_MATRIX = [
  { split: 'Beginner Full-Body', days: '2–3 days / wk', structure: 'Mon · Wed · Fri', focus: 'Movement mastery & 48h recovery spacing', bestFor: '0–6 months lifting' },
  { split: 'Upper / Lower Split', days: '4 days / wk', structure: 'Mon · Tue · Thu · Fri', focus: 'Balanced strength & hypertrophy stimulus', bestFor: 'Intermediate lifters' },
  { split: 'Push / Pull / Legs', days: '5–6 days / wk', structure: 'Push · Pull · Legs ×2', focus: 'High-volume specialization & recovery separation', bestFor: 'Hypertrophy & glute/physique goals' },
  { split: 'Strength Progression', days: '3–5 days / wk', structure: 'Compound anchors + accessories', focus: 'Lower reps (4–6), 180s rest, RPE tracking', bestFor: 'Maximal force & PR development' },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { canPromptNatively, isInstalled, triggerNativeInstall } = usePwaInstall();
  const [activeTab, setActiveTab] = useState<keyof typeof PREVIEW_TABS>('upper');
  const [showInstallModal, setShowInstallModal] = useState(false);

  const handleDownloadApp = async () => {
    if (canPromptNatively) {
      const outcome = await triggerNativeInstall();
      if (outcome !== 'unavailable') return;
    }
    setShowInstallModal(true);
  };

  const currentTab = PREVIEW_TABS[activeTab];

  return (
    <div className="min-h-screen bg-[#F4F9FE] text-[#0B1F3A] dark:bg-[#071426] dark:text-[#E3F2FD]">
      {/* Architectural Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#AAC4F5]/70 bg-white/95 backdrop-blur-sm dark:border-[#0D47A1]/50 dark:bg-[#071426]/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex shrink-0 items-center">
            <BrandLogo size="md" />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#0D47A1]/80 dark:text-[#AAC4F5] md:flex">
            <Link to="/workouts" className="hover:text-[#2196F3] transition-colors">Workouts</Link>
            <Link to="/exercises" className="hover:text-[#2196F3] transition-colors">Exercises</Link>
            <Link to="/nutrition" className="hover:text-[#2196F3] transition-colors">Nutrition</Link>
            <Link to="/lifestyle" className="hover:text-[#2196F3] transition-colors">Lifestyle</Link>
            <Link to="/progress" className="hover:text-[#2196F3] transition-colors">Progress</Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {!isInstalled && (
              <button
                type="button"
                onClick={handleDownloadApp}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2196F3] bg-[#E3F2FD] px-2.5 py-2 text-xs font-bold text-[#0D47A1] transition-colors hover:bg-[#90CAF9]/40 dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]"
                title="Download FitMaster App (PWA)"
              >
                <Download className="h-3.5 w-3.5 text-[#2196F3]" />
                <span className="hidden sm:inline">Download App</span>
                <span className="sm:hidden">App</span>
              </button>
            )}
            <button
              onClick={toggleTheme}
              className="rounded-lg border border-[#AAC4F5] bg-white p-2 text-[#0D47A1] hover:bg-[#E3F2FD] dark:border-[#0D47A1]/60 dark:bg-[#0B1B36] dark:text-[#90CAF9]"
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <>
                <Link to="/dashboard" className="btn-secondary hidden whitespace-nowrap sm:inline-flex">
                  Dashboard ({user.fullName.split(' ')[0]})
                </Link>
                <Link to="/assessment" className="btn-primary whitespace-nowrap px-3.5 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm">
                  <span className="sm:hidden">Assessment</span>
                  <span className="hidden sm:inline">Start Assessment</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <Link to="/auth" className="btn-secondary whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm">
                  Sign In
                </Link>
                <Link to="/auth?mode=register" className="btn-primary whitespace-nowrap px-3.5 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm">
                  <span className="sm:hidden">Sign Up</span>
                  <span className="hidden sm:inline">Create Account</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Hero Section */}
      <section className="border-b border-[#AAC4F5]/65 bg-[#E3F2FD]/55 dark:border-[#0D47A1]/45 dark:bg-[#071426]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-start gap-12 lg:grid-cols-12">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-6 lg:pt-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2196F3] dark:text-[#90CAF9]">
                Personalized Strength · Nutrition · Progress
              </p>

              <h1 className="mt-4 font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-[#0D47A1] dark:text-[#E3F2FD] sm:text-5xl lg:text-[56px]">
                Structured gym coaching built around how you actually train.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#0B1F3A]/80 dark:text-[#AAC4F5] sm:text-lg">
                Complete a 2-minute assessment covering your experience, schedule, equipment, and
                joint limitations. FitMaster builds an editable weekly program, realistic daily
                nutrition targets, and strength analytics that adapt as you progress.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to={user ? '/assessment' : '/auth?mode=register'}
                  className="btn-primary px-6 py-3.5 text-sm sm:text-base"
                >
                  {user ? 'Build My Training Plan' : 'Create Free Account'} <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={user ? '/dashboard' : '/auth'}
                  className="btn-secondary px-5 py-3.5 text-sm sm:text-base"
                >
                  {user ? 'Open Dashboard' : 'Sign In'} <ArrowUpRight className="h-4 w-4" />
                </Link>
                {!isInstalled && (
                  <button
                    type="button"
                    onClick={handleDownloadApp}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#2196F3] bg-white px-4 py-3.5 text-sm font-bold text-[#0D47A1] transition-colors hover:bg-[#E3F2FD] dark:bg-[#0B1B36] dark:text-[#E3F2FD] dark:hover:bg-[#0D47A1]/40"
                  >
                    <Download className="h-4 w-4 text-[#2196F3]" />
                    Download App
                  </button>
                )}
              </div>

              {/* Structured Metrics Strip */}
              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#AAC4F5] pt-6 dark:border-[#0D47A1]/60">
                <div>
                  <p className="metric-num text-2xl font-bold text-[#0D47A1] dark:text-[#E3F2FD] sm:text-3xl">42+</p>
                  <p className="mt-0.5 text-xs font-medium text-[#0B1F3A]/70 dark:text-[#90CAF9]">
                    Curated lifts + WGER API
                  </p>
                </div>
                <div>
                  <p className="metric-num text-2xl font-bold text-[#0D47A1] dark:text-[#E3F2FD] sm:text-3xl">6</p>
                  <p className="mt-0.5 text-xs font-medium text-[#0B1F3A]/70 dark:text-[#90CAF9]">
                    Rule-matched splits
                  </p>
                </div>
                <div>
                  <p className="metric-num text-2xl font-bold text-[#0D47A1] dark:text-[#E3F2FD] sm:text-3xl">11</p>
                  <p className="mt-0.5 text-xs font-medium text-[#0B1F3A]/70 dark:text-[#90CAF9]">
                    Level-adaptive guides
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Program Sheet */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-[#AAC4F5] bg-white shadow-[0_8px_30px_rgba(13,71,161,0.08)] dark:border-[#0D47A1]/70 dark:bg-[#0B1B36]">
                {/* Sheet Top Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#AAC4F5]/70 bg-[#E3F2FD]/70 px-5 py-3.5 dark:border-[#0D47A1]/60 dark:bg-[#0D47A1]/30">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0D47A1] dark:text-[#90CAF9]">
                      Live Output Preview
                    </p>
                    <p className="font-display text-sm font-bold text-[#0B1F3A] dark:text-[#E3F2FD]">
                      {currentTab.subtitle}
                    </p>
                  </div>

                  <div className="inline-flex rounded-lg border border-[#AAC4F5] bg-white p-0.5 dark:border-[#0D47A1] dark:bg-[#071426]">
                    {(Object.keys(PREVIEW_TABS) as (keyof typeof PREVIEW_TABS)[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveTab(key)}
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                          activeTab === key
                            ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                            : 'text-[#0D47A1]/75 hover:text-[#0D47A1] dark:text-[#AAC4F5]'
                        }`}
                      >
                        {PREVIEW_TABS[key].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dense Tabular Training Sheet */}
                <div className="divide-y divide-[#E3F2FD] dark:divide-[#0D47A1]/35">
                  <div className="grid grid-cols-12 bg-[#F4F9FE] px-5 py-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0D47A1]/70 dark:bg-[#071426]/60 dark:text-[#90CAF9]">
                    <span className="col-span-6">Movement / Target</span>
                    <span className="col-span-3 text-right">Prescription</span>
                    <span className="col-span-3 text-right">Rest / Effort</span>
                  </div>

                  {currentTab.rows.map((row, idx) => (
                    <div
                      key={row.lift}
                      className="grid grid-cols-12 items-center px-5 py-3 text-sm transition-colors hover:bg-[#E3F2FD]/35 dark:hover:bg-[#0D47A1]/15"
                    >
                      <div className="col-span-6 pr-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-semibold text-[#2196F3] dark:text-[#90CAF9]">
                            0{idx + 1}
                          </span>
                          <div>
                            <p className="font-semibold text-[#0B1F3A] dark:text-[#E3F2FD] leading-snug">
                              {row.lift}
                            </p>
                            <p className="text-[11px] text-[#0D47A1]/65 dark:text-[#AAC4F5]/75">
                              {row.muscle}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="col-span-3 text-right font-mono text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9] tabular-nums">
                        {row.rx}
                      </div>
                      <div className="col-span-3 text-right font-mono text-[11px] text-slate-600 dark:text-[#AAC4F5] tabular-nums">
                        {row.rest} · {row.rpe}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Sheet Coaching Footnote */}
                <div className="border-t border-[#AAC4F5]/70 bg-[#F4F9FE] px-5 py-3 text-xs text-[#0D47A1]/85 dark:border-[#0D47A1]/50 dark:bg-[#071426]/70 dark:text-[#AAC4F5]">
                  <span className="font-mono font-semibold text-[#2196F3] dark:text-[#90CAF9]">COACH NOTE: </span>
                  {currentTab.footer}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Numbered Methodology Section (Anti-slop editorial 2x2 hairline grid) */}
      <section id="methodology" className="bg-white py-20 dark:bg-[#0B1B36]/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2196F3] dark:text-[#90CAF9]">
              System Architecture
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.02em] text-[#0D47A1] dark:text-[#E3F2FD] sm:text-4xl">
              Designed like a real strength coach’s notebook — powered by your data.
            </h2>
          </div>

          <div className="mt-12 grid border-t border-l border-[#AAC4F5]/70 dark:border-[#0D47A1]/50 md:grid-cols-2">
            {PILLARS.map((pillar) => (
              <div
                key={pillar.num}
                className="border-r border-b border-[#AAC4F5]/70 p-7 sm:p-9 dark:border-[#0D47A1]/50"
              >
                <span className="font-mono text-sm font-semibold text-[#2196F3] dark:text-[#90CAF9]">
                  {pillar.num}
                </span>
                <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-[#0D47A1] dark:text-[#E3F2FD]">
                  {pillar.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#0B1F3A]/80 dark:text-[#AAC4F5]">
                  {pillar.body}
                </p>
                <p className="mt-4 flex items-start gap-2 border-t border-[#E3F2FD] pt-3.5 text-xs font-medium text-[#0D47A1] dark:border-[#0D47A1]/40 dark:text-[#90CAF9]">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2196F3]" />
                  <span>{pillar.detail}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Split Architecture Reference Table */}
      <section id="splits" className="border-t border-[#AAC4F5]/65 bg-[#F4F9FE] py-20 dark:border-[#0D47A1]/45 dark:bg-[#071426]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2196F3] dark:text-[#90CAF9]">
                Weekly Structures
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.02em] text-[#0D47A1] dark:text-[#E3F2FD]">
                Splits matched to recovery capacity
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#0B1F3A]/75 dark:text-[#AAC4F5]">
              Instead of piling random exercises onto advanced users, FitMaster scales weekly set
              volume, rest intervals, and movement complexity deliberately.
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-xl border border-[#AAC4F5] bg-white dark:border-[#0D47A1]/60 dark:bg-[#0B1B36]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#AAC4F5]/70 bg-[#E3F2FD]/65 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0D47A1] dark:border-[#0D47A1]/50 dark:bg-[#0D47A1]/30 dark:text-[#90CAF9]">
                    <th className="px-5 py-3.5">Split Program</th>
                    <th className="px-5 py-3.5">Frequency</th>
                    <th className="px-5 py-3.5">Cadence</th>
                    <th className="px-5 py-3.5">Coaching Emphasis</th>
                    <th className="px-5 py-3.5">Ideal Lifter</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3F2FD] dark:divide-[#0D47A1]/40">
                  {SPLIT_MATRIX.map((row) => (
                    <tr key={row.split} className="hover:bg-[#E3F2FD]/35 dark:hover:bg-[#0D47A1]/15">
                      <td className="px-5 py-4 font-display font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                        {row.split}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-[#2196F3] dark:text-[#90CAF9]">
                        {row.days}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-[#0B1F3A]/80 dark:text-[#AAC4F5]">
                        {row.structure}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#0B1F3A]/80 dark:text-[#AAC4F5]">
                        {row.focus}
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-[#0D47A1] dark:text-[#E3F2FD]">
                        {row.bestFor}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Deep Royal Blue Architectural CTA Band */}
      <section className="bg-[#0D47A1] text-[#E3F2FD]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#90CAF9]">
              Ready When You Are
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
              Build your personalized training &amp; nutrition plan in two minutes.
            </h2>
            <p className="mt-2 text-sm text-[#AAC4F5]">
              Independent fitness profile, editable schedules, live WGER exercise library, and full progress history.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to={user ? '/assessment' : '/auth?mode=register'}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-bold text-[#0D47A1] transition-colors hover:bg-[#E3F2FD]"
            >
              {user ? 'Start Assessment' : 'Create Free Account'} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to={user ? '/dashboard' : '/auth'}
              className="inline-flex items-center gap-2 rounded-lg border border-[#90CAF9]/50 px-5 py-3 text-sm font-semibold text-[#E3F2FD] transition-colors hover:bg-[#2196F3]/25"
            >
              {user ? 'Open Dashboard' : 'Sign In'}
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#AAC4F5]/60 bg-white py-6 text-center text-xs text-[#0D47A1]/70 dark:border-[#0D47A1]/50 dark:bg-[#071426] dark:text-[#AAC4F5]/75">
        <p>© {new Date().getFullYear()} FitMaster Coaching Platform — Educational fitness and nutrition guidance.</p>
      </footer>

      {showInstallModal && <InstallPwaModal onClose={() => setShowInstallModal(false)} />}
    </div>
  );
}
