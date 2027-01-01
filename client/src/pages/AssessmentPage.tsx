import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Dumbbell,
  Edit3,
  HeartPulse,
  RefreshCw,
  Ruler,
  Target,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/ui/BrandLogo';
import { apiRequest } from '../lib/api';
import {
  ActivityLevel,
  BiologicalSex,
  DIETARY_PREFERENCES,
  EQUIPMENT_OPTIONS,
  ExperienceLevel,
  FITNESS_GOALS,
  FitnessProfile,
  formatGoalLabel,
  formatLevelLabel,
  LIMITATION_OPTIONS,
  MUSCLE_GROUPS,
  User as UserType,
  WORKOUT_PREFERENCES,
} from '../types';

const STEPS = [
  { id: 1, title: 'Personal Info', icon: User },
  { id: 2, title: 'Goals & Level', icon: Target },
  { id: 3, title: 'Schedule & Gear', icon: Dumbbell },
  { id: 4, title: 'Preferences & Safety', icon: HeartPulse },
];

const WORKOUT_DURATION_OPTIONS = [
  { value: 30, label: '30 minutes (Express)' },
  { value: 45, label: '45 minutes (Focused)' },
  { value: 60, label: '60 minutes (Standard)' },
  { value: 75, label: '75 minutes (Extended)' },
  { value: 90, label: '90 minutes (High Volume)' },
  { value: 105, label: '105 minutes (Long Session)' },
  { value: 120, label: '120 minutes (2 Hours · Full Session)' },
  { value: 150, label: '150 minutes (2.5 Hours · Strength & Accessories)' },
  { value: 180, label: '180 minutes (3 Hours · Athlete / Powerlifting)' },
];

const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  SEDENTARY: 'Sedentary (Desk job, <5k steps)',
  LIGHT: 'Lightly Active (5k–7.5k steps)',
  MODERATE: 'Moderately Active (7.5k–10k steps)',
  ACTIVE: 'Very Active (Physical job / sports)',
  VERY_ACTIVE: 'Athlete / High Daily Output',
};

function sanitizeInt(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const firstDot = cleaned.indexOf('.');
  if (firstDot === -1) return cleaned;
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
}

function labelForId(list: { id: string; label: string }[], id: string): string {
  return list.find((item) => item.id === id)?.label ?? id.replace(/_/g, ' ');
}

export default function AssessmentPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const p: FitnessProfile | null | undefined = user?.profile;
  const isCompleted = Boolean(p?.assessmentCompleted);

  // Completed users open in clean Review/View mode; fresh users start directly in onboarding form
  const [isEditing, setIsEditing] = useState(!isCompleted);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Step 1: Personal Info (blank on fresh assessment — never pre-filled with 0/25/175/72)
  const [fullName, setFullName] = useState(isCompleted ? user?.fullName ?? '' : '');
  const [ageText, setAgeText] = useState(isCompleted && p?.age ? String(p.age) : '');
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex | ''>(
    isCompleted && p?.biologicalSex ? p.biologicalSex : ''
  );
  const [genderIdentity, setGenderIdentity] = useState(isCompleted ? p?.genderIdentity ?? '' : '');
  const [heightText, setHeightText] = useState(isCompleted && p?.heightCm ? String(p.heightCm) : '');
  const [currentWeightText, setCurrentWeightText] = useState(
    isCompleted && p?.currentWeightKg ? String(p.currentWeightKg) : ''
  );
  const [targetWeightText, setTargetWeightText] = useState(
    isCompleted && p?.targetWeightKg ? String(p.targetWeightKg) : ''
  );
  const [waistText, setWaistText] = useState(isCompleted && p?.waistCm ? String(p.waistCm) : '');
  const [chestText, setChestText] = useState(isCompleted && p?.chestCm ? String(p.chestCm) : '');
  const [hipsText, setHipsText] = useState(isCompleted && p?.hipsCm ? String(p.hipsCm) : '');

  // Step 2: Goals & Experience
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | ''>(
    isCompleted && p?.experienceLevel ? p.experienceLevel : ''
  );
  const [primaryGoal, setPrimaryGoal] = useState<string>(isCompleted && p?.primaryGoal ? p.primaryGoal : '');
  const [secondaryGoals, setSecondaryGoals] = useState<string[]>(isCompleted ? p?.secondaryGoals ?? [] : []);

  // Step 3: Schedule & Equipment
  const [gymDaysPerWeek, setGymDaysPerWeek] = useState<number | null>(
    isCompleted && p?.gymDaysPerWeek ? p.gymDaysPerWeek : null
  );
  const [preferredDurationMin, setPreferredDurationMin] = useState<number | ''>(
    isCompleted && p?.preferredDurationMin ? p.preferredDurationMin : ''
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel | ''>(
    isCompleted && p?.activityLevel ? p.activityLevel : ''
  );
  const [availableEquipment, setAvailableEquipment] = useState<string[]>(
    isCompleted && p?.availableEquipment?.length ? p.availableEquipment : []
  );

  // Step 4: Muscles, Diet, Preferences, Limitations
  const [targetMuscleGroups, setTargetMuscleGroups] = useState<string[]>(
    isCompleted ? p?.targetMuscleGroups ?? [] : []
  );
  const [workoutPreferences, setWorkoutPreferences] = useState<string[]>(
    isCompleted ? p?.workoutPreferences ?? [] : []
  );
  const [dietaryPreferences, setDietaryPreferences] = useState<string[]>(
    isCompleted && p?.dietaryPreferences?.length ? p.dietaryPreferences : []
  );
  const [limitations, setLimitations] = useState<string[]>(
    isCompleted ? (p?.limitations?.length ? p.limitations : ['none']) : []
  );
  const [limitationNotes, setLimitationNotes] = useState(isCompleted ? p?.limitationNotes ?? '' : '');

  const hydrateFromProfile = () => {
    if (!p?.assessmentCompleted) return;
    setFullName(user?.fullName ?? '');
    setAgeText(p.age ? String(p.age) : '');
    setBiologicalSex(p.biologicalSex ?? '');
    setGenderIdentity(p.genderIdentity ?? '');
    setHeightText(p.heightCm ? String(p.heightCm) : '');
    setCurrentWeightText(p.currentWeightKg ? String(p.currentWeightKg) : '');
    setTargetWeightText(p.targetWeightKg ? String(p.targetWeightKg) : '');
    setWaistText(p.waistCm ? String(p.waistCm) : '');
    setChestText(p.chestCm ? String(p.chestCm) : '');
    setHipsText(p.hipsCm ? String(p.hipsCm) : '');
    setExperienceLevel(p.experienceLevel ?? '');
    setPrimaryGoal(p.primaryGoal ?? '');
    setSecondaryGoals(p.secondaryGoals ?? []);
    setGymDaysPerWeek(p.gymDaysPerWeek ?? null);
    setPreferredDurationMin(p.preferredDurationMin ?? '');
    setActivityLevel(p.activityLevel ?? '');
    setAvailableEquipment(p.availableEquipment ?? []);
    setTargetMuscleGroups(p.targetMuscleGroups ?? []);
    setWorkoutPreferences(p.workoutPreferences ?? []);
    setDietaryPreferences(p.dietaryPreferences ?? []);
    setLimitations(p.limitations?.length ? p.limitations : ['none']);
    setLimitationNotes(p.limitationNotes ?? '');
  };

  // Keep View mode synced if user profile refreshes in background
  useEffect(() => {
    if (p?.assessmentCompleted && !isEditing) {
      hydrateFromProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, isEditing]);

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const toggleItem = (list: string[], setter: (v: string[]) => void, id: string, errorKey?: string) => {
    if (errorKey) clearFieldError(errorKey);
    if (list.includes(id)) setter(list.filter((item) => item !== id));
    else setter([...list, id]);
  };

  const toggleLimitation = (id: string) => {
    clearFieldError('limitations');
    if (id === 'none') {
      setLimitations(['none']);
      return;
    }
    const withoutNone = limitations.filter((l) => l !== 'none');
    if (withoutNone.includes(id)) {
      const next = withoutNone.filter((l) => l !== id);
      setLimitations(next);
    } else {
      setLimitations([...withoutNone, id]);
    }
  };

  const validateStep = (targetStep: number): { valid: boolean; errors: Record<string, string>; summary: string | null } => {
    const errs: Record<string, string> = {};

    if (targetStep === 1) {
      if (fullName.trim().length < 2) {
        errs.fullName = 'Please enter your name (at least 2 characters).';
      }

      const ageVal = Number(ageText);
      if (!ageText.trim() || !Number.isInteger(ageVal) || ageVal < 13 || ageVal > 100) {
        errs.age = 'Enter a valid age between 13 and 100.';
      }

      if (!biologicalSex) {
        errs.biologicalSex = 'Select your biological sex for calorie and BMR calculations.';
      }

      const heightVal = Number(heightText);
      if (!heightText.trim() || Number.isNaN(heightVal) || heightVal < 100 || heightVal > 250) {
        errs.heightCm = 'Enter a valid height between 100 and 250 cm.';
      }

      const weightVal = Number(currentWeightText);
      if (!currentWeightText.trim() || Number.isNaN(weightVal) || weightVal < 30 || weightVal > 300) {
        errs.currentWeightKg = 'Enter a valid current weight between 30 and 300 kg.';
      }

      if (targetWeightText.trim()) {
        const targetVal = Number(targetWeightText);
        if (Number.isNaN(targetVal) || targetVal < 30 || targetVal > 300) {
          errs.targetWeightKg = 'Target weight must be between 30 and 300 kg.';
        }
      }

      if (chestText.trim()) {
        const v = Number(chestText);
        if (Number.isNaN(v) || v < 40 || v > 200) errs.chestCm = 'Chest must be 40–200 cm.';
      }
      if (waistText.trim()) {
        const v = Number(waistText);
        if (Number.isNaN(v) || v < 40 || v > 200) errs.waistCm = 'Waist must be 40–200 cm.';
      }
      if (hipsText.trim()) {
        const v = Number(hipsText);
        if (Number.isNaN(v) || v < 40 || v > 200) errs.hipsCm = 'Hips must be 40–200 cm.';
      }
    }

    if (targetStep === 2) {
      if (!experienceLevel) {
        errs.experienceLevel = 'Select your current fitness experience level.';
      }
      if (!primaryGoal) {
        errs.primaryGoal = 'Select your primary fitness goal.';
      }
    }

    if (targetStep === 3) {
      if (!gymDaysPerWeek || gymDaysPerWeek < 2 || gymDaysPerWeek > 7) {
        errs.gymDaysPerWeek = 'Select how many days per week you plan to train (2–7).';
      }
      if (!preferredDurationMin || Number(preferredDurationMin) < 20 || Number(preferredDurationMin) > 240) {
        errs.preferredDurationMin = 'Select your preferred workout duration.';
      }
      if (!activityLevel) {
        errs.activityLevel = 'Select your daily activity level outside the gym.';
      }
      if (availableEquipment.length === 0) {
        errs.availableEquipment = 'Select at least one equipment option (such as Bodyweight Only).';
      }
    }

    if (targetStep === 4) {
      if (workoutPreferences.length === 0) {
        errs.workoutPreferences = 'Select at least one workout style preference.';
      }
      if (dietaryPreferences.length === 0) {
        errs.dietaryPreferences = 'Select at least one dietary preference.';
      }
      if (limitations.length === 0) {
        errs.limitations = 'Select "None" or any exercise limitations / injuries that apply.';
      }
    }

    const keys = Object.keys(errs);
    return {
      valid: keys.length === 0,
      errors: errs,
      summary: keys.length > 0 ? 'Please complete all required fields highlighted below before continuing.' : null,
    };
  };

  const handleNextStep = () => {
    const check = validateStep(step);
    if (!check.valid) {
      setFieldErrors(check.errors);
      setError(check.summary);
      return;
    }
    setFieldErrors({});
    setError(null);
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStepClick = (targetStep: number) => {
    if (targetStep <= step) {
      setError(null);
      setStep(targetStep);
      return;
    }
    // Validate every step from current up to targetStep - 1 so required fields cannot be bypassed
    for (let s = step; s < targetStep; s++) {
      const check = validateStep(s);
      if (!check.valid) {
        setStep(s);
        setFieldErrors(check.errors);
        setError(check.summary);
        return;
      }
    }
    setFieldErrors({});
    setError(null);
    setStep(targetStep);
  };

  const handleComplete = async () => {
    // Validate all 4 steps before submitting
    for (let s = 1; s <= 4; s++) {
      const check = validateStep(s);
      if (!check.valid) {
        setStep(s);
        setFieldErrors(check.errors);
        setError(check.summary);
        return;
      }
    }

    setFieldErrors({});
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: UserType }>('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: fullName.trim(),
          age: Number(ageText),
          biologicalSex,
          genderIdentity: genderIdentity.trim() || null,
          heightCm: Number(heightText),
          currentWeightKg: Number(currentWeightText),
          targetWeightKg: targetWeightText.trim() ? Number(targetWeightText) : null,
          waistCm: waistText.trim() ? Number(waistText) : null,
          chestCm: chestText.trim() ? Number(chestText) : null,
          hipsCm: hipsText.trim() ? Number(hipsText) : null,
          experienceLevel,
          primaryGoal,
          secondaryGoals: secondaryGoals.filter((g) => g !== primaryGoal),
          gymDaysPerWeek: Number(gymDaysPerWeek),
          preferredDurationMin: Number(preferredDurationMin),
          availableEquipment,
          targetMuscleGroups,
          workoutPreferences,
          dietaryPreferences,
          limitations: limitations.filter((l) => l !== 'none'),
          limitationNotes: limitationNotes.trim() || null,
          activityLevel,
        }),
      });

      setUser(res.user);

      // Adapt/generate personalized workout plan anchored to today's actual weekday through Sunday
      const jsDay = new Date().getDay();
      const startDayNumber = jsDay === 0 ? 7 : jsDay;
      await apiRequest('/workouts/generate', {
        method: 'POST',
        body: JSON.stringify({ startDayNumber }),
      });

      if (isCompleted) {
        setSavedNotice(
          'Your assessment, nutrition targets, and workout plan have been updated while keeping all your logged workouts, weight history, and PRs intact.'
        );
        setIsEditing(false);
        setStep(1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // VIEW MODE: Already-completed assessment summary with one-click Edit
  // =========================================================================
  if (isCompleted && !isEditing && p) {
    const durationOption = WORKOUT_DURATION_OPTIONS.find((d) => d.value === p.preferredDurationMin);
    const activeLimitations = (p.limitations ?? []).filter((l) => l !== 'none');

    return (
      <div className="min-h-screen bg-[#F4F9FE] px-4 py-8 dark:bg-[#071426] sm:py-12">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 font-semibold text-[#0D47A1] hover:text-[#2196F3] dark:text-[#90CAF9]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
            </Link>
            <BrandLogo size="sm" />
          </div>

          <div className="card p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#2196F3] dark:text-[#90CAF9]">
                  Saved Fitness Assessment
                </span>
                <h1 className="mt-1 font-display text-2xl font-bold text-[#0D47A1] dark:text-[#E3F2FD] sm:text-3xl">
                  Your Latest Assessment &amp; Goals
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-[#AAC4F5]">
                  Review your saved inputs below. Edit anytime if your goals, schedule, or equipment change — FitMaster will adapt your workout plan and nutrition targets while preserving all your progress.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  hydrateFromProfile();
                  setSavedNotice(null);
                  setError(null);
                  setFieldErrors({});
                  setStep(1);
                  setIsEditing(true);
                }}
                className="btn-primary shrink-0"
              >
                <Edit3 className="h-4 w-4" /> Edit Assessment &amp; Goals
              </button>
            </div>

            {savedNotice && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2196F3] bg-[#E3F2FD] px-4 py-3 text-sm text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]">
                <span className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2196F3]" />
                  {savedNotice}
                </span>
                <Link to="/workouts" className="font-bold text-[#0D47A1] underline dark:text-[#90CAF9]">
                  View Adapted Plan →
                </Link>
              </div>
            )}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {/* Personal & Body Metrics */}
            <div className="card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-[#2196F3]" />
                <h2 className="font-display text-base font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                  Personal Info &amp; Body Metrics
                </h2>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-[#E3F2FD]/55 p-3 dark:bg-[#071426]/60">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                    Name
                  </dt>
                  <dd className="mt-0.5 font-bold text-[#0D47A1] dark:text-[#E3F2FD]">{user?.fullName}</dd>
                </div>
                <div className="rounded-lg bg-[#E3F2FD]/55 p-3 dark:bg-[#071426]/60">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                    Age / Sex
                  </dt>
                  <dd className="mt-0.5 font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                    {p.age} yrs · {p.biologicalSex === 'MALE' ? 'Male' : 'Female'}
                  </dd>
                </div>
                <div className="rounded-lg bg-[#E3F2FD]/55 p-3 dark:bg-[#071426]/60">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                    Height
                  </dt>
                  <dd className="mt-0.5 font-mono font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                    {p.heightCm} cm
                  </dd>
                </div>
                <div className="rounded-lg bg-[#E3F2FD]/55 p-3 dark:bg-[#071426]/60">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                    Current Weight
                  </dt>
                  <dd className="mt-0.5 font-mono font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                    {p.currentWeightKg} kg
                  </dd>
                </div>
                {p.targetWeightKg && (
                  <div className="rounded-lg bg-[#E3F2FD]/55 p-3 dark:bg-[#071426]/60">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                      Target Weight
                    </dt>
                    <dd className="mt-0.5 font-mono font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                      {p.targetWeightKg} kg
                    </dd>
                  </div>
                )}
                {p.genderIdentity && (
                  <div className="rounded-lg bg-[#E3F2FD]/55 p-3 dark:bg-[#071426]/60">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                      Gender Identity
                    </dt>
                    <dd className="mt-0.5 font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                      {p.genderIdentity}
                    </dd>
                  </div>
                )}
              </dl>

              {(p.chestCm || p.waistCm || p.hipsCm) && (
                <div className="border-t border-[#AAC4F5]/50 pt-3 dark:border-[#0D47A1]/50">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                    <Ruler className="h-3.5 w-3.5 text-[#2196F3]" /> Baseline Measurements
                  </p>
                  <div className="flex flex-wrap gap-2 font-mono text-xs font-semibold text-[#0D47A1] dark:text-[#E3F2FD]">
                    {p.chestCm && <span className="rounded-md bg-[#E3F2FD] px-2.5 py-1 dark:bg-[#0D47A1]/40">Chest: {p.chestCm} cm</span>}
                    {p.waistCm && <span className="rounded-md bg-[#E3F2FD] px-2.5 py-1 dark:bg-[#0D47A1]/40">Waist: {p.waistCm} cm</span>}
                    {p.hipsCm && <span className="rounded-md bg-[#E3F2FD] px-2.5 py-1 dark:bg-[#0D47A1]/40">Hips: {p.hipsCm} cm</span>}
                  </div>
                </div>
              )}
            </div>

            {/* Experience & Goals */}
            <div className="card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-[#2196F3]" />
                <h2 className="font-display text-base font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                  Experience &amp; Fitness Goals
                </h2>
              </div>
              <div className="space-y-3">
                <div className="rounded-lg bg-[#E3F2FD]/55 p-3.5 dark:bg-[#071426]/60">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                    Experience Level
                  </p>
                  <p className="mt-0.5 font-display text-base font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                    {formatLevelLabel(p.experienceLevel)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#2196F3]/50 bg-[#E3F2FD]/80 p-3.5 dark:bg-[#0D47A1]/35">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                    Primary Goal
                  </p>
                  <p className="mt-0.5 font-display text-base font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                    {formatGoalLabel(p.primaryGoal)}
                  </p>
                </div>
                {p.secondaryGoals?.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                      Secondary Goals
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {p.secondaryGoals.map((g) => (
                        <span
                          key={g}
                          className="rounded-md border border-[#AAC4F5] bg-white px-2.5 py-1 text-xs font-semibold text-[#0D47A1] dark:border-[#0D47A1] dark:bg-[#071426] dark:text-[#90CAF9]"
                        >
                          {formatGoalLabel(g)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Weekly Schedule & Equipment */}
            <div className="card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Dumbbell className="h-4 w-4 text-[#2196F3]" />
                <h2 className="font-display text-base font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                  Schedule &amp; Equipment
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-[#E3F2FD]/55 p-3 dark:bg-[#071426]/60">
                  <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                    <Calendar className="h-3 w-3 text-[#2196F3]" /> Gym Days / Week
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                    {p.gymDaysPerWeek} days
                  </p>
                </div>
                <div className="rounded-lg bg-[#E3F2FD]/55 p-3 dark:bg-[#071426]/60">
                  <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                    <Clock className="h-3 w-3 text-[#2196F3]" /> Session Length
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                    {durationOption ? `${durationOption.value} min` : `${p.preferredDurationMin} min`}
                  </p>
                </div>
              </div>
              <div className="rounded-lg bg-[#E3F2FD]/55 p-3 text-xs dark:bg-[#071426]/60">
                <p className="font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                  Daily Activity Level
                </p>
                <p className="mt-0.5 font-semibold text-[#0D47A1] dark:text-[#E3F2FD]">
                  {ACTIVITY_LABELS[p.activityLevel] ?? p.activityLevel}
                </p>
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                  Available Equipment
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {p.availableEquipment.map((eq) => (
                    <span
                      key={eq}
                      className="rounded-md bg-[#E3F2FD] px-2.5 py-1 text-xs font-semibold text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]"
                    >
                      {labelForId(EQUIPMENT_OPTIONS, eq)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Preferences & Safety */}
            <div className="card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <HeartPulse className="h-4 w-4 text-[#2196F3]" />
                <h2 className="font-display text-base font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                  Preferences, Diet &amp; Safety
                </h2>
              </div>

              {p.targetMuscleGroups?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                    Priority Muscle Groups
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {p.targetMuscleGroups.map((m) => (
                      <span
                        key={m}
                        className="rounded-md bg-[#E3F2FD] px-2.5 py-1 text-xs font-semibold text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]"
                      >
                        {labelForId(MUSCLE_GROUPS, m)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                  Workout Style &amp; Dietary Preferences
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(p.workoutPreferences ?? []).map((w) => (
                    <span
                      key={w}
                      className="rounded-md border border-[#AAC4F5] bg-white px-2.5 py-1 text-xs font-semibold text-[#0D47A1] dark:border-[#0D47A1] dark:bg-[#071426] dark:text-[#90CAF9]"
                    >
                      {labelForId(WORKOUT_PREFERENCES, w)}
                    </span>
                  ))}
                  {(p.dietaryPreferences ?? []).map((d) => (
                    <span
                      key={d}
                      className="rounded-md bg-[#E3F2FD] px-2.5 py-1 text-xs font-semibold text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]"
                    >
                      {labelForId(DIETARY_PREFERENCES, d)}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
                  Exercise Limitations / Injuries
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeLimitations.length === 0 ? (
                    <span className="rounded-md bg-[#E3F2FD] px-2.5 py-1 text-xs font-semibold text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]">
                      None
                    </span>
                  ) : (
                    activeLimitations.map((lim) => (
                      <span
                        key={lim}
                        className="rounded-md bg-[#0D47A1] px-2.5 py-1 text-xs font-semibold text-white dark:bg-[#2196F3]"
                      >
                        {labelForId(LIMITATION_OPTIONS, lim)}
                      </span>
                    ))
                  )}
                </div>
                {p.limitationNotes && (
                  <p className="mt-2 rounded-lg bg-[#E3F2FD]/55 p-2.5 text-xs text-slate-600 dark:bg-[#071426]/60 dark:text-[#AAC4F5]">
                    {p.limitationNotes}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link to="/dashboard" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </Link>
            <Link to="/workouts" className="btn-primary">
              Go to My Workout Plan <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // EDIT / ONBOARDING MODE: 4-step validated assessment form
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#F4F9FE] px-4 py-8 dark:bg-[#071426] sm:py-12">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mb-4 flex items-center justify-between text-xs">
            {isCompleted ? (
              <button
                type="button"
                onClick={() => {
                  hydrateFromProfile();
                  setError(null);
                  setFieldErrors({});
                  setIsEditing(false);
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#0D47A1] hover:text-[#2196F3] dark:text-[#90CAF9]"
              >
                <X className="h-3.5 w-3.5" /> Cancel Edit
              </button>
            ) : (
              <Link to="/" className="font-semibold text-[#0D47A1] hover:text-[#2196F3] dark:text-[#90CAF9]">
                ← Back to Home
              </Link>
            )}
            {isCompleted && (
              <Link to="/dashboard" className="font-semibold text-[#0D47A1] hover:text-[#2196F3] dark:text-[#90CAF9]">
                Dashboard →
              </Link>
            )}
          </div>
          <div className="mb-4 flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
            {isCompleted ? 'Update Fitness Assessment' : 'Fitness Assessment'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#AAC4F5]">
            {isCompleted
              ? 'Update your details or goals below — FitMaster will adapt your workout split and nutrition targets while preserving your logged progress.'
              : 'Complete every required field (*) to build your personalized workout plan and nutrition targets.'}
          </p>
        </div>

        {/* Stepper */}
        <div className="mb-8 grid grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const active = s.id === step;
            const done = s.id < step;
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepClick(s.id)}
                className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-all ${
                  active
                    ? 'border-[#2196F3] bg-[#E3F2FD]/80 dark:bg-[#2196F3]/15 text-[#0D47A1] dark:text-[#90CAF9]'
                    : done
                    ? 'border-[#2196F3]/40 bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    : 'border-slate-200 bg-white/60 text-slate-400 dark:border-[#0D47A1]/50 dark:bg-slate-900/40'
                }`}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                    done
                      ? 'bg-[#2196F3] text-white'
                      : active
                      ? 'bg-[#E3F2FD] dark:bg-[#2196F3]/25 text-[#2196F3] dark:text-[#90CAF9]'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : <Icon className="h-3.5 w-3.5" />}
                </div>
                <span className="hidden text-[11px] font-semibold sm:inline">{s.title}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#0D47A1] bg-[#E3F2FD] px-4 py-3 text-sm font-medium text-[#0D47A1] dark:border-[#90CAF9]/60 dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0D47A1] dark:text-[#90CAF9]" />
            <span>{error}</span>
          </div>
        )}

        <div className="card p-6 sm:p-8">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold">Personal Information</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Used strictly for estimating your BMR, daily energy needs, and safe progression. Fields marked{' '}
                  <span className="font-bold text-[#2196F3]">*</span> are required.
                </p>
              </div>

              <div>
                <label className="label-text">
                  Your Name <span className="text-[#2196F3]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError('fullName');
                  }}
                  placeholder="Enter your full name"
                  className={`input-field ${fieldErrors.fullName ? 'border-[#0D47A1] ring-2 ring-[#2196F3]/40' : ''}`}
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">{fieldErrors.fullName}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">
                    Age (years) <span className="text-[#2196F3]">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={ageText}
                    onChange={(e) => {
                      setAgeText(sanitizeInt(e.target.value));
                      clearFieldError('age');
                    }}
                    placeholder="e.g. 24"
                    className={`input-field ${fieldErrors.age ? 'border-[#0D47A1] ring-2 ring-[#2196F3]/40' : ''}`}
                  />
                  {fieldErrors.age && (
                    <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">{fieldErrors.age}</p>
                  )}
                </div>

                <div>
                  <label className="label-text">
                    Biological Sex (for BMR calculation) <span className="text-[#2196F3]">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['MALE', 'FEMALE'] as BiologicalSex[]).map((sex) => (
                      <button
                        key={sex}
                        type="button"
                        onClick={() => {
                          setBiologicalSex(sex);
                          clearFieldError('biologicalSex');
                        }}
                        className={`rounded-xl border py-2.5 text-sm font-semibold transition-all ${
                          biologicalSex === sex
                            ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                            : fieldErrors.biologicalSex
                            ? 'border-[#0D47A1] dark:border-[#90CAF9]'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {sex === 'MALE' ? 'Male' : 'Female'}
                      </button>
                    ))}
                  </div>
                  {fieldErrors.biologicalSex && (
                    <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                      {fieldErrors.biologicalSex}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="label-text">Gender Identity (Optional — Inclusive Profile)</label>
                <input
                  type="text"
                  value={genderIdentity}
                  onChange={(e) => setGenderIdentity(e.target.value)}
                  placeholder="Optional (e.g., Non-binary, Man, Woman, Prefer not to say)"
                  className="input-field"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label-text">
                    Height (cm) <span className="text-[#2196F3]">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={heightText}
                    onChange={(e) => {
                      setHeightText(sanitizeDecimal(e.target.value));
                      clearFieldError('heightCm');
                    }}
                    placeholder="e.g. 175"
                    className={`input-field ${fieldErrors.heightCm ? 'border-[#0D47A1] ring-2 ring-[#2196F3]/40' : ''}`}
                  />
                  {fieldErrors.heightCm && (
                    <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                      {fieldErrors.heightCm}
                    </p>
                  )}
                </div>
                <div>
                  <label className="label-text">
                    Current Weight (kg) <span className="text-[#2196F3]">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={currentWeightText}
                    onChange={(e) => {
                      setCurrentWeightText(sanitizeDecimal(e.target.value));
                      clearFieldError('currentWeightKg');
                    }}
                    placeholder="e.g. 72"
                    className={`input-field ${fieldErrors.currentWeightKg ? 'border-[#0D47A1] ring-2 ring-[#2196F3]/40' : ''}`}
                  />
                  {fieldErrors.currentWeightKg && (
                    <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                      {fieldErrors.currentWeightKg}
                    </p>
                  )}
                </div>
                <div>
                  <label className="label-text">Target Weight (kg, optional)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={targetWeightText}
                    onChange={(e) => {
                      setTargetWeightText(sanitizeDecimal(e.target.value));
                      clearFieldError('targetWeightKg');
                    }}
                    placeholder="Optional"
                    className={`input-field ${fieldErrors.targetWeightKg ? 'border-[#0D47A1] ring-2 ring-[#2196F3]/40' : ''}`}
                  />
                  {fieldErrors.targetWeightKg && (
                    <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                      {fieldErrors.targetWeightKg}
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5 dark:border-[#0D47A1]/50">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Optional Baseline Measurements (cm)
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="label-text">Chest (Optional)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={chestText}
                      onChange={(e) => {
                        setChestText(sanitizeDecimal(e.target.value));
                        clearFieldError('chestCm');
                      }}
                      placeholder="Optional"
                      className={`input-field ${fieldErrors.chestCm ? 'border-[#0D47A1] ring-2 ring-[#2196F3]/40' : ''}`}
                    />
                    {fieldErrors.chestCm && (
                      <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">{fieldErrors.chestCm}</p>
                    )}
                  </div>
                  <div>
                    <label className="label-text">Waist (Optional)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={waistText}
                      onChange={(e) => {
                        setWaistText(sanitizeDecimal(e.target.value));
                        clearFieldError('waistCm');
                      }}
                      placeholder="Optional"
                      className={`input-field ${fieldErrors.waistCm ? 'border-[#0D47A1] ring-2 ring-[#2196F3]/40' : ''}`}
                    />
                    {fieldErrors.waistCm && (
                      <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">{fieldErrors.waistCm}</p>
                    )}
                  </div>
                  <div>
                    <label className="label-text">Hips (Optional)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={hipsText}
                      onChange={(e) => {
                        setHipsText(sanitizeDecimal(e.target.value));
                        clearFieldError('hipsCm');
                      }}
                      placeholder="Optional"
                      className={`input-field ${fieldErrors.hipsCm ? 'border-[#0D47A1] ring-2 ring-[#2196F3]/40' : ''}`}
                    />
                    {fieldErrors.hipsCm && (
                      <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">{fieldErrors.hipsCm}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold">Experience Level &amp; Fitness Goals</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  All fitness goals are open to everyone — select whichever physique and performance target excites you most.
                </p>
              </div>

              <div>
                <label className="label-text">
                  Fitness Experience Level <span className="text-[#2196F3]">*</span>
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { id: 'BEGINNER' as ExperienceLevel, title: 'Beginner', desc: '0–6 months consistent lifting' },
                    { id: 'INTERMEDIATE' as ExperienceLevel, title: 'Intermediate', desc: '6 months–2+ years structured training' },
                    { id: 'ADVANCED' as ExperienceLevel, title: 'Advanced / Pro', desc: '2+ years with strong compound mastery' },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => {
                        setExperienceLevel(lvl.id);
                        clearFieldError('experienceLevel');
                      }}
                      className={`rounded-xl border p-4 text-left transition-all ${
                        experienceLevel === lvl.id
                          ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20'
                          : fieldErrors.experienceLevel
                          ? 'border-[#0D47A1] dark:border-[#90CAF9]'
                          : 'border-slate-200 hover:border-slate-400 dark:border-slate-700'
                      }`}
                    >
                      <p className="font-display text-sm font-bold">{lvl.title}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{lvl.desc}</p>
                    </button>
                  ))}
                </div>
                {fieldErrors.experienceLevel && (
                  <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                    {fieldErrors.experienceLevel}
                  </p>
                )}
              </div>

              <div>
                <label className="label-text">
                  Primary Fitness Goal <span className="text-[#2196F3]">*</span>
                </label>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {FITNESS_GOALS.map((goal) => (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => {
                        setPrimaryGoal(goal.id);
                        clearFieldError('primaryGoal');
                      }}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        primaryGoal === goal.id
                          ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20'
                          : fieldErrors.primaryGoal
                          ? 'border-[#0D47A1] dark:border-[#90CAF9]'
                          : 'border-slate-200 hover:border-slate-400 dark:border-slate-700/90'
                      }`}
                    >
                      <p className="text-sm font-bold">{goal.label}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{goal.desc}</p>
                    </button>
                  ))}
                </div>
                {fieldErrors.primaryGoal && (
                  <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                    {fieldErrors.primaryGoal}
                  </p>
                )}
              </div>

              <div>
                <label className="label-text">Secondary Goals (Optional)</label>
                <div className="flex flex-wrap gap-2">
                  {FITNESS_GOALS.filter((g) => g.id !== primaryGoal).map((g) => {
                    const active = secondaryGoals.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleItem(secondaryGoals, setSecondaryGoals, g.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                            : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {g.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold">Weekly Schedule &amp; Available Equipment</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  We calibrate split selection, exercise count, and recovery spacing to fit your real week.
                </p>
              </div>

              <div>
                <label className="label-text">
                  Gym Days Per Week <span className="text-[#2196F3]">*</span>
                  {gymDaysPerWeek ? `: ${gymDaysPerWeek} days` : ''}
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {[2, 3, 4, 5, 6, 7].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setGymDaysPerWeek(d);
                        clearFieldError('gymDaysPerWeek');
                      }}
                      className={`rounded-xl border py-2.5 text-sm font-bold transition-all ${
                        gymDaysPerWeek === d
                          ? 'border-[#2196F3] bg-[#2196F3] text-white'
                          : fieldErrors.gymDaysPerWeek
                          ? 'border-[#0D47A1] dark:border-[#90CAF9]'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                {fieldErrors.gymDaysPerWeek && (
                  <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                    {fieldErrors.gymDaysPerWeek}
                  </p>
                )}
                {gymDaysPerWeek === 7 && (
                  <p className="mt-1.5 text-xs text-[#2196F3]">
                    Note: To protect recovery capacity, day 7 is automatically scheduled as active recovery &amp; mobility.
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">
                    Preferred Workout Duration <span className="text-[#2196F3]">*</span>
                  </label>
                  <select
                    value={preferredDurationMin}
                    onChange={(e) => {
                      setPreferredDurationMin(e.target.value ? Number(e.target.value) : '');
                      clearFieldError('preferredDurationMin');
                    }}
                    className={`input-field ${fieldErrors.preferredDurationMin ? 'border-[#0D47A1] ring-2 ring-[#2196F3]/40' : ''}`}
                  >
                    <option value="">Select duration...</option>
                    {WORKOUT_DURATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.preferredDurationMin && (
                    <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                      {fieldErrors.preferredDurationMin}
                    </p>
                  )}
                </div>

                <div>
                  <label className="label-text">
                    Daily Activity Level (Outside Gym) <span className="text-[#2196F3]">*</span>
                  </label>
                  <select
                    value={activityLevel}
                    onChange={(e) => {
                      setActivityLevel(e.target.value as ActivityLevel | '');
                      clearFieldError('activityLevel');
                    }}
                    className={`input-field ${fieldErrors.activityLevel ? 'border-[#0D47A1] ring-2 ring-[#2196F3]/40' : ''}`}
                  >
                    <option value="">Select activity level...</option>
                    <option value="SEDENTARY">Sedentary (Desk job, &lt;5k steps)</option>
                    <option value="LIGHT">Lightly Active (5k–7.5k steps)</option>
                    <option value="MODERATE">Moderately Active (7.5k–10k steps)</option>
                    <option value="ACTIVE">Very Active (Physical job / sports)</option>
                    <option value="VERY_ACTIVE">Athlete / High Daily Output</option>
                  </select>
                  {fieldErrors.activityLevel && (
                    <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                      {fieldErrors.activityLevel}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="label-text mb-0">
                    Available Gym Equipment <span className="text-[#2196F3]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAvailableEquipment(EQUIPMENT_OPTIONS.map((e) => e.id));
                      clearFieldError('availableEquipment');
                    }}
                    className="text-xs font-semibold text-[#2196F3] dark:text-[#90CAF9] hover:underline"
                  >
                    Select Full Commercial Gym
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {EQUIPMENT_OPTIONS.map((eq) => {
                    const active = availableEquipment.includes(eq.id);
                    return (
                      <button
                        key={eq.id}
                        type="button"
                        onClick={() =>
                          toggleItem(availableEquipment, setAvailableEquipment, eq.id, 'availableEquipment')
                        }
                        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                          active
                            ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                            : fieldErrors.availableEquipment
                            ? 'border-[#0D47A1] text-slate-600 dark:border-[#90CAF9] dark:text-slate-300'
                            : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        <span>{eq.label}</span>
                        {active && <Check className="h-3.5 w-3.5" />}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.availableEquipment && (
                  <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                    {fieldErrors.availableEquipment}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold">Preferences, Nutrition &amp; Joint Safety</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Flag any injuries or limitations — our workout engine automatically substitutes joint-safe exercises.
                </p>
              </div>

              <div>
                <label className="label-text">Priority Muscle Groups (Optional)</label>
                <div className="flex flex-wrap gap-2">
                  {MUSCLE_GROUPS.map((m) => {
                    const active = targetMuscleGroups.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleItem(targetMuscleGroups, setTargetMuscleGroups, m.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                            : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="label-text">
                  Workout Style Preferences <span className="text-[#2196F3]">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {WORKOUT_PREFERENCES.map((w) => {
                    const active = workoutPreferences.includes(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() =>
                          toggleItem(workoutPreferences, setWorkoutPreferences, w.id, 'workoutPreferences')
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                            : fieldErrors.workoutPreferences
                            ? 'border-[#0D47A1] text-slate-600 dark:border-[#90CAF9] dark:text-slate-300'
                            : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {w.label}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.workoutPreferences && (
                  <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                    {fieldErrors.workoutPreferences}
                  </p>
                )}
              </div>

              <div>
                <label className="label-text">
                  Dietary Preferences <span className="text-[#2196F3]">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_PREFERENCES.map((d) => {
                    const active = dietaryPreferences.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          toggleItem(dietaryPreferences, setDietaryPreferences, d.id, 'dietaryPreferences')
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                            : fieldErrors.dietaryPreferences
                            ? 'border-[#0D47A1] text-slate-600 dark:border-[#90CAF9] dark:text-slate-300'
                            : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.dietaryPreferences && (
                  <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                    {fieldErrors.dietaryPreferences}
                  </p>
                )}
              </div>

              <div>
                <label className="label-text">
                  Known Exercise Limitations or Injuries <span className="text-[#2196F3]">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {LIMITATION_OPTIONS.map((lim) => {
                    const active = limitations.includes(lim.id);
                    return (
                      <button
                        key={lim.id}
                        type="button"
                        onClick={() => toggleLimitation(lim.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? lim.id === 'none'
                              ? 'border-[#2196F3] bg-[#E3F2FD] text-[#0D47A1] dark:bg-[#2196F3]/25 dark:text-[#E3F2FD]'
                              : 'border-[#0D47A1] bg-[#0D47A1] text-white dark:border-[#90CAF9] dark:bg-[#2196F3] dark:text-white'
                            : fieldErrors.limitations
                            ? 'border-[#0D47A1] text-slate-600 dark:border-[#90CAF9] dark:text-[#AAC4F5]'
                            : 'border-[#AAC4F5] text-slate-600 dark:border-[#0D47A1]/60 dark:text-[#AAC4F5]'
                        }`}
                      >
                        {lim.label}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.limitations && (
                  <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                    {fieldErrors.limitations}
                  </p>
                )}
                <textarea
                  rows={2}
                  value={limitationNotes}
                  onChange={(e) => setLimitationNotes(e.target.value)}
                  placeholder="Optional notes (e.g., avoid overhead pressing right now, recovering from mild knee strain)..."
                  className="input-field mt-3"
                />
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#AAC4F5]/60 pt-5 dark:border-[#0D47A1]/50">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => {
                setError(null);
                setStep((s) => Math.max(1, s - 1));
              }}
              className="btn-secondary"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>

            {step < 4 ? (
              <button type="button" onClick={handleNextStep} className="btn-primary">
                Next Step <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleComplete}
                className="btn-primary px-6"
              >
                {isCompleted ? (
                  <RefreshCw className={`h-4 w-4 ${submitting ? 'animate-spin' : ''}`} />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {submitting
                  ? isCompleted
                    ? 'Adapting Your Plan...'
                    : 'Generating Your Plan...'
                  : isCompleted
                  ? 'Save Changes & Adapt Workout Plan'
                  : 'Complete & Generate Workout Plan'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
