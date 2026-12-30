import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Globe, Plus, Search, Sparkles, X, Dumbbell } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  ExternalCatalogExercise,
  inferMovementPatternClient,
  searchFreeExerciseCatalog,
} from '../../lib/freeExerciseDb';
import { Exercise, ExperienceLevel, WorkoutDay, WorkoutDayExercise } from '../../types';
import { getBundledAnatomicalImage } from '../exercises/ExerciseExecutionViewer';

interface Props {
  day: WorkoutDay;
  onClose: () => void;
  onAdded: (exerciseName: string, createdItem?: WorkoutDayExercise) => Promise<void> | void;
}

const MUSCLE_OPTIONS = [
  'chest',
  'back',
  'shoulders',
  'quads',
  'hamstrings',
  'glutes',
  'biceps',
  'triceps',
  'calves',
  'core',
];

const EQUIPMENT_OPTIONS = [
  'barbell',
  'dumbbell',
  'machines',
  'cables',
  'bodyweight',
  'kettlebell',
  'resistance_bands',
  'bench',
  'pullup_bar',
];

export default function AddExerciseModal({ day, onClose, onAdded }: Props) {
  const [tab, setTab] = useState<'library' | 'online' | 'custom'>('library');

  // Shared prescription settings applied when adding any exercise
  const [setsText, setSetsText] = useState('3');
  const [reps, setReps] = useState('8-12');
  const [restText, setRestText] = useState('90');

  // Library tab
  const [search, setSearch] = useState('');
  const [muscleFilter, setMuscleFilter] = useState('all');
  const [libraryResults, setLibraryResults] = useState<Exercise[]>([]);
  const [loadingLib, setLoadingLib] = useState(true);

  // Online 800+ Free Exercise DB tab
  const [onlineResults, setOnlineResults] = useState<ExternalCatalogExercise[]>([]);
  const [onlineTotal, setOnlineTotal] = useState(0);
  const [onlineStatus, setOnlineStatus] = useState<'live' | 'offline'>('live');
  const [loadingOnline, setLoadingOnline] = useState(false);

  // Custom exercise form
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState('chest');
  const [customEquipment, setCustomEquipment] = useState<string[]>(['barbell']);
  const [customDifficulty, setCustomDifficulty] = useState<ExperienceLevel>('INTERMEDIATE');
  const [customNotes, setCustomNotes] = useState('');

  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch ALL library exercises (no 25-item cap!)
  useEffect(() => {
    if (tab !== 'library') return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoadingLib(true);
      try {
        const params = new URLSearchParams({ limit: '200' });
        if (search.trim()) params.set('search', search.trim());
        if (muscleFilter !== 'all') params.set('muscle', muscleFilter);
        const res = await apiRequest<{ exercises: Exercise[] }>(`/exercises?${params.toString()}`);
        if (active) setLibraryResults(res.exercises);
      } catch {
        if (active) setLibraryResults([]);
      } finally {
        if (active) setLoadingLib(false);
      }
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [tab, search, muscleFilter]);

  // Search 800+ Free Exercise DB catalog when online tab is active
  useEffect(() => {
    if (tab !== 'online') return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoadingOnline(true);
      try {
        const res = await searchFreeExerciseCatalog(search, muscleFilter, 35);
        if (active) {
          setOnlineResults(res.exercises);
          setOnlineTotal(res.total);
          setOnlineStatus(res.status);
        }
      } finally {
        if (active) setLoadingOnline(false);
      }
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [tab, search, muscleFilter]);

  const handleAddFromLibrary = async (ex: Exercise) => {
    setError(null);
    setSubmittingId(ex.id);
    try {
      const res = await apiRequest<{ item?: WorkoutDayExercise }>(`/workouts/days/${day.id}/exercises`, {
        method: 'POST',
        body: JSON.stringify({
          exerciseId: ex.id,
          sets: Math.max(1, Math.min(12, Number(setsText) || 3)),
          reps: reps.trim() || '8-12',
          restSeconds: Math.max(15, Math.min(420, Number(restText) || 90)),
        }),
      });
      await onAdded(ex.name, res?.item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add exercise.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleAddFromOnline = async (ex: ExternalCatalogExercise) => {
    setError(null);
    setSubmittingId(ex.externalId);
    try {
      const res = await apiRequest<{ item?: WorkoutDayExercise }>(`/workouts/days/${day.id}/exercises`, {
        method: 'POST',
        body: JSON.stringify({
          customExercise: {
            externalId: ex.externalId,
            name: ex.name,
            description: ex.description,
            primaryMuscle: ex.primaryMuscle,
            secondaryMuscles: ex.secondaryMuscles,
            category: ex.category,
            equipment: ex.equipment,
            difficulty: ex.difficulty,
            movementPattern: ex.movementPattern,
            isCompound: ex.isCompound,
            instructions: ex.instructions,
            cues: ex.cues,
            imageUrl: ex.imageUrl,
            videoUrl: ex.videoUrl,
          },
          sets: Math.max(1, Math.min(12, Number(setsText) || 3)),
          reps: reps.trim() || '8-12',
          restSeconds: Math.max(15, Math.min(420, Number(restText) || 90)),
        }),
      });
      await onAdded(ex.name, res?.item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import and add exercise.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customName.trim();
    if (cleanName.length < 2) {
      setError('Enter an exercise or workout name (at least 2 characters).');
      return;
    }
    setError(null);
    setSubmittingId('custom');
    try {
      const steps = customNotes
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await apiRequest<{ item?: WorkoutDayExercise }>(`/workouts/days/${day.id}/exercises`, {
        method: 'POST',
        body: JSON.stringify({
          customExercise: {
            name: cleanName,
            primaryMuscle: customMuscle,
            equipment: customEquipment.length > 0 ? customEquipment : ['bodyweight'],
            difficulty: customDifficulty,
            movementPattern: inferMovementPatternClient(cleanName, customMuscle),
            instructions: steps,
            cues: steps.length > 0 ? [steps[0]] : ['Control the lowering phase and brace core'],
          },
          sets: Math.max(1, Math.min(12, Number(setsText) || 3)),
          reps: reps.trim() || '8-12',
          restSeconds: Math.max(15, Math.min(420, Number(restText) || 90)),
          notes: steps[0] || undefined,
        }),
      });
      await onAdded(cleanName, res?.item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create custom exercise.');
    } finally {
      setSubmittingId(null);
    }
  };

  const toggleEquipment = (eq: string) => {
    setCustomEquipment((prev) =>
      prev.includes(eq) ? (prev.length > 1 ? prev.filter((x) => x !== eq) : prev) : [...prev, eq]
    );
  };

  const jumpToCustomWithSearch = () => {
    setCustomName(search.trim());
    if (muscleFilter !== 'all') setCustomMuscle(muscleFilter);
    setTab('custom');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] m-0 flex items-center justify-center bg-[#071426]/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="card flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#AAC4F5]/60 px-5 py-4 dark:border-[#0D47A1]/60">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
              Add Any Workout · Day {day.dayNumber} ({day.dayName})
            </span>
            <h3 className="mt-0.5 font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
              Add Exercise to Session
            </h3>
          </div>
          <button onClick={onClose} aria-label="Close" className="btn-ghost p-1.5">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Prescription Defaults Bar */}
        <div className="grid grid-cols-3 gap-2.5 border-b border-[#E3F2FD] bg-[#F4F9FE] px-5 py-3 dark:border-[#0D47A1]/50 dark:bg-[#071426]">
          <div>
            <label className="font-mono text-[10px] font-bold uppercase text-[#0D47A1] dark:text-[#90CAF9]">
              Sets
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={setsText}
              onChange={(e) => setSetsText(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="3"
              className="input-field mt-1 py-1.5 font-mono text-xs font-semibold"
            />
          </div>
          <div>
            <label className="font-mono text-[10px] font-bold uppercase text-[#0D47A1] dark:text-[#90CAF9]">
              Target Reps
            </label>
            <input
              type="text"
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              placeholder="8-12"
              className="input-field mt-1 py-1.5 font-mono text-xs font-semibold"
            />
          </div>
          <div>
            <label className="font-mono text-[10px] font-bold uppercase text-[#0D47A1] dark:text-[#90CAF9]">
              Rest (sec)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={restText}
              onChange={(e) => setRestText(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="90"
              className="input-field mt-1 py-1.5 font-mono text-xs font-semibold"
            />
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-1.5 border-b border-[#E3F2FD] px-5 pt-3 pb-2.5 dark:border-[#0D47A1]/50">
          <button
            type="button"
            onClick={() => setTab('library')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              tab === 'library'
                ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                : 'bg-[#E3F2FD]/60 text-[#0D47A1] hover:bg-[#E3F2FD] dark:bg-[#071426] dark:text-[#AAC4F5]'
            }`}
          >
            <Dumbbell className="h-3.5 w-3.5" /> Library
          </button>
          <button
            type="button"
            onClick={() => setTab('online')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              tab === 'online'
                ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                : 'bg-[#E3F2FD]/60 text-[#0D47A1] hover:bg-[#E3F2FD] dark:bg-[#071426] dark:text-[#AAC4F5]'
            }`}
          >
            <Globe className="h-3.5 w-3.5" /> 800+ Online DB
          </button>
          <button
            type="button"
            onClick={() => setTab('custom')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              tab === 'custom'
                ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                : 'bg-[#E3F2FD]/60 text-[#0D47A1] hover:bg-[#E3F2FD] dark:bg-[#071426] dark:text-[#AAC4F5]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> Custom Workout
          </button>
        </div>

        {error && (
          <div className="mx-5 mt-3 rounded-lg border border-[#0D47A1] bg-[#E3F2FD] px-3 py-2 text-xs font-semibold text-[#0D47A1]">
            {error}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {tab !== 'custom' ? (
            <>
              {/* Search + Muscle Filter Chips */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    tab === 'library'
                      ? 'Search any exercise, muscle, or equipment...'
                      : 'Search 800+ exercises (e.g. T-Bar Row, Hack Squat, Arnold Press)...'
                  }
                  className="input-field pl-10"
                />
              </div>

              <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
                {['all', ...MUSCLE_OPTIONS].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMuscleFilter(m)}
                    className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                      muscleFilter === m
                        ? 'bg-[#2196F3] text-white'
                        : 'bg-[#E3F2FD]/70 text-[#0D47A1] hover:bg-[#90CAF9]/40 dark:bg-[#071426] dark:text-[#AAC4F5]'
                    }`}
                  >
                    {m === 'all' ? 'All Muscles' : m}
                  </button>
                ))}
              </div>

              {/* Quick "Add typed workout as custom" shortcut */}
              {search.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={jumpToCustomWithSearch}
                  className="mt-3 flex w-full items-center justify-between rounded-xl border border-dashed border-[#2196F3] bg-[#E3F2FD]/65 px-3.5 py-2.5 text-left text-xs font-semibold text-[#0D47A1] transition-colors hover:bg-[#E3F2FD] dark:bg-[#0D47A1]/25 dark:text-[#E3F2FD]"
                >
                  <span>
                    Can&apos;t find it? Create &amp; add <strong>&ldquo;{search.trim()}&rdquo;</strong> as a custom exercise
                  </span>
                  <Plus className="h-4 w-4 shrink-0 text-[#2196F3]" />
                </button>
              )}

              {/* Results List */}
              {tab === 'library' ? (
                <div className="mt-3 space-y-2">
                  {loadingLib ? (
                    <p className="py-6 text-center text-xs text-slate-500">Loading exercise library...</p>
                  ) : libraryResults.length === 0 ? (
                    <div className="rounded-xl border border-[#AAC4F5] bg-[#F4F9FE] p-6 text-center dark:border-[#0D47A1]/60 dark:bg-[#071426]">
                      <p className="text-sm font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                        No exact match in local library
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Try searching the 800+ Online DB or create it directly as a custom workout.
                      </p>
                      <div className="mt-3 flex justify-center gap-2">
                        <button type="button" onClick={() => setTab('online')} className="btn-secondary text-xs">
                          Search 800+ Online DB
                        </button>
                        <button type="button" onClick={jumpToCustomWithSearch} className="btn-primary text-xs">
                          Create Custom
                        </button>
                      </div>
                    </div>
                  ) : (
                    libraryResults.map((ex) => {
                      const thumb = getBundledAnatomicalImage(ex).imageSrc;
                      return (
                        <div
                          key={ex.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#AAC4F5]/60 bg-white p-2.5 transition-colors hover:border-[#2196F3] dark:border-[#0D47A1]/50 dark:bg-[#071426]"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt=""
                                className="h-11 w-14 shrink-0 rounded-lg border border-[#E3F2FD] bg-white object-contain p-0.5"
                              />
                            ) : (
                              <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg bg-[#E3F2FD] font-mono text-[10px] font-bold uppercase text-[#0D47A1]">
                                {ex.primaryMuscle.slice(0, 4)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                                {ex.name}
                              </p>
                              <p className="truncate text-xs capitalize text-slate-500 dark:text-[#AAC4F5]">
                                {ex.primaryMuscle} • {ex.equipment.join(', ').replace(/_/g, ' ')} •{' '}
                                {ex.difficulty.toLowerCase()}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={submittingId === ex.id}
                            onClick={() => handleAddFromLibrary(ex)}
                            className="btn-primary shrink-0 px-3 py-1.5 text-xs"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {submittingId === ex.id ? 'Adding...' : 'Add'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  {loadingOnline ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      Searching 800+ Free Exercise DB catalog...
                    </p>
                  ) : onlineStatus === 'offline' ? (
                    <div className="rounded-xl border border-[#AAC4F5] bg-[#F4F9FE] p-6 text-center">
                      <p className="text-sm font-bold text-[#0D47A1]">Offline Mode Active</p>
                      <p className="mt-1 text-xs text-slate-600">
                        You can still add any exercise from your local Library or create a Custom Workout offline.
                      </p>
                    </div>
                  ) : (
                    <>
                      <p className="font-mono text-[10px] font-semibold uppercase text-slate-500">
                        Showing {onlineResults.length} of {onlineTotal} exercises with execution photos
                      </p>
                      {onlineResults.map((ex) => (
                        <div
                          key={ex.externalId}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#AAC4F5]/60 bg-white p-2.5 transition-colors hover:border-[#2196F3] dark:border-[#0D47A1]/50 dark:bg-[#071426]"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {ex.imageUrl ? (
                              <img
                                src={ex.imageUrl}
                                alt={ex.name}
                                className="h-11 w-14 shrink-0 rounded-lg border border-[#E3F2FD] bg-[#F4F9FE] object-cover"
                              />
                            ) : (
                              <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg bg-[#E3F2FD] font-mono text-[10px] font-bold uppercase text-[#0D47A1]">
                                {ex.primaryMuscle.slice(0, 4)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                                {ex.name}
                              </p>
                              <p className="truncate text-xs capitalize text-slate-500 dark:text-[#AAC4F5]">
                                {ex.primaryMuscle} • {ex.equipment.join(', ').replace(/_/g, ' ')} •{' '}
                                {ex.difficulty.toLowerCase()}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={submittingId === ex.externalId}
                            onClick={() => handleAddFromOnline(ex)}
                            className="btn-primary shrink-0 px-3 py-1.5 text-xs"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {submittingId === ex.externalId ? 'Adding...' : 'Add'}
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </>
          ) : (
            <form onSubmit={handleCreateCustom} className="space-y-4">
              <div>
                <label className="label-text">Exercise / Workout Name *</label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. T-Bar Row, Pendulum Squat, Cable Bayesian Curl, Sled Push..."
                  className="input-field"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label-text">Primary Muscle Group</label>
                  <select
                    value={customMuscle}
                    onChange={(e) => setCustomMuscle(e.target.value)}
                    className="input-field capitalize"
                  >
                    {MUSCLE_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label-text">Difficulty</label>
                  <select
                    value={customDifficulty}
                    onChange={(e) => setCustomDifficulty(e.target.value as ExperienceLevel)}
                    className="input-field"
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label-text">Equipment Used</label>
                <div className="flex flex-wrap gap-1.5">
                  {EQUIPMENT_OPTIONS.map((eq) => {
                    const active = customEquipment.includes(eq);
                    return (
                      <button
                        key={eq}
                        type="button"
                        onClick={() => toggleEquipment(eq)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                          active
                            ? 'border-[#0D47A1] bg-[#0D47A1] text-white dark:border-[#2196F3] dark:bg-[#2196F3]'
                            : 'border-[#AAC4F5] bg-white text-[#0D47A1] hover:bg-[#E3F2FD] dark:border-[#0D47A1]/60 dark:bg-[#071426] dark:text-[#AAC4F5]'
                        }`}
                      >
                        {eq.replace(/_/g, ' ')}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="label-text">Execution Cues / Steps (Optional, 1 per line)</label>
                <textarea
                  rows={3}
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="Chest tall and brace core&#10;Pull elbows back to lower ribs&#10;Control 2-second eccentric stretch"
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={onClose} className="btn-secondary text-xs">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingId === 'custom'}
                  className="btn-primary text-xs"
                >
                  <Plus className="h-4 w-4" />
                  {submittingId === 'custom' ? 'Saving & Adding...' : 'Save & Add to Workout Day'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
