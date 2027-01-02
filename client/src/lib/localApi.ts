import { CURATED_EXERCISES } from '../data/exercises';
import { LIFESTYLE_TOPICS } from '../data/lifestyleTopics';
import { computeSmartInsights } from './smartCoach';
import {
  inferMovementPatternClient,
  lookupExerciseDemoPhotos,
  searchFreeExerciseCatalog,
} from './freeExerciseDb';
import {
  ActivityLevel,
  Exercise,
  ExperienceLevel,
  FitnessProfile,
  NutritionTargets,
  SplitType,
  User,
  WorkoutDay,
  WorkoutDayExercise,
  WorkoutPlan,
} from '../types';

const STORE_PREFIX = 'fitmaster_store_v2_';
const ACCOUNTS_KEY = 'fitmaster_accounts_v2';
const ACTIVE_ACCOUNT_KEY = 'fitmaster_active_account_v2';
const GUEST_ID = 'guest_user';
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface AccountRecord {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  createdAt: string;
}

function hashPassword(raw: string): string {
  // Lightweight deterministic hash for browser-local multi-account storage
  let h1 = 0xdeadbeef ^ raw.length;
  let h2 = 0x41c6ce57 ^ raw.length;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `fm_${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)}`;
}

function loadAccounts(): AccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) return JSON.parse(raw) as AccountRecord[];
  } catch {
    // fallback
  }
  const seeded: AccountRecord[] = [
    {
      id: 'demo_alex',
      email: 'alex@fitmaster.app',
      fullName: 'Alex Rivera',
      passwordHash: hashPassword('FitMaster123!'),
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(seeded));
  return seeded;
}

function saveAccounts(accounts: AccountRecord[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function getActiveAccountId(): string {
  return localStorage.getItem(ACTIVE_ACCOUNT_KEY) || '';
}

function setActiveAccountId(id: string | null): void {
  if (id) localStorage.setItem(ACTIVE_ACCOUNT_KEY, id);
  else localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
}

interface WeightLogEntry {
  id: string;
  weightKg: number;
  bodyFatPercent?: number | null;
  loggedAt: string;
  notes?: string | null;
}

interface MeasurementLogEntry {
  id: string;
  chestCm?: number | null;
  waistCm?: number | null;
  hipsCm?: number | null;
  armsCm?: number | null;
  thighsCm?: number | null;
  loggedAt: string;
  notes?: string | null;
}

interface ExerciseLogEntry {
  id: string;
  exerciseId?: string | null;
  exerciseName: string;
  setsCompleted: number;
  repsPerSet: number[];
  weightsKg: number[];
  topWeightKg: number;
  totalVolumeKg: number;
  estimated1RmKg: number;
  notes?: string | null;
}

interface WorkoutLogEntry {
  id: string;
  planId?: string | null;
  workoutDayId?: string | null;
  workoutTitle: string;
  completedAt: string;
  durationMin: number;
  perceivedEffort?: number | null;
  notes?: string | null;
  exerciseLogs: ExerciseLogEntry[];
}

interface PersonalRecordEntry {
  id: string;
  exerciseId?: string | null;
  exerciseName: string;
  recordType: 'MAX_WEIGHT' | 'ESTIMATED_1RM' | 'MAX_VOLUME';
  value: number;
  unit: string;
  achievedAt: string;
  notes?: string | null;
}

interface ProgressPhotoEntry {
  id: string;
  imageUrl: string;
  caption?: string | null;
  weightKg?: number | null;
  takenAt: string;
}

interface LocalStore {
  user: User;
  lastViewedDayNumber?: number;
  lastActiveAt?: string;
  exercises: Exercise[];
  plans: WorkoutPlan[];
  weightLogs: WeightLogEntry[];
  measurementLogs: MeasurementLogEntry[];
  workoutLogs: WorkoutLogEntry[];
  personalRecords: PersonalRecordEntry[];
  progressPhotos: ProgressPhotoEntry[];
}

function computeResumeState(store: LocalStore) {
  const activePlan = store.plans.find((p) => p.isActive) ?? store.plans[0] ?? null;
  const trainingDays = activePlan ? activePlan.days.filter((d) => !d.isRestDay && d.status !== 'SKIPPED') : [];
  const completedDays = trainingDays.filter((d) => d.status === 'COMPLETED');
  const lastCompletedDay = completedDays.length > 0 ? completedDays[completedDays.length - 1] : null;
  const latestLog = [...store.workoutLogs].sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0] ?? null;

  // Next workout = first training day after the last completed day, or first uncompleted training day
  let nextDay: WorkoutDay | null = null;
  if (lastCompletedDay) {
    nextDay =
      trainingDays.find((d) => d.dayNumber > lastCompletedDay.dayNumber && d.status !== 'COMPLETED') ??
      trainingDays.find((d) => d.status !== 'COMPLETED') ??
      trainingDays[0] ??
      null;
  } else {
    nextDay = trainingDays.find((d) => d.status !== 'COMPLETED') ?? trainingDays[0] ?? null;
  }

  return {
    currentDayNumber: store.lastViewedDayNumber ?? nextDay?.dayNumber ?? 1,
    lastCompletedDayNumber: lastCompletedDay?.dayNumber ?? null,
    lastCompletedTitle: lastCompletedDay?.title ?? latestLog?.workoutTitle ?? null,
    lastCompletedAt: latestLog?.completedAt ?? null,
    nextWorkoutDayId: nextDay?.id ?? null,
    nextWorkoutDayNumber: nextDay?.dayNumber ?? null,
    nextWorkoutDayName: nextDay?.dayName ?? null,
    nextWorkoutTitle: nextDay?.title ?? null,
    completedWorkoutsInCycle: completedDays.length,
    totalWorkoutsInCycle: trainingDays.length,
    lastActiveAt: store.lastActiveAt ?? new Date().toISOString(),
  };
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function createInitialProfile(): FitnessProfile {
  return {
    id: 'profile_public',
    userId: 'guest_user',
    age: 26,
    biologicalSex: 'MALE',
    genderIdentity: null,
    heightCm: 176,
    currentWeightKg: 75.5,
    targetWeightKg: 79.0,
    bodyFatPercent: 15.5,
    chestCm: 100,
    waistCm: 81,
    hipsCm: 96,
    armsCm: 35.5,
    thighsCm: 56.5,
    experienceLevel: 'INTERMEDIATE',
    primaryGoal: 'MUSCLE_BUILDING',
    secondaryGoals: ['STRENGTH_DEVELOPMENT'],
    gymDaysPerWeek: 4,
    preferredDurationMin: 60,
    availableEquipment: [
      'barbell',
      'dumbbell',
      'cables',
      'machines',
      'bench',
      'squat_rack',
      'pullup_bar',
      'bodyweight',
    ],
    targetMuscleGroups: ['chest', 'back', 'shoulders', 'quads'],
    workoutPreferences: ['compound_focus', 'hypertrophy'],
    dietaryPreferences: ['high_protein', 'budget_friendly'],
    limitations: [],
    limitationNotes: null,
    activityLevel: 'MODERATE',
    assessmentCompleted: true,
  };
}

// ================= WORKOUT ENGINE =================

interface DaySlot {
  pattern?: string;
  muscle?: string;
  preferCompound?: boolean;
  isPrimary?: boolean;
}

interface DayTemplate {
  title: string;
  focusMuscles: string[];
  slots: DaySlot[];
  warmupFocus: string;
  cooldownFocus: string;
}

function chooseSplit(profile: FitnessProfile, preferredSplit?: SplitType): SplitType {
  if (preferredSplit) return preferredSplit;
  if (profile.primaryGoal === 'STRENGTH_DEVELOPMENT' && profile.gymDaysPerWeek >= 3 && profile.gymDaysPerWeek <= 5) {
    return 'STRENGTH';
  }
  if (profile.experienceLevel === 'BEGINNER' && profile.gymDaysPerWeek <= 3) return 'BEGINNER_FULL_BODY';
  if (profile.gymDaysPerWeek <= 3) return 'FULL_BODY';
  if (profile.gymDaysPerWeek === 4) return 'UPPER_LOWER';
  if (profile.gymDaysPerWeek === 5 && profile.experienceLevel !== 'BEGINNER' && profile.workoutPreferences.includes('hypertrophy')) {
    return 'BRO_SPLIT';
  }
  return 'PPL';
}

function getTrainingDayIndices(daysPerWeek: number): number[] {
  switch (daysPerWeek) {
    case 2: return [0, 3];
    case 3: return [0, 2, 4];
    case 4: return [0, 1, 3, 4];
    case 5: return [0, 1, 2, 4, 5];
    case 6:
    case 7: return [0, 1, 2, 3, 4, 5];
    default: return [0, 2, 4];
  }
}

function getExercisesPerSession(durationMin: number, level: ExperienceLevel): number {
  let base = 5;
  if (durationMin <= 35) base = 4;
  else if (durationMin <= 50) base = 5;
  else if (durationMin <= 65) base = 6;
  else if (durationMin <= 95) base = 7;
  else base = 8;
  if (level === 'BEGINNER') return durationMin > 75 ? Math.min(base, 6) : Math.min(base, 5);
  return base;
}

function getPrescription(goal: string, level: ExperienceLevel, isCompound: boolean, isPrimary: boolean) {
  const baseSets = level === 'BEGINNER' ? (isPrimary ? 3 : 2) : isPrimary ? 4 : 3;
  switch (goal) {
    case 'STRENGTH_DEVELOPMENT':
      return isCompound
        ? { sets: level === 'BEGINNER' ? 3 : 4, reps: isPrimary ? '4-6' : '6-8', restSeconds: isPrimary ? 180 : 120, targetRpe: level === 'BEGINNER' ? 'RPE 7' : 'RPE 8-8.5' }
        : { sets: 3, reps: '8-12', restSeconds: 75, targetRpe: 'RPE 7.5-8' };
    case 'FAT_LOSS':
    case 'LEAN_ATHLETIC':
    case 'LEAN_TONED':
      return isCompound
        ? { sets: baseSets, reps: '8-12', restSeconds: 75, targetRpe: 'RPE 7.5-8' }
        : { sets: 3, reps: '12-15', restSeconds: 60, targetRpe: 'RPE 8' };
    case 'GLUTE_DEVELOPMENT':
      return isCompound
        ? { sets: level === 'BEGINNER' ? 3 : 4, reps: '8-12', restSeconds: 105, targetRpe: 'RPE 8' }
        : { sets: 3, reps: '12-15', restSeconds: 60, targetRpe: 'RPE 8.5' };
    case 'MUSCLE_BUILDING':
    case 'MUSCLE_DEFINITION':
      return isCompound
        ? { sets: level === 'BEGINNER' ? 3 : 4, reps: isPrimary ? '6-10' : '8-12', restSeconds: isPrimary ? 120 : 90, targetRpe: level === 'BEGINNER' ? 'RPE 7-7.5' : 'RPE 8-9' }
        : { sets: 3, reps: '10-15', restSeconds: 60, targetRpe: 'RPE 8.5-9' };
    default:
      return isCompound
        ? { sets: 3, reps: '8-12', restSeconds: 90, targetRpe: 'RPE 7-8' }
        : { sets: level === 'BEGINNER' ? 2 : 3, reps: '12-15', restSeconds: 60, targetRpe: 'RPE 7.5' };
  }
}

function buildTemplates(split: SplitType, count: number, primaryGoal: string): DayTemplate[] {
  const glute = primaryGoal === 'GLUTE_DEVELOPMENT';
  const fullBodyA: DayTemplate = {
    title: glute ? 'Full Body A — Glute & Push Focus' : 'Full Body A — Squat & Push Focus',
    focusMuscles: glute ? ['glutes', 'quads', 'chest', 'back', 'core'] : ['quads', 'chest', 'back', 'shoulders', 'core'],
    warmupFocus: '5 min brisk incline walk or bike + hip circles, thoracic openers, and 2 light ramp-up sets on your first lift.',
    cooldownFocus: '5 min slow breathing + hip flexor, chest doorway, and hamstring stretches (30s each side).',
    slots: glute
      ? [
          { pattern: 'glute_bridge', muscle: 'glutes', preferCompound: true, isPrimary: true },
          { pattern: 'knee_dominant', muscle: 'quads', preferCompound: true, isPrimary: true },
          { pattern: 'horizontal_push', muscle: 'chest', preferCompound: true },
          { pattern: 'horizontal_pull', muscle: 'back', preferCompound: true },
          { pattern: 'glute_isolation', muscle: 'glutes', preferCompound: false },
          { pattern: 'core', muscle: 'core', preferCompound: false },
        ]
      : [
          { pattern: 'knee_dominant', muscle: 'quads', preferCompound: true, isPrimary: true },
          { pattern: 'horizontal_push', muscle: 'chest', preferCompound: true, isPrimary: true },
          { pattern: 'horizontal_pull', muscle: 'back', preferCompound: true },
          { pattern: 'shoulder_isolation', muscle: 'shoulders', preferCompound: false },
          { pattern: 'arm_isolation', muscle: 'triceps', preferCompound: false },
          { pattern: 'core', muscle: 'core', preferCompound: false },
        ],
  };
  const fullBodyB: DayTemplate = {
    title: glute ? 'Full Body B — Posterior Chain & Pull' : 'Full Body B — Hinge & Pull Focus',
    focusMuscles: ['hamstrings', 'glutes', 'back', 'shoulders', 'biceps'],
    warmupFocus: '5 min rowing/cycling + glute bridges, band pull-aparts, and shoulder dislocates.',
    cooldownFocus: '5 min stretching for lats, hamstrings, glutes, and forearms.',
    slots: [
      { pattern: 'hip_hinge', muscle: 'hamstrings', preferCompound: true, isPrimary: true },
      { pattern: 'vertical_pull', muscle: 'back', preferCompound: true, isPrimary: true },
      { pattern: 'vertical_push', muscle: 'shoulders', preferCompound: true },
      { pattern: 'glute_bridge', muscle: 'glutes', preferCompound: true },
      { pattern: 'arm_isolation', muscle: 'biceps', preferCompound: false },
      { pattern: 'core', muscle: 'core', preferCompound: false },
    ],
  };
  const fullBodyC: DayTemplate = {
    title: 'Full Body C — Athletic Unilateral & Balance',
    focusMuscles: ['quads', 'glutes', 'chest', 'back', 'shoulders', 'core'],
    warmupFocus: '5 min light cardio + bodyweight lunges, scapular push-ups, and ankle mobility.',
    cooldownFocus: '5 min quad, calf, upper-back, and chest stretches.',
    slots: [
      { pattern: 'knee_dominant', muscle: 'quads', preferCompound: true, isPrimary: true },
      { pattern: 'horizontal_pull', muscle: 'back', preferCompound: true, isPrimary: true },
      { pattern: 'horizontal_push', muscle: 'chest', preferCompound: true },
      { pattern: 'rear_delt', muscle: 'shoulders', preferCompound: false },
      { pattern: 'calf_isolation', muscle: 'calves', preferCompound: false },
      { pattern: 'core', muscle: 'core', preferCompound: false },
    ],
  };
  const upperA: DayTemplate = {
    title: 'Upper Body A — Push & Pull Strength',
    focusMuscles: ['chest', 'back', 'shoulders', 'biceps', 'triceps'],
    warmupFocus: '5 min light cardio + arm circles, band pull-aparts, and 2 ramp-up sets on first press.',
    cooldownFocus: '5 min doorway chest stretch, lat stretch, and tricep stretch.',
    slots: [
      { pattern: 'horizontal_push', muscle: 'chest', preferCompound: true, isPrimary: true },
      { pattern: 'horizontal_pull', muscle: 'back', preferCompound: true, isPrimary: true },
      { pattern: 'vertical_push', muscle: 'shoulders', preferCompound: true },
      { pattern: 'vertical_pull', muscle: 'back', preferCompound: true },
      { pattern: 'shoulder_isolation', muscle: 'shoulders', preferCompound: false },
      { pattern: 'arm_isolation', muscle: 'triceps', preferCompound: false },
      { pattern: 'arm_isolation', muscle: 'biceps', preferCompound: false },
    ],
  };
  const upperB: DayTemplate = {
    title: 'Upper Body B — Vertical & Hypertrophy',
    focusMuscles: ['back', 'chest', 'shoulders', 'biceps', 'triceps'],
    warmupFocus: '5 min light cardio + scapular retractions and shoulder external rotations.',
    cooldownFocus: '5 min thoracic stretch + wrist and chest mobility.',
    slots: [
      { pattern: 'vertical_pull', muscle: 'back', preferCompound: true, isPrimary: true },
      { pattern: 'horizontal_push', muscle: 'chest', preferCompound: true, isPrimary: true },
      { pattern: 'horizontal_pull', muscle: 'back', preferCompound: true },
      { pattern: 'chest_isolation', muscle: 'chest', preferCompound: false },
      { pattern: 'rear_delt', muscle: 'shoulders', preferCompound: false },
      { pattern: 'arm_isolation', muscle: 'biceps', preferCompound: false },
      { pattern: 'arm_isolation', muscle: 'triceps', preferCompound: false },
    ],
  };
  const lowerA: DayTemplate = {
    title: glute ? 'Lower Body A — Glutes & Quads' : 'Lower Body A — Quad Dominant & Core',
    focusMuscles: ['quads', 'glutes', 'hamstrings', 'calves', 'core'],
    warmupFocus: '5 min cycling/incline walk + 90/90 hip switches, glute bridges, and 2 light squat ramp-up sets.',
    cooldownFocus: '5 min kneeling hip-flexor, figure-4 glute, and calf stretches.',
    slots: glute
      ? [
          { pattern: 'glute_bridge', muscle: 'glutes', preferCompound: true, isPrimary: true },
          { pattern: 'knee_dominant', muscle: 'quads', preferCompound: true, isPrimary: true },
          { pattern: 'hip_hinge', muscle: 'hamstrings', preferCompound: true },
          { pattern: 'glute_isolation', muscle: 'glutes', preferCompound: false },
          { pattern: 'calf_isolation', muscle: 'calves', preferCompound: false },
          { pattern: 'core', muscle: 'core', preferCompound: false },
        ]
      : [
          { pattern: 'knee_dominant', muscle: 'quads', preferCompound: true, isPrimary: true },
          { pattern: 'hip_hinge', muscle: 'hamstrings', preferCompound: true, isPrimary: true },
          { pattern: 'knee_dominant', muscle: 'quads', preferCompound: true },
          { pattern: 'quad_isolation', muscle: 'quads', preferCompound: false },
          { pattern: 'calf_isolation', muscle: 'calves', preferCompound: false },
          { pattern: 'core', muscle: 'core', preferCompound: false },
        ],
  };
  const lowerB: DayTemplate = {
    title: glute ? 'Lower Body B — Posterior Chain & Glute Sculpt' : 'Lower Body B — Posterior Chain & Glutes',
    focusMuscles: ['hamstrings', 'glutes', 'quads', 'calves', 'core'],
    warmupFocus: '5 min incline walk + leg swings, bodyweight hinges, and glute activation.',
    cooldownFocus: '5 min hamstring, adductor, and lower-back stretches.',
    slots: [
      { pattern: 'hip_hinge', muscle: 'hamstrings', preferCompound: true, isPrimary: true },
      { pattern: 'glute_bridge', muscle: 'glutes', preferCompound: true, isPrimary: true },
      { pattern: 'knee_dominant', muscle: 'quads', preferCompound: true },
      { pattern: 'hamstring_isolation', muscle: 'hamstrings', preferCompound: false },
      { pattern: 'glute_isolation', muscle: 'glutes', preferCompound: false },
      { pattern: 'core', muscle: 'core', preferCompound: false },
    ],
  };
  const pushDay: DayTemplate = {
    title: 'Push — Chest, Shoulders & Triceps',
    focusMuscles: ['chest', 'shoulders', 'triceps'],
    warmupFocus: '5 min light cardio + shoulder circles, wall slides, and 2 progressive warm-up sets.',
    cooldownFocus: '5 min pectoral doorway stretch, shoulder stretch, and tricep stretch.',
    slots: [
      { pattern: 'horizontal_push', muscle: 'chest', preferCompound: true, isPrimary: true },
      { pattern: 'vertical_push', muscle: 'shoulders', preferCompound: true, isPrimary: true },
      { pattern: 'horizontal_push', muscle: 'chest', preferCompound: true },
      { pattern: 'shoulder_isolation', muscle: 'shoulders', preferCompound: false },
      { pattern: 'chest_isolation', muscle: 'chest', preferCompound: false },
      { pattern: 'arm_isolation', muscle: 'triceps', preferCompound: false },
      { pattern: 'arm_isolation', muscle: 'triceps', preferCompound: false },
    ],
  };
  const pullDay: DayTemplate = {
    title: 'Pull — Back, Rear Delts & Biceps',
    focusMuscles: ['back', 'shoulders', 'biceps', 'core'],
    warmupFocus: '5 min rowing/bike + band pull-aparts and light pulldown warm-up.',
    cooldownFocus: '5 min overhead lat stretch and thoracic rotation.',
    slots: [
      { pattern: 'vertical_pull', muscle: 'back', preferCompound: true, isPrimary: true },
      { pattern: 'horizontal_pull', muscle: 'back', preferCompound: true, isPrimary: true },
      { pattern: 'horizontal_pull', muscle: 'back', preferCompound: true },
      { pattern: 'rear_delt', muscle: 'shoulders', preferCompound: false },
      { pattern: 'arm_isolation', muscle: 'biceps', preferCompound: false },
      { pattern: 'arm_isolation', muscle: 'biceps', preferCompound: false },
      { pattern: 'core', muscle: 'core', preferCompound: false },
    ],
  };
  const broShoulders: DayTemplate = {
    title: 'Shoulders, Arms & Core',
    focusMuscles: ['shoulders', 'biceps', 'triceps', 'core'],
    warmupFocus: '5 min light cardio + rotator cuff band warm-up.',
    cooldownFocus: '5 min deltoid, forearm, and core stretches.',
    slots: [
      { pattern: 'vertical_push', muscle: 'shoulders', preferCompound: true, isPrimary: true },
      { pattern: 'shoulder_isolation', muscle: 'shoulders', preferCompound: false, isPrimary: true },
      { pattern: 'rear_delt', muscle: 'shoulders', preferCompound: false },
      { pattern: 'arm_isolation', muscle: 'biceps', preferCompound: false },
      { pattern: 'arm_isolation', muscle: 'triceps', preferCompound: false },
      { pattern: 'core', muscle: 'core', preferCompound: false },
    ],
  };

  switch (split) {
    case 'BEGINNER_FULL_BODY':
    case 'FULL_BODY':
      return [fullBodyA, fullBodyB, fullBodyC].slice(0, Math.max(2, count));
    case 'UPPER_LOWER':
      return [upperA, lowerA, upperB, lowerB].slice(0, count);
    case 'STRENGTH':
      return count <= 3 ? [fullBodyA, fullBodyB, fullBodyC].slice(0, count) : [upperA, lowerA, upperB, lowerB, fullBodyC].slice(0, count);
    case 'BRO_SPLIT':
      return [{ ...pushDay, title: 'Chest & Triceps Hypertrophy' }, { ...pullDay, title: 'Back & Biceps Thickness' }, lowerA, broShoulders, lowerB].slice(0, count);
    case 'PPL':
      if (count === 5) return [pushDay, pullDay, lowerA, upperA, lowerB];
      if (count >= 6) return [pushDay, pullDay, lowerA, pushDay, pullDay, lowerB];
      return [pushDay, pullDay, lowerA].slice(0, count);
    default:
      return [fullBodyA, fullBodyB, fullBodyC].slice(0, count);
  }
}

function difficultyRank(level: ExperienceLevel): number {
  return level === 'BEGINNER' ? 1 : level === 'INTERMEDIATE' ? 2 : 3;
}

function pickExercise(
  slot: DaySlot,
  all: Exercise[],
  usedToday: Set<string>,
  usedWeek: Set<string>,
  profile: FitnessProfile
): Exercise | null {
  const userEq = new Set(profile.availableEquipment.length ? profile.availableEquipment.map((e) => e.toLowerCase()) : ['bodyweight']);
  userEq.add('bodyweight');
  const limits = new Set(profile.limitations.filter((l) => l !== 'none').map((l) => l.toLowerCase()));
  const targets = new Set(profile.targetMuscleGroups.map((m) => m.toLowerCase()));
  const userRank = difficultyRank(profile.experienceLevel);

  const scored = all
    .filter((ex) => !usedToday.has(ex.id))
    .map((ex) => {
      if (ex.contraindications.some((c) => limits.has(c.toLowerCase()))) return { ex, score: -1000 };
      if (ex.equipment.length > 0 && !ex.equipment.some((eq) => userEq.has(eq.toLowerCase()))) return { ex, score: -500 };

      let score = 0;
      if (slot.pattern && ex.movementPattern === slot.pattern) score += 50;
      if (slot.muscle && ex.primaryMuscle.toLowerCase() === slot.muscle.toLowerCase()) score += 40;
      else if (slot.muscle && ex.secondaryMuscles.includes(slot.muscle.toLowerCase())) score += 12;
      if (slot.preferCompound !== undefined && ex.isCompound === slot.preferCompound) score += 15;

      const exRank = difficultyRank(ex.difficulty);
      if (exRank > userRank) score -= (exRank - userRank) * 28;
      else if (exRank === userRank) score += 10;

      if (targets.has(ex.primaryMuscle.toLowerCase())) score += 8;
      if (usedWeek.has(ex.id)) score -= 18;
      if (ex.source === 'SEED') score += 6;
      return { ex, score };
    })
    .filter((i) => i.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored[0]?.ex ?? null;
}

function getLocalTodayNum(): number {
  const d = new Date().getDay();
  return d === 0 ? 7 : d;
}

function pickSpacedLocalDayNumbers(openDayNumbers: number[], desiredCount: number): number[] {
  const n = openDayNumbers.length;
  if (n === 0 || desiredCount <= 0) return [];
  if (n === 7 && openDayNumbers[0] === 1) {
    return getTrainingDayIndices(desiredCount).map((i) => i + 1);
  }
  const count = Math.min(desiredCount, n);
  if (count >= n) return [...openDayNumbers];
  if (count === 1) return [openDayNumbers[0]];
  const restCount = n - count;
  const restIndices = new Set<number>();
  for (let r = 0; r < restCount; r++) {
    let idx = Math.floor(((r + 1) * n) / (restCount + 1));
    if (idx <= 0) idx = 1;
    if (idx >= n) idx = n - 1;
    while (restIndices.has(idx) && idx < n - 1) idx++;
    while (restIndices.has(idx) && idx > 1) idx--;
    restIndices.add(idx);
  }
  return openDayNumbers.filter((_, i) => !restIndices.has(i));
}

function chooseSplitForLocalCount(
  profile: FitnessProfile,
  trainingCount: number,
  preferredSplit?: SplitType
): SplitType {
  if (trainingCount <= 2) {
    return profile.experienceLevel === 'BEGINNER' ? 'BEGINNER_FULL_BODY' : 'FULL_BODY';
  }
  if (preferredSplit) return preferredSplit;
  return chooseSplit({ ...profile, gymDaysPerWeek: trainingCount });
}

function generatePlanObject(
  profile: FitnessProfile,
  allExercises: Exercise[],
  preferredSplit?: SplitType,
  requestedStartDayNumber?: number
): WorkoutPlan {
  const startDay = Math.max(1, Math.min(7, requestedStartDayNumber ?? getLocalTodayNum()));
  const weekDayNums: number[] = [];
  for (let d = startDay; d <= 7; d++) weekDayNums.push(d);

  const trainingNums = pickSpacedLocalDayNumbers(weekDayNums, profile.gymDaysPerWeek);
  const trainingSet = new Set(trainingNums);
  const fittedCount = trainingNums.length;

  const split = chooseSplitForLocalCount(profile, fittedCount, preferredSplit);
  const perSession = getExercisesPerSession(profile.preferredDurationMin, profile.experienceLevel);
  const templates = buildTemplates(split, Math.max(1, fittedCount), profile.primaryGoal);

  const splitLabels: Record<SplitType, string> = {
    BEGINNER_FULL_BODY: 'Beginner Full-Body Foundation',
    FULL_BODY: 'Full-Body Athletic Split',
    UPPER_LOWER: 'Upper / Lower Split',
    PPL: 'Push / Pull / Legs Split',
    BRO_SPLIT: 'Targeted Hypertrophy Split',
    STRENGTH: 'Strength Progression Program',
  };

  const limitList = profile.limitations.filter((l) => l !== 'none');
  const planId = uid('plan');
  const usedWeek = new Set<string>();
  let tIdx = 0;

  const days: WorkoutDay[] = weekDayNums.map((dayNumber) => {
    const dayName = WEEKDAYS[(dayNumber - 1) % 7];
    const dayId = uid('day');
    if (!trainingSet.has(dayNumber)) {
      return {
        id: dayId,
        planId,
        dayNumber,
        dayName,
        title: 'Active Recovery & Mobility',
        isRestDay: true,
        status: 'SCHEDULED',
        originalDayName: null,
        isExtendedDay: false,
        focusMuscles: [],
        warmupNotes: 'Optional 15–30 min brisk walk to boost circulation and reduce soreness.',
        cooldownNotes: '10 min gentle hip, thoracic, and hamstring mobility.',
        recoveryNotes: 'Muscle grows during recovery. Hit your protein target, hydrate well, and get 7–9 hours of sleep.',
        estimatedMinutes: 20,
        exercises: [],
      };
    }

    const tmpl = templates[tIdx % templates.length];
    tIdx++;
    const usedToday = new Set<string>();
    const dayExercises: WorkoutDayExercise[] = [];

    for (const slot of tmpl.slots.slice(0, perSession)) {
      const ex = pickExercise(slot, allExercises, usedToday, usedWeek, profile);
      if (!ex) continue;
      usedToday.add(ex.id);
      usedWeek.add(ex.id);
      const rx = getPrescription(profile.primaryGoal, profile.experienceLevel, ex.isCompound, Boolean(slot.isPrimary));
      dayExercises.push({
        id: uid('wde'),
        workoutDayId: dayId,
        exerciseId: ex.id,
        orderIndex: dayExercises.length,
        sets: rx.sets,
        reps: rx.reps,
        restSeconds: rx.restSeconds,
        targetRpe: rx.targetRpe,
        notes: ex.cues[0] || 'Control tempo and use full range of motion.',
        exercise: ex,
      });
    }

    return {
      id: dayId,
      planId,
      dayNumber,
      dayName,
      title: tmpl.title,
      isRestDay: false,
      status: 'SCHEDULED',
      originalDayName: null,
      isExtendedDay: false,
      focusMuscles: tmpl.focusMuscles,
      warmupNotes: tmpl.warmupFocus,
      cooldownNotes: tmpl.cooldownFocus,
      recoveryNotes: null,
      estimatedMinutes: profile.preferredDurationMin,
      exercises: dayExercises,
    };
  });

  const windowLabel = startDay === 1 ? 'Mon–Sun' : `${WEEKDAYS[startDay - 1].slice(0, 3)}–Sun`;

  return {
    id: planId,
    userId: 'guest_user',
    name: `${splitLabels[split]} (${windowLabel} · ${fittedCount} ${fittedCount === 1 ? 'Workout' : 'Workouts'})`,
    splitType: split,
    description: `Tailored for your ${profile.experienceLevel.toLowerCase()} level and ${profile.primaryGoal.replace(/_/g, ' ').toLowerCase()} goal within ~${profile.preferredDurationMin} min/session.${startDay > 1 ? ` Calendar-aligned from ${WEEKDAYS[startDay - 1]} through Sunday.` : ''}${limitList.length ? ` Joint-safe substitutions applied for: ${limitList.join(', ')}.` : ''}`,
    goal: profile.primaryGoal,
    experienceLevel: profile.experienceLevel,
    daysPerWeek: profile.gymDaysPerWeek,
    durationMin: profile.preferredDurationMin,
    skippedDaysCount: 0,
    cycleLengthDays: days.length,
    recoveryGuidance:
      profile.experienceLevel === 'BEGINNER'
        ? 'Rest at least 48 hours between full-body sessions, sleep 7–9 hours, and keep 2–3 reps in reserve (RPE 7–8) while tendons adapt.'
        : profile.experienceLevel === 'INTERMEDIATE'
        ? 'Prioritize 7–9 hours of sleep, 1.6–2.2g protein/kg bodyweight, and take a lighter deload week (30–40% fewer sets) every 5–6 weeks.'
        : 'Manage systemic fatigue by keeping primary compounds at RPE 8–8.5, separating heavy axial-loaded days, and deloading every 4–5 weeks.',
    progressionStrategy:
      profile.primaryGoal === 'STRENGTH_DEVELOPMENT'
        ? 'Linear / Double Progression: Once all target sets hit the top of the rep range cleanly (RPE ≤ 8.5), add 2.5 kg (upper) or 5 kg (lower).'
        : 'Double Progression: Stay at the same weight until every set reaches the top of the rep range with clean form, then add 1–2.5 kg and rebuild.',
    isActive: true,
    createdAt: new Date().toISOString(),
    days,
  };
}

function refitRemainingDaysLocal(
  plan: WorkoutPlan,
  profile: FitnessProfile,
  allExercises: Exercise[],
  pivotDay: WorkoutDay,
  mode: 'skip' | 'unskip'
): { shiftedToDayNumber: number; remainingTrainingDays: number; message: string } {
  plan.days = plan.days.filter((d) => d.dayNumber >= 1 && d.dayNumber <= 7);

  if (mode === 'skip') {
    pivotDay.status = 'SKIPPED';
    pivotDay.isRestDay = true;
    pivotDay.isExtendedDay = false;
    pivotDay.title = 'Skipped — Week Adapted to Sunday';
    pivotDay.focusMuscles = [];
    pivotDay.estimatedMinutes = 0;
    pivotDay.exercises = [];
  } else {
    pivotDay.status = 'SCHEDULED';
  }

  const completedCount = plan.days.filter((d) => d.status === 'COMPLETED').length;
  const skippedCount = plan.days.filter((d) => d.status === 'SKIPPED').length;
  const openDays = plan.days.filter((d) => {
    if (d.status === 'COMPLETED' || d.status === 'SKIPPED') return false;
    return mode === 'skip' ? d.dayNumber > pivotDay.dayNumber : d.dayNumber >= pivotDay.dayNumber;
  });

  const earlierWorkouts = plan.days.filter(
    (d) => d.status === 'SCHEDULED' && !d.isRestDay && !openDays.some((o) => o.id === d.id)
  );

  const targetWeekly = plan.daysPerWeek === 7 ? 6 : plan.daysPerWeek;
  const desiredRemaining = Math.max(0, targetWeekly - (completedCount + earlierWorkouts.length));
  const fitCount = Math.min(desiredRemaining, openDays.length);
  const chosenNums = new Set(
    pickSpacedLocalDayNumbers(
      openDays.map((d) => d.dayNumber),
      fitCount
    )
  );

  const adaptedSplit = fitCount > 0 ? chooseSplitForLocalCount(profile, fitCount) : plan.splitType;
  const perSession = getExercisesPerSession(profile.preferredDurationMin, profile.experienceLevel);
  const templates = buildTemplates(adaptedSplit, Math.max(1, fitCount), profile.primaryGoal);
  const usedWeek = new Set<string>();
  let tIdx = 0;

  for (const day of openDays) {
    if (!chosenNums.has(day.dayNumber)) {
      day.isRestDay = true;
      day.status = 'SCHEDULED';
      day.title = 'Active Recovery & Mobility';
      day.focusMuscles = [];
      day.estimatedMinutes = 20;
      day.exercises = [];
      continue;
    }

    const tmpl = templates[tIdx % templates.length];
    tIdx++;
    const usedToday = new Set<string>();
    const dayExercises: WorkoutDayExercise[] = [];
    for (const slot of tmpl.slots.slice(0, perSession)) {
      const ex = pickExercise(slot, allExercises, usedToday, usedWeek, profile);
      if (!ex) continue;
      usedToday.add(ex.id);
      usedWeek.add(ex.id);
      const rx = getPrescription(profile.primaryGoal, profile.experienceLevel, ex.isCompound, Boolean(slot.isPrimary));
      dayExercises.push({
        id: uid('wde'),
        workoutDayId: day.id,
        exerciseId: ex.id,
        orderIndex: dayExercises.length,
        sets: rx.sets,
        reps: rx.reps,
        restSeconds: rx.restSeconds,
        targetRpe: rx.targetRpe,
        notes: ex.cues[0] || 'Control tempo and use full range of motion.',
        exercise: ex,
      });
    }
    day.isRestDay = false;
    day.status = 'SCHEDULED';
    day.title = tmpl.title;
    day.focusMuscles = tmpl.focusMuscles;
    day.warmupNotes = tmpl.warmupFocus;
    day.cooldownNotes = tmpl.cooldownFocus;
    day.recoveryNotes = null;
    day.estimatedMinutes = profile.preferredDurationMin;
    day.exercises = dayExercises;
  }

  plan.skippedDaysCount = skippedCount;
  plan.cycleLengthDays = plan.days.length;
  plan.splitType = adaptedSplit;

  const nextTrainingDay = openDays.find((d) => !d.isRestDay) ?? openDays[0] ?? pivotDay;
  const msg =
    mode === 'skip'
      ? fitCount > 0
        ? `Skipped ${pivotDay.dayName}. Automatically adapted remaining days through Sunday into a ${fitCount}-day workout plan.`
        : `Skipped ${pivotDay.dayName}. No days remain before Sunday.`
      : `Restored ${pivotDay.dayName} and re-fitted ${fitCount} workout${fitCount === 1 ? '' : 's'} through Sunday.`;

  if (mode === 'skip') {
    pivotDay.recoveryNotes = msg;
  }

  return {
    shiftedToDayNumber: nextTrainingDay.dayNumber,
    remainingTrainingDays: fitCount,
    message: msg,
  };
}

// ================= NUTRITION ENGINE =================

const AFFORDABLE_FOODS = [
  { name: 'Whole Eggs', serving: '2 large eggs', calories: 145, proteinG: 12, carbsG: 1, fatG: 10, category: 'protein', tags: ['vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Chicken Breast (skinless)', serving: '150g cooked', calories: 248, proteinG: 46, carbsG: 0, fatG: 5, category: 'protein', tags: ['high_protein', 'gluten_free', 'dairy_free', 'halal', 'budget_friendly'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Canned Tuna in Water', serving: '1 can (120g drained)', calories: 130, proteinG: 28, carbsG: 0, fatG: 1, category: 'protein', tags: ['high_protein', 'gluten_free', 'dairy_free', 'budget_friendly'], bestFor: ['cutting', 'maintenance'] },
  { name: 'Plain Greek Yogurt (2%)', serving: '200g cup', calories: 146, proteinG: 20, carbsG: 8, fatG: 4, category: 'protein', tags: ['vegetarian', 'gluten_free', 'high_protein', 'budget_friendly'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Firm Tofu', serving: '150g', calories: 135, proteinG: 15, carbsG: 3, fatG: 7, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free', 'budget_friendly'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Cooked Lentils', serving: '1 cup (200g)', calories: 230, proteinG: 18, carbsG: 40, fatG: 1, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free', 'budget_friendly'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Lean Ground Beef (90/10)', serving: '150g cooked', calories: 325, proteinG: 38, carbsG: 0, fatG: 18, category: 'protein', tags: ['high_protein', 'gluten_free', 'dairy_free', 'halal'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Cottage Cheese (Low-Fat)', serving: '200g', calories: 165, proteinG: 24, carbsG: 7, fatG: 4, category: 'protein', tags: ['vegetarian', 'gluten_free', 'high_protein', 'budget_friendly'], bestFor: ['cutting', 'maintenance'] },
  { name: 'Rolled Oats', serving: '80g dry (~1 cup)', calories: 305, proteinG: 11, carbsG: 54, fatG: 5, category: 'carb', tags: ['vegan', 'vegetarian', 'dairy_free', 'budget_friendly'], bestFor: ['bulking', 'maintenance', 'cutting'] },
  { name: 'White or Brown Rice', serving: '1 cup cooked (180g)', calories: 230, proteinG: 4, carbsG: 50, fatG: 1, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Potatoes (Boiled or Baked)', serving: '250g medium', calories: 215, proteinG: 5, carbsG: 49, fatG: 0, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], bestFor: ['cutting', 'maintenance', 'bulking'] },
  { name: 'Bananas', serving: '1 large banana', calories: 120, proteinG: 1, carbsG: 31, fatG: 0, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], bestFor: ['bulking', 'maintenance', 'cutting'] },
  { name: 'Natural Peanut Butter', serving: '2 tbsp (32g)', calories: 190, proteinG: 7, carbsG: 7, fatG: 16, category: 'fat', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], bestFor: ['bulking'] },
  { name: 'Frozen Mixed Vegetables & Broccoli', serving: '2 cups (180g)', calories: 65, proteinG: 4, carbsG: 12, fatG: 0, category: 'produce', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], bestFor: ['cutting', 'maintenance', 'bulking'] },
];

const ACTIVITY_MULT: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};

function computeNutrition(profile: FitnessProfile) {
  const sexOffset = profile.biologicalSex === 'MALE' ? 5 : -161;
  const bmr = Math.round(10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age + sexOffset);
  const tdee = Math.round(bmr * (ACTIVITY_MULT[profile.activityLevel] ?? 1.55));

  let calorieDelta = 0;
  let phase: 'bulking' | 'cutting' | 'maintenance' = 'maintenance';
  let proteinMult = 1.8;
  let fatRatio = 0.27;

  if (profile.primaryGoal === 'MUSCLE_BUILDING') {
    calorieDelta = 300; phase = 'bulking'; proteinMult = 2.0; fatRatio = 0.25;
  } else if (profile.primaryGoal === 'STRENGTH_DEVELOPMENT' || profile.primaryGoal === 'GLUTE_DEVELOPMENT') {
    calorieDelta = 200; phase = 'bulking'; proteinMult = 2.0; fatRatio = 0.26;
  } else if (profile.primaryGoal === 'FAT_LOSS') {
    calorieDelta = -450; phase = 'cutting'; proteinMult = 2.1; fatRatio = 0.26;
  } else if (['MUSCLE_DEFINITION', 'LEAN_ATHLETIC', 'LEAN_TONED'].includes(profile.primaryGoal)) {
    calorieDelta = -200; phase = 'cutting'; proteinMult = 2.0; fatRatio = 0.27;
  }

  const minCals = profile.biologicalSex === 'MALE' ? 1500 : 1250;
  const dailyCalories = Math.max(minCals, Math.round((tdee + calorieDelta) / 10) * 10);
  const proteinG = Math.round(profile.currentWeightKg * proteinMult);
  const fatG = Math.round((dailyCalories * fatRatio) / 9);
  const carbsG = Math.round(Math.max(100, dailyCalories - proteinG * 4 - fatG * 9) / 4);
  const actualTotalKcal = Math.max(1, proteinG * 4 + carbsG * 4 + fatG * 9);
  const proteinPct = Math.round(((proteinG * 4) / actualTotalKcal) * 100);
  const fatPct = Math.round(((fatG * 9) / actualTotalKcal) * 100);
  const carbsPct = Math.max(0, 100 - proteinPct - fatPct);
  const hydrationLiters = Math.round(((profile.currentWeightKg * 35 + (profile.preferredDurationMin / 60) * 500) / 1000) * 10) / 10;

  const targets: NutritionTargets = {
    bmr,
    tdee,
    dailyCalories,
    calorieDelta,
    phase,
    proteinG,
    carbsG,
    fatG,
    hydrationLiters,
    macroPercentages: {
      protein: proteinPct,
      carbs: carbsPct,
      fat: fatPct,
    },
  };

  const prefs = new Set(profile.dietaryPreferences.map((p) => p.toLowerCase()));
  const filteredFoods = AFFORDABLE_FOODS.filter((f) => {
    if (prefs.has('vegan') && !f.tags.includes('vegan')) return false;
    if (prefs.has('vegetarian') && !f.tags.includes('vegetarian')) return false;
    if (prefs.has('dairy_free') && !f.tags.includes('dairy_free')) return false;
    if (prefs.has('gluten_free') && !f.tags.includes('gluten_free')) return false;
    if (prefs.has('halal') && f.category === 'protein' && !f.tags.includes('halal') && !f.tags.includes('vegetarian')) return false;
    return true;
  });

  const plant = prefs.has('vegan') || prefs.has('vegetarian');
  const dairyFree = prefs.has('dairy_free') || prefs.has('vegan');

  return {
    disclaimer:
      'Educational Guidance Only: These calorie, macro, and hydration estimates are calculated using general sports nutrition equations for educational purposes and are not medical advice or clinical prescriptions.',
    profileSummary: {
      primaryGoal: profile.primaryGoal,
      currentWeightKg: profile.currentWeightKg,
      targetWeightKg: profile.targetWeightKg ?? null,
      dietaryPreferences: profile.dietaryPreferences,
    },
    targets,
    mealSuggestions: [
      {
        meal: 'Breakfast',
        title: plant
          ? 'High-Protein Overnight Oats & Plant Shake'
          : dairyFree
          ? 'Rolled Oats, Banana & 3 Whole Eggs'
          : 'Protein Oats with Eggs or Greek Yogurt',
        description: plant
          ? 'Rolled oats cooked with plant milk, chia seeds, banana, peanut butter, and plant protein.'
          : dairyFree
          ? 'Rolled oats cooked in water/almond milk with banana & cinnamon paired with 3 whole eggs.'
          : 'Rolled oats with banana & cinnamon paired with 2–3 whole eggs or 200g plain Greek yogurt.',
        approxMacros: { calories: Math.round(dailyCalories * 0.25), proteinG: Math.round(proteinG * 0.25) },
      },
      {
        meal: 'Lunch',
        title: plant ? 'Crispy Tofu, Lentil & Rice Power Bowl' : 'Grilled Chicken, Rice & Roasted Veggies',
        description: plant
          ? 'Seasoned pan-seared tofu, cooked lentils, steamed rice, mixed greens, and olive oil.'
          : 'Chicken breast (or canned tuna), rice or boiled potatoes, broccoli, and 1 tbsp olive oil.',
        approxMacros: { calories: Math.round(dailyCalories * 0.32), proteinG: Math.round(proteinG * 0.32) },
      },
      {
        meal: 'Dinner',
        title: plant ? 'Chickpea & Tofu Stir-Fry with Potatoes' : 'Lean Beef / Fish, Potatoes & Big Salad',
        description: plant
          ? 'Hearty vegetable stir-fry with tofu, roasted baby potatoes, garlic, and sesame-ginger sauce.'
          : 'Lean beef, eggs, or baked fish with baked potatoes (high satiety) or pasta and greens.',
        approxMacros: { calories: Math.round(dailyCalories * 0.30), proteinG: Math.round(proteinG * 0.30) },
      },
      {
        meal: 'Snack / Post-Workout',
        title: plant || dairyFree ? 'Banana, Peanut Butter & Roasted Edamame / Eggs' : 'Greek Yogurt / Cottage Cheese & Fruit Bowl',
        description:
          phase === 'bulking'
            ? 'Add granola, honey, or peanut butter for easy extra calories.'
            : 'Focus on high-protein, high-volume fruit to stay full between meals.',
        approxMacros: { calories: Math.round(dailyCalories * 0.13), proteinG: Math.round(proteinG * 0.13) },
      },
    ],
    bulkingFoods: filteredFoods.filter((f) => f.bestFor.includes('bulking')),
    cuttingFoods: filteredFoods.filter((f) => f.bestFor.includes('cutting')),
    preWorkoutTips: [
      'Eat 60–120 minutes before training: combine easy-to-digest carbs (banana, oats, rice, toast) with 20–30g lean protein.',
      'Keep fat and heavy fiber modest right before lifting to avoid sluggish digestion.',
      'Drink 400–500 ml of water with a pinch of electrolytes 30–60 minutes before stepping into the gym.',
    ],
    postWorkoutTips: [
      'Aim for 25–40g of quality protein within 1–3 hours after training to support muscle protein synthesis.',
      'Pair post-workout protein with carbohydrates (rice, potatoes, fruit, oats) to replenish glycogen.',
      'Total daily protein and calorie consistency matters far more than hitting an exact 30-minute window.',
    ],
    hydrationReminders: [
      `Daily baseline target: ~${hydrationLiters} L (${Math.round(hydrationLiters * 4)} glasses) — increase on hot or high-sweat days.`,
      'Start your morning with 400–500 ml of water before coffee.',
      'Sip 150–250 ml every 15–20 minutes during workouts.',
    ],
  };
}

// ================= STORE INIT & PERSISTENCE =================

function createDefaultStore(
  account: { id: string; email: string; fullName: string; isGuest: boolean } = {
    id: GUEST_ID,
    email: 'guest@fitmaster.local',
    fullName: 'Guest Athlete',
    isGuest: true,
  }
): LocalStore {
  const profile = createInitialProfile();
  profile.userId = account.id;
  const plan = generatePlanObject(profile, CURATED_EXERCISES);
  plan.userId = account.id;
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  // Mark Day 1 completed on demo account so resume tracking visibly demonstrates "Day 2 next"
  if (account.id === 'demo_alex' && plan.days[0] && !plan.days[0].isRestDay) {
    plan.days[0].status = 'COMPLETED';
  }

  return {
    user: {
      id: account.id,
      email: account.email,
      fullName: account.fullName,
      role: 'USER',
      isGuest: account.isGuest,
      themePreference: 'light',
      createdAt: new Date().toISOString(),
      profile,
    },
    lastViewedDayNumber: account.id === 'demo_alex' ? 2 : 1,
    lastActiveAt: new Date().toISOString(),
    exercises: [...CURATED_EXERCISES],
    plans: [plan],
    weightLogs: [
      { id: 'w1', weightKg: 74.2, bodyFatPercent: 15.8, loggedAt: new Date(now - 28 * dayMs).toISOString(), notes: 'Week 1 baseline' },
      { id: 'w2', weightKg: 74.6, bodyFatPercent: 15.7, loggedAt: new Date(now - 21 * dayMs).toISOString(), notes: 'Consistent protein' },
      { id: 'w3', weightKg: 75.0, bodyFatPercent: 15.6, loggedAt: new Date(now - 14 * dayMs).toISOString(), notes: 'Solid recovery' },
      { id: 'w4', weightKg: 75.3, bodyFatPercent: 15.5, loggedAt: new Date(now - 7 * dayMs).toISOString(), notes: 'Bench progression' },
      { id: 'w5', weightKg: 75.5, bodyFatPercent: 15.5, loggedAt: new Date(now - 1 * dayMs).toISOString(), notes: 'Morning weigh-in' },
    ],
    measurementLogs: [
      { id: 'm1', chestCm: 99, waistCm: 81.5, hipsCm: 95.5, armsCm: 35, thighsCm: 56, loggedAt: new Date(now - 28 * dayMs).toISOString(), notes: 'Baseline' },
      { id: 'm2', chestCm: 100, waistCm: 81, hipsCm: 96, armsCm: 35.5, thighsCm: 56.5, loggedAt: new Date(now - 2 * dayMs).toISOString(), notes: '30-day check-in' },
    ],
    workoutLogs: [
      {
        id: 'wl1',
        workoutTitle: 'Upper Body A — Push & Pull Strength',
        completedAt: new Date(now - 14 * dayMs).toISOString(),
        durationMin: 60,
        perceivedEffort: 8,
        exerciseLogs: [
          { id: 'el1', exerciseId: 'seed-barbell-bench-press', exerciseName: 'Barbell Bench Press', setsCompleted: 4, repsPerSet: [8, 8, 8, 7], weightsKg: [72.5, 72.5, 72.5, 72.5], topWeightKg: 72.5, totalVolumeKg: 2247.5, estimated1RmKg: 91.8 },
          { id: 'el2', exerciseId: 'seed-seated-cable-row', exerciseName: 'Seated Cable Row', setsCompleted: 3, repsPerSet: [10, 10, 10], weightsKg: [60, 60, 60], topWeightKg: 60, totalVolumeKg: 1800, estimated1RmKg: 80 },
        ],
      },
      {
        id: 'wl2',
        workoutTitle: 'Lower Body A — Quad Dominant & Core',
        completedAt: new Date(now - 10 * dayMs).toISOString(),
        durationMin: 58,
        perceivedEffort: 8,
        exerciseLogs: [
          { id: 'el3', exerciseId: 'seed-barbell-back-squat', exerciseName: 'Barbell Back Squat', setsCompleted: 4, repsPerSet: [6, 6, 6, 6], weightsKg: [95, 95, 95, 95], topWeightKg: 95, totalVolumeKg: 2280, estimated1RmKg: 114 },
        ],
      },
      {
        id: 'wl3',
        workoutTitle: 'Upper Body A — Push & Pull Strength',
        completedAt: new Date(now - 5 * dayMs).toISOString(),
        durationMin: 62,
        perceivedEffort: 8,
        exerciseLogs: [
          { id: 'el4', exerciseId: 'seed-barbell-bench-press', exerciseName: 'Barbell Bench Press', setsCompleted: 4, repsPerSet: [8, 8, 8, 8], weightsKg: [75, 75, 75, 75], topWeightKg: 75, totalVolumeKg: 2400, estimated1RmKg: 95 },
          { id: 'el5', exerciseId: 'seed-seated-cable-row', exerciseName: 'Seated Cable Row', setsCompleted: 3, repsPerSet: [10, 10, 10], weightsKg: [62.5, 62.5, 62.5], topWeightKg: 62.5, totalVolumeKg: 1875, estimated1RmKg: 83.3 },
        ],
      },
      {
        id: 'wl4',
        workoutTitle: 'Lower Body A — Quad Dominant & Core',
        completedAt: new Date(now - 2 * dayMs).toISOString(),
        durationMin: 60,
        perceivedEffort: 8,
        exerciseLogs: [
          { id: 'el6', exerciseId: 'seed-barbell-back-squat', exerciseName: 'Barbell Back Squat', setsCompleted: 4, repsPerSet: [6, 6, 6, 6], weightsKg: [100, 100, 100, 100], topWeightKg: 100, totalVolumeKg: 2400, estimated1RmKg: 120 },
        ],
      },
    ],
    personalRecords: [
      { id: 'pr1', exerciseId: 'seed-barbell-back-squat', exerciseName: 'Barbell Back Squat', recordType: 'MAX_WEIGHT', value: 100, unit: 'kg', achievedAt: new Date(now - 2 * dayMs).toISOString(), notes: '4×6 below parallel' },
      { id: 'pr2', exerciseId: 'seed-barbell-bench-press', exerciseName: 'Barbell Bench Press', recordType: 'MAX_WEIGHT', value: 75, unit: 'kg', achievedAt: new Date(now - 5 * dayMs).toISOString(), notes: '4×8 clean reps' },
      { id: 'pr3', exerciseId: 'seed-seated-cable-row', exerciseName: 'Seated Cable Row', recordType: 'MAX_WEIGHT', value: 62.5, unit: 'kg', achievedAt: new Date(now - 5 * dayMs).toISOString(), notes: '3×10 strict pause' },
    ],
    progressPhotos: [],
  };
}

function loadStore(accountId = getActiveAccountId()): LocalStore {
  const key = `${STORE_PREFIX}${accountId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as LocalStore;
  } catch {
    // ignore corrupt storage
  }
  const accounts = loadAccounts();
  const acc = accounts.find((a) => a.id === accountId);
  const initial = createDefaultStore(
    acc
      ? { id: acc.id, email: acc.email, fullName: acc.fullName, isGuest: false }
      : { id: GUEST_ID, email: 'guest@fitmaster.local', fullName: 'Guest Athlete', isGuest: true }
  );
  saveStore(initial, accountId);
  return initial;
}

function saveStore(store: LocalStore, accountId = getActiveAccountId()): void {
  store.lastActiveAt = new Date().toISOString();
  try {
    localStorage.setItem(`${STORE_PREFIX}${accountId}`, JSON.stringify(store));
  } catch {
    throw new Error('Browser storage is full. Please delete older progress photos before saving more data.');
  }
}

export function resetLocalStore(): User {
  const id = getActiveAccountId();
  const accounts = loadAccounts();
  const acc = accounts.find((a) => a.id === id);
  const fresh = createDefaultStore(
    acc
      ? { id: acc.id, email: acc.email, fullName: acc.fullName, isGuest: false }
      : { id: GUEST_ID, email: 'guest@fitmaster.local', fullName: 'Guest Athlete', isGuest: true }
  );
  saveStore(fresh, id);
  return { ...fresh.user, resumeState: computeResumeState(fresh) };
}

function compressImageFile(file: File, maxDim = 900, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

// ================= PUBLIC LOCAL API ROUTER =================

export async function handleLocalApiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const [pathname, queryStr = ''] = path.split('?');
  const params = new URLSearchParams(queryStr);
  const store = loadStore();

  let body: Record<string, unknown> = {};
  if (options.body && typeof options.body === 'string') {
    try {
      body = JSON.parse(options.body);
    } catch {
      body = {};
    }
  }

  // ---- ACCOUNTS (REGISTER / OTP VERIFICATION / LOGIN / LOGOUT / PASSWORD) ----
  if (pathname === '/auth/request-otp' && method === 'POST') {
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (fullName.length < 2) throw new Error('Full name must be at least 2 characters.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
    if (password.length < 6) throw new Error('Password must be at least 6 characters.');

    const accounts = loadAccounts();
    if (accounts.some((a) => a.email === email)) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    const demoCode = String(Math.floor(100000 + Math.random() * 900000));
    sessionStorage.setItem(`fitmaster_offline_otp_${email}`, demoCode);
    return {
      ok: true,
      email,
      mode: 'offline_demo',
      message: `Offline preview mode (no live backend connected). Use code ${demoCode} to test verification locally.`,
    } as T;
  }

  if (pathname === '/auth/verify-register' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const code = String(body.code || '').trim();
    const expected = sessionStorage.getItem(`fitmaster_offline_otp_${email}`);
    if (!expected || code !== expected) {
      throw new Error('Invalid verification code. Please check the code and try again.');
    }
    sessionStorage.removeItem(`fitmaster_offline_otp_${email}`);
    // Delegate to the local register logic below
    return handleLocalApiRequest<T>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: body.fullName,
        email,
        password: body.password,
      }),
    });
  }

  if (pathname === '/auth/register' && method === 'POST') {
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (fullName.length < 2) throw new Error('Full name must be at least 2 characters.');
    if (!email.includes('@')) throw new Error('Please enter a valid email address.');
    if (password.length < 6) throw new Error('Password must be at least 6 characters.');

    const accounts = loadAccounts();
    if (accounts.some((a) => a.email === email)) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    const newAcc: AccountRecord = {
      id: uid('usr'),
      email,
      fullName,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    accounts.push(newAcc);
    saveAccounts(accounts);

    // Carry over current guest plan/progress so the user never loses what they already started!
    const wasGuest = getActiveAccountId() === GUEST_ID;
    const baseStore = wasGuest
      ? loadStore(GUEST_ID)
      : createDefaultStore({ id: newAcc.id, email, fullName, isGuest: false });

    baseStore.user = {
      ...baseStore.user,
      id: newAcc.id,
      email,
      fullName,
      isGuest: false,
      createdAt: newAcc.createdAt,
    };
    if (baseStore.user.profile) {
      baseStore.user.profile.userId = newAcc.id;
    }

    setActiveAccountId(newAcc.id);
    saveStore(baseStore, newAcc.id);
    return {
      token: `local_${newAcc.id}`,
      user: { ...baseStore.user, resumeState: computeResumeState(baseStore) },
    } as T;
  }

  if (pathname === '/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const accounts = loadAccounts();
    const acc = accounts.find((a) => a.email === email);
    if (!acc || acc.passwordHash !== hashPassword(password)) {
      throw new Error('Invalid email or password.');
    }

    setActiveAccountId(acc.id);
    const accStore = loadStore(acc.id);
    accStore.user.isGuest = false;
    saveStore(accStore, acc.id);
    return {
      token: `local_${acc.id}`,
      user: { ...accStore.user, resumeState: computeResumeState(accStore) },
    } as T;
  }

  if (pathname === '/auth/logout' && method === 'POST') {
    setActiveAccountId(null);
    return { ok: true, user: null } as T;
  }

  if (pathname === '/auth/password' && method === 'PUT') {
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    if (newPassword.length < 6) throw new Error('New password must be at least 6 characters.');
    const accounts = loadAccounts();
    const idx = accounts.findIndex((a) => a.id === getActiveAccountId());
    if (idx === -1) throw new Error('Sign in with an account to change password.');
    if (accounts[idx].passwordHash !== hashPassword(currentPassword)) {
      throw new Error('Current password is incorrect.');
    }
    accounts[idx].passwordHash = hashPassword(newPassword);
    saveAccounts(accounts);
    return { message: 'Password updated successfully.' } as T;
  }

  // ---- PROFILE & RESUME ----
  if (pathname === '/auth/me' || (pathname === '/profile' && method === 'GET')) {
    const activeId = getActiveAccountId();
    if (!activeId || activeId === GUEST_ID) {
      throw new Error('Authentication required.');
    }
    const resumeState = computeResumeState(store);
    return {
      user: { ...store.user, resumeState },
      profile: store.user.profile,
      resumeState,
    } as T;
  }

  if (pathname === '/workouts/resume-cursor' && method === 'POST') {
    if (typeof body.dayNumber === 'number' && body.dayNumber >= 1) {
      store.lastViewedDayNumber = body.dayNumber;
      saveStore(store);
    }
    return { resumeState: computeResumeState(store) } as T;
  }

  if (pathname === '/profile' && method === 'PUT') {
    const { fullName, themePreference, ...profileFields } = body;
    if (typeof fullName === 'string' && fullName.trim()) store.user.fullName = fullName.trim();
    if (themePreference === 'dark' || themePreference === 'light') store.user.themePreference = themePreference;

    store.user.profile = {
      ...(store.user.profile ?? createInitialProfile()),
      ...(profileFields as Partial<FitnessProfile>),
      assessmentCompleted: true,
    };

    if (typeof profileFields.currentWeightKg === 'number') {
      const sortedW = [...store.weightLogs].sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));
      const latestW = sortedW[sortedW.length - 1]?.weightKg;
      if (latestW !== profileFields.currentWeightKg) {
        store.weightLogs.push({
          id: uid('w'),
          weightKg: profileFields.currentWeightKg,
          bodyFatPercent:
            typeof profileFields.bodyFatPercent === 'number' ? profileFields.bodyFatPercent : null,
          loggedAt: new Date().toISOString(),
          notes: 'Updated from profile assessment',
        });
      }
    }

    const hasMeas =
      typeof profileFields.chestCm === 'number' ||
      typeof profileFields.waistCm === 'number' ||
      typeof profileFields.hipsCm === 'number';
    if (hasMeas) {
      store.measurementLogs.push({
        id: uid('m'),
        chestCm: typeof profileFields.chestCm === 'number' ? profileFields.chestCm : null,
        waistCm: typeof profileFields.waistCm === 'number' ? profileFields.waistCm : null,
        hipsCm: typeof profileFields.hipsCm === 'number' ? profileFields.hipsCm : null,
        armsCm: typeof profileFields.armsCm === 'number' ? profileFields.armsCm : null,
        thighsCm: typeof profileFields.thighsCm === 'number' ? profileFields.thighsCm : null,
        loggedAt: new Date().toISOString(),
        notes: 'Profile assessment measurements',
      });
    }

    saveStore(store);
    return {
      user: { ...store.user, resumeState: computeResumeState(store) },
      profile: store.user.profile,
    } as T;
  }

  if (pathname === '/profile/theme' && method === 'PATCH') {
    if (body.themePreference === 'dark' || body.themePreference === 'light') {
      store.user.themePreference = body.themePreference;
      saveStore(store);
    }
    return { themePreference: store.user.themePreference } as T;
  }

  // ---- DASHBOARD ----
  if (pathname === '/dashboard' && method === 'GET') {
    const profile = store.user.profile!;
    const activePlan = store.plans.find((p) => p.isActive) ?? store.plans[0] ?? null;
    const jsDay = new Date().getDay();
    const todayNumber = jsDay === 0 ? 7 : jsDay;
    const todayWorkout = activePlan?.days.find((d) => d.dayNumber === todayNumber) ?? null;

    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7));

    const resumeState = computeResumeState(store);
    const workoutsThisWeek = store.workoutLogs.filter((w) => new Date(w.completedAt) >= weekStart);
    const actualScheduledWorkouts = activePlan
      ? activePlan.days.filter((d) => !d.isRestDay && d.status !== 'SKIPPED').length
      : profile.gymDaysPerWeek;
    const targetDaysPerWeek = Math.max(1, actualScheduledWorkouts);
    const completedInCurrentCycle = resumeState.completedWorkoutsInCycle;
    const weeklyCompletionPercent = Math.min(
      100,
      Math.round((completedInCurrentCycle / targetDaysPerWeek) * 100)
    );

    const nutritionTargets = computeNutrition(profile).targets;
    const topic = LIFESTYLE_TOPICS[new Date().getDate() % LIFESTYLE_TOPICS.length];
    const adapted = topic.levels[profile.experienceLevel];

    const sortedWeights = [...store.weightLogs].sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));
    const latestWeightKg = sortedWeights[sortedWeights.length - 1]?.weightKg ?? profile.currentWeightKg;
    const firstWeightKg = sortedWeights[0]?.weightKg ?? latestWeightKg;

    return {
      user: {
        id: store.user.id,
        fullName: store.user.fullName,
        email: store.user.email,
        isGuest: Boolean(store.user.isGuest),
      },
      profile,
      resumeState: computeResumeState(store),
      activePlan: activePlan
        ? {
            id: activePlan.id,
            name: activePlan.name,
            splitType: activePlan.splitType,
            daysPerWeek: activePlan.daysPerWeek,
            durationMin: activePlan.durationMin,
            skippedDaysCount: activePlan.skippedDaysCount ?? 0,
            cycleLengthDays: activePlan.cycleLengthDays ?? activePlan.days.length,
            schedule: activePlan.days.map((d) => ({
              id: d.id,
              dayNumber: d.dayNumber,
              dayName: d.dayName,
              title: d.title,
              isRestDay: d.isRestDay,
              status: d.status ?? 'SCHEDULED',
              originalDayName: d.originalDayName ?? null,
              isExtendedDay: Boolean(d.isExtendedDay || d.dayNumber > 7),
              focusMuscles: d.focusMuscles,
              exerciseCount: d.exercises.length,
              isToday: d.dayNumber === todayNumber,
              completedThisWeek:
                d.status === 'COMPLETED' || workoutsThisWeek.some((w) => w.workoutDayId === d.id),
            })),
          }
        : null,
      todayWorkout,
      nutritionTargets,
      stats: {
        workoutsThisWeek: completedInCurrentCycle,
        targetDaysPerWeek,
        weeklyCompletionPercent,
        totalLoggedWorkouts: store.workoutLogs.length,
        personalRecordsCount: store.personalRecords.length,
        latestWeightKg,
        recentWeightChangeKg: Math.round((latestWeightKg - firstWeightKg) * 10) / 10,
      },
      recentActivities: [...store.workoutLogs]
        .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
        .slice(0, 5)
        .map((w) => ({
          id: w.id,
          title: w.workoutTitle,
          completedAt: w.completedAt,
          durationMin: w.durationMin,
          perceivedEffort: w.perceivedEffort,
          exerciseCount: w.exerciseLogs.length,
          totalVolumeKg: Math.round(w.exerciseLogs.reduce((s, e) => s + e.totalVolumeKg, 0)),
        })),
      dailyTip: {
        topicId: topic.id,
        topicTitle: topic.title,
        category: topic.category,
        headline: adapted.headline,
        tip: adapted.guidance[0],
        actionStep: adapted.actionStep,
      },
    } as T;
  }

  // ---- WORKOUTS ----
  if (pathname === '/workouts/active' && method === 'GET') {
    const plan = store.plans.find((p) => p.isActive) ?? store.plans[0] ?? null;
    const insights = computeSmartInsights(
      plan,
      store.workoutLogs,
      store.exercises,
      store.user.profile?.experienceLevel ?? 'INTERMEDIATE'
    );
    const dayLogs: Record<string, (typeof store.workoutLogs)[number]> = {};
    for (const log of [...store.workoutLogs].sort((a, b) => b.completedAt.localeCompare(a.completedAt))) {
      if (log.workoutDayId && !dayLogs[log.workoutDayId]) {
        dayLogs[log.workoutDayId] = log;
      }
    }
    return { plan, resumeState: computeResumeState(store), insights, dayLogs } as T;
  }

  if (pathname === '/workouts/smart-insights' && method === 'GET') {
    const plan = store.plans.find((p) => p.isActive) ?? store.plans[0] ?? null;
    const insights = computeSmartInsights(
      plan,
      store.workoutLogs,
      store.exercises,
      store.user.profile?.experienceLevel ?? 'INTERMEDIATE'
    );
    return { insights } as T;
  }

  if (pathname === '/workouts/deload' && method === 'POST') {
    const plan = store.plans.find((p) => p.isActive) ?? store.plans[0];
    if (!plan) throw new Error('No active workout plan found.');
    if (plan.name.includes('Deload')) {
      return { plan, message: 'Deload Week is already active on this plan.' } as T;
    }
    for (const day of plan.days) {
      if (day.isRestDay || day.status === 'SKIPPED') continue;
      for (const item of day.exercises) {
        item.sets = Math.max(2, Math.round(item.sets * 0.65));
        item.targetRpe = 'RPE 6.5 (Deload)';
      }
    }
    plan.name = `${plan.name} — Deload Week`;
    saveStore(store);
    return { plan, message: 'Applied 1-week Deload (-35% sets, RPE 6.5) to shed fatigue while keeping form sharp.' } as T;
  }

  if (pathname === '/workouts/plans' && method === 'GET') {
    return { plans: store.plans } as T;
  }

  if (pathname === '/workouts/generate' && method === 'POST') {
    const preferredSplit = body.preferredSplit as SplitType | undefined;
    const startDayNumber =
      typeof body.startDayNumber === 'number' && body.startDayNumber >= 1 && body.startDayNumber <= 7
        ? body.startDayNumber
        : getLocalTodayNum();
    if (typeof body.daysPerWeek === 'number' && body.daysPerWeek >= 2 && body.daysPerWeek <= 7) {
      store.user.profile!.gymDaysPerWeek = body.daysPerWeek;
    }
    store.plans.forEach((p) => (p.isActive = false));
    const plan = generatePlanObject(store.user.profile!, store.exercises, preferredSplit, startDayNumber);
    store.plans.unshift(plan);
    saveStore(store);
    return { plan, user: store.user } as T;
  }

  // Skip a gym day and adapt remaining days through Sunday
  if (pathname.startsWith('/workouts/days/') && pathname.endsWith('/skip') && method === 'POST') {
    const dayId = pathname.replace('/workouts/days/', '').replace('/skip', '');
    const plan = store.plans.find((p) => p.isActive) ?? store.plans[0];
    if (!plan) throw new Error('No active workout plan found.');

    const targetDay = plan.days.find((d) => d.id === dayId);
    if (!targetDay) throw new Error('Workout day not found.');
    if (targetDay.status === 'SKIPPED') {
      return { plan, shiftedToDayNumber: targetDay.dayNumber, message: 'This day is already marked skipped.' } as T;
    }
    if (targetDay.status === 'COMPLETED') {
      throw new Error('Completed workouts cannot be skipped.');
    }
    if (targetDay.isRestDay) {
      throw new Error('Rest days do not need to be skipped.');
    }

    const res = refitRemainingDaysLocal(plan, store.user.profile!, store.exercises, targetDay, 'skip');
    saveStore(store);
    return { plan, ...res } as T;
  }

  // Undo a skipped day and re-fit remaining days through Sunday
  if (pathname.startsWith('/workouts/days/') && pathname.endsWith('/unskip') && method === 'POST') {
    const dayId = pathname.replace('/workouts/days/', '').replace('/unskip', '');
    const plan = store.plans.find((p) => p.isActive) ?? store.plans[0];
    if (!plan) throw new Error('No active workout plan found.');

    const skippedDay = plan.days.find((d) => d.id === dayId);
    if (!skippedDay || skippedDay.status !== 'SKIPPED') {
      return { plan, message: 'Day is not skipped.' } as T;
    }

    const res = refitRemainingDaysLocal(plan, store.user.profile!, store.exercises, skippedDay, 'unskip');
    saveStore(store);
    return { plan, ...res } as T;
  }

  // Swap two uncompleted (SCHEDULED) days' workouts while keeping real calendar weekdays intact
  if (pathname.startsWith('/workouts/days/') && pathname.endsWith('/swap') && method === 'POST') {
    const sourceDayId = pathname.replace('/workouts/days/', '').replace('/swap', '');
    const targetDayId = String(body.targetDayId || '');
    const plan = store.plans.find((p) => p.isActive) ?? store.plans[0];
    if (!plan) throw new Error('No active workout plan found.');

    const sourceDay = plan.days.find((d) => d.id === sourceDayId);
    const targetDay = plan.days.find((d) => d.id === targetDayId);
    if (!sourceDay || !targetDay || sourceDay.id === targetDay.id) {
      throw new Error('Choose a valid day to swap with.');
    }
    if (sourceDay.status === 'COMPLETED' || targetDay.status === 'COMPLETED') {
      throw new Error('Completed workout days are locked and cannot be swapped.');
    }
    if (sourceDay.status === 'SKIPPED' || targetDay.status === 'SKIPPED') {
      throw new Error('Skipped days cannot be swapped. Restore the skipped day first.');
    }

    const srcSnapshot = {
      title: sourceDay.title,
      isRestDay: sourceDay.isRestDay,
      focusMuscles: [...sourceDay.focusMuscles],
      warmupNotes: sourceDay.warmupNotes,
      cooldownNotes: sourceDay.cooldownNotes,
      recoveryNotes: sourceDay.recoveryNotes,
      estimatedMinutes: sourceDay.estimatedMinutes,
      exercises: sourceDay.exercises.map((ex) => ({ ...ex, workoutDayId: targetDay.id })),
    };

    const tgtSnapshot = {
      title: targetDay.title,
      isRestDay: targetDay.isRestDay,
      focusMuscles: [...targetDay.focusMuscles],
      warmupNotes: targetDay.warmupNotes,
      cooldownNotes: targetDay.cooldownNotes,
      recoveryNotes: targetDay.recoveryNotes,
      estimatedMinutes: targetDay.estimatedMinutes,
      exercises: targetDay.exercises.map((ex) => ({ ...ex, workoutDayId: sourceDay.id })),
    };

    Object.assign(sourceDay, tgtSnapshot);
    Object.assign(targetDay, srcSnapshot);

    saveStore(store);
    const srcShort = srcSnapshot.title.split('—')[0].trim();
    const tgtShort = tgtSnapshot.title.split('—')[0].trim();
    return {
      plan,
      message: `Swapped ${sourceDay.dayName} (${srcShort}) with ${targetDay.dayName} (${tgtShort}). ${sourceDay.dayName} is now ${tgtShort}.`,
    } as T;
  }

  // Reorder exercises within a workout day
  if (pathname.startsWith('/workouts/days/') && pathname.endsWith('/reorder') && method === 'PATCH') {
    const dayId = pathname.replace('/workouts/days/', '').replace('/reorder', '');
    const orderedIds = Array.isArray(body.orderedItemIds) ? (body.orderedItemIds as string[]) : [];
    const plan = store.plans.find((p) => p.isActive) ?? store.plans[0];
    if (!plan) throw new Error('No active workout plan found.');
    const day = plan.days.find((d) => d.id === dayId);
    if (!day) throw new Error('Workout day not found.');

    const byId = new Map(day.exercises.map((e) => [e.id, e]));
    const nextList: WorkoutDayExercise[] = [];
    for (const id of orderedIds) {
      const found = byId.get(id);
      if (found) {
        nextList.push(found);
        byId.delete(id);
      }
    }
    for (const leftover of byId.values()) {
      nextList.push(leftover);
    }
    day.exercises = nextList.map((ex, idx) => ({ ...ex, orderIndex: idx }));
    saveStore(store);
    return { ok: true, orderedItemIds: day.exercises.map((e) => e.id) } as T;
  }

  if (pathname.startsWith('/workouts/alternatives/') && method === 'GET') {
    const exId = pathname.replace('/workouts/alternatives/', '');
    const target = store.exercises.find((e) => e.id === exId);
    if (!target) return { alternatives: [] } as T;

    const profile = store.user.profile!;
    const limits = new Set(profile.limitations.filter((l) => l !== 'none').map((l) => l.toLowerCase()));
    const userEq = new Set([...profile.availableEquipment.map((e) => e.toLowerCase()), 'bodyweight']);

    const alternatives = store.exercises
      .filter((e) => e.id !== target.id && !e.contraindications.some((c) => limits.has(c.toLowerCase())))
      .map((ex) => {
        let score = 0;
        if (ex.primaryMuscle === target.primaryMuscle) score += 50;
        if (ex.movementPattern === target.movementPattern) score += 30;
        if (ex.category === target.category) score += 15;
        if (ex.equipment.some((eq) => userEq.has(eq.toLowerCase()))) score += 20;
        return { ex, score };
      })
      .filter((x) => x.score >= 30)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((x) => x.ex);

    return { alternatives } as T;
  }

  if (pathname.startsWith('/workouts/day-exercises/') && method === 'PATCH') {
    const itemId = pathname.replace('/workouts/day-exercises/', '');
    for (const plan of store.plans) {
      for (const day of plan.days) {
        const item = day.exercises.find((e) => e.id === itemId);
        if (item) {
          if (typeof body.exerciseId === 'string') {
            const replacement = store.exercises.find((e) => e.id === body.exerciseId);
            if (replacement) {
              item.exerciseId = replacement.id;
              item.exercise = replacement;
            }
          }
          if (typeof body.sets === 'number') item.sets = body.sets;
          if (typeof body.reps === 'string') item.reps = body.reps;
          if (typeof body.restSeconds === 'number') item.restSeconds = body.restSeconds;
          saveStore(store);
          return { item } as T;
        }
      }
    }
    return { item: null } as T;
  }

  if (pathname.startsWith('/workouts/day-exercises/') && method === 'DELETE') {
    const itemId = pathname.replace('/workouts/day-exercises/', '');
    for (const plan of store.plans) {
      for (const day of plan.days) {
        const before = day.exercises.length;
        day.exercises = day.exercises.filter((e) => e.id !== itemId);
        if (day.exercises.length !== before) {
          saveStore(store);
          return { message: 'Exercise removed.' } as T;
        }
      }
    }
    return { message: 'Not found.' } as T;
  }

  if (pathname.startsWith('/workouts/days/') && pathname.endsWith('/exercises') && method === 'POST') {
    const dayId = pathname.replace('/workouts/days/', '').replace('/exercises', '');
    let ex = body.exerciseId ? store.exercises.find((e) => e.id === body.exerciseId) : undefined;

    if (!ex && body.customExercise) {
      const c = body.customExercise as Partial<Exercise> & { name: string };
      const muscle = (c.primaryMuscle || 'chest').toLowerCase();
      const slug = c.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const extId = c.externalId || `custom-${slug}`;
      const existing = store.exercises.find(
        (e) => e.externalId === extId || e.name.toLowerCase() === c.name.trim().toLowerCase()
      );
      if (existing) {
        ex = existing;
      } else {
        const categoryMap: Record<string, string> = {
          chest: 'Chest',
          back: 'Back',
          shoulders: 'Shoulders',
          biceps: 'Arms',
          triceps: 'Arms',
          glutes: 'Glutes',
          quads: 'Legs',
          hamstrings: 'Legs',
          calves: 'Legs',
          core: 'Core',
        };
        const equip = Array.isArray(c.equipment) && c.equipment.length > 0 ? c.equipment : ['bodyweight'];
        ex = {
          id: uid('ex'),
          externalId: extId,
          source: 'CUSTOM',
          name: c.name.trim(),
          description:
            c.description?.trim() ||
            `Custom ${muscle} movement (${equip.join(', ').replace(/_/g, ' ')}).`,
          primaryMuscle: muscle,
          secondaryMuscles: Array.isArray(c.secondaryMuscles) ? c.secondaryMuscles : [],
          category: c.category || categoryMap[muscle] || 'Full Body',
          equipment: equip,
          difficulty: c.difficulty || 'INTERMEDIATE',
          movementPattern: c.movementPattern || inferMovementPatternClient(c.name, muscle),
          isCompound: c.isCompound ?? (c.secondaryMuscles?.length ?? 0) > 0,
          contraindications: [],
          instructions:
            Array.isArray(c.instructions) && c.instructions.length > 0
              ? c.instructions
              : [
                  'Set up with a braced core and stable stance before starting the movement.',
                  'Move smoothly through a controlled full range of motion targeting the working muscle.',
                  'Control the lowering phase for 2 seconds and breathe steadily on every rep.',
                ],
          cues:
            Array.isArray(c.cues) && c.cues.length > 0
              ? c.cues
              : ['Prioritize clean form and controlled tempo'],
          imageUrl: c.imageUrl ?? null,
          videoUrl:
            c.videoUrl ??
            `https://www.youtube.com/results?search_query=${encodeURIComponent(c.name + ' proper form')}`,
        };
        store.exercises.unshift(ex);
      }
    }

    if (!ex) throw new Error('Exercise not found.');
    for (const plan of store.plans) {
      const day = plan.days.find((d) => d.id === dayId);
      if (day) {
        const item: WorkoutDayExercise = {
          id: uid('wde'),
          workoutDayId: day.id,
          exerciseId: ex.id,
          orderIndex: day.exercises.length,
          sets: Number(body.sets ?? 3),
          reps: String(body.reps ?? '8-12'),
          restSeconds: Number(body.restSeconds ?? 90),
          targetRpe: String(body.targetRpe ?? 'RPE 8'),
          notes: body.notes ? String(body.notes) : ex.cues[0] ?? null,
          exercise: ex,
        };
        day.exercises.push(item);
        if (!day.focusMuscles.includes(ex.primaryMuscle)) {
          day.focusMuscles.push(ex.primaryMuscle);
        }
        if (day.isRestDay) {
          day.isRestDay = false;
          day.status = 'SCHEDULED';
          day.title = 'Custom Training Session';
          day.estimatedMinutes = Math.max(day.estimatedMinutes || 0, 35);
        }
        saveStore(store);
        return { item } as T;
      }
    }
  }

  // ---- EXERCISES & LIVE WGER / FREE-EXERCISE-DB API SYNC ----
  if (pathname === '/exercises/external-catalog' && method === 'GET') {
    const search = params.get('search') || '';
    const muscle = params.get('muscle') || 'all';
    const limit = Number(params.get('limit') || 30);
    return (await searchFreeExerciseCatalog(search, muscle, limit)) as T;
  }

  if (pathname === '/exercises/demo' && method === 'GET') {
    const name = params.get('name') || '';
    const demo = await lookupExerciseDemoPhotos(name);
    return { demo } as T;
  }

  if (pathname === '/exercises' && method === 'POST') {
    const c = body as Partial<Exercise> & { name: string };
    const name = (c.name || '').trim();
    if (name.length < 2) throw new Error('Exercise name must be at least 2 characters.');
    const muscle = (c.primaryMuscle || 'chest').toLowerCase();
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const extId = c.externalId || `custom-${slug}`;
    const existing = store.exercises.find(
      (e) => e.externalId === extId || e.name.toLowerCase() === name.toLowerCase()
    );
    if (existing) return { exercise: existing } as T;

    const categoryMap: Record<string, string> = {
      chest: 'Chest',
      back: 'Back',
      shoulders: 'Shoulders',
      biceps: 'Arms',
      triceps: 'Arms',
      glutes: 'Glutes',
      quads: 'Legs',
      hamstrings: 'Legs',
      calves: 'Legs',
      core: 'Core',
    };
    const equip = Array.isArray(c.equipment) && c.equipment.length > 0 ? c.equipment : ['bodyweight'];
    const created: Exercise = {
      id: uid('ex'),
      externalId: extId,
      source: 'CUSTOM',
      name,
      description:
        c.description?.trim() ||
        `Custom ${muscle} movement (${equip.join(', ').replace(/_/g, ' ')}).`,
      primaryMuscle: muscle,
      secondaryMuscles: Array.isArray(c.secondaryMuscles) ? c.secondaryMuscles : [],
      category: c.category || categoryMap[muscle] || 'Full Body',
      equipment: equip,
      difficulty: c.difficulty || 'INTERMEDIATE',
      movementPattern: c.movementPattern || inferMovementPatternClient(name, muscle),
      isCompound: c.isCompound ?? (c.secondaryMuscles?.length ?? 0) > 0,
      contraindications: [],
      instructions:
        Array.isArray(c.instructions) && c.instructions.length > 0
          ? c.instructions
          : [
              'Set up with a braced core and stable stance before starting the movement.',
              'Move smoothly through a controlled full range of motion targeting the working muscle.',
              'Control the lowering phase for 2 seconds and breathe steadily on every rep.',
            ],
      cues:
        Array.isArray(c.cues) && c.cues.length > 0
          ? c.cues
          : ['Prioritize clean form and controlled tempo'],
      imageUrl: c.imageUrl ?? null,
      videoUrl:
        c.videoUrl ??
        `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' proper form')}`,
    };
    store.exercises.unshift(created);
    saveStore(store);
    return { exercise: created } as T;
  }

  if (pathname === '/exercises/meta/filters' && method === 'GET') {
    return {
      muscles: Array.from(new Set(store.exercises.map((e) => e.primaryMuscle))).sort(),
      categories: Array.from(new Set(store.exercises.map((e) => e.category))).sort(),
      equipment: Array.from(new Set(store.exercises.flatMap((e) => e.equipment))).sort(),
      difficulties: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
    } as T;
  }

  if (pathname === '/exercises/sync' && method === 'POST') {
    try {
      const res = await fetch('https://wger.de/api/v2/exerciseinfo/?language=2&limit=25', {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as {
        results?: {
          id: number;
          category?: { name: string };
          muscles?: { name: string; name_en?: string }[];
          equipment?: { name: string }[];
          images?: { image: string }[];
          translations?: { language: number; name: string; description: string }[];
        }[];
      };
      let synced = 0;
      const existingIds = new Set(store.exercises.map((e) => e.externalId));
      for (const item of payload.results ?? []) {
        const extId = `wger-${item.id}`;
        if (existingIds.has(extId)) continue;
        const tr = item.translations?.find((t) => t.language === 2 && t.name?.trim());
        if (!tr) continue;
        const desc = (tr.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        const muscleRaw = (item.muscles?.[0]?.name_en || item.category?.name || 'core').toLowerCase();
        const primaryMuscle = muscleRaw.includes('chest') || muscleRaw.includes('pector') ? 'chest'
          : muscleRaw.includes('back') || muscleRaw.includes('lat') ? 'back'
          : muscleRaw.includes('shoulder') || muscleRaw.includes('delt') ? 'shoulders'
          : muscleRaw.includes('bicep') ? 'biceps'
          : muscleRaw.includes('tricep') ? 'triceps'
          : muscleRaw.includes('glute') ? 'glutes'
          : muscleRaw.includes('quad') ? 'quads'
          : muscleRaw.includes('hamstring') ? 'hamstrings'
          : 'core';

        store.exercises.push({
          id: extId,
          externalId: extId,
          source: 'WGER',
          name: tr.name.trim(),
          description: desc.length > 20 ? desc : `Targeted strength movement for ${primaryMuscle}.`,
          primaryMuscle,
          secondaryMuscles: [],
          category: item.category?.name || 'Full Body',
          equipment: item.equipment?.length ? item.equipment.map((e) => e.name.toLowerCase().replace(/\s+/g, '_')) : ['bodyweight'],
          difficulty: 'BEGINNER',
          movementPattern: 'accessory',
          isCompound: false,
          contraindications: [],
          instructions: desc.length > 20 ? desc.split(/(?<=[.!?])\s+/).slice(0, 4) : ['Perform with strict, controlled range of motion.'],
          cues: ['Maintain braced core posture'],
          imageUrl: item.images?.[0]?.image ?? null,
        });
        synced++;
      }
      saveStore(store);
      return { synced, status: 'live', message: `Synced ${synced} exercises live from WGER API.` } as T;
    } catch {
      return { synced: 0, status: 'fallback', message: 'WGER API unreachable right now — serving curated local library.' } as T;
    }
  }

  if (pathname === '/exercises' && method === 'GET') {
    const search = (params.get('search') || '').trim().toLowerCase();
    const muscle = (params.get('muscle') || 'all').toLowerCase();
    const equipment = (params.get('equipment') || 'all').toLowerCase();
    const difficulty = (params.get('difficulty') || 'all').toUpperCase();
    const category = (params.get('category') || 'all').toLowerCase();
    const limit = Number(params.get('limit') || 100);

    const filtered = store.exercises.filter((ex) => {
      if (search && !ex.name.toLowerCase().includes(search) && !ex.description.toLowerCase().includes(search) && !ex.primaryMuscle.toLowerCase().includes(search)) return false;
      if (muscle !== 'all' && ex.primaryMuscle.toLowerCase() !== muscle && !ex.secondaryMuscles.some((s) => s.toLowerCase() === muscle)) return false;
      if (equipment !== 'all' && !ex.equipment.some((eq) => eq.toLowerCase() === equipment)) return false;
      if (difficulty !== 'ALL' && ex.difficulty !== difficulty) return false;
      if (category !== 'all' && ex.category.toLowerCase() !== category) return false;
      return true;
    });

    return { exercises: filtered.slice(0, Math.max(limit, 200)), total: filtered.length, externalStatus: 'skipped' } as T;
  }

  // ---- NUTRITION ----
  if (pathname === '/nutrition/plan' && method === 'GET') {
    return computeNutrition(store.user.profile!) as T;
  }

  if (pathname === '/nutrition/filipino-meals' && method === 'GET') {
    return { source: 'offline_curated', meals: [] } as T;
  }

  if (pathname === '/nutrition/foods/search' && method === 'GET') {
    const q = (params.get('q') || '').trim();
    if (q) {
      try {
        const res = await fetch(
          `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=DEMO_KEY&query=${encodeURIComponent(q)}&pageSize=8&dataType=Foundation,SR%20Legacy`
        );
        if (res.ok) {
          const payload = (await res.json()) as {
            foods?: {
              description: string;
              foodNutrients?: { nutrientName: string; unitName?: string; value: number }[];
            }[];
          };
          const mapped = (payload.foods ?? []).map((food) => {
            const get = (k: string) =>
              Math.round(
                food.foodNutrients?.find((n) => n.nutrientName.toLowerCase().includes(k))?.value ?? 0
              );
            const energyKcal = Math.round(
              food.foodNutrients?.find(
                (n) =>
                  n.nutrientName.toLowerCase().includes('energy') &&
                  n.unitName?.toUpperCase() === 'KCAL'
              )?.value ??
                food.foodNutrients?.find((n) => n.nutrientName.toLowerCase() === 'energy')?.value ??
                0
            );
            return {
              name: food.description,
              serving: '100g',
              calories: energyKcal,
              proteinG: get('protein'),
              carbsG: get('carbohydrate'),
              fatG: get('total lipid'),
            };
          });
          if (mapped.length > 0) return { source: 'usda_live', results: mapped } as T;
        }
      } catch {
        // fallback below
      }
    }
    const localMatches = AFFORDABLE_FOODS.filter(
      (f) => !q || f.name.toLowerCase().includes(q.toLowerCase()) || f.category.toLowerCase().includes(q.toLowerCase())
    );
    return { source: 'local_fallback', results: localMatches } as T;
  }

  // ---- LIFESTYLE ----
  if (pathname === '/lifestyle/tips' && method === 'GET') {
    const levelParam = (params.get('level') || '').toUpperCase();
    const userLevel = store.user.profile?.experienceLevel ?? 'INTERMEDIATE';
    const effectiveLevel: ExperienceLevel = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].includes(levelParam)
      ? (levelParam as ExperienceLevel)
      : userLevel;
    const cat = params.get('category') || 'all';
    const filtered = cat === 'all' ? LIFESTYLE_TOPICS : LIFESTYLE_TOPICS.filter((t) => t.category.toLowerCase() === cat.toLowerCase());

    return {
      userLevel,
      experienceLevel: effectiveLevel,
      totalTopics: LIFESTYLE_TOPICS.length,
      categories: Array.from(new Set(LIFESTYLE_TOPICS.map((t) => t.category))),
      topics: filtered.map((t) => ({
        id: t.id,
        title: t.title,
        category: t.category,
        readTimeMin: t.readTimeMin,
        summary: t.summary,
        adapted: t.levels[effectiveLevel],
      })),
    } as T;
  }

  // ---- PROGRESS ----
  if (pathname === '/progress/summary' && method === 'GET') {
    const profile = store.user.profile!;
    const weightLogs = [...store.weightLogs].sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));
    const measurementLogs = [...store.measurementLogs].sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));
    const workoutLogs = [...store.workoutLogs].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
    const personalRecords = [...store.personalRecords].sort((a, b) => b.achievedAt.localeCompare(a.achievedAt));

    const firstWeight = weightLogs[0]?.weightKg ?? profile.currentWeightKg;
    const latestWeight = weightLogs[weightLogs.length - 1]?.weightKg ?? profile.currentWeightKg;
    const weightDeltaKg = Math.round((latestWeight - firstWeight) * 10) / 10;

    const firstM = measurementLogs[0];
    const lastM = measurementLogs[measurementLogs.length - 1];
    const waistDeltaCm = firstM?.waistCm && lastM?.waistCm ? Math.round((lastM.waistCm - firstM.waistCm) * 10) / 10 : null;

    const strengthProgression: Record<string, { date: string; topWeightKg: number; estimated1RmKg: number; totalVolumeKg: number }[]> = {};
    for (const w of [...workoutLogs].reverse()) {
      const date = w.completedAt.slice(0, 10);
      for (const ex of w.exerciseLogs) {
        if (!strengthProgression[ex.exerciseName]) strengthProgression[ex.exerciseName] = [];
        strengthProgression[ex.exerciseName].push({
          date,
          topWeightKg: ex.topWeightKg,
          estimated1RmKg: ex.estimated1RmKg,
          totalVolumeKg: Math.round(ex.totalVolumeKg),
        });
      }
    }

    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recent30 = workoutLogs.filter((w) => new Date(w.completedAt).getTime() >= thirtyDaysAgo);
    const totalVolumeLast30Days = Math.round(
      recent30.reduce((sum, w) => sum + w.exerciseLogs.reduce((es, e) => es + e.totalVolumeKg, 0), 0)
    );

    const progressInsight =
      profile.primaryGoal === 'FAT_LOSS'
        ? weightDeltaKg < -0.2
          ? `Trending on track: down ${Math.abs(weightDeltaKg)} kg since baseline while maintaining workout consistency.`
          : 'Log weekly weigh-ins alongside completed sessions to monitor fat-loss momentum.'
        : weightDeltaKg > 0.2
        ? `Steady lean-gain trend: up +${weightDeltaKg} kg since baseline across ${workoutLogs.length} logged workouts.`
        : `You have logged ${workoutLogs.length} workouts and ${personalRecords.length} personal records.`;

    return {
      overview: {
        currentWeightKg: latestWeight,
        startingWeightKg: firstWeight,
        targetWeightKg: profile.targetWeightKg ?? null,
        weightDeltaKg,
        waistDeltaCm,
        totalWorkouts: workoutLogs.length,
        workoutsLast30Days: recent30.length,
        totalVolumeLast30Days,
        personalRecordsCount: personalRecords.length,
        progressInsight,
      },
      weightLogs,
      measurementLogs,
      workoutLogs,
      personalRecords,
      strengthProgression,
      progressPhotos: store.progressPhotos,
    } as T;
  }

  if (pathname === '/progress/weight' && method === 'POST') {
    const entry: WeightLogEntry = {
      id: uid('w'),
      weightKg: Number(body.weightKg),
      bodyFatPercent: body.bodyFatPercent ? Number(body.bodyFatPercent) : null,
      notes: typeof body.notes === 'string' ? body.notes : null,
      loggedAt: new Date().toISOString(),
    };
    store.weightLogs.push(entry);
    if (store.user.profile) store.user.profile.currentWeightKg = entry.weightKg;
    saveStore(store);
    return { weightLog: entry } as T;
  }

  if (pathname === '/progress/measurements' && method === 'POST') {
    const entry: MeasurementLogEntry = {
      id: uid('m'),
      chestCm: body.chestCm ? Number(body.chestCm) : null,
      waistCm: body.waistCm ? Number(body.waistCm) : null,
      hipsCm: body.hipsCm ? Number(body.hipsCm) : null,
      armsCm: body.armsCm ? Number(body.armsCm) : null,
      thighsCm: body.thighsCm ? Number(body.thighsCm) : null,
      loggedAt: new Date().toISOString(),
    };
    store.measurementLogs.push(entry);
    saveStore(store);
    return { measurementLog: entry } as T;
  }

  if (pathname === '/progress/workouts' && method === 'POST') {
    const rawEx = (Array.isArray(body.exercises) ? body.exercises : []) as {
      exerciseId?: string;
      exerciseName: string;
      setsCompleted: number;
      repsPerSet: number[];
      weightsKg: number[];
    }[];

    const exerciseLogs: ExerciseLogEntry[] = rawEx.map((ex) => {
      const weights = ex.weightsKg?.length ? ex.weightsKg : Array(ex.setsCompleted).fill(0);
      const reps = ex.repsPerSet?.length ? ex.repsPerSet : Array(ex.setsCompleted).fill(10);
      let topWeightKg = 0;
      let totalVolumeKg = 0;
      let best1Rm = 0;
      for (let i = 0; i < Math.max(weights.length, reps.length); i++) {
        const w = weights[i] ?? 0;
        const r = reps[i] ?? 0;
        if (w > topWeightKg) topWeightKg = w;
        totalVolumeKg += w * r;
        if (w > 0 && r > 0) {
          const e1rm = r === 1 ? w : w * (1 + r / 30);
          if (e1rm > best1Rm) best1Rm = e1rm;
        }
      }
      return {
        id: uid('el'),
        exerciseId: ex.exerciseId ?? null,
        exerciseName: ex.exerciseName,
        setsCompleted: ex.setsCompleted,
        repsPerSet: reps,
        weightsKg: weights,
        topWeightKg: Math.round(topWeightKg * 10) / 10,
        totalVolumeKg: Math.round(totalVolumeKg * 10) / 10,
        estimated1RmKg: Math.round(best1Rm * 10) / 10,
      };
    });

    const workoutLog: WorkoutLogEntry = {
      id: uid('wl'),
      planId: typeof body.planId === 'string' ? body.planId : null,
      workoutDayId: typeof body.workoutDayId === 'string' ? body.workoutDayId : null,
      workoutTitle: String(body.workoutTitle || 'Completed Workout'),
      completedAt: new Date().toISOString(),
      durationMin: Number(body.durationMin || 60),
      perceivedEffort: body.perceivedEffort ? Number(body.perceivedEffort) : null,
      notes: typeof body.notes === 'string' ? body.notes : null,
      exerciseLogs,
    };

    store.workoutLogs.unshift(workoutLog);

    // Mark the corresponding workout day as COMPLETED
    if (workoutLog.workoutDayId) {
      for (const p of store.plans) {
        const matched = p.days.find((d) => d.id === workoutLog.workoutDayId);
        if (matched) {
          matched.status = 'COMPLETED';
          break;
        }
      }
    }

    const newRecords: PersonalRecordEntry[] = [];
    for (const ex of exerciseLogs) {
      if (ex.topWeightKg <= 0) continue;
      const best = store.personalRecords
        .filter((p) => p.exerciseName === ex.exerciseName)
        .sort((a, b) => b.value - a.value)[0];
      if (!best || ex.topWeightKg > best.value) {
        const pr: PersonalRecordEntry = {
          id: best?.id ?? uid('pr'),
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          recordType: 'MAX_WEIGHT',
          value: ex.topWeightKg,
          unit: 'kg',
          achievedAt: new Date().toISOString(),
          notes: `Achieved during ${workoutLog.workoutTitle} (est. 1RM: ${ex.estimated1RmKg} kg)`,
        };
        store.personalRecords = [
          pr,
          ...store.personalRecords.filter((p) => p.exerciseName !== ex.exerciseName),
        ];
        newRecords.push(pr);
      }
    }

    saveStore(store);
    return { workoutLog, newRecords } as T;
  }

  if (pathname === '/progress/photos' && method === 'POST') {
    const fd = options.body as FormData;
    const file = fd.get('photo') as File | null;
    if (!file) throw new Error('Please choose an image file.');
    const imageUrl = await compressImageFile(file);
    const photo: ProgressPhotoEntry = {
      id: uid('photo'),
      imageUrl,
      caption: (fd.get('caption') as string) || null,
      weightKg: fd.get('weightKg') ? Number(fd.get('weightKg')) : null,
      takenAt: new Date().toISOString(),
    };
    store.progressPhotos.unshift(photo);
    saveStore(store);
    return { photo } as T;
  }

  if (pathname.startsWith('/progress/photos/') && method === 'DELETE') {
    const id = pathname.replace('/progress/photos/', '');
    store.progressPhotos = store.progressPhotos.filter((p) => p.id !== id);
    saveStore(store);
    return { message: 'Deleted' } as T;
  }

  return {} as T;
}
