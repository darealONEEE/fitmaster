import React, { useState } from 'react';
import { Activity, Layers } from 'lucide-react';
import { MuscleStatus } from '../../lib/smartCoach';

interface Props {
  muscles: MuscleStatus[];
  compact?: boolean;
}

export default function MuscleHeatmapCard({ muscles, compact = false }: Props) {
  const [mode, setMode] = useState<'volume' | 'recovery'>('volume');
  const [selectedKey, setSelectedKey] = useState<string>(muscles[0]?.muscle ?? 'chest');

  const byKey = new Map(muscles.map((m) => [m.muscle, m]));
  const selected = byKey.get(selectedKey) ?? muscles[0];

  const getFill = (muscleKey: string) => {
    const m = byKey.get(muscleKey);
    if (!m) return '#E3F2FD';

    if (mode === 'volume') {
      if (m.plannedWeeklySets === 0) return '#E3F2FD';
      if (m.volumeStatus === 'UNDER') return '#AAC4F5';
      if (m.volumeStatus === 'OPTIMAL') return '#2196F3';
      return '#0D47A1';
    } else {
      // Recovery %
      if (m.recoveryPercent >= 90) return '#2196F3'; // Fresh & ready
      if (m.recoveryPercent >= 70) return '#90CAF9'; // Mostly recovered
      if (m.recoveryPercent >= 50) return '#AAC4F5'; // Recovering
      return '#0D47A1'; // Recently trained / deep recovery needed
    }
  };

  const muscleProps = (key: string) => {
    const fill = getFill(key);
    const selectedStroke = fill === '#0D47A1' ? '#90CAF9' : '#0D47A1';
    return {
      fill,
      stroke: selectedKey === key ? selectedStroke : '#E3F2FD',
      strokeWidth: selectedKey === key ? 2.4 : 1,
      className: 'cursor-pointer transition-opacity hover:opacity-85',
      onClick: () => setSelectedKey(key),
    };
  };

  if (!selected) return null;

  return (
    <div className="card p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#2196F3]" />
            <h2 className="font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
              Muscle Recovery &amp; Weekly Volume Map
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#AAC4F5]">
            Click any muscle group to inspect planned weekly sets and recovery readiness.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#AAC4F5] bg-[#E3F2FD]/60 p-0.5 dark:border-[#0D47A1] dark:bg-[#071426]">
          <button
            type="button"
            onClick={() => setMode('volume')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'volume'
                ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                : 'text-[#0D47A1]/75 dark:text-[#AAC4F5]'
            }`}
          >
            Weekly Sets
          </button>
          <button
            type="button"
            onClick={() => setMode('recovery')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'recovery'
                ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                : 'text-[#0D47A1]/75 dark:text-[#AAC4F5]'
            }`}
          >
            Recovery %
          </button>
        </div>
      </div>

      <div className={`mt-5 grid gap-6 ${compact ? 'lg:grid-cols-12' : 'lg:grid-cols-12'}`}>
        {/* Anatomical Front & Back SVG Map */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#AAC4F5]/60 bg-[#F4F9FE] p-4 dark:border-[#0D47A1]/50 dark:bg-[#071426]/60 lg:col-span-6">
          <div className="grid w-full max-w-sm grid-cols-2 gap-4">
            {/* FRONT VIEW */}
            <div className="flex flex-col items-center">
              <span className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0D47A1]/70 dark:text-[#90CAF9]">
                Front
              </span>
              <svg viewBox="0 0 120 230" className="h-56 w-auto">
                {/* Head & Neck */}
                <circle cx="60" cy="18" r="11" fill="#AAC4F5" opacity="0.45" />
                <rect x="55" y="28" width="10" height="8" rx="3" fill="#AAC4F5" opacity="0.45" />
                {/* Shoulders */}
                <ellipse cx="33" cy="46" rx="11" ry="10" {...muscleProps('shoulders')} />
                <ellipse cx="87" cy="46" rx="11" ry="10" {...muscleProps('shoulders')} />
                {/* Chest */}
                <rect x="42" y="38" width="17" height="22" rx="6" {...muscleProps('chest')} />
                <rect x="61" y="38" width="17" height="22" rx="6" {...muscleProps('chest')} />
                {/* Biceps */}
                <rect x="22" y="56" width="12" height="28" rx="6" {...muscleProps('biceps')} />
                <rect x="86" y="56" width="12" height="28" rx="6" {...muscleProps('biceps')} />
                {/* Forearms */}
                <rect x="20" y="86" width="10" height="28" rx="5" fill="#AAC4F5" opacity="0.4" />
                <rect x="90" y="86" width="10" height="28" rx="5" fill="#AAC4F5" opacity="0.4" />
                {/* Core */}
                <rect x="45" y="63" width="30" height="40" rx="7" {...muscleProps('core')} />
                {/* Quads */}
                <rect x="39" y="109" width="18" height="54" rx="8" {...muscleProps('quads')} />
                <rect x="63" y="109" width="18" height="54" rx="8" {...muscleProps('quads')} />
                {/* Lower legs */}
                <rect x="42" y="167" width="13" height="45" rx="6" {...muscleProps('calves')} />
                <rect x="65" y="167" width="13" height="45" rx="6" {...muscleProps('calves')} />
              </svg>
            </div>

            {/* BACK VIEW */}
            <div className="flex flex-col items-center">
              <span className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0D47A1]/70 dark:text-[#90CAF9]">
                Back
              </span>
              <svg viewBox="0 0 120 230" className="h-56 w-auto">
                {/* Head */}
                <circle cx="60" cy="18" r="11" fill="#AAC4F5" opacity="0.45" />
                <rect x="55" y="28" width="10" height="8" rx="3" fill="#AAC4F5" opacity="0.45" />
                {/* Rear Delts / Shoulders */}
                <ellipse cx="33" cy="46" rx="11" ry="10" {...muscleProps('shoulders')} />
                <ellipse cx="87" cy="46" rx="11" ry="10" {...muscleProps('shoulders')} />
                {/* Back & Lats */}
                <path d="M40 38 L80 38 L74 96 L46 96 Z" {...muscleProps('back')} />
                {/* Triceps */}
                <rect x="22" y="56" width="12" height="28" rx="6" {...muscleProps('triceps')} />
                <rect x="86" y="56" width="12" height="28" rx="6" {...muscleProps('triceps')} />
                {/* Forearms */}
                <rect x="20" y="86" width="10" height="28" rx="5" fill="#AAC4F5" opacity="0.4" />
                <rect x="90" y="86" width="10" height="28" rx="5" fill="#AAC4F5" opacity="0.4" />
                {/* Glutes */}
                <rect x="40" y="99" width="19" height="24" rx="9" {...muscleProps('glutes')} />
                <rect x="61" y="99" width="19" height="24" rx="9" {...muscleProps('glutes')} />
                {/* Hamstrings */}
                <rect x="40" y="126" width="17" height="39" rx="7" {...muscleProps('hamstrings')} />
                <rect x="63" y="126" width="17" height="39" rx="7" {...muscleProps('hamstrings')} />
                {/* Calves */}
                <rect x="42" y="168" width="13" height="44" rx="6" {...muscleProps('calves')} />
                <rect x="65" y="168" width="13" height="44" rx="6" {...muscleProps('calves')} />
              </svg>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[10px] font-medium text-slate-600 dark:text-[#AAC4F5]">
            {mode === 'volume' ? (
              <>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#AAC4F5]" /> Below Target</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#2196F3]" /> Optimal MEV–MAV</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#0D47A1]" /> High Volume</span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#2196F3]" /> 90–100% Fresh</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#90CAF9]" /> 70–89% Ready</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#AAC4F5]" /> 50–69% Mild</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#0D47A1]" /> Recovering</span>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Selected Muscle Inspector + Compact Table */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-6">
          <div className="rounded-xl border border-[#AAC4F5]/70 bg-[#E3F2FD]/45 p-4 dark:border-[#0D47A1]/60 dark:bg-[#0D47A1]/20">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                  Selected Region
                </p>
                <h3 className="font-display text-xl font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                  {selected.label}
                </h3>
              </div>
              <span
                className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-bold ${
                  selected.volumeStatus === 'OPTIMAL'
                    ? 'bg-[#2196F3] text-white'
                    : selected.volumeStatus === 'HIGH'
                    ? 'bg-[#0D47A1] text-white'
                    : 'bg-white text-[#0D47A1] border border-[#AAC4F5] dark:bg-[#0B1B36] dark:text-[#90CAF9]'
                }`}
              >
                {selected.volumeStatus === 'OPTIMAL'
                  ? 'Optimal Zone'
                  : selected.volumeStatus === 'HIGH'
                  ? 'High Volume'
                  : 'Low Volume'}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-white p-3 dark:bg-[#0B1B36]">
                <p className="font-mono text-[10px] uppercase text-slate-500 dark:text-[#AAC4F5]">Planned Weekly Sets</p>
                <p className="metric-num mt-0.5 text-xl font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                  {selected.plannedWeeklySets}
                  <span className="ml-1 text-xs font-normal text-slate-500">
                    / {selected.optimalMin}–{selected.optimalMax} target
                  </span>
                </p>
              </div>
              <div className="rounded-lg bg-white p-3 dark:bg-[#0B1B36]">
                <p className="font-mono text-[10px] uppercase text-slate-500 dark:text-[#AAC4F5]">Recovery Readiness</p>
                <p className="metric-num mt-0.5 text-xl font-bold text-[#2196F3] dark:text-[#90CAF9]">
                  {selected.recoveryPercent}%
                  <span className="ml-1 text-xs font-normal text-slate-500">
                    {selected.hoursSinceTrained ? `(${selected.hoursSinceTrained}h ago)` : '(Fresh)'}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-3">
              <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-[#0D47A1]/75 dark:text-[#90CAF9]">
                <Layers className="h-3 w-3" /> Plan Exercises Targeting {selected.label}
              </p>
              {selected.exercises.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500">No direct sets assigned in your current split.</p>
              ) : (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {selected.exercises.map((ex) => (
                    <span
                      key={ex}
                      className="rounded-md border border-[#AAC4F5]/70 bg-white px-2 py-0.5 text-[11px] font-medium text-[#0B1F3A] dark:border-[#0D47A1] dark:bg-[#0B1B36] dark:text-[#E3F2FD]"
                    >
                      {ex}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* All Muscle Group Pills */}
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-2">
            {muscles.map((m) => (
              <button
                key={m.muscle}
                type="button"
                onClick={() => setSelectedKey(m.muscle)}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  selectedKey === m.muscle
                    ? 'border-[#2196F3] bg-[#E3F2FD] font-semibold text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]'
                    : 'border-[#AAC4F5]/50 bg-white hover:border-[#2196F3] dark:border-[#0D47A1]/45 dark:bg-[#0B1B36]'
                }`}
              >
                <span className="truncate">{m.label}</span>
                <span className="font-mono text-[11px] font-semibold text-[#2196F3] dark:text-[#90CAF9] tabular-nums">
                  {mode === 'volume' ? `${m.plannedWeeklySets}s` : `${m.recoveryPercent}%`}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
