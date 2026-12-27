import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dumbbell,
  HeartPulse,
  Target,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/ui/BrandLogo';
import { apiRequest, ApiError } from '../lib/api';
import {
  ActivityLevel,
  BiologicalSex,
  DIETARY_PREFERENCES,
  EQUIPMENT_OPTIONS,
  ExperienceLevel,
  FITNESS_GOALS,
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

export default function AssessmentPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const p = user?.profile;

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Personal Info
  const [fullName, setFullName] = useState(user?.fullName === 'Guest Athlete' ? '' : user?.fullName ?? '');
  const [age, setAge] = useState(p?.age ?? 25);
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex>(p?.biologicalSex ?? 'MALE');
  const [genderIdentity, setGenderIdentity] = useState(p?.genderIdentity ?? '');
  const [heightCm, setHeightCm] = useState(p?.heightCm ?? 175);
  const [currentWeightKg, setCurrentWeightKg] = useState(p?.currentWeightKg ?? 72);
  const [targetWeightKg, setTargetWeightKg] = useState<string>(p?.targetWeightKg ? String(p.targetWeightKg) : '');
  const [waistCm, setWaistCm] = useState<string>(p?.waistCm ? String(p.waistCm) : '');
  const [chestCm, setChestCm] = useState<string>(p?.chestCm ? String(p.chestCm) : '');
  const [hipsCm, setHipsCm] = useState<string>(p?.hipsCm ? String(p.hipsCm) : '');

  // Step 2: Goals & Experience
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(p?.experienceLevel ?? 'BEGINNER');
  const [primaryGoal, setPrimaryGoal] = useState<string>(p?.primaryGoal ?? 'MUSCLE_BUILDING');
  const [secondaryGoals, setSecondaryGoals] = useState<string[]>(p?.secondaryGoals ?? []);

  // Step 3: Schedule & Equipment
  const [gymDaysPerWeek, setGymDaysPerWeek] = useState(p?.gymDaysPerWeek ?? 4);
  const [preferredDurationMin, setPreferredDurationMin] = useState(p?.preferredDurationMin ?? 60);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(p?.activityLevel ?? 'MODERATE');
  const [availableEquipment, setAvailableEquipment] = useState<string[]>(
    p?.availableEquipment?.length
      ? p.availableEquipment
      : ['barbell', 'dumbbell', 'cables', 'machines', 'bench', 'squat_rack', 'bodyweight']
  );

  // Step 4: Muscles, Diet, Preferences, Limitations
  const [targetMuscleGroups, setTargetMuscleGroups] = useState<string[]>(p?.targetMuscleGroups ?? ['chest', 'back', 'glutes']);
  const [workoutPreferences, setWorkoutPreferences] = useState<string[]>(p?.workoutPreferences ?? ['compound_focus']);
  const [dietaryPreferences, setDietaryPreferences] = useState<string[]>(
    p?.dietaryPreferences?.length ? p.dietaryPreferences : ['balanced', 'budget_friendly']
  );
  const [limitations, setLimitations] = useState<string[]>(p?.limitations?.length ? p.limitations : ['none']);
  const [limitationNotes, setLimitationNotes] = useState(p?.limitationNotes ?? '');

  const toggleItem = (list: string[], setter: (v: string[]) => void, id: string) => {
    if (list.includes(id)) setter(list.filter((item) => item !== id));
    else setter([...list, id]);
  };

  const toggleLimitation = (id: string) => {
    if (id === 'none') {
      setLimitations(['none']);
      return;
    }
    const withoutNone = limitations.filter((l) => l !== 'none');
    if (withoutNone.includes(id)) {
      const next = withoutNone.filter((l) => l !== id);
      setLimitations(next.length ? next : ['none']);
    } else {
      setLimitations([...withoutNone, id]);
    }
  };

  const handleComplete = async () => {
    setError(null);
    if (availableEquipment.length === 0) {
      setError('Please select at least one equipment option (such as Bodyweight Only).');
      setStep(3);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: UserType }>('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: fullName.trim() || 'Guest Athlete',
          age: Number(age),
          biologicalSex,
          genderIdentity: genderIdentity.trim() || null,
          heightCm: Number(heightCm),
          currentWeightKg: Number(currentWeightKg),
          targetWeightKg: targetWeightKg ? Number(targetWeightKg) : null,
          waistCm: waistCm ? Number(waistCm) : null,
          chestCm: chestCm ? Number(chestCm) : null,
          hipsCm: hipsCm ? Number(hipsCm) : null,
          experienceLevel,
          primaryGoal,
          secondaryGoals: secondaryGoals.filter((g) => g !== primaryGoal),
          gymDaysPerWeek: Number(gymDaysPerWeek),
          preferredDurationMin: Number(preferredDurationMin),
          availableEquipment,
          targetMuscleGroups,
          workoutPreferences,
          dietaryPreferences: dietaryPreferences.length ? dietaryPreferences : ['balanced'],
          limitations: limitations.filter((l) => l !== 'none'),
          limitationNotes: limitationNotes.trim() || null,
          activityLevel,
        }),
      });

      setUser(res.user);

      // Automatically generate the user's personalized workout plan
      await apiRequest('/workouts/generate', { method: 'POST', body: JSON.stringify({}) });

      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F9FE] px-4 py-8 dark:bg-[#071426] sm:py-12">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mb-4 flex items-center justify-between text-xs">
            <Link to="/" className="font-semibold text-[#0D47A1] hover:text-[#2196F3] dark:text-[#90CAF9]">
              ← Back to Home
            </Link>
            <Link to="/dashboard" className="font-semibold text-[#0D47A1] hover:text-[#2196F3] dark:text-[#90CAF9]">
              Skip to Dashboard →
            </Link>
          </div>
          <div className="mb-4 flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#0D47A1] dark:text-[#E3F2FD]">Fitness Assessment</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#AAC4F5]">
            No account needed — enter your info to generate a personalized workout and nutrition plan right away.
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
                onClick={() => setStep(s.id)}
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
                <span className="text-[11px] font-semibold hidden sm:inline">{s.title}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-[#0D47A1] bg-[#E3F2FD] px-4 py-3 text-sm font-medium text-[#0D47A1] dark:border-[#90CAF9]/60 dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]">
            {error}
          </div>
        )}

        <div className="card p-6 sm:p-8">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold">Personal Information</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Used strictly for estimating your BMR, daily energy needs, and safe progression.
                </p>
              </div>

              <div>
                <label className="label-text">Your Name (Optional)</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Jordan (saved locally in your browser)"
                  className="input-field"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Age (years)</label>
                  <input
                    type="number"
                    min={13}
                    max={100}
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Biological Sex (for BMR calculation)</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['MALE', 'FEMALE'] as BiologicalSex[]).map((sex) => (
                      <button
                        key={sex}
                        type="button"
                        onClick={() => setBiologicalSex(sex)}
                        className={`rounded-xl border py-2.5 text-sm font-semibold transition-all ${
                          biologicalSex === sex
                            ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {sex === 'MALE' ? 'Male' : 'Female'}
                      </button>
                    ))}
                  </div>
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
                  <label className="label-text">Height (cm)</label>
                  <input
                    type="number"
                    min={100}
                    max={250}
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Current Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={300}
                    value={currentWeightKg}
                    onChange={(e) => setCurrentWeightKg(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Target Weight (kg, optional)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={300}
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(e.target.value)}
                    placeholder="e.g. 75"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5 dark:border-[#0D47A1]/50">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Optional Baseline Measurements (cm)
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="label-text">Chest</label>
                    <input
                      type="number"
                      step="0.5"
                      value={chestCm}
                      onChange={(e) => setChestCm(e.target.value)}
                      placeholder="Optional"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Waist</label>
                    <input
                      type="number"
                      step="0.5"
                      value={waistCm}
                      onChange={(e) => setWaistCm(e.target.value)}
                      placeholder="Optional"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Hips</label>
                    <input
                      type="number"
                      step="0.5"
                      value={hipsCm}
                      onChange={(e) => setHipsCm(e.target.value)}
                      placeholder="Optional"
                      className="input-field"
                    />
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
                <label className="label-text">Fitness Experience Level</label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { id: 'BEGINNER' as ExperienceLevel, title: 'Beginner', desc: '0–6 months consistent lifting' },
                    { id: 'INTERMEDIATE' as ExperienceLevel, title: 'Intermediate', desc: '6 months–2+ years structured training' },
                    { id: 'ADVANCED' as ExperienceLevel, title: 'Advanced / Pro', desc: '2+ years with strong compound mastery' },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setExperienceLevel(lvl.id)}
                      className={`rounded-xl border p-4 text-left transition-all ${
                        experienceLevel === lvl.id
                          ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20'
                          : 'border-slate-200 hover:border-slate-400 dark:border-slate-700'
                      }`}
                    >
                      <p className="font-display text-sm font-bold">{lvl.title}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{lvl.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label-text">Primary Fitness Goal</label>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {FITNESS_GOALS.map((goal) => (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setPrimaryGoal(goal.id)}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        primaryGoal === goal.id
                          ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20'
                          : 'border-slate-200 hover:border-slate-400 dark:border-slate-700/90'
                      }`}
                    >
                      <p className="text-sm font-bold">{goal.label}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{goal.desc}</p>
                    </button>
                  ))}
                </div>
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
                <label className="label-text">Gym Days Per Week: {gymDaysPerWeek} days</label>
                <div className="grid grid-cols-6 gap-2">
                  {[2, 3, 4, 5, 6, 7].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setGymDaysPerWeek(d)}
                      className={`rounded-xl border py-2.5 text-sm font-bold transition-all ${
                        gymDaysPerWeek === d
                          ? 'border-[#2196F3] bg-[#2196F3] text-white'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                {gymDaysPerWeek === 7 && (
                  <p className="mt-1.5 text-xs text-[#2196F3]">
                    Note: To protect recovery capacity, day 7 is automatically scheduled as active recovery &amp; mobility.
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Preferred Workout Duration</label>
                  <select
                    value={preferredDurationMin}
                    onChange={(e) => setPreferredDurationMin(Number(e.target.value))}
                    className="input-field"
                  >
                    <option value={30}>30 minutes (Express)</option>
                    <option value={45}>45 minutes (Focused)</option>
                    <option value={60}>60 minutes (Standard)</option>
                    <option value={75}>75 minutes (Extended)</option>
                    <option value={90}>90 minutes (High Volume)</option>
                  </select>
                </div>

                <div>
                  <label className="label-text">Daily Activity Level (Outside Gym)</label>
                  <select
                    value={activityLevel}
                    onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                    className="input-field"
                  >
                    <option value="SEDENTARY">Sedentary (Desk job, &lt;5k steps)</option>
                    <option value="LIGHT">Lightly Active (5k–7.5k steps)</option>
                    <option value="MODERATE">Moderately Active (7.5k–10k steps)</option>
                    <option value="ACTIVE">Very Active (Physical job / sports)</option>
                    <option value="VERY_ACTIVE">Athlete / High Daily Output</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="label-text mb-0">Available Gym Equipment</label>
                  <button
                    type="button"
                    onClick={() => setAvailableEquipment(EQUIPMENT_OPTIONS.map((e) => e.id))}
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
                        onClick={() => toggleItem(availableEquipment, setAvailableEquipment, eq.id)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                          active
                            ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                            : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        <span>{eq.label}</span>
                        {active && <Check className="h-3.5 w-3.5" />}
                      </button>
                    );
                  })}
                </div>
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
                <label className="label-text">Workout Style Preferences</label>
                <div className="flex flex-wrap gap-2">
                  {WORKOUT_PREFERENCES.map((w) => {
                    const active = workoutPreferences.includes(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => toggleItem(workoutPreferences, setWorkoutPreferences, w.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                            : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {w.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="label-text">Dietary Preferences</label>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_PREFERENCES.map((d) => {
                    const active = dietaryPreferences.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => toggleItem(dietaryPreferences, setDietaryPreferences, d.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                            : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="label-text">Known Exercise Limitations or Injuries</label>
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
                            : 'border-[#AAC4F5] text-slate-600 dark:border-[#0D47A1]/60 dark:text-[#AAC4F5]'
                        }`}
                      >
                        {lim.label}
                      </button>
                    );
                  })}
                </div>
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
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="btn-secondary"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>

            {step < 4 ? (
              <button type="button" onClick={() => setStep((s) => s + 1)} className="btn-primary">
                Next Step <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleComplete}
                className="btn-primary px-6"
              >
                <Check className="h-4 w-4" />
                {submitting ? 'Generating Your Plan...' : 'Complete & Generate Workout Plan'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
