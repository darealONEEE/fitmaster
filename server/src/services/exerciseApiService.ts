import { Exercise, ExperienceLevel } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { invalidateExerciseCatalogCache } from '../lib/cache';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const cache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached<T>(key: string, data: T): void {
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeMuscle(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('pector') || n.includes('chest')) return 'chest';
  if (n.includes('lat') || n.includes('trapezius') || n.includes('rhomboid') || n.includes('back')) return 'back';
  if (n.includes('deltoid') || n.includes('shoulder')) return 'shoulders';
  if (n.includes('biceps') || n.includes('brachialis')) return 'biceps';
  if (n.includes('triceps')) return 'triceps';
  if (n.includes('quad') || n.includes('rectus femoris')) return 'quads';
  if (n.includes('biceps femoris') || n.includes('hamstring')) return 'hamstrings';
  if (n.includes('glute')) return 'glutes';
  if (n.includes('gastrocnemius') || n.includes('soleus') || n.includes('calf')) return 'calves';
  if (n.includes('abdom') || n.includes('oblique') || n.includes('core')) return 'core';
  return 'core';
}

function normalizeCategory(catName: string, primaryMuscle: string): string {
  const c = catName.toLowerCase();
  if (c.includes('chest')) return 'Chest';
  if (c.includes('back')) return 'Back';
  if (c.includes('shoulder')) return 'Shoulders';
  if (c.includes('arm')) return 'Arms';
  if (c.includes('leg') || c.includes('calves')) return primaryMuscle === 'glutes' ? 'Glutes' : 'Legs';
  if (c.includes('abs') || c.includes('core')) return 'Core';
  return 'Full Body';
}

function normalizeEquipment(eqList: { name: string }[]): string[] {
  if (!eqList || eqList.length === 0) return ['bodyweight'];
  const mapped = new Set<string>();
  for (const eq of eqList) {
    const n = eq.name.toLowerCase();
    if (n.includes('barbell') || n.includes('sz-bar')) mapped.add('barbell');
    else if (n.includes('dumbbell')) mapped.add('dumbbell');
    else if (n.includes('kettlebell')) mapped.add('kettlebell');
    else if (n.includes('bench')) mapped.add('bench');
    else if (n.includes('pull-up')) mapped.add('pullup_bar');
    else if (n.includes('cable')) mapped.add('cables');
    else if (n.includes('machine')) mapped.add('machines');
    else if (n.includes('band')) mapped.add('resistance_bands');
    else if (n.includes('none') || n.includes('bodyweight') || n.includes('mat')) mapped.add('bodyweight');
  }
  return mapped.size > 0 ? Array.from(mapped) : ['bodyweight'];
}

interface WgerExerciseInfo {
  id: number;
  category?: { name: string };
  muscles?: { name: string; name_en?: string }[];
  muscles_secondary?: { name: string; name_en?: string }[];
  equipment?: { name: string }[];
  images?: { image: string; is_main?: boolean }[];
  videos?: { video: string }[];
  translations?: {
    language: number;
    name: string;
    description: string;
  }[];
}

export interface ExerciseQueryFilters {
  search?: string;
  muscle?: string;
  equipment?: string;
  difficulty?: ExperienceLevel;
  category?: string;
  includeExternal?: boolean;
  limit?: number;
}

export interface ExerciseQueryResult {
  exercises: Exercise[];
  total: number;
  externalStatus: 'cached' | 'live' | 'fallback' | 'skipped';
  externalMessage?: string;
}

/**
 * Syncs a curated batch of English exercises from the WGER REST API into PostgreSQL
 * with caching and safe fallback if WGER is unreachable.
 */
export async function syncExercisesFromWger(limit = 30): Promise<{
  synced: number;
  status: 'cached' | 'live' | 'fallback';
  message: string;
}> {
  const cacheKey = `wger:sync:${limit}`;
  const cached = getCached<{ synced: number }>(cacheKey);
  if (cached) {
    return {
      synced: cached.synced,
      status: 'cached',
      message: 'Served recently synced WGER exercise catalog from cache.',
    };
  }

  try {
    const url = `${env.wgerApiBaseUrl}/exerciseinfo/?language=2&limit=${Math.min(limit, 50)}`;
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) {
      throw new Error(`WGER API responded with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { results?: WgerExerciseInfo[] };
    const results = payload.results ?? [];
    let synced = 0;

    for (const item of results) {
      const enTranslation =
        item.translations?.find((t) => t.language === 2 && t.name?.trim()) ??
        item.translations?.find((t) => t.name?.trim());
      if (!enTranslation) continue;

      const name = enTranslation.name.trim();
      const rawDesc = stripHtml(enTranslation.description || '');
      if (name.length < 3) continue;

      const primaryMuscleRaw =
        item.muscles?.[0]?.name_en || item.muscles?.[0]?.name || item.category?.name || 'core';
      const primaryMuscle = normalizeMuscle(primaryMuscleRaw);
      const secondaryMuscles = Array.from(
        new Set(
          (item.muscles_secondary ?? [])
            .map((m) => normalizeMuscle(m.name_en || m.name))
            .filter((m) => m !== primaryMuscle)
        )
      );
      const equipment = normalizeEquipment(item.equipment ?? []);
      const category = normalizeCategory(item.category?.name || '', primaryMuscle);
      const mainImage =
        item.images?.find((img) => img.is_main)?.image ?? item.images?.[0]?.image ?? null;
      const videoUrl = item.videos?.[0]?.video ?? null;

      const description =
        rawDesc.length >= 20
          ? rawDesc
          : `Strength and conditioning exercise targeting the ${primaryMuscle} muscle group using ${equipment.join(', ')}.`;

      const sentences = description
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 10);

      const difficulty: ExperienceLevel = equipment.includes('barbell')
        ? 'INTERMEDIATE'
        : 'BEGINNER';

      await prisma.exercise.upsert({
        where: { externalId: `wger-${item.id}` },
        update: {
          name,
          description,
          primaryMuscle,
          secondaryMuscles,
          category,
          equipment,
          imageUrl: mainImage,
          videoUrl,
        },
        create: {
          externalId: `wger-${item.id}`,
          source: 'WGER',
          name,
          description,
          primaryMuscle,
          secondaryMuscles,
          category,
          equipment,
          difficulty,
          movementPattern: 'accessory',
          isCompound: secondaryMuscles.length >= 1,
          contraindications: [],
          instructions:
            sentences.length > 0
              ? sentences.slice(0, 5)
              : [
                  'Set up in a stable, controlled posture before initiating the lift.',
                  'Move smoothly through a comfortable full range of motion.',
                  'Control the lowering phase and breathe steadily on each repetition.',
                ],
          cues: ['Maintain braced core posture', 'Prioritize strict form over heavy load'],
          imageUrl: mainImage,
          videoUrl,
        },
      });
      synced++;
    }

    setCached(cacheKey, { synced });
    if (synced > 0) invalidateExerciseCatalogCache();
    return {
      synced,
      status: 'live',
      message: `Synced ${synced} exercises from WGER Exercise API.`,
    };
  } catch (error) {
    console.warn('[ExerciseApiService] WGER sync fallback:', error instanceof Error ? error.message : error);
    return {
      synced: 0,
      status: 'fallback',
      message: 'External WGER API unavailable; serving curated local exercise database.',
    };
  }
}

export async function queryExercises(filters: ExerciseQueryFilters): Promise<ExerciseQueryResult> {
  let externalStatus: 'cached' | 'live' | 'fallback' | 'skipped' = 'skipped';
  let externalMessage: string | undefined;

  if (filters.includeExternal) {
    const syncRes = await syncExercisesFromWger(25);
    externalStatus = syncRes.status;
    externalMessage = syncRes.message;
  }

  const where: Record<string, unknown> = {};

  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim();
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { primaryMuscle: { contains: q, mode: 'insensitive' } },
      { category: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (filters.muscle && filters.muscle !== 'all') {
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : []),
      {
        OR: [
          { primaryMuscle: { equals: filters.muscle, mode: 'insensitive' } },
          { secondaryMuscles: { has: filters.muscle.toLowerCase() } },
        ],
      },
    ];
  }

  if (filters.equipment && filters.equipment !== 'all') {
    where.equipment = { has: filters.equipment.toLowerCase() };
  }

  if (filters.difficulty) {
    where.difficulty = filters.difficulty;
  }

  if (filters.category && filters.category !== 'all') {
    where.category = { equals: filters.category, mode: 'insensitive' };
  }

  const [exercises, total] = await Promise.all([
    prisma.exercise.findMany({
      where,
      orderBy: [{ source: 'asc' }, { isCompound: 'desc' }, { name: 'asc' }],
      take: filters.limit ?? 100,
    }),
    prisma.exercise.count({ where }),
  ]);

  return {
    exercises,
    total,
    externalStatus,
    externalMessage,
  };
}
