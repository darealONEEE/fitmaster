import { Exercise, ExperienceLevel, WorkoutPlan } from '../types';

export interface LoggedWorkoutSlim {
  id: string;
  workoutTitle: string;
  completedAt: string;
  durationMin: number;
  perceivedEffort?: number | null;
  exerciseLogs: {
    exerciseId?: string | null;
    exerciseName: string;
    setsCompleted: number;
    repsPerSet: number[];
    weightsKg: number[];
    topWeightKg: number;
    totalVolumeKg: number;
    estimated1RmKg: number;
  }[];
}

export interface ExerciseOverloadSuggestion {
  exerciseName: string;
  action: 'INCREASE_WEIGHT' | 'ADD_REP' | 'HOLD_FORM' | 'ESTABLISH_BASELINE';
  badge: string;
  lastWeightKg: number | null;
  lastAvgReps: number | null;
  lastDate: string | null;
  suggestedWeightKg: number | null;
  suggestedReps: string;
  rationale: string;
}

export interface MuscleStatus {
  muscle: string;
  label: string;
  plannedWeeklySets: number;
  optimalMin: number;
  optimalMax: number;
  volumeStatus: 'UNDER' | 'OPTIMAL' | 'HIGH';
  recoveryPercent: number;
  hoursSinceTrained: number | null;
  exercises: string[];
}

export interface SmartInsightsPayload {
  readiness: {
    status: 'READY_TO_PUSH' | 'MAINTAIN' | 'DELOAD_RECOMMENDED';
    title: string;
    detail: string;
    avgRecentRpe: number | null;
    skippedDays: number;
    isDeloadActive: boolean;
  };
  exerciseSuggestions: Record<string, ExerciseOverloadSuggestion>;
  muscleStatuses: MuscleStatus[];
}

const MUSCLE_LABELS: Record<string, string> = {
  chest: 'Chest',
  back: 'Back & Lats',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  quads: 'Quadriceps',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  core: 'Core & Abs',
};

const ALL_MUSCLES = Object.keys(MUSCLE_LABELS);

function parseRepRange(repsStr: string): { min: number; max: number } {
  const nums = repsStr.match(/\d+/g)?.map(Number) ?? [8, 12];
  if (nums.length >= 2) return { min: nums[0], max: nums[1] };
  return { min: nums[0], max: nums[0] };
}

function getOptimalVolumeRange(level: ExperienceLevel, muscle: string): { min: number; max: number } {
  const isSmall = ['biceps', 'triceps', 'calves', 'core'].includes(muscle);
  if (level === 'BEGINNER') return isSmall ? { min: 4, max: 10 } : { min: 6, max: 12 };
  if (level === 'INTERMEDIATE') return isSmall ? { min: 6, max: 14 } : { min: 10, max: 18 };
  return isSmall ? { min: 8, max: 16 } : { min: 12, max: 22 };
}

export function computeSmartInsights(
  plan: WorkoutPlan | null,
  workoutLogs: LoggedWorkoutSlim[],
  allExercises: Exercise[],
  experienceLevel: ExperienceLevel
): SmartInsightsPayload {
  const sortedLogs = [...workoutLogs].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  const nowMs = Date.now();
  const twentyOneDaysMs = 21 * 24 * 60 * 60 * 1000;

  // 1. Readiness / Deload analysis (only consider workouts from last 21 days)
  const recentLogs = sortedLogs
    .filter((w) => nowMs - new Date(w.completedAt).getTime() <= twentyOneDaysMs)
    .slice(0, 4);
  const rpes = recentLogs.map((w) => w.perceivedEffort).filter((v): v is number => typeof v === 'number');
  const avgRecentRpe = rpes.length
    ? Math.round((rpes.reduce((a, b) => a + b, 0) / rpes.length) * 10) / 10
    : null;
  const skippedDays = plan?.skippedDaysCount ?? 0;
  const isDeloadActive = Boolean(plan?.name.includes('Deload'));

  let readinessStatus: 'READY_TO_PUSH' | 'MAINTAIN' | 'DELOAD_RECOMMENDED' = 'READY_TO_PUSH';
  let readinessTitle = isDeloadActive ? 'Deload Week Active' : 'Primed for Progressive Overload';
  let readinessDetail = isDeloadActive
    ? 'Working sets are reduced by ~35% at RPE 6.5 so fatigue dissipates while movement patterns stay crisp.'
    : 'Recent training effort and recovery spacing look balanced. Aim to add 1 rep or 2.5 kg on anchor lifts.';

  if (!isDeloadActive && ((avgRecentRpe !== null && avgRecentRpe >= 9.2 && rpes.length >= 3) || skippedDays >= 3)) {
    readinessStatus = 'DELOAD_RECOMMENDED';
    readinessTitle = 'Deload Week Recommended';
    readinessDetail =
      avgRecentRpe && avgRecentRpe >= 9.2
        ? `Your last ${rpes.length} workouts averaged RPE ${avgRecentRpe}. Cut working sets by ~35% for 1 week to shed systemic fatigue.`
        : `Your cycle has stretched by ${skippedDays} skipped days. Consider a lighter reset week to rebuild rhythm cleanly.`;
  } else if (!isDeloadActive && avgRecentRpe !== null && avgRecentRpe >= 8.6) {
    readinessStatus = 'MAINTAIN';
    readinessTitle = 'High Effort — Progress Selectively';
    readinessDetail = `Recent average RPE is ${avgRecentRpe}. Prioritize crisp rep quality and increase load only where form stays sharp.`;
  }

  // 2. Per-exercise progressive overload suggestions
  const exerciseSuggestions: Record<string, ExerciseOverloadSuggestion> = {};
  if (plan) {
    for (const day of plan.days) {
      for (const item of day.exercises) {
        const exName = item.exercise.name;
        if (exerciseSuggestions[exName]) continue;

        const { min, max } = parseRepRange(item.reps);
        const matchingSessions = sortedLogs
          .map((w) => ({
            log: w,
            entry: w.exerciseLogs.find(
              (e) =>
                e.exerciseId === item.exerciseId ||
                e.exerciseName.toLowerCase() === exName.toLowerCase()
            ),
          }))
          .filter(
            (x): x is { log: LoggedWorkoutSlim; entry: LoggedWorkoutSlim['exerciseLogs'][number] } =>
              Boolean(x.entry)
          );

        if (matchingSessions.length === 0) {
          exerciseSuggestions[exName] = {
            exerciseName: exName,
            action: 'ESTABLISH_BASELINE',
            badge: 'Baseline',
            lastWeightKg: null,
            lastAvgReps: null,
            lastDate: null,
            suggestedWeightKg: null,
            suggestedReps: item.reps,
            rationale: `First tracked session — choose a load leaving 2–3 reps in reserve (${item.targetRpe || 'RPE 7.5'}) for ${item.sets}×${item.reps}.`,
          };
          continue;
        }

        const latest = matchingSessions[0];
        const lastWeight = latest.entry.topWeightKg;
        const avgReps = latest.entry.repsPerSet.length
          ? Math.round(
              latest.entry.repsPerSet.reduce((s, r) => s + r, 0) / latest.entry.repsPerSet.length
            )
          : min;
        const lastRpe = latest.log.perceivedEffort ?? 8;
        const isBodyweight = lastWeight <= 0;
        const isLowerCompound =
          item.exercise.isCompound &&
          ['quads', 'hamstrings', 'glutes'].includes(item.exercise.primaryMuscle.toLowerCase());
        const increment = isLowerCompound ? 5 : 2.5;

        if (!isBodyweight && avgReps >= max && lastRpe <= 8.5) {
          const nextW = Math.round((lastWeight + increment) * 10) / 10;
          exerciseSuggestions[exName] = {
            exerciseName: exName,
            action: 'INCREASE_WEIGHT',
            badge: `+${increment} kg`,
            lastWeightKg: lastWeight,
            lastAvgReps: avgReps,
            lastDate: latest.log.completedAt,
            suggestedWeightKg: nextW,
            suggestedReps: `${min}-${max}`,
            rationale: `Hit ${lastWeight} kg × ${avgReps} reps at RPE ${lastRpe}. Step up to ${nextW} kg and rebuild from ${min} reps.`,
          };
        } else if (lastRpe >= 9.0 || avgReps < min || (!isBodyweight && avgReps >= max && lastRpe > 8.5)) {
          exerciseSuggestions[exName] = {
            exerciseName: exName,
            action: 'HOLD_FORM',
            badge: 'Hold Load',
            lastWeightKg: lastWeight,
            lastAvgReps: avgReps,
            lastDate: latest.log.completedAt,
            suggestedWeightKg: isBodyweight ? 0 : lastWeight,
            suggestedReps: `${min}-${max}`,
            rationale: isBodyweight
              ? `Last session: ${avgReps} bodyweight reps at RPE ${lastRpe}. Focus on strict tempo and clean form.`
              : `Last session felt demanding (${lastWeight} kg × ${avgReps}, RPE ${lastRpe}). Repeat ${lastWeight} kg until reps feel crisp.`,
          };
        } else {
          const targetRep = isBodyweight ? avgReps + 1 : Math.min(max, avgReps + 1);
          exerciseSuggestions[exName] = {
            exerciseName: exName,
            action: 'ADD_REP',
            badge: '+1 Rep',
            lastWeightKg: lastWeight,
            lastAvgReps: avgReps,
            lastDate: latest.log.completedAt,
            suggestedWeightKg: isBodyweight ? 0 : lastWeight,
            suggestedReps: `${targetRep}`,
            rationale: isBodyweight
              ? `Last time: ${avgReps} bodyweight reps. Aim for ${targetRep} strict reps per set today.`
              : `Last time: ${lastWeight} kg × ${avgReps} reps. Keep ${lastWeight} kg and aim for ${targetRep} clean reps per set.`,
          };
        }
      }
    }
  }

  // 3. Weekly Volume & Muscle Recovery Heatmap
  const volumeMap = new Map<string, number>();
  const muscleExercises = new Map<string, Set<string>>();
  for (const m of ALL_MUSCLES) {
    volumeMap.set(m, 0);
    muscleExercises.set(m, new Set());
  }

  if (plan) {
    for (const day of plan.days) {
      if (day.isRestDay || day.status === 'SKIPPED') continue;
      for (const item of day.exercises) {
        const pm = item.exercise.primaryMuscle.toLowerCase();
        if (volumeMap.has(pm)) {
          volumeMap.set(pm, (volumeMap.get(pm) ?? 0) + item.sets);
          muscleExercises.get(pm)?.add(item.exercise.name);
        }
        for (const sm of item.exercise.secondaryMuscles) {
          const sml = sm.toLowerCase();
          if (volumeMap.has(sml)) {
            volumeMap.set(sml, (volumeMap.get(sml) ?? 0) + item.sets * 0.5);
            muscleExercises.get(sml)?.add(`${item.exercise.name} (secondary)`);
          }
        }
      }
    }
  }

  const exerciseLookup = new Map<string, Exercise>();
  for (const ex of allExercises) {
    exerciseLookup.set(ex.id, ex);
    exerciseLookup.set(ex.name.toLowerCase(), ex);
  }

  const lastTrainedMs = new Map<string, number>();
  for (const w of sortedLogs) {
    const t = new Date(w.completedAt).getTime();
    for (const exLog of w.exerciseLogs) {
      const meta =
        (exLog.exerciseId ? exerciseLookup.get(exLog.exerciseId) : undefined) ??
        exerciseLookup.get(exLog.exerciseName.toLowerCase());
      if (!meta) continue;
      const pm = meta.primaryMuscle.toLowerCase();
      if (!lastTrainedMs.has(pm) || t > (lastTrainedMs.get(pm) ?? 0)) {
        lastTrainedMs.set(pm, t);
      }
      for (const sm of meta.secondaryMuscles) {
        const sml = sm.toLowerCase();
        if (!lastTrainedMs.has(sml) || t > (lastTrainedMs.get(sml) ?? 0)) {
          lastTrainedMs.set(sml, t);
        }
      }
    }
  }

  const muscleStatuses: MuscleStatus[] = ALL_MUSCLES.map((m) => {
    const sets = Math.round((volumeMap.get(m) ?? 0) * 10) / 10;
    const range = getOptimalVolumeRange(experienceLevel, m);
    const volumeStatus: 'UNDER' | 'OPTIMAL' | 'HIGH' =
      sets < range.min ? 'UNDER' : sets > range.max ? 'HIGH' : 'OPTIMAL';

    const lastT = lastTrainedMs.get(m);
    const hoursSinceTrained = lastT ? Math.max(1, Math.round((nowMs - lastT) / (1000 * 60 * 60))) : null;
    const fullRecoveryHours = ['quads', 'hamstrings', 'glutes', 'back', 'chest'].includes(m) ? 60 : 42;
    const recoveryPercent =
      hoursSinceTrained === null
        ? 100
        : Math.min(100, Math.max(25, Math.round((hoursSinceTrained / fullRecoveryHours) * 100)));

    return {
      muscle: m,
      label: MUSCLE_LABELS[m],
      plannedWeeklySets: sets,
      optimalMin: range.min,
      optimalMax: range.max,
      volumeStatus,
      recoveryPercent,
      hoursSinceTrained,
      exercises: Array.from(muscleExercises.get(m) ?? []),
    };
  });

  return {
    readiness: {
      status: readinessStatus,
      title: readinessTitle,
      detail: readinessDetail,
      avgRecentRpe,
      skippedDays,
      isDeloadActive,
    },
    exerciseSuggestions,
    muscleStatuses,
  };
}
