import { Exercise, ExperienceLevel } from '../types';

const FREE_EXERCISE_DB_JSON_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const FREE_EXERCISE_DB_IMG_BASE =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const CATALOG_CACHE_KEY = 'fitmaster_fedb_catalog_v1';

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

export interface ExternalCatalogExercise {
  externalId: string;
  name: string;
  description: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  category: string;
  equipment: string[];
  difficulty: ExperienceLevel;
  movementPattern: string;
  isCompound: boolean;
  instructions: string[];
  cues: string[];
  imageUrl: string | null;
  demoImages: string[];
  videoUrl: string;
}

export interface ExerciseDemoPhotos {
  matchedName: string;
  images: string[];
  source: 'free-exercise-db';
}

export type AnatomicalArchetype =
  | 'bench_press'
  | 'push_up'
  | 'chest_fly'
  | 'vertical_pull'
  | 'horizontal_row'
  | 'overhead_press'
  | 'lateral_raise'
  | 'squat'
  | 'lunge'
  | 'deadlift_hinge'
  | 'hip_thrust'
  | 'leg_extension'
  | 'leg_curl'
  | 'calf_raise'
  | 'bicep_curl'
  | 'tricep_extension'
  | 'core_plank'
  | 'core_raise';

/**
 * Direct exact-match mapping from our curated exercise names to verified
 * Free Exercise DB image folders (0.jpg = Start Position, 1.jpg = Peak Position)
 * so online photo demos load instantaneously without waiting for full JSON download.
 */
const CURATED_DEMO_IDS: Record<string, string> = {
  'barbell bench press': 'Barbell_Bench_Press_-_Medium_Grip',
  'flat dumbbell bench press': 'Dumbbell_Bench_Press',
  'incline dumbbell press': 'Incline_Dumbbell_Press',
  'seated machine chest press': 'Machine_Bench_Press',
  'standard push-up': 'Pushups',
  'standing cable chest fly': 'Cable_Crossover',
  'parallel bar chest dips': 'Dips_-_Chest_Version',
  'wide-grip lat pulldown': 'Wide-Grip_Lat_Pulldown',
  'pull-up': 'Pullups',
  'seated cable row': 'Seated_Cable_Rows',
  'chest-supported dumbbell row': 'Dumbbell_Incline_Row',
  'barbell bent-over row': 'Bent_Over_Barbell_Row',
  'single-arm dumbbell row': 'One-Arm_Dumbbell_Row',
  'cable face pull': 'Face_Pull',
  'resistance band pull-apart': 'Band_Pull_Apart',
  'standing barbell overhead press': 'Standing_Military_Press',
  'seated dumbbell shoulder press': 'Dumbbell_Shoulder_Press',
  'dumbbell lateral raise': 'Side_Lateral_Raise',
  'single-arm cable lateral raise': 'Cable_Seated_Lateral_Raise',
  'pike push-up': 'Handstand_Push-Ups',
  'barbell back squat': 'Barbell_Squat',
  'dumbbell goblet squat': 'Goblet_Squat',
  '45-degree leg press': 'Leg_Press',
  'bulgarian split squat': 'Single_Leg_Squat',
  'dumbbell walking lunges': 'Dumbbell_Lunges',
  'seated leg extension': 'Leg_Extensions',
  'bodyweight squat': 'Bodyweight_Squat',
  'barbell romanian deadlift (rdl)': 'Romanian_Deadlift',
  'dumbbell romanian deadlift': 'Stiff-Legged_Dumbbell_Deadlift',
  'barbell hip thrust': 'Barbell_Hip_Thrust',
  'weighted / bodyweight glute bridge': 'Barbell_Glute_Bridge',
  'cable glute kickback': 'Glute_Kickback',
  'seated leg curl': 'Seated_Leg_Curl',
  'conventional barbell deadlift': 'Barbell_Deadlift',
  'russian kettlebell swing': 'One-Arm_Kettlebell_Swings',
  'standing calf raise': 'Standing_Calf_Raises',
  'alternating dumbbell bicep curl': 'Dumbbell_Alternate_Bicep_Curl',
  'dumbbell hammer curl': 'Hammer_Curls',
  'cable straight-bar curl': 'Cable_Hammer_Curls_-_Rope_Attachment',
  'cable tricep rope pushdown': 'Triceps_Pushdown_-_Rope_Attachment',
  'overhead dumbbell/cable tricep extension': 'Standing_Dumbbell_Triceps_Extension',
  'close-grip / diamond push-up': 'Push-Ups_-_Close_Triceps_Position',
  'forearm front plank': 'Plank',
  'dead bug core brace': 'Dead_Bug',
  'cable pallof press / anti-rotation hold': 'Pallof_Press',
  'hanging knee / leg raise': 'Hanging_Leg_Raise',
  'kneeling cable rope crunch': 'Cable_Crunch',
  'heavy dumbbell farmer’s carry': 'Farmers_Walk',
  "heavy dumbbell farmer's carry": 'Farmers_Walk',
};

export function inferAnatomicalArchetype(
  exercise: Pick<Exercise, 'name' | 'primaryMuscle' | 'movementPattern'>
): AnatomicalArchetype {
  const n = exercise.name.toLowerCase();
  const p = (exercise.movementPattern || '').toLowerCase();
  const m = (exercise.primaryMuscle || '').toLowerCase();

  if (n.includes('fly') || n.includes('pec deck') || n.includes('crossover') || p === 'chest_isolation') {
    return 'chest_fly';
  }
  if (n.includes('push-up') || n.includes('pushup') || n.includes('dip')) {
    return 'push_up';
  }
  if (n.includes('bench') || n.includes('chest press') || p === 'horizontal_push') {
    return 'bench_press';
  }
  if (
    n.includes('pulldown') ||
    n.includes('pull-up') ||
    n.includes('pullup') ||
    n.includes('chin-up') ||
    n.includes('chinup') ||
    p === 'vertical_pull'
  ) {
    return 'vertical_pull';
  }
  if (n.includes('row') || n.includes('t-bar') || p === 'horizontal_pull') {
    return 'horizontal_row';
  }
  if (
    n.includes('lateral raise') ||
    n.includes('front raise') ||
    n.includes('face pull') ||
    n.includes('pull-apart') ||
    n.includes('rear delt') ||
    p === 'shoulder_isolation' ||
    p === 'rear_delt'
  ) {
    return 'lateral_raise';
  }
  if (
    n.includes('overhead') ||
    n.includes('shoulder press') ||
    n.includes('military') ||
    n.includes('arnold') ||
    p === 'vertical_push'
  ) {
    return 'overhead_press';
  }
  if (n.includes('hip thrust') || n.includes('glute bridge') || n.includes('kickback') || p === 'glute_bridge' || p === 'glute_isolation') {
    return 'hip_thrust';
  }
  if (n.includes('lunge') || n.includes('split squat') || n.includes('step-up') || n.includes('step up') || p === 'lunge') {
    return 'lunge';
  }
  if (n.includes('leg extension') || p === 'quad_isolation') {
    return 'leg_extension';
  }
  if (n.includes('leg curl') || p === 'hamstring_isolation') {
    return 'leg_curl';
  }
  if (n.includes('calf') || p === 'calf_isolation') {
    return 'calf_raise';
  }
  if (
    n.includes('deadlift') ||
    n.includes('rdl') ||
    n.includes('swing') ||
    n.includes('good morning') ||
    n.includes('hyperextension') ||
    p === 'hip_hinge'
  ) {
    return 'deadlift_hinge';
  }
  if (n.includes('squat') || n.includes('leg press') || n.includes('hack') || p === 'knee_dominant') {
    return 'squat';
  }
  if ((n.includes('curl') && !n.includes('leg')) || p === 'bicep_isolation' || (p === 'arm_isolation' && m === 'biceps')) {
    return 'bicep_curl';
  }
  if (
    n.includes('tricep') ||
    n.includes('pushdown') ||
    n.includes('skull') ||
    p === 'tricep_isolation' ||
    (p === 'arm_isolation' && m === 'triceps')
  ) {
    return 'tricep_extension';
  }
  if (n.includes('hanging') || n.includes('leg raise') || n.includes('crunch') || n.includes('sit-up')) {
    return 'core_raise';
  }
  if (n.includes('plank') || n.includes('dead bug') || n.includes('pallof') || p === 'core') {
    return 'core_plank';
  }

  // Fallback by primary muscle
  if (m === 'chest') return 'bench_press';
  if (m === 'back') return 'horizontal_row';
  if (m === 'shoulders') return 'overhead_press';
  if (m === 'quads') return 'squat';
  if (m === 'hamstrings') return 'deadlift_hinge';
  if (m === 'glutes') return 'hip_thrust';
  if (m === 'calves') return 'calf_raise';
  if (m === 'biceps') return 'bicep_curl';
  if (m === 'triceps') return 'tricep_extension';
  return 'core_plank';
}

export function inferMovementPatternClient(name: string, primaryMuscle: string): string {
  const arch = inferAnatomicalArchetype({ name, primaryMuscle, movementPattern: '' });
  const map: Record<AnatomicalArchetype, string> = {
    bench_press: 'horizontal_push',
    push_up: 'horizontal_push',
    chest_fly: 'chest_isolation',
    vertical_pull: 'vertical_pull',
    horizontal_row: 'horizontal_pull',
    overhead_press: 'vertical_push',
    lateral_raise: 'shoulder_isolation',
    squat: 'knee_dominant',
    lunge: 'lunge',
    deadlift_hinge: 'hip_hinge',
    hip_thrust: 'glute_bridge',
    leg_extension: 'quad_isolation',
    leg_curl: 'hamstring_isolation',
    calf_raise: 'calf_isolation',
    bicep_curl: 'bicep_isolation',
    tricep_extension: 'tricep_isolation',
    core_plank: 'core',
    core_raise: 'core',
  };
  return map[arch];
}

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
  return 'core';
}

function mapCategory(muscle: string): string {
  if (muscle === 'chest') return 'Chest';
  if (muscle === 'back') return 'Back';
  if (muscle === 'shoulders') return 'Shoulders';
  if (muscle === 'biceps' || muscle === 'triceps') return 'Arms';
  if (muscle === 'glutes') return 'Glutes';
  if (muscle === 'quads' || muscle === 'hamstrings' || muscle === 'calves') return 'Legs';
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

let memoryCatalog: ExternalCatalogExercise[] | null = null;
let inflightCatalog: Promise<ExternalCatalogExercise[]> | null = null;

async function fetchFreeExerciseCatalog(): Promise<ExternalCatalogExercise[]> {
  if (memoryCatalog) return memoryCatalog;

  try {
    const cachedRaw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as { expiresAt: number; items: ExternalCatalogExercise[] };
      if (parsed.expiresAt > Date.now() && Array.isArray(parsed.items) && parsed.items.length > 0) {
        memoryCatalog = parsed.items;
        return memoryCatalog;
      }
    }
  } catch {
    // ignore storage errors
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return [];
  }

  if (!inflightCatalog) {
    inflightCatalog = (async () => {
      try {
        const res = await fetch(FREE_EXERCISE_DB_JSON_URL, { headers: { Accept: 'application/json' } });
        if (!res.ok) return [];
        const raw = (await res.json()) as RawFreeExercise[];
        const items: ExternalCatalogExercise[] = raw
          .filter((r) => r.id && r.name)
          .map((item) => {
            const primaryMuscle = mapMuscle(item.primaryMuscles?.[0]);
            const secondaryMuscles = Array.from(
              new Set((item.secondaryMuscles ?? []).map(mapMuscle).filter((m) => m !== primaryMuscle))
            );
            const demoImages = (item.images ?? []).map((rel) => `${FREE_EXERCISE_DB_IMG_BASE}${rel}`);
            const instructions =
              item.instructions && item.instructions.length > 0
                ? item.instructions.slice(0, 6)
                : ['Perform through a controlled full range of motion with braced posture.'];
            const difficulty: ExperienceLevel =
              item.level === 'expert'
                ? 'ADVANCED'
                : item.level === 'intermediate'
                ? 'INTERMEDIATE'
                : 'BEGINNER';
            return {
              externalId: `fedb-${item.id}`,
              name: item.name,
              description:
                instructions[0]?.slice(0, 220) || `Targeted ${primaryMuscle} exercise.`,
              primaryMuscle,
              secondaryMuscles,
              category: mapCategory(primaryMuscle),
              equipment: mapEquipment(item.equipment),
              difficulty,
              movementPattern: inferMovementPatternClient(item.name, primaryMuscle),
              isCompound: item.mechanic === 'compound' || secondaryMuscles.length > 0,
              instructions,
              cues: ['Control the eccentric phase', 'Keep neutral braced spine'],
              imageUrl: demoImages[0] ?? null,
              demoImages,
              videoUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(item.name + ' proper form')}`,
            };
          });
        memoryCatalog = items;
        try {
          // Cache compact slice only if quota allows
          localStorage.setItem(
            CATALOG_CACHE_KEY,
            JSON.stringify({ expiresAt: Date.now() + 24 * 60 * 60 * 1000, items })
          );
        } catch {
          // localStorage quota exceeded on smaller devices — memory cache still works
        }
        return items;
      } catch {
        return [];
      } finally {
        inflightCatalog = null;
      }
    })();
  }

  return inflightCatalog;
}

export async function searchFreeExerciseCatalog(
  search = '',
  muscle = 'all',
  limit = 30
): Promise<{ exercises: ExternalCatalogExercise[]; total: number; status: 'live' | 'offline' }> {
  const catalog = await fetchFreeExerciseCatalog();
  if (catalog.length === 0) {
    return { exercises: [], total: 0, status: 'offline' };
  }
  const q = search.trim().toLowerCase();
  const m = muscle.toLowerCase();
  const filtered = catalog.filter((ex) => {
    if (m !== 'all' && ex.primaryMuscle !== m && !ex.secondaryMuscles.includes(m)) return false;
    if (!q) return true;
    const hay = `${ex.name} ${ex.primaryMuscle} ${ex.equipment.join(' ')} ${ex.category}`.toLowerCase();
    return q.split(/\s+/).every((tok) => hay.includes(tok));
  });
  return {
    exercises: filtered.slice(0, limit),
    total: filtered.length,
    status: 'live',
  };
}

export function getInstantCuratedDemoPhotos(exerciseName: string, imageUrl?: string | null): ExerciseDemoPhotos | null {
  if (imageUrl && imageUrl.includes('/free-exercise-db/')) {
    const startUrl = imageUrl.replace(/\/[01]\.jpg$/, '/0.jpg');
    const peakUrl = imageUrl.replace(/\/[01]\.jpg$/, '/1.jpg');
    return { matchedName: exerciseName, images: [startUrl, peakUrl], source: 'free-exercise-db' };
  }

  const key = exerciseName.trim().toLowerCase();
  const folder = CURATED_DEMO_IDS[key];
  if (folder) {
    return {
      matchedName: exerciseName,
      images: [
        `${FREE_EXERCISE_DB_IMG_BASE}${folder}/0.jpg`,
        `${FREE_EXERCISE_DB_IMG_BASE}${folder}/1.jpg`,
      ],
      source: 'free-exercise-db',
    };
  }
  return null;
}

export async function lookupExerciseDemoPhotos(
  exerciseName: string,
  imageUrl?: string | null
): Promise<ExerciseDemoPhotos | null> {
  const instant = getInstantCuratedDemoPhotos(exerciseName, imageUrl);
  if (instant) return instant;

  const catalog = await fetchFreeExerciseCatalog();
  if (catalog.length === 0) return null;

  const clean = exerciseName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const tokens = clean.split(' ').filter((t) => t.length > 1);
  if (tokens.length === 0) return null;

  let best: { item: ExternalCatalogExercise; score: number } | null = null;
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
}
