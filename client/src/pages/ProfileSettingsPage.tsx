import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCircle2, ClipboardList, LogOut, Moon, RefreshCw, Save, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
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
  User,
} from '../types';

const WORKOUT_DURATION_OPTIONS = [30, 45, 60, 75, 90, 105, 120, 150, 180];

function sanitizeInt(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const firstDot = cleaned.indexOf('.');
  if (firstDot === -1) return cleaned;
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
}

export default function ProfileSettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const p = user?.profile;

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [ageText, setAgeText] = useState(p?.age ? String(p.age) : '');
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex>(p?.biologicalSex ?? 'MALE');
  const [genderIdentity, setGenderIdentity] = useState(p?.genderIdentity ?? '');
  const [heightText, setHeightText] = useState(p?.heightCm ? String(p.heightCm) : '');
  const [currentWeightText, setCurrentWeightText] = useState(
    p?.currentWeightKg ? String(p.currentWeightKg) : ''
  );
  const [targetWeightText, setTargetWeightText] = useState(
    p?.targetWeightKg ? String(p.targetWeightKg) : ''
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(p?.experienceLevel ?? 'BEGINNER');
  const [primaryGoal, setPrimaryGoal] = useState(p?.primaryGoal ?? 'GENERAL_FITNESS');
  const [gymDaysPerWeek, setGymDaysPerWeek] = useState(p?.gymDaysPerWeek ?? 4);
  const [preferredDurationMin, setPreferredDurationMin] = useState(p?.preferredDurationMin ?? 60);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(p?.activityLevel ?? 'MODERATE');
  const [availableEquipment, setAvailableEquipment] = useState<string[]>(p?.availableEquipment ?? ['bodyweight']);
  const [targetMuscleGroups, setTargetMuscleGroups] = useState<string[]>(p?.targetMuscleGroups ?? []);
  const [dietaryPreferences, setDietaryPreferences] = useState<string[]>(p?.dietaryPreferences ?? ['balanced']);
  const [limitations, setLimitations] = useState<string[]>(p?.limitations?.length ? p.limitations : ['none']);
  const [limitationNotes, setLimitationNotes] = useState(p?.limitationNotes ?? '');

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggle = (arr: string[], setter: (v: string[]) => void, id: string) => {
    setter(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  };

  const toggleLimitation = (id: string) => {
    if (id === 'none') {
      setLimitations(['none']);
      return;
    }
    const clean = limitations.filter((l) => l !== 'none');
    const next = clean.includes(id) ? clean.filter((l) => l !== id) : [...clean, id];
    setLimitations(next.length ? next : ['none']);
  };

  const saveProfile = async (regeneratePlan: boolean) => {
    setMessage(null);
    setError(null);

    const parsedAge = Number(ageText);
    const parsedHeight = Number(heightText);
    const parsedWeight = Number(currentWeightText);
    const parsedTarget = targetWeightText.trim() ? Number(targetWeightText) : null;

    if (fullName.trim().length < 2) {
      setError('Full Name is required (at least 2 characters).');
      return;
    }
    if (!ageText.trim() || !Number.isInteger(parsedAge) || parsedAge < 13 || parsedAge > 100) {
      setError('Age is required (13–100).');
      return;
    }
    if (!heightText.trim() || Number.isNaN(parsedHeight) || parsedHeight < 100 || parsedHeight > 250) {
      setError('Height is required (100–250 cm).');
      return;
    }
    if (!currentWeightText.trim() || Number.isNaN(parsedWeight) || parsedWeight < 30 || parsedWeight > 300) {
      setError('Current Weight is required (30–300 kg).');
      return;
    }
    if (parsedTarget !== null && (Number.isNaN(parsedTarget) || parsedTarget < 30 || parsedTarget > 300)) {
      setError('Target Weight must be between 30 and 300 kg.');
      return;
    }
    if (availableEquipment.length === 0) {
      setError('Please select at least one equipment option.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest<{ user: User }>('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: fullName.trim(),
          age: parsedAge,
          biologicalSex,
          genderIdentity: genderIdentity.trim() || null,
          heightCm: parsedHeight,
          currentWeightKg: parsedWeight,
          targetWeightKg: parsedTarget,
          experienceLevel,
          primaryGoal,
          secondaryGoals: p?.secondaryGoals ?? [],
          gymDaysPerWeek: Number(gymDaysPerWeek),
          preferredDurationMin: Number(preferredDurationMin),
          availableEquipment,
          targetMuscleGroups,
          workoutPreferences: p?.workoutPreferences ?? [],
          dietaryPreferences: dietaryPreferences.length ? dietaryPreferences : ['balanced'],
          limitations: limitations.filter((l) => l !== 'none'),
          limitationNotes: limitationNotes.trim() || null,
          activityLevel,
        }),
      });
      setUser(res.user);

      if (regeneratePlan) {
        const jsDay = new Date().getDay();
        const startDayNumber = jsDay === 0 ? 7 : jsDay;
        await apiRequest('/workouts/generate', {
          method: 'POST',
          body: JSON.stringify({ startDayNumber }),
        });
        setMessage('Profile updated and your workout plan was adapted while keeping all saved progress!');
      } else {
        setMessage('Fitness profile saved successfully.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
              Account &amp; Preferences
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Profile &amp; Settings</h1>
            <p className="mt-1 text-sm text-slate-500">
              Update your fitness goals, equipment, limitations, or appearance anytime.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              onClick={() => setTheme('dark')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                theme === 'dark' ? 'bg-[#2196F3] text-white' : 'text-slate-500'
              }`}
            >
              <Moon className="h-3.5 w-3.5" /> Dark
            </button>
            <button
              onClick={() => setTheme('light')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                theme === 'light' ? 'bg-[#2196F3] text-white' : 'text-slate-500'
              }`}
            >
              <Sun className="h-3.5 w-3.5" /> Light
            </button>
          </div>
        </div>
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-[#2196F3]/40 bg-[#E3F2FD]/80 dark:bg-[#2196F3]/15 px-4 py-3 text-sm text-[#0D47A1] dark:text-[#AAC4F5]">
          <CheckCircle2 className="h-4 w-4" /> {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#0D47A1] bg-[#E3F2FD] px-4 py-3 text-sm font-medium text-[#0D47A1] dark:border-[#90CAF9]/60 dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]">
          {error}
        </div>
      )}

      <div className="card space-y-6 p-6">
        <h2 className="font-display text-lg font-bold">Personal Info &amp; Goals</h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="label-text">Full Name <span className="text-[#2196F3]">*</span></label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="label-text">Age <span className="text-[#2196F3]">*</span></label>
            <input
              type="text"
              inputMode="numeric"
              value={ageText}
              onChange={(e) => setAgeText(sanitizeInt(e.target.value))}
              placeholder="e.g. 24"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Biological Sex <span className="text-[#2196F3]">*</span></label>
            <select value={biologicalSex} onChange={(e) => setBiologicalSex(e.target.value as BiologicalSex)} className="input-field">
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
            </select>
          </div>
          <div>
            <label className="label-text">Gender Identity (Optional)</label>
            <input value={genderIdentity} onChange={(e) => setGenderIdentity(e.target.value)} className="input-field" placeholder="Optional" />
          </div>
          <div>
            <label className="label-text">Height (cm) <span className="text-[#2196F3]">*</span></label>
            <input
              type="text"
              inputMode="decimal"
              value={heightText}
              onChange={(e) => setHeightText(sanitizeDecimal(e.target.value))}
              placeholder="e.g. 175"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Current Weight (kg) <span className="text-[#2196F3]">*</span></label>
            <input
              type="text"
              inputMode="decimal"
              value={currentWeightText}
              onChange={(e) => setCurrentWeightText(sanitizeDecimal(e.target.value))}
              placeholder="e.g. 72"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Target Weight (kg, Optional)</label>
            <input
              type="text"
              inputMode="decimal"
              value={targetWeightText}
              onChange={(e) => setTargetWeightText(sanitizeDecimal(e.target.value))}
              className="input-field"
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="label-text">Experience Level</label>
            <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)} className="input-field">
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced / Professional</option>
            </select>
          </div>
          <div>
            <label className="label-text">Primary Goal</label>
            <select value={primaryGoal} onChange={(e) => setPrimaryGoal(e.target.value)} className="input-field">
              {FITNESS_GOALS.map((g) => (
                <option key={g.id} value={g.id}>{g.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Gym Days / Week</label>
            <select value={gymDaysPerWeek} onChange={(e) => setGymDaysPerWeek(Number(e.target.value))} className="input-field">
              {[2, 3, 4, 5, 6, 7].map((d) => <option key={d} value={d}>{d} days</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Workout Duration</label>
            <select value={preferredDurationMin} onChange={(e) => setPreferredDurationMin(Number(e.target.value))} className="input-field">
              {WORKOUT_DURATION_OPTIONS.map((m) => <option key={m} value={m}>{m} min</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Daily Activity Level</label>
            <select value={activityLevel} onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)} className="input-field">
              <option value="SEDENTARY">Sedentary</option>
              <option value="LIGHT">Lightly Active</option>
              <option value="MODERATE">Moderately Active</option>
              <option value="ACTIVE">Very Active</option>
              <option value="VERY_ACTIVE">Athlete</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label-text">Available Equipment</label>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_OPTIONS.map((eq) => {
              const active = availableEquipment.includes(eq.id);
              return (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => toggle(availableEquipment, setAvailableEquipment, eq.id)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    active ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]' : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {active && <Check className="h-3 w-3" />} {eq.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="label-text">Target Muscle Groups</label>
          <div className="flex flex-wrap gap-2">
            {MUSCLE_GROUPS.map((m) => {
              const active = targetMuscleGroups.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggle(targetMuscleGroups, setTargetMuscleGroups, m.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    active ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]' : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {m.label}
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
                  onClick={() => toggle(dietaryPreferences, setDietaryPreferences, d.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    active ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]' : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="label-text">Injuries / Exercise Limitations</label>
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
                      : 'border-[#AAC4F5] dark:border-[#0D47A1]/60'
                  }`}
                >
                  {lim.label}
                </button>
              );
            })}
          </div>
          <input
            value={limitationNotes}
            onChange={(e) => setLimitationNotes(e.target.value)}
            placeholder="Optional notes on limitations..."
            className="input-field mt-3"
          />
        </div>

        <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-5 dark:border-[#0D47A1]/50">
          <button onClick={() => saveProfile(false)} disabled={saving} className="btn-secondary">
            <Save className="h-4 w-4" /> Save Profile Changes
          </button>
          <button onClick={() => saveProfile(true)} disabled={saving} className="btn-primary">
            <RefreshCw className={`h-4 w-4 ${saving ? 'animate-spin' : ''}`} />
            Save &amp; Regenerate Workout Plan
          </button>
        </div>
      </div>

      {/* Account & Assessment Controls */}
      <div className="card space-y-4 p-6">
        <h2 className="font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
          Account &amp; Guided Assessment
        </h2>
        <p className="text-sm text-slate-600 dark:text-[#AAC4F5]">
          Signed in as <strong>{user?.fullName}</strong> ({user?.email}). Your profile, workouts, nutrition targets, and progress logs stay saved under your account.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/assessment" className="btn-secondary">
            <ClipboardList className="h-4 w-4" /> View / Edit Fitness Assessment
          </Link>
          <button type="button" onClick={() => logout()} className="btn-secondary">
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
