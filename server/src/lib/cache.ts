import { Exercise } from '@prisma/client';
import { prisma } from './prisma';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const EXERCISE_CATALOG_TTL_MS = 10 * 60 * 1000; // 10 minutes
const FILTER_META_TTL_MS = 10 * 60 * 1000; // 10 minutes

let allExercisesCache: CacheEntry<Exercise[]> | null = null;
let allExercisesInFlight: Promise<Exercise[]> | null = null;

export interface ExerciseFilterMeta {
  muscles: string[];
  categories: string[];
  equipment: string[];
  difficulties: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
}

let filterMetaCache: CacheEntry<ExerciseFilterMeta> | null = null;

/**
 * Returns the full Exercise catalog from an in-memory TTL cache (10 min).
 * Deduplicates concurrent cold reads and is invalidated whenever exercises
 * are created or synced so callers never see stale additions.
 */
export async function getCachedAllExercises(): Promise<Exercise[]> {
  const now = Date.now();
  if (allExercisesCache && now < allExercisesCache.expiresAt) {
    return allExercisesCache.value;
  }
  if (allExercisesInFlight) {
    return allExercisesInFlight;
  }

  allExercisesInFlight = prisma.exercise
    .findMany({
      orderBy: [{ source: 'asc' }, { isCompound: 'desc' }, { name: 'asc' }],
    })
    .then((rows) => {
      allExercisesCache = {
        value: rows,
        expiresAt: Date.now() + EXERCISE_CATALOG_TTL_MS,
      };
      return rows;
    })
    .finally(() => {
      allExercisesInFlight = null;
    });

  return allExercisesInFlight;
}

/**
 * Returns distinct filter facets (muscles, categories, equipment) derived from
 * the cached Exercise catalog so filter dropdowns avoid full-table scans.
 */
export async function getCachedExerciseFilters(): Promise<ExerciseFilterMeta> {
  const now = Date.now();
  if (filterMetaCache && now < filterMetaCache.expiresAt) {
    return filterMetaCache.value;
  }

  const exercises = await getCachedAllExercises();
  const meta: ExerciseFilterMeta = {
    muscles: Array.from(new Set(exercises.map((e) => e.primaryMuscle))).sort(),
    categories: Array.from(new Set(exercises.map((e) => e.category))).sort(),
    equipment: Array.from(new Set(exercises.flatMap((e) => e.equipment))).sort(),
    difficulties: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
  };

  filterMetaCache = {
    value: meta,
    expiresAt: now + FILTER_META_TTL_MS,
  };
  return meta;
}

/**
 * Call whenever a new exercise is created or synced from an external API.
 */
export function invalidateExerciseCatalogCache(): void {
  allExercisesCache = null;
  filterMetaCache = null;
}
