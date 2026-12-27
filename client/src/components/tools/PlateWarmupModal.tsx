import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Disc, Flame, Minus, Plus, X } from 'lucide-react';

interface Props {
  exerciseName: string;
  initialWeightKg?: number;
  onClose: () => void;
}

const KG_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const LB_PLATES = [45, 35, 25, 10, 5, 2.5];

const KG_PLATE_STYLES: Record<number, { h: string; bg: string; text: string }> = {
  25: { h: 'h-24', bg: 'bg-[#0D47A1]', text: 'text-white' },
  20: { h: 'h-24', bg: 'bg-[#2196F3]', text: 'text-white' },
  15: { h: 'h-20', bg: 'bg-[#5EB2F7]', text: 'text-[#071E47]' },
  10: { h: 'h-16', bg: 'bg-[#90CAF9]', text: 'text-[#071E47]' },
  5: { h: 'h-14', bg: 'bg-[#AAC4F5]', text: 'text-[#071E47]' },
  2.5: { h: 'h-12', bg: 'bg-[#E3F2FD] border border-[#0D47A1]', text: 'text-[#0D47A1]' },
  1.25: { h: 'h-10', bg: 'bg-white border border-[#2196F3]', text: 'text-[#0D47A1]' },
};

const LB_PLATE_STYLES: Record<number, { h: string; bg: string; text: string }> = {
  45: { h: 'h-24', bg: 'bg-[#0D47A1]', text: 'text-white' },
  35: { h: 'h-22', bg: 'bg-[#2196F3]', text: 'text-white' },
  25: { h: 'h-20', bg: 'bg-[#5EB2F7]', text: 'text-[#071E47]' },
  10: { h: 'h-16', bg: 'bg-[#90CAF9]', text: 'text-[#071E47]' },
  5: { h: 'h-14', bg: 'bg-[#AAC4F5]', text: 'text-[#071E47]' },
  2.5: { h: 'h-12', bg: 'bg-[#E3F2FD] border border-[#0D47A1]', text: 'text-[#0D47A1]' },
};

function calculatePlates(totalWeight: number, barWeight: number, unit: 'kg' | 'lb') {
  const available = unit === 'kg' ? KG_PLATES : LB_PLATES;
  const perSideTarget = Math.max(0, (totalWeight - barWeight) / 2);
  let remaining = perSideTarget;
  const plates: number[] = [];

  for (const p of available) {
    while (remaining >= p - 0.001) {
      plates.push(p);
      remaining = Math.round((remaining - p) * 100) / 100;
    }
  }

  const achievedTotal = Math.round((barWeight + plates.reduce((s, p) => s + p, 0) * 2) * 100) / 100;
  return { plates, perSideTarget, achievedTotal };
}

function roundToStep(val: number, step: number): number {
  return Math.round(val / step) * step;
}

export default function PlateWarmupModal({ exerciseName, initialWeightKg = 60, onClose }: Props) {
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [barWeight, setBarWeight] = useState<number>(20);
  const [workingWeight, setWorkingWeight] = useState<number>(Math.max(20, initialWeightKg));
  const [weightInput, setWeightInput] = useState<string>(String(Math.max(20, initialWeightKg)));

  const updateWorkingWeight = (next: number) => {
    const clamped = Math.max(barWeight, Math.round(next * 100) / 100);
    setWorkingWeight(clamped);
    setWeightInput(String(clamped));
  };

  const switchUnit = (next: 'kg' | 'lb') => {
    if (next === unit) return;
    if (next === 'lb') {
      const nextVal = Math.max(45, roundToStep(workingWeight * 2.20462, 5));
      setBarWeight(45);
      setWorkingWeight(nextVal);
      setWeightInput(String(nextVal));
    } else {
      const nextVal = Math.max(20, roundToStep(workingWeight / 2.20462, 2.5));
      setBarWeight(20);
      setWorkingWeight(nextVal);
      setWeightInput(String(nextVal));
    }
    setUnit(next);
  };

  const handleBarChange = (nextBar: number) => {
    setBarWeight(nextBar);
    if (workingWeight < nextBar) {
      setWorkingWeight(nextBar);
      setWeightInput(String(nextBar));
    }
  };

  const step = unit === 'kg' ? 2.5 : 5;
  const { plates, achievedTotal } = calculatePlates(workingWeight, barWeight, unit);

  // Count grouped plates per side
  const counts = new Map<number, number>();
  for (const p of plates) counts.set(p, (counts.get(p) ?? 0) + 1);

  // Progressive Warm-Up Ramp-Up Protocol
  const warmups = [
    { label: 'Warm-up 1 (Groove)', weight: barWeight, reps: '10 reps', rest: '45s', pct: 'Bar' },
    {
      label: 'Warm-up 2 (Light)',
      weight: Math.max(barWeight, roundToStep(workingWeight * 0.5, step)),
      reps: '6 reps',
      rest: '60s',
      pct: '50%',
    },
    {
      label: 'Warm-up 3 (Moderate)',
      weight: Math.max(barWeight, roundToStep(workingWeight * 0.7, step)),
      reps: '4 reps',
      rest: '75s',
      pct: '70%',
    },
    {
      label: 'Warm-up 4 (Neural Primer)',
      weight: Math.max(barWeight, roundToStep(workingWeight * 0.85, step)),
      reps: '2 reps',
      rest: '120s',
      pct: '85%',
    },
  ].filter((w, idx, arr) => idx === 0 || w.weight > arr[idx - 1].weight);

  return createPortal(
    <div
      className="fixed inset-0 z-[70] m-0 flex items-center justify-center bg-[#071426]/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#AAC4F5]/60 pb-4 dark:border-[#0D47A1]/50">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
              Barbell Plate &amp; Warm-Up Calculator
            </p>
            <h3 className="mt-0.5 font-display text-xl font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
              {exerciseName}
            </h3>
          </div>
          <button onClick={onClose} aria-label="Close calculator" className="btn-ghost p-1.5">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Controls */}
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label className="label-text">Unit</label>
            <div className="grid grid-cols-2 rounded-lg border border-[#AAC4F5] bg-[#E3F2FD]/60 p-0.5 dark:border-[#0D47A1] dark:bg-[#071426]">
              {(['kg', 'lb'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => switchUnit(u)}
                  className={`rounded-md py-1.5 font-mono text-xs font-bold uppercase ${
                    unit === u ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]' : 'text-[#0D47A1]/75 dark:text-[#AAC4F5]'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label-text">Barbell Weight</label>
            <select
              value={barWeight}
              onChange={(e) => handleBarChange(Number(e.target.value))}
              className="input-field py-2"
            >
              {unit === 'kg' ? (
                <>
                  <option value={20}>20 kg (Olympic)</option>
                  <option value={15}>15 kg (Women's / Tech)</option>
                  <option value={10}>10 kg (EZ / Light)</option>
                </>
              ) : (
                <>
                  <option value={45}>45 lb (Olympic)</option>
                  <option value={35}>35 lb (Women's)</option>
                  <option value={25}>25 lb (EZ / Light)</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="label-text">Working Weight ({unit})</label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Decrease weight"
                onClick={() => updateWorkingWeight(workingWeight - step)}
                className="btn-secondary px-2.5 py-2"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="number"
                step={step}
                min={barWeight}
                value={weightInput}
                onChange={(e) => {
                  setWeightInput(e.target.value);
                  const n = Number(e.target.value);
                  if (!Number.isNaN(n) && n >= barWeight) setWorkingWeight(n);
                }}
                onBlur={() => setWeightInput(String(workingWeight))}
                className="input-field py-2 text-center font-mono font-bold"
              />
              <button
                type="button"
                aria-label="Increase weight"
                onClick={() => updateWorkingWeight(workingWeight + step)}
                className="btn-secondary px-2.5 py-2"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Visual Barbell Sleeve Diagram */}
        <div className="mt-5 rounded-xl border border-[#AAC4F5]/70 bg-[#F4F9FE] p-5 dark:border-[#0D47A1]/50 dark:bg-[#071426]/70">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-mono font-semibold uppercase text-[#0D47A1] dark:text-[#90CAF9]">
              <Disc className="h-4 w-4 text-[#2196F3]" /> Load Per Side
            </span>
            <span className="font-mono font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
              Total Loaded: {achievedTotal} {unit}
            </span>
          </div>

          <div className="mt-4 overflow-x-auto py-2">
            <div className="mx-auto flex min-h-[112px] w-max items-center">
              {/* Shaft */}
              <div className="h-3 w-16 rounded-l bg-[#AAC4F5] dark:bg-[#0D47A1]" />
              {/* Collar */}
              <div className="h-9 w-3 rounded-sm bg-[#0D47A1] dark:bg-[#90CAF9]" />
              {/* Plates */}
              <div className="flex items-center gap-1 px-1">
                {plates.length === 0 ? (
                  <span className="px-3 font-mono text-xs text-slate-500">Empty Bar ({barWeight} {unit})</span>
                ) : (
                  plates.map((p, i) => {
                    const styleMap = unit === 'kg' ? KG_PLATE_STYLES : LB_PLATE_STYLES;
                    const style = styleMap[p] ?? { h: 'h-12', bg: 'bg-[#2196F3]', text: 'text-white' };
                    return (
                      <div
                        key={`${p}-${i}`}
                        className={`flex w-8 items-center justify-center rounded-md font-mono text-[10px] font-bold shadow-sm ${style.h} ${style.bg} ${style.text}`}
                      >
                        {p}
                      </div>
                    );
                  })
                )}
              </div>
              {/* Sleeve Tip */}
              <div className="h-4 w-10 rounded-r bg-[#AAC4F5] dark:bg-[#0D47A1]" />
            </div>
          </div>

          {achievedTotal !== workingWeight && (
            <p className="mt-2 text-center font-mono text-[11px] text-[#0D47A1]/80 dark:text-[#90CAF9]">
              Closest loadable weight with standard plates: {achievedTotal} {unit} (target {workingWeight} {unit})
            </p>
          )}

          {counts.size > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {Array.from(counts.entries()).map(([plate, qty]) => (
                <span
                  key={plate}
                  className="rounded-md border border-[#AAC4F5] bg-white px-2.5 py-1 font-mono text-xs font-semibold text-[#0D47A1] dark:border-[#0D47A1] dark:bg-[#0B1B36] dark:text-[#E3F2FD]"
                >
                  {qty} × {plate} {unit} / side
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Auto-Generated Warm-Up Ramp-Up Table */}
        <div className="mt-5">
          <div className="mb-2.5 flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-[#2196F3]" />
            <h4 className="font-display text-sm font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
              Progressive Warm-Up Ramp-Up Sets
            </h4>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#AAC4F5]/70 dark:border-[#0D47A1]/50">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead>
                <tr className="bg-[#E3F2FD]/70 font-mono text-[10px] uppercase text-[#0D47A1] dark:bg-[#0D47A1]/35 dark:text-[#90CAF9]">
                  <th className="px-3.5 py-2.5">Stage</th>
                  <th className="px-3.5 py-2.5">Load</th>
                  <th className="px-3.5 py-2.5">Reps</th>
                  <th className="px-3.5 py-2.5">Plates / Side</th>
                  <th className="px-3.5 py-2.5 text-right">Rest</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3F2FD] bg-white dark:divide-[#0D47A1]/35 dark:bg-[#0B1B36]">
                {warmups.map((w) => {
                  const wp = calculatePlates(w.weight, barWeight, unit);
                  return (
                    <tr key={w.label}>
                      <td className="px-3.5 py-2.5 font-semibold text-[#0B1F3A] dark:text-[#E3F2FD]">
                        {w.label} <span className="font-mono text-[10px] text-[#2196F3]">({w.pct})</span>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono font-bold text-[#0D47A1] dark:text-[#90CAF9]">
                        {w.weight} {unit}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono">{w.reps}</td>
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-600 dark:text-[#AAC4F5]">
                        {wp.plates.length ? wp.plates.join(' + ') : 'Bar only'}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-500">{w.rest}</td>
                    </tr>
                  );
                })}
                <tr className="bg-[#E3F2FD]/50 font-semibold dark:bg-[#0D47A1]/25">
                  <td className="px-3.5 py-2.5 text-[#0D47A1] dark:text-[#E3F2FD]">Working Sets</td>
                  <td className="px-3.5 py-2.5 font-mono font-bold text-[#2196F3] dark:text-[#90CAF9]">
                    {achievedTotal} {unit}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono">Target Rx</td>
                  <td className="px-3.5 py-2.5 font-mono text-[11px]">
                    {plates.length ? plates.join(' + ') : 'Bar only'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono">Prescribed</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
