import { ExperienceLevel } from '@prisma/client';

const FREE_EXERCISE_DB_JSON_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const FREE_EXERCISE_DB_IMG_BASE =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

interface RawFreeExercise {
  id: string;
  name: string;
  force?: string | null;
  level?: string | null;
  mechanic?: string | null;
  equipment?: string | null;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  instructions?: string[];
  category?: string | null;
  images?: string[];
}

export interface NormalizedExternalExercise {
  externalId: string;
  source: 'CUSTOM';
  name: string;
  description: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  category: string;
  equipment: string[];
  difficulty: ExperienceLevel;
  movementPattern: string;
  isCompound: boolean;
  contraindications: string[];
  instructions: string[];
  cues: string[];
  imageUrl: string | null;
  demoImages: string[];
  videoUrl: string;
}

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
let cachedCatalog: { items: NormalizedExternalExercise[]; expiresAt: number } | null = null;

function mapMuscle(raw?: string | null): string {
  const m = (raw || '').toLowerCase();
  if (m.includes('chest') || m.includes('pect')) return 'chest';
  if (m.includes('lat') || m.includes('back') || m.includes('trap') || m.includes('neck')) return 'back';
  if (m.includes('shoulder') || m.includes('delt')) return 'shoulders';
  if (m.includes('bicep') || m.includes('forearm')) return 'biceps';
  if (m.includes('tricep')) return 'triceps';
  if (m.includes('quad') || m.includes('adductor') || m.includes('abductor')) return 'quads';
  if (m.includes('hamstring')) return 'hamstrings';
  if (m.includes('glute')) return 'glutes';
  if (m.includes('calv') || m.includes('calf')) return 'calves';
  if (m.includes('abdom') || m.includes('core') || m.includes('oblique')) return 'core';
  return 'core';
}

function mapCategory(primaryMuscle: string): string {
  if (primaryMuscle === 'chest') return 'Chest';
  if (primaryMuscle === 'back') return 'Back';
  if (primaryMuscle === 'shoulders') return 'Shoulders';
  if (primaryMuscle === 'biceps' || primaryMuscle === 'triceps') return 'Arms';
  if (primaryMuscle === 'glutes') return 'Glutes';
  if (primaryMuscle === 'quads' || primaryMuscle === 'hamstrings' || primaryMuscle === 'calves') return 'Legs';
  return 'Core';
}

function mapEquipment(raw?: string | null): string[] {
  const e = (raw || '').toLowerCase();
  if (!e || e.includes('body only') || e === 'none') return ['bodyweight'];
  if (e.includes('barbell') || e.includes('e-z')) return ['barbell'];
  if (e.includes('dumbbell')) return ['dumbbell'];
  if (e.includes('cable')) return ['cables'];
  if (e.includes('machine')) return ['machines'];
  if (e.includes('kettlebell')) return ['kettlebell'];
  if (e.includes('band')) return ['resistance_bands'];
  return ['bodyweight'];
}

function mapDifficulty(raw?: string | null): ExperienceLevel {
  const d = (raw || '').toLowerCase();
  if (d === 'expert' || d === 'advanced') return 'ADVANCED';
  if (d === 'intermediate') return 'INTERMEDIATE';
  return 'BEGINNER';
}

export function inferMovementPattern(name: string, primaryMuscle: string): string {
  const n = name.toLowerCase();
  if (n.includes('fly') || n.includes('pec deck') || n.includes('crossover')) return 'chest_isolation';
  if (n.includes('push-up') || n.includes('pushup') || n.includes('dip')) return 'horizontal_push';
  if (n.includes('bench') || n.includes('chest press')) return 'horizontal_push';
  if (n.includes('pulldown') || n.includes('pull-up') || n.includes('pullup') || n.includes('chin-up') || n.includes('chinup')) return 'vertical_pull';
  if (n.includes('row') || n.includes('t-bar')) return 'horizontal_pull';
  if (n.includes('overhead') || n.includes('shoulder press') || n.includes('military press') || n.includes('arnold')) return 'vertical_push';
  if (n.includes('lateral raise') || n.includes('front raise') || n.includes('face pull') || n.includes('reverse fly') || n.includes('pull-apart')) return 'shoulder_isolation';
  if (n.includes('hip thrust') || n.includes('glute bridge') || n.includes('kickback')) return 'glute_bridge';
  if (n.includes('lunge') || n.includes('split squat') || n.includes('step-up') || n.includes('step up')) return 'lunge';
  if (n.includes('deadlift') || n.includes('rdl') || n.includes('good morning') || n.includes('swing') || n.includes('hyperextension')) return 'hip_hinge';
  if (n.includes('squat') || n.includes('leg press') || n.includes('hack')) return 'knee_dominant';
  if (n.includes('leg extension')) return 'quad_isolation';
  if (n.includes('leg curl')) return 'hamstring_isolation';
  if (n.includes('calf')) return 'calf_isolation';
  if (n.includes('curl') && !n.includes('leg')) return 'bicep_isolation';
  if (n.includes('tricep') || n.includes('pushdown') || n.includes('skullcrusher') || n.includes('skull crusher')) return 'tricep_isolation';
  if (n.includes('plank') || n.includes('crunch') || n.includes('sit-up') || n.includes('leg raise') || n.includes('ab ') || n.includes('pallof') || n.includes('dead bug')) return 'core';
  if (n.includes('carry') || n.includes('farmer') || n.includes('sled') || n.includes('burpee')) return 'conditioning';

  if (primaryMuscle === 'chest') return 'horizontal_push';
  if (primaryMuscle === 'back') return 'horizontal_pull';
  if (primaryMuscle === 'shoulders') return 'vertical_push';
  if (primaryMuscle === 'quads') return 'knee_dominant';
  if (primaryMuscle === 'hamstrings') return 'hip_hinge';
  if (primaryMuscle === 'glutes') return 'glute_bridge';
  if (primaryMuscle === 'calves') return 'calf_isolation';
  if (primaryMuscle === 'biceps') return 'bicep_isolation';
  if (primaryMuscle === 'triceps') return 'tricep_isolation';
  return 'core';
}

async function loadCatalog(): Promise<NormalizedExternalExercise[]> {
  if (cachedCatalog && Date.now() < cachedCatalog.expiresAt) {
    return cachedCatalog.items;
  }

  const res = await fetch(FREE_EXERCISE_DB_JSON_URL, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Free Exercise DB responded with HTTP ${res.status}`);
  }

  const raw = (await res.json()) as RawFreeExercise[];
  const items: NormalizedExternalExercise[] = raw
    .filter((item) => item.id && item.name)
    .map((item) => {
      const primaryMuscle = mapMuscle(item.primaryMuscles?.[0]);
      const secondaryMuscles = Array.from(
        new Set((item.secondaryMuscles ?? []).map(mapMuscle).filter((m) => m !== primaryMuscle))
      );
      const demoImages = (item.images ?? []).map((rel) => `${FREE_EXERCISE_DB_IMG_BASE}${rel}`);
      const instructions =
        item.instructions && item.instructions.length > 0
          ? item.instructions
          : ['Set up with stable posture and execute through a controlled full range of motion.'];
      return {
        externalId: `fedb-${item.id}`,
        source: 'CUSTOM' as const,
        name: item.name,
        description:
          instructions[0]?.slice(0, 220) ||
          `Targeted ${primaryMuscle} movement from Free Exercise DB.`,
        primaryMuscle,
        secondaryMuscles,
        category: mapCategory(primaryMuscle),
        equipment: mapEquipment(item.equipment),
        difficulty: mapDifficulty(item.level),
        movementPattern: inferMovementPattern(item.name, primaryMuscle),
        isCompound: item.mechanic === 'compound' || secondaryMuscles.length > 0,
        contraindications: [],
        instructions: instructions.slice(0, 6),
        cues: ['Control the eccentric phase', 'Maintain braced neutral posture'],
        imageUrl: demoImages[0] ?? null,
        demoImages,
        videoUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(item.name + ' proper form')}`,
      };
    });

  cachedCatalog = { items, expiresAt: Date.now() + CACHE_TTL_MS };
  return items;
}

export async function searchFreeExerciseDb(params: {
  search?: string;
  muscle?: string;
  limit?: number;
}): Promise<{ exercises: NormalizedExternalExercise[]; total: number; status: 'live' | 'offline' }> {
  try {
    const catalog = await loadCatalog();
    const q = (params.search || '').trim().toLowerCase();
    const muscle = (params.muscle || 'all').toLowerCase();

    const filtered = catalog.filter((ex) => {
      if (muscle !== 'all' && ex.primaryMuscle !== muscle && !ex.secondaryMuscles.includes(muscle)) {
        return false;
      }
      if (!q) return true;
      const hay = `${ex.name} ${ex.primaryMuscle} ${ex.equipment.join(' ')} ${ex.category}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    });

    const limit = Math.min(Math.max(params.limit ?? 30, 1), 60);
    return {
      exercises: filtered.slice(0, limit),
      total: filtered.length,
      status: 'live',
    };
  } catch (err) {
    console.warn('[FreeExerciseDB] Catalog unavailable:', err instanceof Error ? err.message : err);
    return { exercises: [], total: 0, status: 'offline' };
  }
}

export async function findDemoPhotosByExerciseName(name: string): Promise<{
  matchedName: string;
  images: string[];
  source: 'free-exercise-db';
} | null> {
  try {
    const catalog = await loadCatalog();
    const clean = name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const tokens = clean.split(' ').filter((t) => t.length > 1);
    if (tokens.length === 0) return null;

    let best: { item: NormalizedExternalExercise; score: number } | null = null;
    for (const item of catalog) {
      if (!item.demoImages.length) continue;
      const itemClean = item.name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
      if (itemClean === clean) {
        return { matchedName: item.name, images: item.demoImages, source: 'free-exercise-db' };
      }
      let score = 0;
      for (const tok of tokens) {
        if (itemClean.includes(tok)) score += tok.length >= 4 ? 3 : 1;
      }
      const coverage = score / Math.max(1, tokens.length * 3);
      if (coverage >= 0.45 && (!best || score > best.score)) {
        best = { item, score };
      }
    }

    if (!best) return null;
    return {
      matchedName: best.item.name,
      images: best.item.demoImages,
      source: 'free-exercise-db',
    };
  } catch {
    return null;
  }
}
