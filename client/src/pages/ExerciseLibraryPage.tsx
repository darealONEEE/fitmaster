import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  ExternalLink,
  Filter,
  Search,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Exercise } from '../types';

interface FilterMeta {
  muscles: string[];
  categories: string[];
  equipment: string[];
  difficulties: string[];
}

export default function ExerciseLibraryPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [total, setTotal] = useState(0);
  const [meta, setMeta] = useState<FilterMeta>({
    muscles: [],
    categories: [],
    equipment: [],
    difficulties: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
  });
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState('all');
  const [equipment, setEquipment] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const [selected, setSelected] = useState<Exercise | null>(null);

  useEffect(() => {
    apiRequest<FilterMeta>('/exercises/meta/filters').then(setMeta).catch(() => {});
  }, []);

  const loadExercises = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (muscle !== 'all') params.set('muscle', muscle);
      if (equipment !== 'all') params.set('equipment', equipment);
      if (difficulty !== 'all') params.set('difficulty', difficulty);
      if (category !== 'all') params.set('category', category);

      const res = await apiRequest<{ exercises: Exercise[]; total: number }>(
        `/exercises?${params.toString()}`
      );
      setExercises(res.exercises);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadExercises, 200);
    return () => clearTimeout(timer);
  }, [search, muscle, equipment, difficulty, category]);

  const handleWgerSync = async () => {
    setSyncing(true);
    setSyncNote(null);
    try {
      const res = await apiRequest<{ synced: number; status: string; message: string }>(
        '/exercises/sync',
        { method: 'POST' }
      );
      setSyncNote(res.message);
      await loadExercises();
      const refreshedMeta = await apiRequest<FilterMeta>('/exercises/meta/filters');
      setMeta(refreshedMeta);
    } catch {
      setSyncNote('Could not reach WGER API right now — curated database remains fully available.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
              WGER API + Curated Exercise Database
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Exercise Library</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Browse {total} exercises with target muscles, equipment tags, step-by-step instructions, and form cues.
            </p>
          </div>
          <button onClick={handleWgerSync} disabled={syncing} className="btn-secondary shrink-0">
            <CloudDownload className={`h-4 w-4 text-[#2196F3] dark:text-[#90CAF9] ${syncing ? 'animate-bounce' : ''}`} />
            {syncing ? 'Syncing WGER API...' : 'Sync Live WGER API'}
          </button>
        </div>

        {syncNote && (
          <div className="mt-4 rounded-xl border border-[#2196F3]/40 bg-[#E3F2FD]/80 dark:bg-[#2196F3]/15 px-4 py-2.5 text-xs font-medium text-[#0D47A1] dark:text-[#AAC4F5]">
            {syncNote}
          </div>
        )}

        {/* Search & Filters */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exercise name or muscle..."
              className="input-field pl-10"
            />
          </div>

          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
            <option value="all">All Categories</option>
            {meta.categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select value={muscle} onChange={(e) => setMuscle(e.target.value)} className="input-field capitalize">
            <option value="all">All Muscles</option>
            {meta.muscles.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select value={equipment} onChange={(e) => setEquipment(e.target.value)} className="input-field capitalize">
            <option value="all">All Equipment</option>
            {meta.equipment.map((eq) => (
              <option key={eq} value={eq}>{eq.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-xs font-semibold text-slate-500">Difficulty:</span>
          {['all', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setDifficulty(lvl)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                difficulty === lvl
                  ? 'bg-[#2196F3] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {lvl === 'all' ? 'All Levels' : lvl.charAt(0) + lvl.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : exercises.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="font-display text-lg font-bold">No matching exercises found</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing one of your active filters.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exercises.map((ex) => (
            <button
              key={ex.id}
              onClick={() => setSelected(ex)}
              className="card-hover flex flex-col justify-between p-5 text-left"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#E3F2FD] dark:bg-[#2196F3]/20 px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#0D47A1] dark:text-[#90CAF9]">
                    {ex.primaryMuscle}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {ex.source === 'WGER' && (
                      <span className="rounded bg-[#E3F2FD] dark:bg-[#2196F3]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#2196F3]">
                        WGER
                      </span>
                    )}
                    <span className="text-[11px] font-semibold capitalize text-slate-500">
                      {ex.difficulty.toLowerCase()}
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 font-display text-base font-bold leading-snug">{ex.name}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {ex.description}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#E3F2FD] pt-3 dark:border-[#0D47A1]/50">
                {ex.equipment.map((eq) => (
                  <span
                    key={eq}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {eq.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-[60] !mt-0 flex items-center justify-center bg-[#071426]/75 p-4 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="card max-h-[88vh] w-full max-w-2xl overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#E3F2FD] px-2.5 py-1 text-xs font-bold capitalize text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#90CAF9]">
                    {selected.category} • {selected.primaryMuscle}
                  </span>
                  <span className="rounded-md bg-[#E3F2FD]/70 px-2.5 py-1 text-xs font-semibold capitalize text-[#0D47A1] dark:bg-[#0B1B36] dark:text-[#AAC4F5]">
                    {selected.difficulty.toLowerCase()}
                  </span>
                  {selected.isCompound && (
                    <span className="rounded-md bg-[#0D47A1] px-2 py-1 text-xs font-semibold text-white dark:bg-[#2196F3]">
                      Compound Lift
                    </span>
                  )}
                </div>
                <h2 className="mt-2 font-display text-2xl font-bold">{selected.name}</h2>
              </div>
              <button onClick={() => setSelected(null)} aria-label="Close exercise details" className="btn-ghost p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>

            {selected.imageUrl && (
              <img
                src={selected.imageUrl}
                alt={selected.name}
                className="mt-4 max-h-56 w-full rounded-xl bg-white object-contain p-3"
              />
            )}

            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {selected.description}
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-100/80 p-3.5 dark:bg-[#060E1F]/70">
                <p className="text-[11px] font-bold uppercase text-slate-500">Secondary Muscles</p>
                <p className="mt-1 text-sm font-semibold capitalize">
                  {selected.secondaryMuscles.length ? selected.secondaryMuscles.join(', ') : 'Isolation Focus'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-100/80 p-3.5 dark:bg-[#060E1F]/70">
                <p className="text-[11px] font-bold uppercase text-slate-500">Equipment Required</p>
                <p className="mt-1 text-sm font-semibold capitalize">
                  {selected.equipment.map((e) => e.replace(/_/g, ' ')).join(', ')}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <p className="label-text">Step-by-Step Instructions</p>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-300">
                {selected.instructions.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            {selected.cues.length > 0 && (
              <div className="mt-5 rounded-xl border border-[#AAC4F5] bg-[#E3F2FD]/60 p-4 dark:border-[#0D47A1] dark:bg-[#0D47A1]/25">
                <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#0D47A1] dark:text-[#90CAF9]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#2196F3]" /> Key Form Cues
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-200">
                  {selected.cues.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            {selected.videoUrl && (
              <a
                href={selected.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary mt-5 w-full"
              >
                Open Demonstration Reference <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
