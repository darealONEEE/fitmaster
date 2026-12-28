import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Disc,
  Eye,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { ExerciseOverloadSuggestion } from '../../lib/smartCoach';
import {
  convertWeightText,
  getStoredWeightUnit,
  kgToUnit,
  setStoredWeightUnit,
  unitToKg,
  WeightUnit,
} from '../../lib/weightUnit';
import { Exercise, WorkoutDay, WorkoutPlan } from '../../types';
import PlateWarmupModal from '../tools/PlateWarmupModal';
import ExerciseExecutionViewer from '../exercises/ExerciseExecutionViewer';

interface Props {
  plan: WorkoutPlan;
  day: WorkoutDay;
  suggestions: Record<string, ExerciseOverloadSuggestion>;
  onClose: () => void;
  onCompleted: (summaryMsg: string) => void;
}

interface LiveSet {
  weightText: string;
  repsText: string;
  done: boolean;
}

interface LiveExerciseState {
  exerciseId: string;
  exerciseName: string;
  exercise: Exercise;
  targetReps: string;
  restSeconds: number;
  equipment: string[];
  sets: LiveSet[];
}

function playBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      ctx.close().catch(() => {});
    };
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // ignore audio restrictions
  }
}

function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function sanitizeDecimalInput(raw: string): string {
  // Allow empty string so the user can completely clear "0" and type a fresh number
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    return `${parts[0]}.${parts.slice(1).join('')}`;
  }
  return cleaned;
}

function sanitizeIntegerInput(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

export default function LiveWorkoutModal({ plan, day, suggestions, onClose, onCompleted }: Props) {
  const [unit, setUnit] = useState<WeightUnit>(() => getStoredWeightUnit());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restRemaining, setRestRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(90);
  const [restPaused, setRestPaused] = useState(false);
  const [restLabel, setRestLabel] = useState('');

  const [rpeText, setRpeText] = useState('8');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showValidation, setShowValidation] = useState(false);
  const [plateCalcTarget, setPlateCalcTarget] = useState<{ name: string; weight: number } | null>(null);
  const [openVisualIdx, setOpenVisualIdx] = useState<number | null>(null);

  const [items, setItems] = useState<LiveExerciseState[]>(() => {
    const initialUnit = getStoredWeightUnit();
    return day.exercises.map((item) => {
      const sug = suggestions[item.exercise.name];
      const isPureBodyweight =
        item.exercise.equipment.includes('bodyweight') && item.exercise.equipment.length === 1;
      const defaultWeightKg = isPureBodyweight
        ? 0
        : sug?.suggestedWeightKg ?? sug?.lastWeightKg ?? 20;
      const defaultReps =
        sug?.action === 'ADD_REP' && sug.lastAvgReps
          ? sug.lastAvgReps + 1
          : parseInt(item.reps, 10) || 10;

      return {
        exerciseId: item.exerciseId,
        exerciseName: item.exercise.name,
        exercise: item.exercise,
        targetReps: item.reps,
        restSeconds: item.restSeconds,
        equipment: item.exercise.equipment,
        sets: Array.from({ length: item.sets }, () => ({
          weightText: String(kgToUnit(defaultWeightKg, initialUnit)),
          repsText: String(defaultReps),
          done: false,
        })),
      };
    });
  });

  const beepedRef = useRef(false);

  // Session elapsed timer
  useEffect(() => {
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Rest countdown timer
  const restActive = restRemaining > 0;
  useEffect(() => {
    if (!restActive || restPaused) return;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          if (!beepedRef.current) {
            beepedRef.current = true;
            playBeep();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restActive, restPaused]);

  const handleUnitSwitch = (nextUnit: WeightUnit) => {
    if (nextUnit === unit) return;
    setItems((prev) =>
      prev.map((ex) => ({
        ...ex,
        sets: ex.sets.map((st) => ({
          ...st,
          weightText: convertWeightText(st.weightText, unit, nextUnit),
        })),
      }))
    );
    setUnit(nextUnit);
    setStoredWeightUnit(nextUnit);
  };

  const startRest = (seconds: number, label: string) => {
    beepedRef.current = false;
    setRestTotal(seconds);
    setRestRemaining(seconds);
    setRestPaused(false);
    setRestLabel(label);
  };

  const isWeightInvalid = (val: string) => {
    const t = val.trim();
    if (t === '') return true;
    const n = Number(t);
    return !Number.isFinite(n) || n < 0;
  };

  const isRepsInvalid = (val: string) => {
    const t = val.trim();
    if (t === '') return true;
    const n = Number(t);
    return !Number.isFinite(n) || n < 1;
  };

  const toggleSetDone = (exIdx: number, setIdx: number) => {
    const targetEx = items[exIdx];
    const targetSet = targetEx?.sets[setIdx];
    const willComplete = Boolean(targetSet && !targetSet.done);

    if (willComplete && targetSet) {
      if (isWeightInvalid(targetSet.weightText) || isRepsInvalid(targetSet.repsText)) {
        setShowValidation(true);
        setErrorMsg('Please enter both Weight and Reps (fields cannot be blank) before logging a set.');
        return;
      }
      setErrorMsg(null);
    }

    setItems((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((st, j) => (j === setIdx ? { ...st, done: !st.done } : st)),
        };
      })
    );

    if (willComplete && targetEx) {
      startRest(targetEx.restSeconds, `${targetEx.exerciseName} — Set ${setIdx + 1}`);
    }
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: 'weightText' | 'repsText',
    rawValue: string
  ) => {
    const nextVal =
      field === 'weightText' ? sanitizeDecimalInput(rawValue) : sanitizeIntegerInput(rawValue);
    setErrorMsg(null);
    setItems((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((st, j) => (j === setIdx ? { ...st, [field]: nextVal } : st)),
        };
      })
    );
  };

  const addSet = (exIdx: number) => {
    setItems((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1] ?? {
          weightText: String(kgToUnit(20, unit)),
          repsText: '10',
          done: false,
        };
        return {
          ...ex,
          sets: [...ex.sets, { weightText: last.weightText, repsText: last.repsText, done: false }],
        };
      })
    );
  };

  const totalSets = items.reduce((sum, ex) => sum + ex.sets.length, 0);
  const completedSets = items.reduce((sum, ex) => sum + ex.sets.filter((s) => s.done).length, 0);
  const totalVolumeDisplay = Math.round(
    items.reduce(
      (sum, ex) =>
        sum +
        ex.sets
          .filter((s) => s.done)
          .reduce((es, s) => es + (Number(s.weightText) || 0) * (Number(s.repsText) || 0), 0),
      0
    )
  );

  const handleFinish = async () => {
    setErrorMsg(null);

    // Validate that no exercise set to be logged has a blank weight or blank/zero reps
    let hasBlank = false;
    for (const ex of items) {
      const doneSets = ex.sets.filter((s) => s.done);
      const source = doneSets.length > 0 ? doneSets : ex.sets;
      for (const s of source) {
        if (isWeightInvalid(s.weightText) || isRepsInvalid(s.repsText)) {
          hasBlank = true;
          break;
        }
      }
      if (hasBlank) break;
    }

    if (hasBlank) {
      setShowValidation(true);
      setErrorMsg('Weight and reps cannot be blank (and reps must be at least 1). Fill in all highlighted fields to finish.');
      return;
    }

    setSaving(true);
    try {
      const loggedExercises = items
        .map((ex) => {
          const doneSets = ex.sets.filter((s) => s.done);
          const source = doneSets.length > 0 ? doneSets : ex.sets;
          return {
            exerciseId: ex.exerciseId,
            exerciseName: ex.exerciseName,
            setsCompleted: source.length,
            repsPerSet: source.map((s) => Math.max(1, Math.min(200, Math.round(Number(s.repsText))))),
            weightsKg: source.map((s) => unitToKg(Math.max(0, Number(s.weightText)), unit)),
          };
        })
        .filter((e) => e.setsCompleted > 0);

      const loggedVolumeDisplay = Math.round(
        loggedExercises.reduce(
          (sum, ex) =>
            sum +
            ex.weightsKg.reduce(
              (es, wKg, i) => es + kgToUnit(wKg, unit) * (ex.repsPerSet[i] ?? 0),
              0
            ),
          0
        )
      );
      const loggedSetCount = loggedExercises.reduce((sum, ex) => sum + ex.setsCompleted, 0);
      const durationMin = Math.max(
        1,
        Math.min(300, elapsedSec >= 60 ? Math.round(elapsedSec / 60) : Math.max(1, day.estimatedMinutes || 30))
      );
      const safeRpe = Math.max(1, Math.min(10, Math.round(Number(rpeText) || 8)));

      const res = await apiRequest<{ newRecords: { exerciseName: string; value: number }[] }>(
        '/progress/workouts',
        {
          method: 'POST',
          body: JSON.stringify({
            planId: plan.id,
            workoutDayId: day.id,
            workoutTitle: day.title,
            durationMin,
            perceivedEffort: safeRpe,
            notes: notes.trim() || null,
            exercises: loggedExercises,
          }),
        }
      );

      const prText =
        res.newRecords?.length > 0
          ? ` New PR(s): ${res.newRecords
              .map((p) => `${p.exerciseName} ${kgToUnit(p.value, unit)} ${unit}`)
              .join(', ')}.`
          : '';

      onCompleted(
        `Saved ${day.title} (${loggedSetCount} sets · ${loggedVolumeDisplay.toLocaleString()} ${unit} volume).${prText}`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not save workout right now. Please check your connection and try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const restPct = restTotal > 0 ? Math.round((restRemaining / restTotal) * 100) : 0;

  return createPortal(
    <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[60] m-0 flex flex-col bg-[#F4F9FE] dark:bg-[#071426]">
      {/* Sticky Top Session Header */}
      <header className="border-b border-[#AAC4F5] bg-white px-4 py-3 dark:border-[#0D47A1]/60 dark:bg-[#0B1B36] sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-[#0D47A1] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white dark:bg-[#2196F3]">
                Live Session
              </span>
              <span className="font-mono text-xs font-semibold text-[#2196F3] dark:text-[#90CAF9] tabular-nums">
                <Clock className="mr-1 inline h-3.5 w-3.5" />
                {formatTime(elapsedSec)}
              </span>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                · {completedSets}/{totalSets} sets · {totalVolumeDisplay.toLocaleString()} {unit}
              </span>
            </div>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
              Day {day.dayNumber}: {day.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Weight Unit Toggle (kg / lb) */}
            <div className="inline-flex rounded-lg border border-[#AAC4F5] bg-[#E3F2FD]/70 p-0.5 dark:border-[#0D47A1] dark:bg-[#071426]">
              <button
                type="button"
                onClick={() => handleUnitSwitch('kg')}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold transition-colors ${
                  unit === 'kg'
                    ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                    : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                }`}
              >
                kg
              </button>
              <button
                type="button"
                onClick={() => handleUnitSwitch('lb')}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold transition-colors ${
                  unit === 'lb'
                    ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                    : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                }`}
              >
                lb
              </button>
            </div>

            <button type="button" onClick={onClose} className="btn-secondary text-xs">
              <X className="h-4 w-4" /> Exit
            </button>
            <button type="button" onClick={handleFinish} disabled={saving} className="btn-primary text-xs">
              <CheckCircle2 className="h-4 w-4" />
              {saving ? 'Saving...' : 'Finish Workout'}
            </button>
          </div>
        </div>
      </header>

      {/* Inline Error Banner */}
      {errorMsg && (
        <div className="border-b border-[#0D47A1] bg-[#E3F2FD] px-4 py-2.5 text-xs font-semibold text-[#0D47A1] dark:bg-[#0D47A1]/50 dark:text-[#E3F2FD]">
          <div className="mx-auto flex max-w-4xl items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#0D47A1] dark:text-[#90CAF9]" />
            <span>{errorMsg}</span>
          </div>
        </div>
      )}

      {/* Scrollable Exercise Cards */}
      <div className="flex-1 overflow-y-auto px-4 py-6 pb-36 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-5">
          {items.map((ex, exIdx) => {
            const sug = suggestions[ex.exerciseName];
            const firstWeightKg = unitToKg(Number(ex.sets[0]?.weightText) || 60, unit);
            return (
              <div key={ex.exerciseId + exIdx} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#2196F3]">
                        {String(exIdx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                        {ex.exerciseName}
                      </h3>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-[#AAC4F5]">
                      Target: {ex.sets.length} × {ex.targetReps} · Rest {ex.restSeconds}s
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setOpenVisualIdx((curr) => (curr === exIdx ? null : exIdx))}
                      className={`btn-secondary py-1.5 text-xs ${
                        openVisualIdx === exIdx ? 'border-[#2196F3] bg-[#E3F2FD]' : ''
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5 text-[#2196F3]" />
                      {openVisualIdx === exIdx ? 'Hide Form' : 'Form Visual'}
                    </button>
                    {ex.equipment.includes('barbell') && (
                      <button
                        type="button"
                        onClick={() =>
                          setPlateCalcTarget({
                            name: ex.exerciseName,
                            weight: Math.max(20, firstWeightKg),
                          })
                        }
                        className="btn-secondary py-1.5 text-xs"
                      >
                        <Disc className="h-3.5 w-3.5 text-[#2196F3]" /> Plates &amp; Warm-Up
                      </button>
                    )}
                  </div>
                </div>

                {/* Collapsible Offline Form Execution Visual inside Live Mode */}
                {openVisualIdx === exIdx && (
                  <div className="mt-3 space-y-2">
                    <ExerciseExecutionViewer exercise={ex.exercise} compact />
                    {ex.exercise.cues.length > 0 && (
                      <p className="rounded-lg bg-[#E3F2FD]/65 px-3 py-2 text-xs text-[#0D47A1] dark:bg-[#0D47A1]/25 dark:text-[#E3F2FD]">
                        <strong>Key Cue:</strong> {ex.exercise.cues.join(' · ')}
                      </p>
                    )}
                  </div>
                )}

                {/* Last-Time & Smart Overload Hint */}
                {sug && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#AAC4F5]/70 bg-[#E3F2FD]/60 px-3.5 py-2 text-xs dark:border-[#0D47A1] dark:bg-[#0D47A1]/25">
                    <div className="flex items-center gap-2 text-[#0D47A1] dark:text-[#E3F2FD]">
                      <TrendingUp className="h-3.5 w-3.5 shrink-0 text-[#2196F3]" />
                      <span>{sug.rationale}</span>
                    </div>
                    <span className="rounded bg-[#0D47A1] px-2 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-[#2196F3]">
                      {sug.badge}
                    </span>
                  </div>
                )}

                {/* Interactive Set Table */}
                <div className="mt-4 space-y-2">
                  <div className="grid grid-cols-12 px-2 font-mono text-[10px] font-semibold uppercase text-slate-500">
                    <span className="col-span-2">Set</span>
                    <span className="col-span-4">Weight ({unit})</span>
                    <span className="col-span-3">Reps</span>
                    <span className="col-span-3 text-right">Complete</span>
                  </div>

                  {ex.sets.map((st, setIdx) => {
                    const badWeight = showValidation && isWeightInvalid(st.weightText);
                    const badReps = showValidation && isRepsInvalid(st.repsText);
                    return (
                      <div
                        key={setIdx}
                        className={`grid grid-cols-12 items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                          st.done
                            ? 'border-[#2196F3] bg-[#E3F2FD]/70 dark:bg-[#0D47A1]/35'
                            : 'border-[#AAC4F5]/55 bg-white dark:border-[#0D47A1]/45 dark:bg-[#071426]/60'
                        }`}
                      >
                        <span className="col-span-2 font-mono text-xs font-bold text-[#0D47A1] dark:text-[#90CAF9]">
                          #{setIdx + 1}
                        </span>
                        <div className="col-span-4">
                          <input
                            type="text"
                            inputMode="decimal"
                            required
                            value={st.weightText}
                            placeholder="0"
                            onChange={(e) =>
                              updateSetField(exIdx, setIdx, 'weightText', e.target.value)
                            }
                            className={`input-field px-2 py-1.5 text-center font-mono text-xs font-semibold ${
                              badWeight ? 'border-2 border-[#0D47A1] bg-[#E3F2FD]' : ''
                            }`}
                          />
                        </div>
                        <div className="col-span-3">
                          <input
                            type="text"
                            inputMode="numeric"
                            required
                            value={st.repsText}
                            placeholder="10"
                            onChange={(e) =>
                              updateSetField(exIdx, setIdx, 'repsText', e.target.value)
                            }
                            className={`input-field px-2 py-1.5 text-center font-mono text-xs font-semibold ${
                              badReps ? 'border-2 border-[#0D47A1] bg-[#E3F2FD]' : ''
                            }`}
                          />
                        </div>
                        <div className="col-span-3 flex justify-end">
                          <button
                            type="button"
                            onClick={() => toggleSetDone(exIdx, setIdx)}
                            className={`inline-flex h-8 w-full max-w-[92px] items-center justify-center gap-1 rounded-lg text-xs font-bold transition-colors ${
                              st.done
                                ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                                : 'border border-[#AAC4F5] bg-white text-[#0D47A1] hover:bg-[#E3F2FD] dark:border-[#0D47A1] dark:bg-[#0B1B36] dark:text-[#E3F2FD]'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" /> {st.done ? 'Done' : 'Log'}
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => addSet(exIdx)}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#2196F3] hover:text-[#0D47A1] dark:text-[#90CAF9]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Extra Set
                  </button>
                </div>
              </div>
            );
          })}

          {/* Session RPE & Notes */}
          <div className="card p-5">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#2196F3]" />
              <h3 className="font-display text-base font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                Wrap-Up &amp; Effort Rating
              </h3>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label-text">Session Effort (RPE 1–10)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={rpeText}
                  onChange={(e) => setRpeText(sanitizeIntegerInput(e.target.value))}
                  placeholder="8"
                  className="input-field font-mono font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Session Notes (Optional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="How did bar speed, joints, and energy feel?"
                  className="input-field"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Auto Rest Countdown Bar */}
      {restRemaining > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-[65] border-t-2 border-[#2196F3] bg-[#0D47A1] px-4 py-3.5 text-white shadow-2xl">
          <div className="mx-auto max-w-4xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#90CAF9]">
                  Rest Timer · {restLabel}
                </p>
                <p className="font-mono text-2xl font-bold tabular-nums">{formatTime(restRemaining)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setRestRemaining((s) => Math.max(5, s - 15))}
                  className="rounded-lg border border-[#90CAF9]/40 px-2.5 py-1.5 font-mono text-xs font-semibold hover:bg-[#2196F3]/30"
                >
                  -15s
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRestRemaining((s) => s + 15);
                    setRestTotal((t) => Math.max(t, restRemaining + 15));
                  }}
                  className="rounded-lg border border-[#90CAF9]/40 px-2.5 py-1.5 font-mono text-xs font-semibold hover:bg-[#2196F3]/30"
                >
                  +15s
                </button>
                <button
                  type="button"
                  onClick={() => setRestPaused((p) => !p)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2196F3] px-3 py-1.5 text-xs font-semibold hover:bg-[#90CAF9] hover:text-[#071E47]"
                >
                  {restPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  {restPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={() => startRest(restTotal, restLabel)}
                  title="Restart timer"
                  className="rounded-lg border border-[#90CAF9]/40 p-1.5 hover:bg-[#2196F3]/30"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setRestRemaining(0)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#0D47A1] hover:bg-[#E3F2FD]"
                >
                  <SkipForward className="h-3.5 w-3.5" /> Skip
                </button>
              </div>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-[#90CAF9] transition-all duration-1000"
                style={{ width: `${restPct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Embedded Plate & Warm-Up Calculator */}
      {plateCalcTarget && (
        <PlateWarmupModal
          exerciseName={plateCalcTarget.name}
          initialWeightKg={plateCalcTarget.weight}
          onClose={() => setPlateCalcTarget(null)}
        />
      )}
    </div>,
    document.body
  );
}
