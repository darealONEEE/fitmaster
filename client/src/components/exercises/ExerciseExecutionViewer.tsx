import React, { useEffect, useState } from 'react';
import { Pause, Play, WifiOff, Layers, Camera } from 'lucide-react';
import { Exercise } from '../../types';
import {
  AnatomicalArchetype,
  ExerciseDemoPhotos,
  getInstantCuratedDemoPhotos,
  inferAnatomicalArchetype,
  lookupExerciseDemoPhotos,
} from '../../lib/freeExerciseDb';
import AnatomicalFallbackSvg from './AnatomicalFallbackSvg';

/**
 * Bundled offline anatomical illustration assets in `client/public/demos/`
 * (precached by `sw.js` so they work with zero internet).
 */
export const BUNDLED_DEMO_IMAGES: Partial<Record<AnatomicalArchetype, string>> = {
  bench_press: '/demos/bench-press.jpg',
  vertical_pull: '/demos/vertical-pull.jpg',
  horizontal_row: '/demos/horizontal-row.png',
  squat: '/demos/squat.jpg',
  lunge: '/demos/lunge.jpg',
  deadlift_hinge: '/demos/deadlift-hinge.jpg',
  overhead_press: '/demos/overhead-press.jpg',
  lateral_raise: '/demos/lateral-raise.jpg',
  leg_extension: '/demos/leg-extension.jpg',
  core_plank: '/demos/core-plank.jpg',
  core_raise: '/demos/core-plank.jpg',
};

export function getBundledAnatomicalImage(
  exercise: Pick<Exercise, 'name' | 'primaryMuscle' | 'movementPattern'>
): { archetype: AnatomicalArchetype; imageSrc: string | null } {
  const archetype = inferAnatomicalArchetype(exercise);
  return {
    archetype,
    imageSrc: BUNDLED_DEMO_IMAGES[archetype] ?? null,
  };
}

interface Props {
  exercise: Pick<
    Exercise,
    'name' | 'primaryMuscle' | 'secondaryMuscles' | 'movementPattern' | 'imageUrl'
  >;
  compact?: boolean;
}

export default function ExerciseExecutionViewer({ exercise, compact = false }: Props) {
  const { archetype, imageSrc } = getBundledAnatomicalImage(exercise);
  const [imgFailed, setImgFailed] = useState(false);
  const [mode, setMode] = useState<'anatomical' | 'photos'>('anatomical');
  const [demoPhotos, setDemoPhotos] = useState<ExerciseDemoPhotos | null>(() =>
    getInstantCuratedDemoPhotos(exercise.name, exercise.imageUrl)
  );
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeFrame, setActiveFrame] = useState<0 | 1>(0);

  // Reset per exercise
  useEffect(() => {
    setImgFailed(false);
    setPhotoError(false);
    setActiveFrame(0);
    setDemoPhotos(getInstantCuratedDemoPhotos(exercise.name, exercise.imageUrl));
  }, [exercise.name, exercise.imageUrl]);

  // Lazy lookup live API photos only when user opens Photos tab and no instant match exists
  useEffect(() => {
    if (mode !== 'photos' || demoPhotos) return;
    let active = true;
    setLoadingPhotos(true);
    lookupExerciseDemoPhotos(exercise.name, exercise.imageUrl)
      .then((res) => {
        if (active) setDemoPhotos(res);
      })
      .finally(() => {
        if (active) setLoadingPhotos(false);
      });
    return () => {
      active = false;
    };
  }, [mode, demoPhotos, exercise.name, exercise.imageUrl]);

  // 2-frame animation loop when playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setActiveFrame((f) => (f === 0 ? 1 : 0));
    }, 1350);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const showBundledImage = Boolean(imageSrc && !imgFailed);
  const hasOnlinePhotos = Boolean(demoPhotos && demoPhotos.images.length > 0 && !photoError);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#AAC4F5] bg-white dark:border-[#0D47A1]/70 dark:bg-[#0B1B36]">
      {/* Mode Switch Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3F2FD] bg-[#F4F9FE] px-3.5 py-2 dark:border-[#0D47A1]/50 dark:bg-[#071426]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode('anatomical')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
              mode === 'anatomical'
                ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                : 'text-[#0D47A1] hover:bg-[#E3F2FD] dark:text-[#AAC4F5] dark:hover:bg-[#0D47A1]/40'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Anatomical Guide
            <span className="rounded bg-white/20 px-1 py-0.5 font-mono text-[9px] uppercase">
              Offline
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMode('photos')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
              mode === 'photos'
                ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                : 'text-[#0D47A1] hover:bg-[#E3F2FD] dark:text-[#AAC4F5] dark:hover:bg-[#0D47A1]/40'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            Live Photo Demo
          </button>
        </div>

        {/* Step Indicator + Play/Pause */}
        <div className="flex items-center gap-1.5">
          <span className="rounded-md bg-[#E3F2FD] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0D47A1] dark:bg-[#0D47A1]/50 dark:text-[#90CAF9]">
            {activeFrame === 0 ? '1 · Start Position' : '2 · Peak Contraction'}
          </span>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            title={isPlaying ? 'Pause phase guide' : 'Play phase guide'}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#AAC4F5] bg-white text-[#0D47A1] hover:bg-[#E3F2FD] dark:border-[#0D47A1] dark:bg-[#0B1B36] dark:text-[#90CAF9]"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Stage Area */}
      <div className="relative bg-white p-2 sm:p-3">
        {mode === 'anatomical' ? (
          <div className="relative mx-auto max-w-xl">
            {showBundledImage ? (
              <img
                src={imageSrc!}
                alt={`${exercise.name} two-stage anatomical execution guide`}
                onError={() => setImgFailed(true)}
                className={`mx-auto w-full rounded-xl bg-white object-contain ${
                  compact ? 'max-h-48' : 'max-h-64'
                }`}
              />
            ) : (
              <div className={`mx-auto w-full ${compact ? 'max-h-48' : 'max-h-64'}`}>
                <AnatomicalFallbackSvg
                  archetype={archetype}
                  primaryMuscle={exercise.primaryMuscle}
                />
              </div>
            )}

            {/* Interactive Start / Peak Phase Indicator Bar */}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveFrame(0);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-center font-mono text-[10px] font-bold uppercase tracking-wider transition-all ${
                  activeFrame === 0
                    ? 'border-[#2196F3] bg-[#E3F2FD] text-[#0D47A1]'
                    : 'border-[#E3F2FD] bg-white text-slate-500 hover:border-[#90CAF9]'
                }`}
              >
                01 · Start / Setup
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveFrame(1);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-center font-mono text-[10px] font-bold uppercase tracking-wider transition-all ${
                  activeFrame === 1
                    ? 'border-[#2196F3] bg-[#E3F2FD] text-[#0D47A1]'
                    : 'border-[#E3F2FD] bg-white text-slate-500 hover:border-[#90CAF9]'
                }`}
              >
                02 · Peak Contraction
              </button>
            </div>
          </div>
        ) : loadingPhotos ? (
          <div className="flex h-52 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#2196F3] border-t-transparent" />
              <p className="mt-2 text-xs font-medium text-[#0D47A1]">
                Fetching Start &amp; Peak execution photos from Free Exercise DB...
              </p>
            </div>
          </div>
        ) : hasOnlinePhotos && demoPhotos ? (
          <div className="mx-auto max-w-xl">
            <div className="grid grid-cols-2 gap-2">
              {demoPhotos.images.slice(0, 2).map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveFrame(idx as 0 | 1);
                  }}
                  className={`group relative overflow-hidden rounded-xl border-2 transition-all ${
                    activeFrame === idx
                      ? 'border-[#2196F3] ring-2 ring-[#2196F3]/25'
                      : 'border-[#E3F2FD] opacity-85 hover:opacity-100'
                  }`}
                >
                  <img
                    src={url}
                    alt={`${exercise.name} ${idx === 0 ? 'start' : 'peak'} position`}
                    onError={() => setPhotoError(true)}
                    className={`w-full bg-[#F4F9FE] object-cover ${compact ? 'h-36' : 'h-48'}`}
                  />
                  <span
                    className={`absolute bottom-1.5 left-1.5 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                      activeFrame === idx
                        ? 'bg-[#0D47A1] text-white'
                        : 'bg-white/90 text-[#0D47A1]'
                    }`}
                  >
                    {idx === 0 ? '1 · Start' : '2 · Peak'}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-center font-mono text-[10px] text-slate-500">
              Source: Free Exercise DB ({demoPhotos.matchedName})
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl bg-[#F4F9FE] px-4 py-8 text-center">
            <WifiOff className="h-6 w-6 text-[#2196F3]" />
            <p className="mt-2 text-xs font-bold text-[#0D47A1]">
              Live photo demo unavailable offline or not matched
            </p>
            <p className="mt-1 max-w-sm text-[11px] text-slate-600">
              Switch back to the built-in Offline Anatomical Guide to view execution anytime without internet.
            </p>
            <button
              type="button"
              onClick={() => setMode('anatomical')}
              className="btn-primary mt-3 px-3 py-1.5 text-xs"
            >
              View Offline Anatomical Guide
            </button>
          </div>
        )}
      </div>

      {/* Muscle Activation Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E3F2FD] bg-[#F4F9FE] px-3.5 py-2 text-[11px] dark:border-[#0D47A1]/50 dark:bg-[#071426]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold capitalize text-[#0D47A1] dark:text-[#E3F2FD]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2196F3]" />
            Primary: {exercise.primaryMuscle}
          </span>
          {exercise.secondaryMuscles.length > 0 && (
            <span className="inline-flex items-center gap-1.5 capitalize text-slate-600 dark:text-[#AAC4F5]">
              <span className="h-2 w-2 rounded-full bg-[#90CAF9]" />
              Secondary: {exercise.secondaryMuscles.slice(0, 3).join(', ')}
            </span>
          )}
        </div>
        <span className="font-mono text-[10px] font-semibold uppercase text-[#2196F3] dark:text-[#90CAF9]">
          Works Offline
        </span>
      </div>
    </div>
  );
}
