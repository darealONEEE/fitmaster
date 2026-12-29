import { Exercise, ExperienceLevel, FitnessProfile, SplitType } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { getCachedAllExercises } from '../lib/cache';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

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

interface Prescription {
  sets: number;
  reps: string;
  restSeconds: number;
  targetRpe: string;
}

function chooseSplit(profile: FitnessProfile, preferredSplit?: SplitType): SplitType {
  if (preferredSplit) return preferredSplit;

  const { experienceLevel, gymDaysPerWeek, primaryGoal } = profile;

  if (primaryGoal === 'STRENGTH_DEVELOPMENT' && gymDaysPerWeek >= 3 && gymDaysPerWeek <= 5) {
    return 'STRENGTH';
  }
  if (experienceLevel === 'BEGINNER' && gymDaysPerWeek <= 3) {
    return 'BEGINNER_FULL_BODY';
  }
  if (gymDaysPerWeek <= 3) {
    return 'FULL_BODY';
  }
  if (gymDaysPerWeek === 4) {
    return 'UPPER_LOWER';
  }
  if (gymDaysPerWeek === 5) {
    if (
      profile.workoutPreferences.includes('hypertrophy') &&
      (primaryGoal === 'MUSCLE_BUILDING' || primaryGoal === 'MUSCLE_DEFINITION') &&
      experienceLevel !== 'BEGINNER'
    ) {
      return 'BRO_SPLIT';
    }
    return 'PPL';
  }
  return 'PPL';
}

function getTrainingDayIndices(daysPerWeek: number): number[] {
  // 0-indexed (0 = Monday ... 6 = Sunday). Deliberately spaces recovery days!
  switch (daysPerWeek) {
    case 2:
      return [0, 3]; // Mon, Thu
    case 3:
      return [0, 2, 4]; // Mon, Wed, Fri
    case 4:
      return [0, 1, 3, 4]; // Mon, Tue, Thu, Fri
    case 5:
      return [0, 1, 2, 4, 5]; // Mon, Tue, Wed, Fri, Sat
    case 6:
      return [0, 1, 2, 3, 4, 5]; // Mon-Sat, Sun rest
    case 7:
      // Respect recovery capacity: 6 structured sessions + 1 active recovery day
      return [0, 1, 2, 3, 4, 5];
    default:
      return [0, 2, 4];
  }
}

function getExercisesPerSession(durationMin: number, experienceLevel: ExperienceLevel): number {
  let base = 5;
  if (durationMin <= 35) base = 4;
  else if (durationMin <= 50) base = 5;
  else if (durationMin <= 65) base = 6;
  else if (durationMin <= 95) base = 7;
  else base = 8;

  // Beginners benefit from focused skill mastery rather than excessive exercise variety
  if (experienceLevel === 'BEGINNER') {
    return durationMin > 75 ? Math.min(base, 6) : Math.min(base, 5);
  }
  return base;
}

function getPrescription(
  goal: string,
  level: ExperienceLevel,
  isCompound: boolean,
  isPrimary: boolean
): Prescription {
  // Base sets calibrated to recovery capacity & experience
  const baseSets =
    level === 'BEGINNER' ? (isPrimary ? 3 : 2) : level === 'INTERMEDIATE' ? (isPrimary ? 4 : 3) : isPrimary ? 4 : 3;

  switch (goal) {
    case 'STRENGTH_DEVELOPMENT':
      return isCompound
        ? {
            sets: level === 'BEGINNER' ? 3 : 4,
            reps: isPrimary ? '4-6' : '6-8',
            restSeconds: isPrimary ? 180 : 120,
            targetRpe: level === 'BEGINNER' ? 'RPE 7' : 'RPE 8-8.5',
          }
        : {
            sets: 3,
            reps: '8-12',
            restSeconds: 75,
            targetRpe: 'RPE 7.5-8',
          };

    case 'FAT_LOSS':
    case 'LEAN_ATHLETIC':
    case 'LEAN_TONED':
      return isCompound
        ? {
            sets: baseSets,
            reps: '8-12',
            restSeconds: 75,
            targetRpe: 'RPE 7.5-8',
          }
        : {
            sets: 3,
            reps: '12-15',
            restSeconds: 60,
            targetRpe: 'RPE 8',
          };

    case 'GLUTE_DEVELOPMENT':
      return isCompound
        ? {
            sets: level === 'BEGINNER' ? 3 : 4,
            reps: '8-12',
            restSeconds: 105,
            targetRpe: 'RPE 8',
          }
        : {
            sets: 3,
            reps: '12-15',
            restSeconds: 60,
            targetRpe: 'RPE 8.5',
          };

    case 'MUSCLE_BUILDING':
    case 'MUSCLE_DEFINITION':
      return isCompound
        ? {
            sets: level === 'BEGINNER' ? 3 : 4,
            reps: isPrimary ? '6-10' : '8-12',
            restSeconds: isPrimary ? 120 : 90,
            targetRpe: level === 'BEGINNER' ? 'RPE 7-7.5' : 'RPE 8-9',
          }
        : {
            sets: 3,
            reps: '10-15',
            restSeconds: 60,
            targetRpe: 'RPE 8.5-9',
          };

    default: // GENERAL_FITNESS / FULL_BODY_FITNESS
      return isCompound
        ? {
            sets: 3,
            reps: '8-12',
            restSeconds: 90,
            targetRpe: 'RPE 7-8',
          }
        : {
            sets: 2 + (level === 'BEGINNER' ? 0 : 1),
            reps: '12-15',
            restSeconds: 60,
            targetRpe: 'RPE 7.5',
          };
  }
}

function buildTemplatesForSplit(split: SplitType, trainingCount: number, primaryGoal: string): DayTemplate[] {
  const isGluteFocus = primaryGoal === 'GLUTE_DEVELOPMENT';

  const fullBodyA: DayTemplate = {
    title: isGluteFocus ? 'Full Body A — Glute & Push Focus' : 'Full Body A — Squat & Push Focus',
    focusMuscles: isGluteFocus ? ['glutes', 'quads', 'chest', 'back', 'core'] : ['quads', 'chest', 'back', 'shoulders', 'core'],
    warmupFocus: '5 min brisk incline walk or bike + hip circles, thoracic openers, and 2 light ramp-up sets on your first lift.',
    cooldownFocus: '5 min slow breathing + hip flexor, chest doorway, and hamstring stretches (30s each side).',
    slots: isGluteFocus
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
    title: isGluteFocus ? 'Full Body B — Posterior Chain & Pull' : 'Full Body B — Hinge & Pull Focus',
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
    cooldownFocus: '5 min quad, calf, upper-back, and chest stretches with slow nasal exhales.',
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
    warmupFocus: '5 min light cardio + arm circles, band pull-aparts, and 2 light warm-up sets on first press.',
    cooldownFocus: '5 min doorway chest stretch, child’s pose lat stretch, and tricep stretch.',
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
    warmupFocus: '5 min light cardio + scapular retractions, shoulder external rotations, and ramp-up sets.',
    cooldownFocus: '5 min upper-back foam roll or thoracic stretch + wrist and chest mobility.',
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
    title: isGluteFocus ? 'Lower Body A — Glutes & Quads' : 'Lower Body A — Quad Dominant & Core',
    focusMuscles: ['quads', 'glutes', 'hamstrings', 'calves', 'core'],
    warmupFocus: '5 min cycling/incline walk + 90/90 hip switches, glute bridges, and 2 empty-bar/light squat warm-up sets.',
    cooldownFocus: '5 min kneeling hip-flexor, figure-4 glute, and calf stretches.',
    slots: isGluteFocus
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
    title: isGluteFocus ? 'Lower Body B — Posterior Chain & Glute Sculpt' : 'Lower Body B — Posterior Chain & Glutes',
    focusMuscles: ['hamstrings', 'glutes', 'quads', 'calves', 'core'],
    warmupFocus: '5 min incline walk + leg swings, bodyweight hinges, and light glute activation.',
    cooldownFocus: '5 min hamstring, adductor, and lower-back decompression stretches.',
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
    warmupFocus: '5 min light cardio + shoulder circles, wall slides, and 2 progressive warm-up sets on first chest press.',
    cooldownFocus: '5 min pectoral doorway stretch, anterior shoulder stretch, and overhead tricep stretch.',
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
    warmupFocus: '5 min rowing/bike + band pull-aparts, scapular hangs/retractions, and light pulldown warm-up.',
    cooldownFocus: '5 min overhead lat stretch, bicep wall stretch, and thoracic rotation.',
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

  const broChest: DayTemplate = {
    ...pushDay,
    title: 'Chest & Triceps Hypertrophy',
    focusMuscles: ['chest', 'triceps', 'core'],
  };
  const broBack: DayTemplate = {
    ...pullDay,
    title: 'Back & Biceps Thickness',
    focusMuscles: ['back', 'biceps'],
  };
  const broShoulders: DayTemplate = {
    title: 'Shoulders, Arms & Core',
    focusMuscles: ['shoulders', 'biceps', 'triceps', 'core'],
    warmupFocus: '5 min light cardio + rotator cuff band warm-up and arm swings.',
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
      return [fullBodyA, fullBodyB, fullBodyC].slice(0, Math.max(2, trainingCount));
    case 'UPPER_LOWER':
      return [upperA, lowerA, upperB, lowerB].slice(0, trainingCount);
    case 'STRENGTH':
      if (trainingCount <= 3) return [fullBodyA, fullBodyB, fullBodyC].slice(0, trainingCount);
      return [upperA, lowerA, upperB, lowerB, fullBodyC].slice(0, trainingCount);
    case 'BRO_SPLIT':
      return [broChest, broBack, lowerA, broShoulders, lowerB].slice(0, trainingCount);
    case 'PPL':
      if (trainingCount === 5) return [pushDay, pullDay, lowerA, upperA, lowerB];
      if (trainingCount >= 6) return [pushDay, pullDay, lowerA, pushDay, pullDay, lowerB];
      return [pushDay, pullDay, lowerA].slice(0, trainingCount);
    default:
      return [fullBodyA, fullBodyB, fullBodyC].slice(0, trainingCount);
  }
}

function difficultyRank(level: ExperienceLevel): number {
  if (level === 'BEGINNER') return 1;
  if (level === 'INTERMEDIATE') return 2;
  return 3;
}

function selectExerciseForSlot(
  slot: DaySlot,
  allExercises: Exercise[],
  usedIdsToday: Set<string>,
  usedIdsRecently: Set<string>,
  profile: FitnessProfile
): Exercise | null {
  const userEquipment = new Set(
    profile.availableEquipment.length > 0 ? profile.availableEquipment.map((e) => e.toLowerCase()) : ['bodyweight']
  );
  userEquipment.add('bodyweight'); // Bodyweight is always available as fallback

  const limitations = new Set(
    profile.limitations.filter((l) => l !== 'none').map((l) => l.toLowerCase())
  );
  const targetMuscles = new Set(profile.targetMuscleGroups.map((m) => m.toLowerCase()));
  const userLevelRank = difficultyRank(profile.experienceLevel);

  const scored = allExercises
    .filter((ex) => !usedIdsToday.has(ex.id))
    .map((ex) => {
      // Hard contraindication check for user injury/limitations
      const hasContraindication = ex.contraindications.some((c) => limitations.has(c.toLowerCase()));
      if (hasContraindication) return { ex, score: -1000 };

      // Equipment compatibility check
      const matchesEquipment =
        ex.equipment.length === 0 ||
        ex.equipment.some((eq) => userEquipment.has(eq.toLowerCase()));
      if (!matchesEquipment) return { ex, score: -500 };

      let score = 0;

      // Movement pattern and muscle match
      if (slot.pattern && ex.movementPattern === slot.pattern) score += 50;
      if (slot.muscle && ex.primaryMuscle.toLowerCase() === slot.muscle.toLowerCase()) score += 40;
      else if (slot.muscle && ex.secondaryMuscles.includes(slot.muscle.toLowerCase())) score += 12;

      // Compound vs isolation match
      if (slot.preferCompound !== undefined && ex.isCompound === slot.preferCompound) score += 15;

      // Experience appropriateness (don't give beginners advanced lifts; reward appropriate challenge)
      const exRank = difficultyRank(ex.difficulty);
      if (exRank > userLevelRank) score -= (exRank - userLevelRank) * 28;
      else if (exRank === userLevelRank) score += 10;

      // Prioritize user's target muscle groups slightly
      if (targetMuscles.has(ex.primaryMuscle.toLowerCase())) score += 8;

      // Encourage exercise variety across days of the same week
      if (usedIdsRecently.has(ex.id)) score -= 18;

      // Prefer curated seeded exercises for clean instructions/cues
      if (ex.source === 'SEED') score += 6;

      // Respect machine / home preferences
      if (profile.workoutPreferences.includes('gym_machines') && ex.equipment.includes('machines')) score += 6;
      if (profile.workoutPreferences.includes('compound_focus') && ex.isCompound) score += 6;

      return { ex, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored[0]?.ex ?? null;
}

function buildCoachingGuidance(profile: FitnessProfile, split: SplitType): {
  planName: string;
  description: string;
  recoveryGuidance: string;
  progressionStrategy: string;
} {
  const splitLabels: Record<SplitType, string> = {
    BEGINNER_FULL_BODY: 'Beginner Full-Body Foundation',
    FULL_BODY: 'Full-Body Athletic Split',
    UPPER_LOWER: 'Upper / Lower Split',
    PPL: 'Push / Pull / Legs Split',
    BRO_SPLIT: 'Targeted Hypertrophy Split',
    STRENGTH: 'Strength Progression Program',
  };

  const goalReadable = profile.primaryGoal.replace(/_/g, ' ').toLowerCase();
  const limitNote =
    profile.limitations.filter((l) => l !== 'none').length > 0
      ? ` Joint-safe substitutions applied for: ${profile.limitations.filter((l) => l !== 'none').join(', ')}.`
      : '';

  const recoveryGuidance =
    profile.experienceLevel === 'BEGINNER'
      ? 'Rest at least 48 hours between full-body sessions, aim for 7–9 hours of sleep, and keep 2–3 reps in reserve (RPE 7–8) so tendons and nervous system adapt steadily.'
      : profile.experienceLevel === 'INTERMEDIATE'
      ? 'Prioritize 7–9 hours of sleep, 1.6–2.2g protein/kg bodyweight, and take a lighter deload week (30–40% fewer sets) every 5–6 weeks if fatigue accumulates.'
      : 'Manage systemic fatigue by keeping primary compounds at RPE 8–8.5, separating heavy axial-loaded days, and scheduling a structured deload every 4–5 weeks.';

  const progressionStrategy =
    profile.primaryGoal === 'STRENGTH_DEVELOPMENT'
      ? 'Linear / Double Progression: Once you complete all target sets at the top of the rep range with clean bar speed (RPE ≤ 8.5), increase load by 2.5 kg (upper body) or 5 kg (lower body).'
      : 'Double Progression: Stay at the same weight until you hit the top of the prescribed rep range on every set with strict form, then add the smallest load increment (1–2.5 kg) and rebuild from the bottom of the rep range.';

  return {
    planName: `${splitLabels[split]} (${profile.gymDaysPerWeek} Days/Wk)`,
    description: `Tailored for your ${profile.experienceLevel.toLowerCase()} level and ${goalReadable} goal within ~${profile.preferredDurationMin} min/session.${limitNote}`,
    recoveryGuidance,
    progressionStrategy,
  };
}

export async function generatePersonalizedWorkoutPlan(
  userId: string,
  preferredSplit?: SplitType
) {
  const profile = await prisma.fitnessProfile.findUnique({ where: { userId } });
  if (!profile) {
    throw new Error('Please complete your fitness assessment before generating a workout plan.');
  }

  const [allExercises, completedLogCount] = await Promise.all([
    getCachedAllExercises(),
    prisma.workoutLog.count({ where: { userId } }),
  ]);
  if (allExercises.length === 0) {
    throw new Error('Exercise library is empty. Please seed the database first.');
  }

  const split = chooseSplit(profile, preferredSplit);
  const trainingDayIndices = getTrainingDayIndices(profile.gymDaysPerWeek);
  const exercisesPerSession = getExercisesPerSession(profile.preferredDurationMin, profile.experienceLevel);
  const templates = buildTemplatesForSplit(split, trainingDayIndices.length, profile.primaryGoal);
  const guidance = buildCoachingGuidance(profile, split);
  const progressAdaptationNote =
    completedLogCount > 0
      ? ` Adapted to your updated goals while carrying forward your ${completedLogCount} logged session${completedLogCount === 1 ? '' : 's'} and strength history.`
      : '';

  // Deactivate previous active plans (workout logs, weight history, and PRs remain intact)
  await prisma.workoutPlan.updateMany({
    where: { userId, isActive: true },
    data: { isActive: false },
  });

  const usedAcrossWeek = new Set<string>();
  let templateIdx = 0;

  const daysData = WEEKDAYS.map((dayName, idx) => {
    const isTraining = trainingDayIndices.includes(idx);

    if (!isTraining) {
      return {
        dayNumber: idx + 1,
        dayName,
        title: 'Active Recovery & Mobility',
        isRestDay: true,
        focusMuscles: [] as string[],
        warmupNotes: 'Optional 15–30 min brisk walk to boost circulation and reduce muscle soreness.',
        cooldownNotes: '10 min gentle hip, thoracic, and hamstring mobility.',
        recoveryNotes: 'Muscle grows during recovery. Hit your protein target, hydrate well, and get 7–9 hours of sleep.',
        estimatedMinutes: 20,
        exercises: [] as {
          exerciseId: string;
          orderIndex: number;
          sets: number;
          reps: string;
          restSeconds: number;
          targetRpe: string;
          notes: string;
        }[],
      };
    }

    const template = templates[templateIdx % templates.length];
    templateIdx++;

    const usedToday = new Set<string>();
    const selectedSlots = template.slots.slice(0, exercisesPerSession);
    const dayExercises: {
      exerciseId: string;
      orderIndex: number;
      sets: number;
      reps: string;
      restSeconds: number;
      targetRpe: string;
      notes: string;
    }[] = [];

    for (let i = 0; i < selectedSlots.length; i++) {
      const slot = selectedSlots[i];
      const chosen = selectExerciseForSlot(slot, allExercises, usedToday, usedAcrossWeek, profile);
      if (!chosen) continue;

      usedToday.add(chosen.id);
      usedAcrossWeek.add(chosen.id);

      const rx = getPrescription(
        profile.primaryGoal,
        profile.experienceLevel,
        chosen.isCompound,
        Boolean(slot.isPrimary)
      );

      dayExercises.push({
        exerciseId: chosen.id,
        orderIndex: dayExercises.length,
        sets: rx.sets,
        reps: rx.reps,
        restSeconds: rx.restSeconds,
        targetRpe: rx.targetRpe,
        notes: chosen.cues[0] || 'Focus on controlled tempo and full range of motion.',
      });
    }

    return {
      dayNumber: idx + 1,
      dayName,
      title: template.title,
      isRestDay: false,
      focusMuscles: template.focusMuscles,
      warmupNotes: template.warmupFocus,
      cooldownNotes: template.cooldownFocus,
      recoveryNotes: null,
      estimatedMinutes: profile.preferredDurationMin,
      exercises: dayExercises,
    };
  });

  const plan = await prisma.workoutPlan.create({
    data: {
      userId,
      name: guidance.planName,
      splitType: split,
      description: `${guidance.description}${progressAdaptationNote}`,
      goal: profile.primaryGoal,
      experienceLevel: profile.experienceLevel,
      daysPerWeek: profile.gymDaysPerWeek,
      durationMin: profile.preferredDurationMin,
      recoveryGuidance: guidance.recoveryGuidance,
      progressionStrategy: guidance.progressionStrategy,
      isActive: true,
      days: {
        create: daysData.map((d) => ({
          dayNumber: d.dayNumber,
          dayName: d.dayName,
          title: d.title,
          isRestDay: d.isRestDay,
          focusMuscles: d.focusMuscles,
          warmupNotes: d.warmupNotes,
          cooldownNotes: d.cooldownNotes,
          recoveryNotes: d.recoveryNotes,
          estimatedMinutes: d.estimatedMinutes,
          exercises: {
            create: d.exercises,
          },
        })),
      },
    },
    include: {
      days: {
        orderBy: { dayNumber: 'asc' },
        include: {
          exercises: {
            orderBy: { orderIndex: 'asc' },
            include: { exercise: true },
          },
        },
      },
    },
  });

  return plan;
}

export async function getExerciseAlternatives(exerciseId: string, userId: string): Promise<Exercise[]> {
  const [target, profile, all] = await Promise.all([
    prisma.exercise.findUnique({ where: { id: exerciseId } }),
    prisma.fitnessProfile.findUnique({ where: { userId } }),
    getCachedAllExercises(),
  ]);

  if (!target) return [];

  const limitations = new Set(
    (profile?.limitations ?? []).filter((l) => l !== 'none').map((l) => l.toLowerCase())
  );
  const equipment = new Set(
    (profile?.availableEquipment ?? ['bodyweight']).map((e) => e.toLowerCase())
  );
  equipment.add('bodyweight');

  return all
    .filter((ex) => ex.id !== target.id)
    .filter((ex) => !ex.contraindications.some((c) => limitations.has(c.toLowerCase())))
    .map((ex) => {
      let score = 0;
      if (ex.primaryMuscle === target.primaryMuscle) score += 50;
      if (ex.movementPattern === target.movementPattern) score += 30;
      if (ex.category === target.category) score += 15;
      if (ex.equipment.some((eq) => equipment.has(eq.toLowerCase()))) score += 20;
      if (ex.isCompound === target.isCompound) score += 10;
      return { ex, score };
    })
    .filter((i) => i.score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((i) => i.ex);
}
