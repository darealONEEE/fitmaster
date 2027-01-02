import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Disc,
  Dumbbell,
  Edit3,
  ExternalLink,
  FileText,
  Flame,
  Info,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  TrendingUp,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { SmartInsightsPayload } from '../lib/smartCoach';
import {
  convertWeightText,
  getStoredWeightUnit,
  kgToUnit,
  setStoredWeightUnit,
  unitToKg,
  WeightUnit,
} from '../lib/weightUnit';
import PlateWarmupModal from '../components/tools/PlateWarmupModal';
import LiveWorkoutModal from '../components/workouts/LiveWorkoutModal';
import AddExerciseModal from '../components/workouts/AddExerciseModal';
import ExerciseExecutionViewer, {
  getBundledAnatomicalImage,
} from '../components/exercises/ExerciseExecutionViewer';
import {
  Exercise,
  SPLIT_OPTIONS,
  SplitType,
  User,
  WorkoutDay,
  WorkoutDayExercise,
  WorkoutPlan,
} from '../types';

interface LoggedExerciseReport {
  id: string;
  exerciseName: string;
  setsCompleted: number;
  repsPerSet: number[];
  weightsKg: number[];
  topWeightKg: number;
  totalVolumeKg: number;
  estimated1RmKg: number;
}

interface DayLogReport {
  id: string;
  workoutDayId?: string | null;
  workoutTitle: string;
  completedAt: string;
  durationMin: number;
  perceivedEffort?: number | null;
  notes?: string | null;
  exerciseLogs: LoggedExerciseReport[];
}

export default function WorkoutPlanPage() {
  const { user, setUser } = useAuth();
  const [searchParams] = useSearchParams();
  const initialDayParam = Number(searchParams.get('day'));
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [dayLogs, setDayLogs] = useState<Record<string, DayLogReport>>({});
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(() => getStoredWeightUnit());
  const [selectedDayNum, setSelectedDayNum] = useState<number>(() => {
    if (initialDayParam >= 1) return initialDayParam;
    const d = new Date().getDay();
    return d === 0 ? 7 : d;
  });
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const [selectedSplit, setSelectedSplit] = useState<SplitType | ''>('');
  const [daysPerWeek, setDaysPerWeek] = useState<number>(user?.profile?.gymDaysPerWeek ?? 4);
  const [insights, setInsights] = useState<SmartInsightsPayload | null>(null);
  const [plateCalcTarget, setPlateCalcTarget] = useState<{ name: string; weight: number } | null>(null);
  const [liveSessionDay, setLiveSessionDay] = useState<WorkoutDay | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modals
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [editingItem, setEditingItem] = useState<WorkoutDayExercise | null>(null);
  const [editSets, setEditSets] = useState(3);
  const [editReps, setEditReps] = useState('8-12');
  const [editRest, setEditRest] = useState(90);

  const [swapItem, setSwapItem] = useState<WorkoutDayExercise | null>(null);
  const [alternatives, setAlternatives] = useState<Exercise[]>([]);
  const [loadingAlts, setLoadingAlts] = useState(false);

  const [addingToDay, setAddingToDay] = useState<WorkoutDay | null>(null);
  const [swapDayModalSource, setSwapDayModalSource] = useState<WorkoutDay | null>(null);
  const [swappingDay, setSwappingDay] = useState(false);

  const [loggingDay, setLoggingDay] = useState<WorkoutDay | null>(null);
  const [logDurationText, setLogDurationText] = useState('60');
  const [logRpeText, setLogRpeText] = useState('8');
  const [logNotes, setLogNotes] = useState('');
  const [logError, setLogError] = useState<string | null>(null);
  const [logValidation, setLogValidation] = useState(false);
  const [logRows, setLogRows] = useState<
    { exerciseId: string; exerciseName: string; setsText: string; repsText: string; weightText: string }[]
  >([]);
  const [savingLog, setSavingLog] = useState(false);

  const switchUnit = (next: WeightUnit) => {
    if (next === weightUnit) return;
    setLogRows((prev) =>
      prev.map((r) => ({
        ...r,
        weightText: convertWeightText(r.weightText, weightUnit, next),
      }))
    );
    setWeightUnit(next);
    setStoredWeightUnit(next);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const fetchActivePlan = async (preserveSelectedDay = false) => {
    try {
      const res = await apiRequest<{
        plan: WorkoutPlan | null;
        resumeState?: { currentDayNumber: number; nextWorkoutDayNumber?: number | null };
        insights?: SmartInsightsPayload;
        dayLogs?: Record<string, DayLogReport>;
      }>('/workouts/active');
      setPlan(res.plan);
      if (res.insights) setInsights(res.insights);
      if (res.dayLogs) setDayLogs(res.dayLogs);
      if (res.plan?.daysPerWeek) {
        setDaysPerWeek(res.plan.daysPerWeek);
      }
      if (!preserveSelectedDay && !initialDayParam && res.resumeState?.nextWorkoutDayNumber) {
        setSelectedDayNum(res.resumeState.nextWorkoutDayNumber);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApplyDeload = async () => {
    const res = await apiRequest<{ plan: WorkoutPlan; message: string }>('/workouts/deload', {
      method: 'POST',
    });
    setPlan(res.plan);
    await fetchActivePlan();
    showToast(res.message);
  };

  useEffect(() => {
    fetchActivePlan();
  }, []);

  useEffect(() => {
    const paramDay = Number(searchParams.get('day'));
    if (paramDay >= 1) setSelectedDayNum(paramDay);
  }, [searchParams]);

  const selectDay = (dayNumber: number) => {
    setSelectedDayNum(dayNumber);
    apiRequest('/workouts/resume-cursor', {
      method: 'POST',
      body: JSON.stringify({ dayNumber }),
    }).catch(() => {});
  };

  const getLocalTodayNumber = () => {
    const d = new Date().getDay();
    return d === 0 ? 7 : d;
  };
  const todayNumber = getLocalTodayNumber();

  const handleGenerate = async (overrideDays?: number) => {
    const targetDays = overrideDays ?? daysPerWeek;
    const startDayNumber = getLocalTodayNumber();
    setGenerating(true);
    try {
      const res = await apiRequest<{ plan: WorkoutPlan; user?: User }>('/workouts/generate', {
        method: 'POST',
        body: JSON.stringify({
          daysPerWeek: targetDays,
          startDayNumber,
          ...(selectedSplit ? { preferredSplit: selectedSplit } : {}),
        }),
      });
      setPlan(res.plan);
      if (res.user) setUser(res.user);
      const firstDayNum = res.plan.days[0]?.dayNumber ?? startDayNumber;
      setSelectedDayNum(firstDayNum);
      showToast(`Generated "${res.plan.name}" starting today and ending Sunday.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not generate workout plan.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDaysChange = async (d: number) => {
    setDaysPerWeek(d);
    await handleGenerate(d);
  };

  const handleSkipDay = async (day: WorkoutDay) => {
    setSkipping(true);
    try {
      const res = await apiRequest<{ plan: WorkoutPlan; shiftedToDayNumber: number; message: string }>(
        `/workouts/days/${day.id}/skip`,
        { method: 'POST' }
      );
      setPlan(res.plan);
      setSelectedDayNum(res.shiftedToDayNumber);
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not skip day.');
    } finally {
      setSkipping(false);
    }
  };

  const handleUnskipDay = async (day: WorkoutDay) => {
    setSkipping(true);
    try {
      const res = await apiRequest<{ plan: WorkoutPlan; message: string }>(
        `/workouts/days/${day.id}/unskip`,
        { method: 'POST' }
      );
      setPlan(res.plan);
      setSelectedDayNum(Math.min(day.dayNumber, res.plan.days.length));
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not restore skipped day.');
    } finally {
      setSkipping(false);
    }
  };

  const openEditModal = (item: WorkoutDayExercise) => {
    setEditingItem(item);
    setEditSets(item.sets);
    setEditReps(item.reps);
    setEditRest(item.restSeconds);
  };

  const saveEdit = async () => {
    if (!editingItem || !plan) return;
    const targetItem = editingItem;
    const nextSets = Number(editSets);
    const nextReps = editReps;
    const nextRest = Number(editRest);
    const prevPlan = plan;

    // Optimistic UI update: reflect changes immediately, roll back if server fails
    setEditingItem(null);
    setPlan({
      ...plan,
      days: plan.days.map((d) => ({
        ...d,
        exercises: d.exercises.map((ex) =>
          ex.id === targetItem.id
            ? { ...ex, sets: nextSets, reps: nextReps, restSeconds: nextRest }
            : ex
        ),
      })),
    });
    showToast('Updated exercise prescription.');

    try {
      await apiRequest(`/workouts/day-exercises/${targetItem.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ sets: nextSets, reps: nextReps, restSeconds: nextRest }),
      });
    } catch (err) {
      setPlan(prevPlan);
      showToast(err instanceof Error ? err.message : 'Could not update exercise — reverted.');
    }
  };

  const openSwapModal = async (item: WorkoutDayExercise) => {
    setSwapItem(item);
    setLoadingAlts(true);
    try {
      const res = await apiRequest<{ alternatives: Exercise[] }>(`/workouts/alternatives/${item.exerciseId}`);
      setAlternatives(res.alternatives);
    } finally {
      setLoadingAlts(false);
    }
  };

  const confirmSwap = async (newExerciseId: string) => {
    if (!swapItem || !plan) return;
    const targetSwap = swapItem;
    const replacement = alternatives.find((a) => a.id === newExerciseId);
    const prevPlan = plan;

    setSwapItem(null);
    if (replacement) {
      setPlan({
        ...plan,
        days: plan.days.map((d) => ({
          ...d,
          exercises: d.exercises.map((ex) =>
            ex.id === targetSwap.id
              ? { ...ex, exerciseId: replacement.id, exercise: replacement }
              : ex
          ),
        })),
      });
    }
    showToast('Exercise swapped cleanly in your plan.');

    try {
      await apiRequest(`/workouts/day-exercises/${targetSwap.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ exerciseId: newExerciseId }),
      });
      if (!replacement) {
        await fetchActivePlan(true);
      }
    } catch (err) {
      setPlan(prevPlan);
      showToast(err instanceof Error ? err.message : 'Could not swap exercise — reverted.');
    }
  };

  const removeExercise = async (itemId: string) => {
    if (!plan) return;
    const prevPlan = plan;

    // Optimistic UI removal with instant rollback on error
    setPlan({
      ...plan,
      days: plan.days.map((d) => ({
        ...d,
        exercises: d.exercises.filter((ex) => ex.id !== itemId),
      })),
    });
    showToast('Removed exercise from day.');

    try {
      await apiRequest(`/workouts/day-exercises/${itemId}`, { method: 'DELETE' });
    } catch (err) {
      setPlan(prevPlan);
      showToast(err instanceof Error ? err.message : 'Could not remove exercise — reverted.');
    }
  };

  const openAddModal = (day: WorkoutDay) => {
    setAddingToDay(day);
  };

  const handleConfirmDaySwap = async (targetDay: WorkoutDay) => {
    if (!swapDayModalSource || !plan) return;
    const sourceDay = swapDayModalSource;
    setSwappingDay(true);
    try {
      const res = await apiRequest<{ plan: WorkoutPlan; message: string }>(
        `/workouts/days/${sourceDay.id}/swap`,
        {
          method: 'POST',
          body: JSON.stringify({ targetDayId: targetDay.id }),
        }
      );
      setPlan(res.plan);
      setSwapDayModalSource(null);
      setSelectedDayNum(sourceDay.dayNumber);
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not swap workout days.');
    } finally {
      setSwappingDay(false);
    }
  };

  const moveExerciseOrder = async (day: WorkoutDay, fromIdx: number, direction: -1 | 1) => {
    if (!plan) return;
    const toIdx = fromIdx + direction;
    if (toIdx < 0 || toIdx >= day.exercises.length) return;

    const prevPlan = plan;
    const reordered = [...day.exercises];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    const indexed = reordered.map((ex, i) => ({ ...ex, orderIndex: i }));

    // Optimistic UI update: swap exercise order instantly, roll back on error
    setPlan({
      ...plan,
      days: plan.days.map((d) => (d.id === day.id ? { ...d, exercises: indexed } : d)),
    });

    try {
      await apiRequest(`/workouts/days/${day.id}/reorder`, {
        method: 'PATCH',
        body: JSON.stringify({ orderedItemIds: indexed.map((ex) => ex.id) }),
      });
    } catch (err) {
      setPlan(prevPlan);
      showToast(err instanceof Error ? err.message : 'Could not reorder exercise — reverted.');
    }
  };

  const hasMuscleOverlap = (musclesA: string[], musclesB: string[]) => {
    if (musclesA.length === 0 || musclesB.length === 0) return false;
    const setB = new Set(musclesB.map((m) => m.toLowerCase()));
    return musclesA.some((m) => setB.has(m.toLowerCase()));
  };

  const getSwapRecoveryWarning = (sourceDay: WorkoutDay, targetDay: WorkoutDay): string | null => {
    if (!plan) return null;
    // After swapping, targetDay's muscles land on sourceDay.dayNumber and vice versa
    const checkAdjacent = (dayNum: number, incomingMuscles: string[], ignoreDayId: string) => {
      if (incomingMuscles.length === 0) return false;
      const neighbors = plan.days.filter(
        (d) =>
          d.id !== ignoreDayId &&
          d.status !== 'SKIPPED' &&
          !d.isRestDay &&
          Math.abs(d.dayNumber - dayNum) === 1
      );
      return neighbors.some((n) => hasMuscleOverlap(incomingMuscles, n.focusMuscles));
    };

    const warnSource = checkAdjacent(sourceDay.dayNumber, targetDay.focusMuscles, targetDay.id);
    const warnTarget = checkAdjacent(targetDay.dayNumber, sourceDay.focusMuscles, sourceDay.id);
    if (warnSource || warnTarget) {
      return 'Heads up: places similar muscle groups on back-to-back days — manage fatigue or swap with a Rest Day.';
    }
    return null;
  };

  const openLogModal = (day: WorkoutDay) => {
    setLoggingDay(day);
    setLogDurationText(String(day.estimatedMinutes || 60));
    setLogRpeText('8');
    setLogNotes('');
    setLogError(null);
    setLogValidation(false);
    setLogRows(
      day.exercises.map((item) => {
        const parsedRep = parseInt(item.reps, 10) || 10;
        const baseKg =
          item.exercise.equipment.includes('bodyweight') && item.exercise.equipment.length === 1
            ? 0
            : 20;
        return {
          exerciseId: item.exerciseId,
          exerciseName: item.exercise.name,
          setsText: String(item.sets),
          repsText: String(parsedRep),
          weightText: String(kgToUnit(baseKg, weightUnit)),
        };
      })
    );
  };

  const submitWorkoutLog = async () => {
    if (!loggingDay || !plan) return;
    setLogError(null);

    const invalidRow = logRows.some(
      (r) =>
        r.setsText.trim() === '' ||
        Number(r.setsText) < 1 ||
        r.repsText.trim() === '' ||
        Number(r.repsText) < 1 ||
        r.weightText.trim() === '' ||
        !Number.isFinite(Number(r.weightText)) ||
        Number(r.weightText) < 0
    );

    if (invalidRow || logDurationText.trim() === '' || Number(logDurationText) < 1) {
      setLogValidation(true);
      setLogError('Sets, reps, weight, and duration cannot be blank. Please fill in all highlighted fields.');
      return;
    }

    setSavingLog(true);
    try {
      const res = await apiRequest<{ newRecords: { exerciseName: string; value: number }[] }>(
        '/progress/workouts',
        {
          method: 'POST',
          body: JSON.stringify({
            planId: plan.id,
            workoutDayId: loggingDay.id,
            workoutTitle: loggingDay.title,
            durationMin: Math.max(1, Math.min(300, Math.round(Number(logDurationText)))),
            perceivedEffort: Math.max(1, Math.min(10, Math.round(Number(logRpeText) || 8))),
            notes: logNotes.trim() || null,
            exercises: logRows.map((r) => {
              const safeSets = Math.max(1, Math.min(20, Math.round(Number(r.setsText))));
              const safeReps = Math.max(1, Math.min(200, Math.round(Number(r.repsText))));
              const safeWeightKg = unitToKg(Math.max(0, Number(r.weightText)), weightUnit);
              return {
                exerciseId: r.exerciseId,
                exerciseName: r.exerciseName,
                setsCompleted: safeSets,
                repsPerSet: Array(safeSets).fill(safeReps),
                weightsKg: Array(safeSets).fill(safeWeightKg),
              };
            }),
          }),
        }
      );
      setLoggingDay(null);
      await fetchActivePlan(true);
      if (res.newRecords?.length) {
        showToast(
          `Workout logged — ${res.newRecords.length} new Personal Record(s): ${res.newRecords
            .map((p) => `${p.exerciseName} (${kgToUnit(p.value, weightUnit)} ${weightUnit})`)
            .join(', ')}`
        );
      } else {
        showToast('Workout logged to your progress history!');
      }
    } catch (err) {
      setLogError(err instanceof Error ? err.message : 'Could not save workout log. Please try again.');
    } finally {
      setSavingLog(false);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800/60" />;
  }

  const activeDay = plan?.days.find((d) => d.dayNumber === selectedDayNum) ?? plan?.days[0] ?? null;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 left-4 right-4 z-50 flex items-center gap-2 rounded-xl border border-[#2196F3] bg-[#0D47A1] px-4 py-3 text-sm font-semibold text-[#E3F2FD] shadow-2xl sm:left-auto sm:max-w-md lg:bottom-6">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#90CAF9]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header & Generator Controls */}
      <div className="card p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
              Personalized Workout Engine
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              {plan ? plan.name : 'Build Your Workout Routine'}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {plan
                ? plan.description
                : 'Generate a rule-based weekly routine calibrated to your profile, equipment, and recovery capacity.'}
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2.5 lg:w-auto">
            <select
              value={selectedSplit}
              onChange={(e) => setSelectedSplit(e.target.value as SplitType | '')}
              className="input-field w-full sm:w-auto sm:min-w-[200px]"
            >
              <option value="">Auto-Select Best Split</option>
              {SPLIT_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <button onClick={() => handleGenerate()} disabled={generating} className="btn-primary">
              <RefreshCw className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
              {generating ? 'Generating...' : plan ? 'Regenerate Plan' : 'Generate Plan'}
            </button>
          </div>
        </div>

        {/* Weekly Workout Days Selector */}
        <div className="mt-5 flex flex-col justify-between gap-3 border-t border-[#AAC4F5]/50 pt-5 dark:border-[#0D47A1]/50 sm:flex-row sm:items-center">
          <div>
            <p className="label-text mb-0.5">How many days per week will you work out?</p>
            <p className="text-xs text-slate-500 dark:text-[#AAC4F5]">
              Pick your weekly frequency — your split, rest spacing, and volume adjust automatically.
            </p>
          </div>
          <div className="grid grid-cols-6 gap-1.5 sm:flex">
            {[2, 3, 4, 5, 6, 7].map((d) => (
              <button
                key={d}
                type="button"
                disabled={generating}
                onClick={() => handleDaysChange(d)}
                className={`h-9 w-full rounded-lg border font-mono text-xs font-bold transition-colors sm:w-10 ${
                  daysPerWeek === d
                    ? 'border-[#0D47A1] bg-[#0D47A1] text-white dark:border-[#2196F3] dark:bg-[#2196F3]'
                    : 'border-[#AAC4F5] bg-white text-[#0D47A1] hover:bg-[#E3F2FD] dark:border-[#0D47A1]/60 dark:bg-[#071426] dark:text-[#AAC4F5]'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        {/* Phase 5 Smart Readiness & Overload Coach */}
        {plan && insights && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#AAC4F5] bg-[#E3F2FD]/55 px-4 py-3 text-xs dark:border-[#0D47A1]/60 dark:bg-[#0D47A1]/25">
            <div className="flex items-start gap-2.5">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#2196F3] dark:text-[#90CAF9]" />
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                  Smart Overload Coach · {insights.readiness.title}
                </p>
                <p className="mt-0.5 text-[#0B1F3A] dark:text-[#E3F2FD]">{insights.readiness.detail}</p>
              </div>
            </div>
            <button
              type="button"
              disabled={insights.readiness.isDeloadActive}
              onClick={handleApplyDeload}
              className="btn-secondary shrink-0 py-1.5 text-[11px]"
            >
              {insights.readiness.isDeloadActive ? 'Deload Active' : 'Apply Deload Week (-35% Sets)'}
            </button>
          </div>
        )}

        {/* Adaptive Weekly Schedule Notice */}
        {plan && (plan.skippedDaysCount ?? 0) > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2196F3] bg-[#E3F2FD] px-4 py-3 text-xs dark:border-[#2196F3]/50 dark:bg-[#0D47A1]/30">
            <div className="flex items-center gap-2 text-[#0D47A1] dark:text-[#E3F2FD]">
              <CalendarClock className="h-4 w-4 shrink-0 text-[#0D47A1] dark:text-[#2196F3]" />
              <span>
                <strong>Week Adapted Through Sunday:</strong> {plan.skippedDaysCount} skipped{' '}
                {plan.skippedDaysCount === 1 ? 'day' : 'days'} — remaining days automatically re-fitted into{' '}
                <strong className="font-mono">
                  {plan.days.filter((d) => !d.isRestDay && d.status !== 'SKIPPED').length}
                </strong>{' '}
                workout{plan.days.filter((d) => !d.isRestDay && d.status !== 'SKIPPED').length === 1 ? '' : 's'} ending Sunday.
              </span>
            </div>
            <button
              onClick={() => handleGenerate()}
              disabled={generating}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2196F3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0D47A1] hover:bg-[#90CAF9]/40 dark:border-[#2196F3]/60 dark:bg-[#0B1B36] dark:text-[#E3F2FD]"
            >
              <RotateCcw className="h-3 w-3" /> Rebuild From Today → Sun
            </button>
          </div>
        )}

        {plan && (
          <div className="mt-5 grid gap-3 border-t border-slate-200 pt-5 dark:border-[#0D47A1]/50 md:grid-cols-2">
            <div className="rounded-xl bg-slate-100/80 p-3.5 dark:bg-[#060E1F]/70">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D47A1] dark:text-[#90CAF9]">
                <TrendingUp className="h-3.5 w-3.5 text-[#2196F3]" /> Progressive Overload Rule
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {plan.progressionStrategy}
              </p>
            </div>
            <div className="rounded-xl bg-slate-100/80 p-3.5 dark:bg-[#060E1F]/70">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0D47A1] dark:text-[#90CAF9]">
                <ShieldCheck className="h-3.5 w-3.5" /> Recovery &amp; Deload Guidance
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {plan.recoveryGuidance}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Day Tabs */}
      {plan && (
        <>
          {/* Day Tabs (anchored to actual start weekday through Sunday) */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {plan.days.map((d) => {
              const active = activeDay?.dayNumber === d.dayNumber;
              const isSkipped = d.status === 'SKIPPED';
              const isCompleted = d.status === 'COMPLETED';
              const isToday = d.dayNumber === todayNumber;
              return (
                <button
                  key={d.id}
                  onClick={() => selectDay(d.dayNumber)}
                  className={`min-w-[112px] flex-1 rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-[#0D47A1] bg-[#E3F2FD] dark:border-[#2196F3] dark:bg-[#0D47A1]/40'
                      : isSkipped
                      ? 'border-dashed border-[#0D47A1]/70 bg-[#E3F2FD]/70 hover:border-[#2196F3] dark:border-[#2196F3]/50 dark:bg-[#0D47A1]/30'
                      : 'border-[#AAC4F5]/70 bg-white hover:border-[#2196F3] dark:border-[#0D47A1]/50 dark:bg-[#0B1B36]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="whitespace-nowrap font-mono text-[10px] font-bold uppercase tracking-wider text-[#0D47A1]/80 dark:text-[#90CAF9]">
                      {d.dayName.replace(/^Wk \d+ · /, '').slice(0, 3)}
                    </p>
                    {isToday && (
                      <span className="shrink-0 rounded bg-[#2196F3] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                        TODAY
                      </span>
                    )}
                    {isCompleted && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2196F3]" />}
                  </div>
                  <p className="mt-1 truncate text-xs font-bold text-[#0B1F3A] dark:text-[#E3F2FD]">
                    {isSkipped
                      ? 'Skipped'
                      : d.isRestDay
                      ? 'Rest Day'
                      : `${d.exercises.length} Exercises`}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Selected Day Detail */}
          {activeDay && (
            <div className="card p-6">
              <div className="flex flex-col justify-between gap-4 border-b border-[#AAC4F5]/60 pb-5 dark:border-[#0D47A1]/50 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                      {activeDay.dayName}
                      {!activeDay.isRestDay ? ` · ~${activeDay.estimatedMinutes} min` : ''}
                    </span>
                    {activeDay.dayNumber === todayNumber && (
                      <span className="rounded-md bg-[#2196F3] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                        Today
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                    {activeDay.title}
                  </h2>
                  {activeDay.focusMuscles.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {activeDay.focusMuscles.map((m) => (
                        <span
                          key={m}
                          className="rounded-md bg-[#E3F2FD] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {activeDay.status === 'SKIPPED' ? (
                    <button
                      onClick={() => handleUnskipDay(activeDay)}
                      disabled={skipping}
                      className="btn-secondary text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Undo Skip &amp; Re-Fit Week
                    </button>
                  ) : activeDay.status === 'COMPLETED' ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#2196F3] bg-[#E3F2FD] px-3 py-2 text-xs font-bold text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]">
                        <CheckCircle2 className="h-4 w-4 text-[#2196F3]" /> Session Completed
                      </span>
                      <Link to="/progress" className="btn-secondary text-xs">
                        <FileText className="h-3.5 w-3.5 text-[#2196F3]" /> View Progress History
                      </Link>
                    </>
                  ) : (
                    <>
                      {plan.days.filter((d) => d.id !== activeDay.id && d.status === 'SCHEDULED').length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSwapDayModalSource(activeDay)}
                          className="btn-secondary text-xs"
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5 text-[#2196F3]" /> Swap Day
                        </button>
                      )}
                      <button onClick={() => openAddModal(activeDay)} className="btn-secondary text-xs">
                        <Plus className="h-3.5 w-3.5" /> Add Exercise
                      </button>
                      {!activeDay.isRestDay && (
                        <>
                          <button
                            onClick={() => handleSkipDay(activeDay)}
                            disabled={skipping}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2196F3] bg-[#E3F2FD] px-3 py-2 text-xs font-semibold text-[#0D47A1] transition-colors hover:bg-[#90CAF9]/40 dark:border-[#2196F3]/60 dark:bg-[#0D47A1]/30 dark:text-[#E3F2FD] dark:hover:bg-[#0D47A1]/55"
                          >
                            <SkipForward className="h-3.5 w-3.5" /> Skip Day &amp; Adapt Week
                          </button>
                          <button
                            onClick={() => setLiveSessionDay(activeDay)}
                            className="btn-primary text-xs"
                          >
                            <Play className="h-3.5 w-3.5" /> Start Live Workout
                          </button>
                          <button onClick={() => openLogModal(activeDay)} className="btn-secondary text-xs">
                            <CheckCircle2 className="h-4 w-4" /> Quick Log
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Completed Session Report View (for finished past sessions) */}
              {activeDay.status === 'COMPLETED' ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-2xl border border-[#2196F3]/60 bg-[#E3F2FD]/65 p-5 dark:border-[#2196F3]/50 dark:bg-[#0D47A1]/25">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                          <FileText className="h-3.5 w-3.5" /> Completed Workout Report
                        </span>
                        <h3 className="mt-1 font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                          {dayLogs[activeDay.id]?.workoutTitle || activeDay.title}
                        </h3>
                        {dayLogs[activeDay.id]?.completedAt && (
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-[#AAC4F5]">
                            Logged on {new Date(dayLogs[activeDay.id].completedAt).toLocaleString()}
                          </p>
                        )}
                      </div>

                      <div className="inline-flex rounded-lg border border-[#AAC4F5] bg-white p-0.5 dark:border-[#0D47A1] dark:bg-[#071426]">
                        <button
                          type="button"
                          onClick={() => switchUnit('kg')}
                          className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold ${
                            weightUnit === 'kg'
                              ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                              : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                          }`}
                        >
                          kg
                        </button>
                        <button
                          type="button"
                          onClick={() => switchUnit('lb')}
                          className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold ${
                            weightUnit === 'lb'
                              ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                              : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                          }`}
                        >
                          lb
                        </button>
                      </div>
                    </div>

                    {dayLogs[activeDay.id] ? (
                      <>
                        <div className="mt-4 grid grid-cols-3 gap-3">
                          <div className="rounded-xl bg-white p-3 dark:bg-[#071426]/80">
                            <p className="font-mono text-[10px] font-bold uppercase text-slate-500">Duration</p>
                            <p className="mt-1 font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                              {dayLogs[activeDay.id].durationMin} min
                            </p>
                          </div>
                          <div className="rounded-xl bg-white p-3 dark:bg-[#071426]/80">
                            <p className="font-mono text-[10px] font-bold uppercase text-slate-500">Effort (RPE)</p>
                            <p className="mt-1 font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                              {dayLogs[activeDay.id].perceivedEffort ?? '—'} / 10
                            </p>
                          </div>
                          <div className="rounded-xl bg-white p-3 dark:bg-[#071426]/80">
                            <p className="font-mono text-[10px] font-bold uppercase text-slate-500">Total Volume</p>
                            <p className="mt-1 font-display text-lg font-bold text-[#2196F3] dark:text-[#90CAF9]">
                              {Math.round(
                                kgToUnit(
                                  dayLogs[activeDay.id].exerciseLogs.reduce(
                                    (s, e) => s + e.totalVolumeKg,
                                    0
                                  ),
                                  weightUnit
                                )
                              ).toLocaleString()}{' '}
                              {weightUnit}
                            </p>
                          </div>
                        </div>

                        {dayLogs[activeDay.id].notes && (
                          <div className="mt-3 rounded-xl bg-white/85 px-3.5 py-2.5 text-xs text-slate-700 dark:bg-[#071426]/70 dark:text-[#E3F2FD]">
                            <strong>Session Notes:</strong> {dayLogs[activeDay.id].notes}
                          </div>
                        )}

                        <div className="mt-4 space-y-2">
                          {dayLogs[activeDay.id].exerciseLogs.map((exLog, idx) => (
                            <div
                              key={exLog.id || idx}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#AAC4F5]/70 bg-white px-4 py-3 text-xs dark:border-[#0D47A1]/60 dark:bg-[#071426]/80"
                            >
                              <div>
                                <p className="font-display text-sm font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                                  {idx + 1}. {exLog.exerciseName}
                                </p>
                                <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-[#AAC4F5]">
                                  {exLog.setsCompleted} sets · Reps: {exLog.repsPerSet.join(', ')}
                                </p>
                              </div>
                              <div className="text-right font-mono">
                                <p className="font-bold text-[#0D47A1] dark:text-[#90CAF9]">
                                  Top: {kgToUnit(exLog.topWeightKg, weightUnit)} {weightUnit}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-[#AAC4F5]">
                                  Vol: {Math.round(kgToUnit(exLog.totalVolumeKg, weightUnit)).toLocaleString()} {weightUnit}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="mt-3 text-xs text-slate-600 dark:text-[#AAC4F5]">
                        This workout day is marked completed. Visit your Progress page for full historical analytics.
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <>
              {/* Warmup */}
              <div className="mt-4 rounded-xl border border-[#AAC4F5]/80 bg-[#E3F2FD]/55 px-4 py-3 text-xs dark:border-[#0D47A1]/60 dark:bg-[#0D47A1]/25">
                <strong className="text-[#0D47A1] dark:text-[#90CAF9]">Warm-Up: </strong>
                <span className="text-slate-700 dark:text-[#E3F2FD]">{activeDay.warmupNotes}</span>
              </div>

              {/* Exercise List */}
              {activeDay.status === 'SKIPPED' ? (
                <div className="my-6 rounded-xl border border-dashed border-[#0D47A1]/70 bg-[#E3F2FD]/70 p-8 text-center dark:border-[#2196F3]/50 dark:bg-[#0D47A1]/30">
                  <SkipForward className="mx-auto h-8 w-8 text-[#0D47A1] dark:text-[#2196F3]" />
                  <h3 className="mt-3 font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                    Gym Day Skipped — Remaining Week Adapted Through Sunday
                  </h3>
                  <p className="mx-auto mt-2 max-w-lg text-sm text-[#0D47A1]/85 dark:text-[#AAC4F5]">
                    {activeDay.recoveryNotes}
                  </p>
                  <button
                    onClick={() => handleUnskipDay(activeDay)}
                    disabled={skipping}
                    className="btn-secondary mt-5 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Undo Skip &amp; Restore Original Day
                  </button>
                </div>
              ) : activeDay.isRestDay && activeDay.exercises.length === 0 ? (
                <div className="my-6 rounded-xl border border-[#AAC4F5] bg-[#E3F2FD]/50 p-8 text-center dark:border-[#0D47A1]/60 dark:bg-[#0D47A1]/20">
                  <Flame className="mx-auto h-8 w-8 text-[#2196F3] dark:text-[#90CAF9]" />
                  <h3 className="mt-3 font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                    Scheduled Recovery &amp; Growth Day
                  </h3>
                  <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-[#AAC4F5]">
                    {activeDay.recoveryNotes}
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {activeDay.exercises.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-[#0D47A1]/50 dark:bg-[#060E1F]/65 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3">
                        {activeDay.exercises.length > 1 && (
                          <div className="flex shrink-0 flex-col gap-1 pt-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveExerciseOrder(activeDay, idx, -1)}
                              title="Move exercise earlier"
                              aria-label={`Move ${item.exercise.name} up`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#AAC4F5] bg-white text-[#0D47A1] transition-colors hover:border-[#2196F3] hover:bg-[#E3F2FD] disabled:cursor-not-allowed disabled:opacity-30 dark:border-[#0D47A1] dark:bg-[#0B1B36] dark:text-[#90CAF9]"
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === activeDay.exercises.length - 1}
                              onClick={() => moveExerciseOrder(activeDay, idx, 1)}
                              title="Move exercise later"
                              aria-label={`Move ${item.exercise.name} down`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#AAC4F5] bg-white text-[#0D47A1] transition-colors hover:border-[#2196F3] hover:bg-[#E3F2FD] disabled:cursor-not-allowed disabled:opacity-30 dark:border-[#0D47A1] dark:bg-[#0B1B36] dark:text-[#90CAF9]"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailExercise(item.exercise)}
                          title="View 2-Stage Form Guide"
                          className="group relative flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#AAC4F5] bg-white transition-colors hover:border-[#2196F3] dark:border-[#0D47A1]/70"
                        >
                          {getBundledAnatomicalImage(item.exercise).imageSrc ? (
                            <img
                              src={getBundledAnatomicalImage(item.exercise).imageSrc!}
                              alt=""
                              className="h-full w-full object-contain p-0.5"
                            />
                          ) : (
                            <span className="font-display text-sm font-bold text-[#0D47A1]">
                              {idx + 1}
                            </span>
                          )}
                          <span className="absolute left-0.5 top-0.5 rounded bg-[#0D47A1]/90 px-1 font-mono text-[9px] font-bold text-white">
                            {idx + 1}
                          </span>
                        </button>
                        <div>
                          <button
                            onClick={() => setDetailExercise(item.exercise)}
                            className="text-left font-display text-base font-bold hover:text-[#2196F3] dark:text-[#90CAF9]"
                          >
                            {item.exercise.name}
                          </button>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                            <span className="font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                              {item.sets} sets × {item.reps} reps
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {item.restSeconds}s rest
                            </span>
                            {item.targetRpe && <span>{item.targetRpe}</span>}
                            <span className="capitalize text-slate-400">
                              • {item.exercise.primaryMuscle}
                            </span>
                          </div>
                          {item.notes && (
                            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                              Cue: {item.notes}
                            </p>
                          )}
                          {insights?.exerciseSuggestions[item.exercise.name] && (
                            <div className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-md border border-[#AAC4F5]/70 bg-[#E3F2FD]/65 px-2.5 py-1 text-[11px] text-[#0D47A1] dark:border-[#0D47A1] dark:bg-[#0D47A1]/30 dark:text-[#E3F2FD]">
                              <span className="rounded bg-[#0D47A1] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-[#2196F3]">
                                {insights.exerciseSuggestions[item.exercise.name].badge}
                              </span>
                              <span>{insights.exerciseSuggestions[item.exercise.name].rationale}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.exercise.equipment.includes('barbell') && (
                          <button
                            onClick={() => {
                              const sug = insights?.exerciseSuggestions[item.exercise.name];
                              setPlateCalcTarget({
                                name: item.exercise.name,
                                weight: sug?.suggestedWeightKg ?? sug?.lastWeightKg ?? 60,
                              });
                            }}
                            title="Barbell Plate & Warm-Up Calculator"
                            aria-label="Barbell Plate and Warm-Up Calculator"
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            <Disc className="h-3.5 w-3.5 text-[#2196F3]" />
                          </button>
                        )}
                        <button
                          onClick={() => setDetailExercise(item.exercise)}
                          title="Instructions"
                          className="btn-ghost px-2.5 py-2 text-xs"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openSwapModal(item)}
                          title="Swap Exercise"
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                        >
                          <Repeat className="h-3.5 w-3.5" /> Swap
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          title="Edit Sets/Reps"
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => removeExercise(item.id)}
                          title="Remove"
                          className="rounded-xl p-2 text-slate-400 hover:bg-[#E3F2FD] hover:text-[#0D47A1] dark:hover:bg-[#0D47A1]/40 dark:hover:text-[#90CAF9]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Cooldown */}
              <div className="mt-5 rounded-xl border border-[#AAC4F5]/80 bg-[#E3F2FD]/50 px-4 py-3 text-xs dark:border-[#0D47A1]/60 dark:bg-[#0D47A1]/25">
                <strong className="text-[#0D47A1] dark:text-[#90CAF9]">Cooldown &amp; Mobility: </strong>
                <span className="text-slate-700 dark:text-[#E3F2FD]">{activeDay.cooldownNotes}</span>
              </div>
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Exercise Detail Modal */}
      {detailExercise && (
        <div className="fixed inset-0 z-[60] !mt-0 flex items-center justify-center bg-[#071426]/75 p-4 backdrop-blur-sm" onClick={() => setDetailExercise(null)}>
          <div className="card max-h-[88vh] w-full max-w-2xl overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="rounded-md bg-[#E3F2FD] px-2.5 py-1 text-xs font-bold capitalize text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#90CAF9]">
                  {detailExercise.primaryMuscle} • {detailExercise.difficulty.toLowerCase()}
                </span>
                <h3 className="mt-2 font-display text-xl font-bold">{detailExercise.name}</h3>
              </div>
              <button onClick={() => setDetailExercise(null)} aria-label="Close" className="btn-ghost p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4">
              <ExerciseExecutionViewer exercise={detailExercise} />
            </div>
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">{detailExercise.description}</p>
            <div className="mt-4">
              <p className="label-text">Execution Steps</p>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-300">
                {detailExercise.instructions.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
            {detailExercise.cues.length > 0 && (
              <div className="mt-4 rounded-xl bg-[#E3F2FD]/80 dark:bg-[#2196F3]/15 p-3.5">
                <p className="text-xs font-bold uppercase text-[#0D47A1] dark:text-[#90CAF9]">Coaching Cues</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                  {detailExercise.cues.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
            {detailExercise.videoUrl && (
              <a
                href={detailExercise.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary mt-5 w-full"
              >
                Watch Form Demonstration <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Edit Prescription Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-[60] !mt-0 flex items-center justify-center bg-[#071426]/75 p-4 backdrop-blur-sm" onClick={() => setEditingItem(null)}>
          <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-lg font-bold">Edit {editingItem.exercise.name}</h3>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div>
                <label className="label-text">Sets</label>
                <input type="number" min={1} max={12} value={editSets} onChange={(e) => setEditSets(Number(e.target.value))} className="input-field" />
              </div>
              <div>
                <label className="label-text">Reps</label>
                <input type="text" value={editReps} onChange={(e) => setEditReps(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="label-text">Rest (s)</label>
                <input type="number" min={15} max={360} step={15} value={editRest} onChange={(e) => setEditRest(Number(e.target.value))} className="input-field" />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setEditingItem(null)} className="btn-secondary">Cancel</button>
              <button onClick={saveEdit} className="btn-primary">Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {/* Swap Exercise Modal */}
      {swapItem && (
        <div className="fixed inset-0 z-[60] !mt-0 flex items-center justify-center bg-[#071426]/75 p-4 backdrop-blur-sm" onClick={() => setSwapItem(null)}>
          <div className="card max-h-[85vh] w-full max-w-lg overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-[#2196F3] dark:text-[#90CAF9]">Smart Substitution</p>
                <h3 className="font-display text-lg font-bold">Replace {swapItem.exercise.name}</h3>
              </div>
              <button onClick={() => setSwapItem(null)} className="btn-ghost p-1"><X className="h-5 w-5" /></button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Filtered for matching muscles, your equipment, and joint limitations.
            </p>
            <div className="mt-4 space-y-2">
              {loadingAlts ? (
                <p className="text-sm text-slate-400">Finding best alternatives...</p>
              ) : alternatives.length === 0 ? (
                <p className="text-sm text-slate-400">No close alternatives found.</p>
              ) : (
                alternatives.map((alt) => (
                  <button
                    key={alt.id}
                    onClick={() => confirmSwap(alt.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3.5 text-left transition-all hover:border-[#2196F3] hover:bg-[#E3F2FD]/50 dark:bg-[#0D47A1]/20 dark:border-[#0D47A1]/50"
                  >
                    <div>
                      <p className="text-sm font-bold">{alt.name}</p>
                      <p className="text-xs capitalize text-slate-500">
                        {alt.primaryMuscle} • {alt.equipment.join(', ')} • {alt.difficulty.toLowerCase()}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#2196F3] dark:text-[#90CAF9]">Select</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Exercise Modal (Library + 800+ Online DB + Custom Workout) */}
      {addingToDay && (
        <AddExerciseModal
          day={addingToDay}
          onClose={() => setAddingToDay(null)}
          onAdded={async (name) => {
            setAddingToDay(null);
            await fetchActivePlan();
            showToast(`Added "${name}" to ${addingToDay.dayName}.`);
          }}
        />
      )}

      {/* Log Completed Workout Modal */}
      {loggingDay && (
        <div className="fixed inset-0 z-[60] !mt-0 flex items-center justify-center bg-[#071426]/75 p-4 backdrop-blur-sm" onClick={() => setLoggingDay(null)}>
          <div className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="flex items-center gap-1 text-xs font-bold uppercase text-[#2196F3] dark:text-[#90CAF9]">
                  <Trophy className="h-3.5 w-3.5" /> Auto PR Detection Enabled
                </span>
                <h3 className="font-display text-xl font-bold">Log: {loggingDay.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-[#AAC4F5] bg-[#E3F2FD]/70 p-0.5 dark:border-[#0D47A1] dark:bg-[#071426]">
                  <button
                    type="button"
                    onClick={() => switchUnit('kg')}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold ${
                      weightUnit === 'kg'
                        ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                        : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                    }`}
                  >
                    kg
                  </button>
                  <button
                    type="button"
                    onClick={() => switchUnit('lb')}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold ${
                      weightUnit === 'lb'
                        ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                        : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                    }`}
                  >
                    lb
                  </button>
                </div>
                <button onClick={() => setLoggingDay(null)} className="btn-ghost p-1"><X className="h-5 w-5" /></button>
              </div>
            </div>

            {logError && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#0D47A1] bg-[#E3F2FD] px-3.5 py-2.5 text-xs font-semibold text-[#0D47A1]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{logError}</span>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="label-text">Duration (min)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={logDurationText}
                  onChange={(e) => setLogDurationText(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="45"
                  className={`input-field ${logValidation && (logDurationText.trim() === '' || Number(logDurationText) < 1) ? 'border-2 border-[#0D47A1] bg-[#E3F2FD]' : ''}`}
                />
              </div>
              <div>
                <label className="label-text">Effort (RPE 1–10)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={logRpeText}
                  onChange={(e) => setLogRpeText(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="8"
                  className="input-field"
                />
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <p className="label-text">Exercise Performance</p>
              {logRows.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-200 p-3 dark:border-[#0D47A1]/50">
                  <div className="col-span-12 sm:col-span-5">
                    <p className="text-sm font-semibold">{row.exerciseName}</p>
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <label className="text-[10px] text-slate-500">Sets</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={row.setsText}
                      placeholder="3"
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, '');
                        setLogRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, setsText: val } : r))
                        );
                      }}
                      className={`input-field py-1.5 text-xs ${logValidation && (row.setsText.trim() === '' || Number(row.setsText) < 1) ? 'border-2 border-[#0D47A1] bg-[#E3F2FD]' : ''}`}
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <label className="text-[10px] text-slate-500">Reps/Set</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={row.repsText}
                      placeholder="10"
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, '');
                        setLogRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, repsText: val } : r))
                        );
                      }}
                      className={`input-field py-1.5 text-xs ${logValidation && (row.repsText.trim() === '' || Number(row.repsText) < 1) ? 'border-2 border-[#0D47A1] bg-[#E3F2FD]' : ''}`}
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-3">
                    <label className="text-[10px] text-slate-500">Weight ({weightUnit})</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.weightText}
                      placeholder="0"
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^0-9.]/g, '');
                        const parts = raw.split('.');
                        const val = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : raw;
                        setLogRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, weightText: val } : r))
                        );
                      }}
                      className={`input-field py-1.5 text-xs ${logValidation && row.weightText.trim() === '' ? 'border-2 border-[#0D47A1] bg-[#E3F2FD]' : ''}`}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <label className="label-text">Session Notes (Optional)</label>
              <textarea rows={2} value={logNotes} onChange={(e) => setLogNotes(e.target.value)} placeholder="How did energy, form, and recovery feel?" className="input-field" />
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setLoggingDay(null)} className="btn-secondary">Cancel</button>
              <button onClick={submitWorkoutLog} disabled={savingLog} className="btn-primary">
                <Dumbbell className="h-4 w-4" />
                {savingLog ? 'Saving Workout...' : 'Save Workout Log'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Plate & Warm-Up Calculator Modal */}
      {plateCalcTarget && (
        <PlateWarmupModal
          exerciseName={plateCalcTarget.name}
          initialWeightKg={plateCalcTarget.weight}
          onClose={() => setPlateCalcTarget(null)}
        />
      )}

      {/* Swap Workout Day Modal */}
      {swapDayModalSource && plan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setSwapDayModalSource(null)}
        >
          <div
            className="card max-h-[85vh] w-full max-w-lg overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                  Flexible Schedule · Keep Weekly Volume
                </span>
                <h3 className="mt-0.5 font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                  Swap {swapDayModalSource.dayName}&apos;s Workout
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-[#AAC4F5]">
                  Currently scheduled: <strong>{swapDayModalSource.title}</strong>. Pick another uncompleted day to swap with — your calendar stays aligned through Sunday.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwapDayModalSource(null)}
                className="btn-ghost p-1"
                aria-label="Close swap modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {plan.days
                .filter((d) => d.id !== swapDayModalSource.id && d.status === 'SCHEDULED')
                .map((candidate) => {
                  const warning = getSwapRecoveryWarning(swapDayModalSource, candidate);
                  return (
                    <button
                      key={candidate.id}
                      type="button"
                      disabled={swappingDay}
                      onClick={() => handleConfirmDaySwap(candidate)}
                      className="w-full rounded-xl border border-[#AAC4F5] bg-white p-3.5 text-left transition-colors hover:border-[#2196F3] hover:bg-[#E3F2FD]/65 disabled:opacity-60 dark:border-[#0D47A1]/70 dark:bg-[#071426] dark:hover:bg-[#0D47A1]/30"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold uppercase text-[#2196F3] dark:text-[#90CAF9]">
                              {candidate.dayName}
                            </span>
                            {candidate.dayNumber === todayNumber && (
                              <span className="rounded bg-[#2196F3] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                                TODAY
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 font-display text-sm font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                            {candidate.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#AAC4F5]">
                            {candidate.isRestDay
                              ? 'Active Recovery / Rest Day'
                              : `${candidate.exercises.length} exercises · ~${candidate.estimatedMinutes} min`}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0D47A1] px-3 py-1.5 text-xs font-bold text-white dark:bg-[#2196F3]">
                          <ArrowLeftRight className="h-3.5 w-3.5" /> Swap
                        </span>
                      </div>
                      {warning && (
                        <p className="mt-2 rounded-lg bg-[#E3F2FD] px-2.5 py-1.5 text-[11px] font-medium text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#90CAF9]">
                          {warning}
                        </p>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Live Interactive Workout Mode */}
      {liveSessionDay && plan && (
        <LiveWorkoutModal
          plan={plan}
          day={liveSessionDay}
          suggestions={insights?.exerciseSuggestions ?? {}}
          onClose={() => setLiveSessionDay(null)}
          onPlanChanged={() => {
            void fetchActivePlan(true);
          }}
          onCompleted={async (msg) => {
            setLiveSessionDay(null);
            await fetchActivePlan(true);
            showToast(msg);
          }}
        />
      )}
    </div>
  );
}
