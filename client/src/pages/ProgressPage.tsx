import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Dumbbell,
  Plus,
  Ruler,
  Scale,
  Trash2,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import { apiRequest } from '../lib/api';
import { SmartInsightsPayload } from '../lib/smartCoach';
import MuscleHeatmapCard from '../components/analytics/MuscleHeatmapCard';

interface ProgressSummary {
  overview: {
    currentWeightKg: number | null;
    startingWeightKg: number | null;
    targetWeightKg: number | null;
    weightDeltaKg: number;
    waistDeltaCm: number | null;
    totalWorkouts: number;
    workoutsLast30Days: number;
    totalVolumeLast30Days: number;
    personalRecordsCount: number;
    progressInsight: string;
  };
  weightLogs: { id: string; weightKg: number; bodyFatPercent?: number | null; loggedAt: string; notes?: string | null }[];
  measurementLogs: {
    id: string;
    chestCm?: number | null;
    waistCm?: number | null;
    hipsCm?: number | null;
    armsCm?: number | null;
    thighsCm?: number | null;
    loggedAt: string;
    notes?: string | null;
  }[];
  workoutLogs: {
    id: string;
    workoutTitle: string;
    completedAt: string;
    durationMin: number;
    perceivedEffort?: number | null;
    notes?: string | null;
    exerciseLogs: {
      id: string;
      exerciseName: string;
      setsCompleted: number;
      topWeightKg: number;
      totalVolumeKg: number;
      estimated1RmKg: number;
    }[];
  }[];
  personalRecords: {
    id: string;
    exerciseName: string;
    value: number;
    unit: string;
    achievedAt: string;
    notes?: string | null;
  }[];
  strengthProgression: Record<
    string,
    { date: string; topWeightKg: number; estimated1RmKg: number; totalVolumeKg: number }[]
  >;
  progressPhotos: {
    id: string;
    imageUrl: string;
    caption?: string | null;
    weightKg?: number | null;
    takenAt: string;
  }[];
}

export default function ProgressPage() {
  const { theme } = useTheme();
  const [data, setData] = useState<ProgressSummary | null>(null);
  const [insights, setInsights] = useState<SmartInsightsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedExercise, setSelectedExercise] = useState<string>('');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Quick weight form
  const [weightKg, setWeightKg] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [weightNotes, setWeightNotes] = useState('');
  const [savingWeight, setSavingWeight] = useState(false);

  // Measurements form
  const [chestCm, setChestCm] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [hipsCm, setHipsCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [thighsCm, setThighsCm] = useState('');
  const [savingMeas, setSavingMeas] = useState(false);

  // Photo upload form
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const loadProgress = async () => {
    try {
      const [res, smartRes] = await Promise.all([
        apiRequest<ProgressSummary>('/progress/summary'),
        apiRequest<{ insights: SmartInsightsPayload }>('/workouts/smart-insights'),
      ]);
      setData(res);
      setInsights(smartRes.insights);
      const liftNames = Object.keys(res.strengthProgression);
      if (liftNames.length > 0 && !selectedExercise) {
        setSelectedExercise(liftNames[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProgress();
  }, []);

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weightKg) return;
    const parsedWeight = Number(weightKg);
    const parsedBf = bodyFat ? Number(bodyFat) : null;
    const trimmedNotes = weightNotes.trim() || null;
    const prevData = data;

    setSavingWeight(true);
    setWeightKg('');
    setBodyFat('');
    setWeightNotes('');

    // Optimistic UI: plot the new weigh-in immediately and reconcile with server
    if (data) {
      const optimisticEntry = {
        id: `optimistic-${Date.now()}`,
        weightKg: parsedWeight,
        bodyFatPercent: parsedBf,
        loggedAt: new Date().toISOString(),
        notes: trimmedNotes,
      };
      const startWeight = data.overview.startingWeightKg ?? parsedWeight;
      setData({
        ...data,
        overview: {
          ...data.overview,
          currentWeightKg: parsedWeight,
          weightDeltaKg: Math.round((parsedWeight - startWeight) * 10) / 10,
        },
        weightLogs: [...data.weightLogs, optimisticEntry],
      });
    }

    try {
      await apiRequest('/progress/weight', {
        method: 'POST',
        body: JSON.stringify({
          weightKg: parsedWeight,
          bodyFatPercent: parsedBf,
          notes: trimmedNotes,
        }),
      });
      await loadProgress();
    } catch {
      setData(prevData);
      setWeightKg(String(parsedWeight));
      if (parsedBf !== null) setBodyFat(String(parsedBf));
      if (trimmedNotes) setWeightNotes(trimmedNotes);
    } finally {
      setSavingWeight(false);
    }
  };

  const handleLogMeasurements = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMeas(true);
    try {
      await apiRequest('/progress/measurements', {
        method: 'POST',
        body: JSON.stringify({
          chestCm: chestCm ? Number(chestCm) : null,
          waistCm: waistCm ? Number(waistCm) : null,
          hipsCm: hipsCm ? Number(hipsCm) : null,
          armsCm: armsCm ? Number(armsCm) : null,
          thighsCm: thighsCm ? Number(thighsCm) : null,
        }),
      });
      setChestCm('');
      setWaistCm('');
      setHipsCm('');
      setArmsCm('');
      setThighsCm('');
      await loadProgress();
    } finally {
      setSavingMeas(false);
    }
  };

  const handleUploadPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoFile) return;
    setUploadingPhoto(true);
    setPhotoError(null);
    try {
      const fd = new FormData();
      fd.append('photo', photoFile);
      if (photoCaption.trim()) fd.append('caption', photoCaption.trim());
      if (data?.overview.currentWeightKg) fd.append('weightKg', String(data.overview.currentWeightKg));

      await apiRequest('/progress/photos', { method: 'POST', body: fd });
      setPhotoFile(null);
      setPhotoCaption('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadProgress();
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not save progress photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const deletePhoto = async (id: string) => {
    const prevData = data;
    setPhotoError(null);
    // Optimistic UI removal with automatic rollback if server fails
    if (data) {
      setData({
        ...data,
        progressPhotos: data.progressPhotos.filter((p) => p.id !== id),
      });
    }
    try {
      await apiRequest(`/progress/photos/${id}`, { method: 'DELETE' });
    } catch (err) {
      setData(prevData);
      setPhotoError(err instanceof Error ? err.message : 'Could not delete photo — restored.');
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800/60" />;
  }

  if (!data) return null;

  const { overview, weightLogs, measurementLogs, workoutLogs, personalRecords, strengthProgression, progressPhotos } = data;
  const weightChartData = weightLogs.map((w) => ({
    date: new Date(w.loggedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    weightKg: w.weightKg,
  }));

  const liftNames = Object.keys(strengthProgression);
  const activeLiftSeries = selectedExercise ? strengthProgression[selectedExercise] ?? [] : [];
  const axisTickColor = theme === 'dark' ? '#90CAF9' : '#0D47A1';
  const secondaryLineColor = theme === 'dark' ? '#AAC4F5' : '#0D47A1';

  return (
    <div className="space-y-6">
      {/* Insight Banner */}
      <div className="card border-l-4 border-l-[#2196F3] p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E3F2FD] text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#90CAF9]">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
              Historical Trend Analysis
            </span>
            <h1 className="font-display text-2xl font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
              Progress Tracking &amp; Analytics
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-[#AAC4F5]">{overview.progressInsight}</p>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Current Weight</p>
          <p className="mt-1 font-display text-2xl font-bold">
            {overview.currentWeightKg ? `${overview.currentWeightKg} kg` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Total change: <strong className="text-[#2196F3] dark:text-[#90CAF9]">{overview.weightDeltaKg > 0 ? `+${overview.weightDeltaKg}` : overview.weightDeltaKg} kg</strong>
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Workouts (30 Days)</p>
          <p className="mt-1 font-display text-2xl font-bold">{overview.workoutsLast30Days}</p>
          <p className="mt-1 text-xs text-slate-500">{overview.totalWorkouts} all-time logged</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">30-Day Volume</p>
          <p className="mt-1 font-display text-2xl font-bold">
            {overview.totalVolumeLast30Days.toLocaleString()} kg
          </p>
          <p className="mt-1 text-xs text-slate-500">Total weight × reps lifted</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Personal Records</p>
          <p className="mt-1 font-display text-2xl font-bold">{overview.personalRecordsCount}</p>
          <p className="mt-1 text-xs text-slate-500">
            {overview.waistDeltaCm !== null ? `Waist Δ: ${overview.waistDeltaCm > 0 ? `+${overview.waistDeltaCm}` : overview.waistDeltaCm} cm` : 'Auto-tracked from logs'}
          </p>
        </div>
      </div>

      {/* Interactive Muscle Recovery & Weekly Volume Heatmap */}
      {insights && insights.muscleStatuses.length > 0 && (
        <MuscleHeatmapCard muscles={insights.muscleStatuses} />
      )}

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weight History Chart */}
        <div className="card min-w-0 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-[#2196F3] dark:text-[#90CAF9]" />
              <h2 className="font-display text-lg font-bold">Body Weight History (kg)</h2>
            </div>
            {overview.targetWeightKg && (
              <span className="text-xs text-slate-500">Target: {overview.targetWeightKg} kg</span>
            )}
          </div>
          {weightChartData.length < 2 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Log at least 2 weigh-ins to view your body-weight trend line.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#AAC4F5" opacity={0.45} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: axisTickColor }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: axisTickColor }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#071E47',
                      borderColor: '#0D47A1',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#E3F2FD',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weightKg"
                    name="Weight (kg)"
                    stroke="#2196F3"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#90CAF9', stroke: '#2196F3', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Strength Progression Chart */}
        <div className="card min-w-0 p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#2196F3]" />
              <h2 className="font-display text-lg font-bold">Strength Progression</h2>
            </div>
            {liftNames.length > 0 && (
              <select
                value={selectedExercise}
                onChange={(e) => setSelectedExercise(e.target.value)}
                className="input-field w-auto py-1.5 text-xs"
              >
                {liftNames.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            )}
          </div>

          {activeLiftSeries.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Log completed workouts from your Workout Plan to chart estimated 1RM and top weight over time.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activeLiftSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#AAC4F5" opacity={0.45} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: axisTickColor }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: axisTickColor }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#071E47',
                      borderColor: '#0D47A1',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#E3F2FD',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="topWeightKg"
                    name="Top Weight (kg)"
                    stroke="#2196F3"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#90CAF9', stroke: '#2196F3', strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="estimated1RmKg"
                    name="Est. 1RM (kg)"
                    stroke={secondaryLineColor}
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3, fill: '#90CAF9' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Quick Loggers: Weight + Body Measurements */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleLogWeight} className="card min-w-0 space-y-4 p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold">Log New Weigh-In</h3>
          <div className="grid grid-cols-2 items-end gap-3">
            <div className="min-w-0">
              <label className="label-text whitespace-nowrap">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                required
                min={30}
                max={300}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="e.g. 76.2"
                className="input-field"
              />
            </div>
            <div className="min-w-0">
              <label className="label-text whitespace-nowrap">Body Fat %</label>
              <input
                type="number"
                step="0.1"
                min={3}
                max={65}
                value={bodyFat}
                onChange={(e) => setBodyFat(e.target.value)}
                placeholder="e.g. 15.2"
                className="input-field"
              />
            </div>
          </div>
          <input
            type="text"
            value={weightNotes}
            onChange={(e) => setWeightNotes(e.target.value)}
            placeholder="Optional note (e.g. Morning fasted weigh-in)"
            className="input-field"
          />
          <button type="submit" disabled={savingWeight} className="btn-primary w-full">
            <Plus className="h-4 w-4" /> {savingWeight ? 'Saving...' : 'Save Weight Entry'}
          </button>
        </form>

        <form onSubmit={handleLogMeasurements} className="card min-w-0 space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Ruler className="h-5 w-5 text-[#2196F3] dark:text-[#90CAF9]" />
            <h3 className="font-display text-lg font-bold">Log Body Measurements (cm)</h3>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <input type="number" step="0.5" value={chestCm} onChange={(e) => setChestCm(e.target.value)} placeholder="Chest" className="input-field" />
            <input type="number" step="0.5" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} placeholder="Waist" className="input-field" />
            <input type="number" step="0.5" value={hipsCm} onChange={(e) => setHipsCm(e.target.value)} placeholder="Hips" className="input-field" />
            <input type="number" step="0.5" value={armsCm} onChange={(e) => setArmsCm(e.target.value)} placeholder="Arms" className="input-field" />
            <input type="number" step="0.5" value={thighsCm} onChange={(e) => setThighsCm(e.target.value)} placeholder="Thighs" className="input-field" />
          </div>
          <button type="submit" disabled={savingMeas} className="btn-secondary w-full">
            <Plus className="h-4 w-4" /> {savingMeas ? 'Saving...' : 'Save Measurements'}
          </button>
          {measurementLogs.length > 0 && (
            <div className="overflow-x-auto pt-2 text-xs">
              <table className="w-full text-left">
                <thead className="text-slate-500">
                  <tr>
                    <th className="px-2 py-1">Date</th>
                    <th className="px-2 py-1">Chest</th>
                    <th className="px-2 py-1">Waist</th>
                    <th className="px-2 py-1">Hips</th>
                    <th className="px-2 py-1">Arms</th>
                    <th className="px-2 py-1">Thighs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3F2FD] dark:divide-[#0D47A1]/45">
                  {measurementLogs.slice(-3).reverse().map((m) => (
                    <tr key={m.id}>
                      <td className="whitespace-nowrap px-2 py-1.5 text-slate-500">{new Date(m.loggedAt).toLocaleDateString()}</td>
                      <td className="px-2">{m.chestCm ?? '—'}</td>
                      <td className="px-2">{m.waistCm ?? '—'}</td>
                      <td className="px-2">{m.hipsCm ?? '—'}</td>
                      <td className="px-2">{m.armsCm ?? '—'}</td>
                      <td className="px-2">{m.thighsCm ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </form>
      </div>

      {/* Personal Records & Workout History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card min-w-0 p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#2196F3]" />
            <h2 className="font-display text-lg font-bold">Personal Records</h2>
          </div>
          {personalRecords.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Complete weighted exercises to unlock automatic PR badges.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {personalRecords.slice(0, 8).map((pr) => (
                <div key={pr.id} className="flex items-center justify-between rounded-xl border border-[#AAC4F5]/80 bg-[#E3F2FD]/55 px-4 py-3 dark:border-[#0D47A1]/60 dark:bg-[#0D47A1]/25">
                  <div>
                    <p className="text-sm font-bold">{pr.exerciseName}</p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(pr.achievedAt).toLocaleDateString()} {pr.notes ? `• ${pr.notes}` : ''}
                    </p>
                  </div>
                  <span className="font-display text-lg font-bold text-[#2196F3]">
                    {pr.value} {pr.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card min-w-0 p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-5 w-5 text-[#2196F3] dark:text-[#90CAF9]" />
            <h2 className="font-display text-lg font-bold">Workout Completion History</h2>
          </div>
          {workoutLogs.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No completed sessions logged yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {workoutLogs.slice(0, 6).map((w) => (
                <div key={w.id} className="rounded-xl border border-slate-200/80 p-4 dark:border-[#0D47A1]/50">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-sm font-bold">{w.workoutTitle}</p>
                    <span className="text-xs text-slate-500">
                      {new Date(w.completedAt).toLocaleDateString()} • {w.durationMin} min
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {w.exerciseLogs.map((ex) => (
                      <span key={ex.id} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium dark:bg-slate-800">
                        {ex.exerciseName}: {ex.setsCompleted} sets{ex.topWeightKg > 0 ? ` @ ${ex.topWeightKg}kg` : ''}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Optional Progress Photos */}
      <div className="card p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-[#2196F3] dark:text-[#90CAF9]" />
            <div>
              <h2 className="font-display text-lg font-bold">Progress Photos (Optional &amp; Private)</h2>
              <p className="text-xs text-slate-500">Upload optional visual check-ins (compressed and stored privately in your browser).</p>
            </div>
          </div>
        </div>

        {photoError && (
          <div className="mt-3 rounded-lg border border-[#0D47A1] bg-[#E3F2FD] px-3.5 py-2 text-xs font-medium text-[#0D47A1] dark:border-[#90CAF9]/60 dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]">
            {photoError}
          </div>
        )}

        <form onSubmit={handleUploadPhoto} className="mt-4 flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
            className="w-full max-w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-[#E3F2FD] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#0D47A1] dark:file:bg-[#0D47A1]/40 dark:file:text-[#90CAF9] sm:w-auto"
          />
          <input
            type="text"
            value={photoCaption}
            onChange={(e) => setPhotoCaption(e.target.value)}
            placeholder="Caption (e.g., Week 4 check-in)"
            className="input-field max-w-xs"
          />
          <button type="submit" disabled={!photoFile || uploadingPhoto} className="btn-primary text-xs">
            {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
          </button>
        </form>

        {progressPhotos.length > 0 && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {progressPhotos.map((photo) => (
              <div key={photo.id} className="group relative overflow-hidden rounded-xl border border-slate-200 dark:border-[#0D47A1]/50">
                <img src={photo.imageUrl} alt={photo.caption || 'Progress photo'} className="h-52 w-full object-cover" />
                <div className="flex items-center justify-between p-3 text-xs">
                  <div>
                    <p className="font-semibold">{photo.caption || 'Progress Check-in'}</p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(photo.takenAt).toLocaleDateString()}
                      {photo.weightKg ? ` • ${photo.weightKg} kg` : ''}
                    </p>
                  </div>
                  <button onClick={() => deletePhoto(photo.id)} className="text-slate-400 hover:text-[#0D47A1] dark:hover:text-[#90CAF9]">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
