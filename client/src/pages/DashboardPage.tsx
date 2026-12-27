import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Dumbbell,
  Flame,
  Lightbulb,
  Play,
  Scale,
  SkipForward,
  Target,
  Trophy,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import {
  FitnessProfile,
  formatGoalLabel,
  formatLevelLabel,
  NutritionTargets,
  ResumeState,
  WorkoutDay,
} from '../types';

interface DashboardData {
  user: { id: string; fullName: string; email: string; isGuest?: boolean };
  profile: FitnessProfile | null;
  resumeState?: ResumeState | null;
  activePlan: {
    id: string;
    name: string;
    splitType: string;
    daysPerWeek: number;
    durationMin: number;
    skippedDaysCount?: number;
    cycleLengthDays?: number;
    schedule: {
      id: string;
      dayNumber: number;
      dayName: string;
      title: string;
      isRestDay: boolean;
      status?: 'SCHEDULED' | 'COMPLETED' | 'SKIPPED';
      originalDayName?: string | null;
      isExtendedDay?: boolean;
      focusMuscles: string[];
      exerciseCount: number;
      isToday: boolean;
      completedThisWeek: boolean;
    }[];
  } | null;
  todayWorkout: WorkoutDay | null;
  nutritionTargets: NutritionTargets | null;
  stats: {
    workoutsThisWeek: number;
    targetDaysPerWeek: number;
    weeklyCompletionPercent: number;
    totalLoggedWorkouts: number;
    personalRecordsCount: number;
    latestWeightKg: number | null;
    recentWeightChangeKg: number;
  };
  recentActivities: {
    id: string;
    title: string;
    completedAt: string;
    durationMin: number;
    perceivedEffort?: number | null;
    exerciseCount: number;
    totalVolumeKg: number;
  }[];
  dailyTip: {
    topicId: string;
    topicTitle: string;
    category: string;
    headline: string;
    tip: string;
    actionStep: string;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [skippingToday, setSkippingToday] = useState(false);
  const [skipBanner, setSkipBanner] = useState<string | null>(null);

  const loadDashboard = async () => {
    try {
      const res = await apiRequest<DashboardData>('/dashboard');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickGenerate = async () => {
    setGenerating(true);
    try {
      await apiRequest('/workouts/generate', { method: 'POST', body: JSON.stringify({}) });
      await loadDashboard();
    } finally {
      setGenerating(false);
    }
  };

  const handleSkipToday = async (dayId: string) => {
    setSkippingToday(true);
    try {
      const res = await apiRequest<{ message: string }>(`/workouts/days/${dayId}/skip`, {
        method: 'POST',
      });
      setSkipBanner(res.message);
      await loadDashboard();
    } finally {
      setSkippingToday(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { user, profile, resumeState, activePlan, todayWorkout, nutritionTargets, stats, recentActivities, dailyTip } = data;
  const firstName = user.fullName?.split(' ')[0] || 'Athlete';

  return (
    <div className="space-y-6">
      {/* Resume Where You Stopped Bar */}
      {resumeState && resumeState.nextWorkoutDayNumber && (
        <div className="card-muted flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                Pick Up Where You Stopped
              </span>
              <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0D47A1] dark:bg-[#0B1B36] dark:text-[#90CAF9]">
                {resumeState.completedWorkoutsInCycle}/{resumeState.totalWorkoutsInCycle} sessions done in cycle
              </span>
            </div>
            <p className="font-display text-base font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
              Next Up: Day {resumeState.nextWorkoutDayNumber} ({resumeState.nextWorkoutDayName}) — {resumeState.nextWorkoutTitle}
            </p>
            <p className="text-xs text-slate-600 dark:text-[#AAC4F5]">
              {resumeState.lastCompletedTitle
                ? `Last completed: ${resumeState.lastCompletedTitle}${resumeState.lastCompletedAt ? ` (${new Date(resumeState.lastCompletedAt).toLocaleDateString()})` : ''}`
                : 'Ready to start Day 1 of your current training cycle.'}
              {user.isGuest && (
                <>
                  {' · '}
                  <Link to="/auth?mode=register" className="font-semibold text-[#0D47A1] underline hover:text-[#2196F3] dark:text-[#90CAF9]">
                    Save with a free account
                  </Link>
                </>
              )}
            </p>
          </div>
          <Link
            to={`/workouts?day=${resumeState.nextWorkoutDayNumber}`}
            className="btn-primary shrink-0"
          >
            <Play className="h-4 w-4" /> Resume Day {resumeState.nextWorkoutDayNumber}
          </Link>
        </div>
      )}
      {/* Welcome Banner */}
      <div className="card border-l-4 border-l-[#2196F3] p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#E3F2FD] dark:bg-[#2196F3]/20 px-3 py-1 text-xs font-bold text-[#0D47A1] dark:text-[#90CAF9]">
                {formatLevelLabel(profile?.experienceLevel)}
              </span>
              <span className="rounded-full bg-slate-200/80 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                Goal: {formatGoalLabel(profile?.primaryGoal)}
              </span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {activePlan
                ? `Active Plan: ${activePlan.name} • ${stats.workoutsThisWeek}/${stats.targetDaysPerWeek} sessions completed this week.`
                : 'Generate your personalized workout plan to kick off your weekly schedule.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/workouts" className="btn-primary">
              <Dumbbell className="h-4 w-4" /> Open Workout Plan
            </Link>
            <Link to="/progress" className="btn-secondary">
              Log Progress
            </Link>
          </div>
        </div>
      </div>

      {/* Top KPI Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Weekly Progress</span>
            <Target className="h-4 w-4 text-[#2196F3] dark:text-[#90CAF9]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold">
            {stats.workoutsThisWeek} / {stats.targetDaysPerWeek}
            <span className="ml-1.5 text-sm font-medium text-slate-400">days</span>
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#2196F3] transition-all duration-500"
              style={{ width: `${stats.weeklyCompletionPercent}%` }}
            />
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Daily Calories</span>
            <Flame className="h-4 w-4 text-[#2196F3]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold">
            {nutritionTargets ? `${nutritionTargets.dailyCalories.toLocaleString()} kcal` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {nutritionTargets
              ? `P ${nutritionTargets.proteinG}g • C ${nutritionTargets.carbsG}g • F ${nutritionTargets.fatG}g`
              : 'Complete assessment'}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Current Weight</span>
            <Scale className="h-4 w-4 text-[#2196F3]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold">
            {stats.latestWeightKg ? `${stats.latestWeightKg} kg` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Recent trend:{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {stats.recentWeightChangeKg > 0 ? `+${stats.recentWeightChangeKg}` : stats.recentWeightChangeKg} kg
            </span>
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Personal Records</span>
            <Trophy className="h-4 w-4 text-[#2196F3]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold">{stats.personalRecordsCount}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {stats.totalLoggedWorkouts} logged sessions
          </p>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Today's Workout */}
        <div className="card min-w-0 p-6 lg:col-span-7">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                Today’s Focus ({todayWorkout?.dayName || 'Schedule'})
              </span>
              <h2 className="mt-0.5 font-display text-xl font-bold">
                {todayWorkout ? todayWorkout.title : 'No Active Workout Plan Yet'}
              </h2>
            </div>
            {todayWorkout && (
              <div className="flex flex-wrap items-center gap-2">
                {!todayWorkout.isRestDay && todayWorkout.status !== 'SKIPPED' && (
                  <>
                    <Link
                      to={`/workouts?day=${todayWorkout.dayNumber}`}
                      className="btn-primary text-xs"
                    >
                      <Play className="h-3.5 w-3.5" /> Start Live
                    </Link>
                    <button
                      onClick={() => handleSkipToday(todayWorkout.id)}
                      disabled={skippingToday}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2196F3] bg-[#E3F2FD] px-3 py-1.5 text-xs font-semibold text-[#0D47A1] hover:bg-[#90CAF9]/40 dark:border-[#2196F3]/50 dark:bg-[#0D47A1]/30 dark:text-[#E3F2FD]"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      {skippingToday ? 'Stretching...' : 'Skip Today'}
                    </button>
                  </>
                )}
                <Link to="/workouts" className="btn-secondary text-xs">
                  View Full Plan <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>

          {skipBanner && (
            <div className="mt-4 rounded-lg border border-[#2196F3] bg-[#E3F2FD] px-3.5 py-2.5 text-xs font-medium text-[#0D47A1] dark:border-[#2196F3]/50 dark:bg-[#0D47A1]/30 dark:text-[#E3F2FD]">
              {skipBanner}
            </div>
          )}

          {!activePlan ? (
            <div className="mt-6 rounded-xl border border-dashed border-[#AAC4F5] p-8 text-center dark:border-[#0D47A1]">
              <Dumbbell className="mx-auto h-8 w-8 text-[#2196F3] dark:text-[#90CAF9]" />
              <p className="mt-3 text-sm font-semibold">Ready to generate your tailored workout plan?</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Built from your experience level, equipment, recovery needs, and fitness goal.
              </p>
              <button onClick={handleQuickGenerate} disabled={generating} className="btn-primary mt-4">
                {generating ? 'Generating...' : 'Generate My Plan Now'}
              </button>
            </div>
          ) : todayWorkout?.status === 'SKIPPED' ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#0D47A1]/70 bg-[#E3F2FD]/65 p-5 dark:border-[#2196F3]/60 dark:bg-[#0D47A1]/25">
              <p className="text-sm font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                Skipped Today — Plan Stretched Forward
              </p>
              <p className="mt-2 text-sm text-slate-700 dark:text-[#E3F2FD]">
                {todayWorkout.recoveryNotes}
              </p>
            </div>
          ) : todayWorkout?.isRestDay ? (
            <div className="mt-5 rounded-xl border border-[#AAC4F5] bg-[#E3F2FD]/50 p-5 dark:border-[#0D47A1]/60 dark:bg-[#0D47A1]/20">
              <p className="text-sm font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                Scheduled Active Recovery Day
              </p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {todayWorkout.recoveryNotes || todayWorkout.warmupNotes}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Mobility focus: {todayWorkout.cooldownNotes}
              </p>
            </div>
          ) : todayWorkout ? (
            <div className="mt-5 space-y-2.5">
              {todayWorkout.exercises.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-[#0D47A1]/50 dark:bg-[#060E1F]/65"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-xs font-bold text-[#0D47A1] dark:text-[#90CAF9]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{item.exercise.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.sets} sets × {item.reps} reps • {item.restSeconds}s rest
                        {item.targetRpe ? ` • ${item.targetRpe}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="ml-2 shrink-0 rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {item.exercise.primaryMuscle}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Right Column: Macros + Motivational Tip */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          {nutritionTargets && (
            <div className="card p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Daily Nutrition Targets</h2>
                <Link to="/nutrition" className="text-xs font-semibold text-[#2196F3] dark:text-[#90CAF9] hover:underline">
                  Full Guide →
                </Link>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#E3F2FD]/80 dark:bg-[#2196F3]/15 p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase text-[#0D47A1] dark:text-[#90CAF9]">Protein</p>
                  <p className="mt-1 font-display text-xl font-bold">{nutritionTargets.proteinG}g</p>
                  <p className="text-[11px] text-slate-500">{nutritionTargets.macroPercentages.protein}%</p>
                </div>
                <div className="rounded-xl bg-[#E3F2FD]/75 dark:bg-[#2196F3]/20 p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase text-[#0D47A1] dark:text-[#90CAF9]">Carbs</p>
                  <p className="mt-1 font-display text-xl font-bold">{nutritionTargets.carbsG}g</p>
                  <p className="text-[11px] text-slate-500">{nutritionTargets.macroPercentages.carbs}%</p>
                </div>
                <div className="rounded-xl bg-[#E3F2FD]/80 dark:bg-[#0D47A1]/30 p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase text-[#0D47A1] dark:text-[#2196F3]">Fat</p>
                  <p className="mt-1 font-display text-xl font-bold">{nutritionTargets.fatG}g</p>
                  <p className="text-[11px] text-slate-500">{nutritionTargets.macroPercentages.fat}%</p>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Hydration target: <strong className="text-slate-700 dark:text-slate-200">{nutritionTargets.hydrationLiters} L/day</strong> • Educational estimates only.
              </p>
            </div>
          )}

          {/* Coaching Tip */}
          <div className="card-muted p-6">
            <div className="flex items-center gap-2 text-[#0D47A1] dark:text-[#90CAF9]">
              <Lightbulb className="h-5 w-5 text-[#2196F3]" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Coaching Tip • {dailyTip.category}
              </span>
            </div>
            <h3 className="mt-2 font-display text-lg font-bold">{dailyTip.topicTitle}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {dailyTip.tip}
            </p>
            <div className="mt-3 rounded-xl bg-white/70 p-3 text-xs text-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
              <strong>Today’s Action:</strong> {dailyTip.actionStep}
            </div>
            <Link to="/lifestyle" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0D47A1] hover:underline dark:text-[#90CAF9]">
              Explore all 11 coaching guides <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Weekly Schedule Strip + Recent Activities */}
      <div className="grid gap-6 lg:grid-cols-12">
        {activePlan && (
          <div className="card min-w-0 p-6 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-[#2196F3] dark:text-[#90CAF9]" />
                <h2 className="font-display text-lg font-bold">Weekly Schedule</h2>
              </div>
              <span className="font-mono text-xs text-slate-500 dark:text-[#AAC4F5]">
                {activePlan.daysPerWeek} workouts · {activePlan.cycleLengthDays ?? activePlan.schedule.length}-day cycle
                {(activePlan.skippedDaysCount ?? 0) > 0 ? ` (+${activePlan.skippedDaysCount} stretched)` : ''}
              </span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {activePlan.schedule.map((d) => (
                <div
                  key={d.id}
                  className={`min-w-[82px] flex-1 rounded-xl border p-2.5 text-center transition-colors ${
                    d.isToday
                      ? 'border-[#2196F3] bg-[#E3F2FD] dark:bg-[#0D47A1]/40'
                      : d.status === 'SKIPPED'
                      ? 'border-dashed border-[#0D47A1]/70 bg-[#E3F2FD]/70 dark:border-[#2196F3]/50 dark:bg-[#0D47A1]/30'
                      : 'border-[#AAC4F5]/60 dark:border-[#0D47A1]/50'
                  }`}
                >
                  <p className="font-mono text-[10px] font-bold uppercase text-[#0D47A1]/70 dark:text-[#90CAF9]">
                    D{d.dayNumber} · {d.dayName.replace(/^Wk \d+ · /, '').slice(0, 3)}
                  </p>
                  <div className="my-2 flex justify-center">
                    {d.status === 'SKIPPED' ? (
                      <span className="font-mono text-[10px] font-bold text-[#0D47A1] dark:text-[#90CAF9]">SKIP</span>
                    ) : d.completedThisWeek ? (
                      <CheckCircle2 className="h-5 w-5 text-[#2196F3]" />
                    ) : d.isRestDay ? (
                      <span className="text-[11px] font-semibold text-slate-400">Rest</span>
                    ) : (
                      <Dumbbell className="h-5 w-5 text-[#0D47A1] dark:text-[#90CAF9]" />
                    )}
                  </div>
                  <p className="line-clamp-2 text-[10px] font-medium leading-tight text-slate-600 dark:text-[#AAC4F5]">
                    {d.status === 'SKIPPED'
                      ? 'Shifted'
                      : d.isRestDay
                      ? 'Recovery'
                      : d.title.split('—')[0]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className={`card min-w-0 p-6 ${activePlan ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Recent Activity</h2>
            <Link to="/progress" className="text-xs font-semibold text-[#2196F3] dark:text-[#90CAF9] hover:underline">
              View All →
            </Link>
          </div>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No workouts logged yet. Complete today’s session to start tracking your strength trends!
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2.5 dark:border-[#0D47A1]/50"
                >
                  <div>
                    <p className="text-sm font-semibold">{act.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(act.completedAt).toLocaleDateString()} • {act.durationMin} min
                      {act.totalVolumeKg > 0 ? ` • ${act.totalVolumeKg.toLocaleString()} kg vol` : ''}
                    </p>
                  </div>
                  {act.perceivedEffort && (
                    <span className="rounded-md bg-[#E3F2FD] dark:bg-[#2196F3]/20 px-2 py-0.5 text-xs font-bold text-[#0D47A1] dark:text-[#90CAF9]">
                      RPE {act.perceivedEffort}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
