export type ExperienceLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type BiologicalSex = 'MALE' | 'FEMALE';
export type ActivityLevel = 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'ACTIVE' | 'VERY_ACTIVE';
export type SplitType =
  | 'FULL_BODY'
  | 'PPL'
  | 'UPPER_LOWER'
  | 'BRO_SPLIT'
  | 'STRENGTH'
  | 'BEGINNER_FULL_BODY';

export interface FitnessProfile {
  id: string;
  userId: string;
  age: number;
  biologicalSex: BiologicalSex;
  genderIdentity?: string | null;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg?: number | null;
  bodyFatPercent?: number | null;
  chestCm?: number | null;
  waistCm?: number | null;
  hipsCm?: number | null;
  armsCm?: number | null;
  thighsCm?: number | null;
  experienceLevel: ExperienceLevel;
  primaryGoal: string;
  secondaryGoals: string[];
  gymDaysPerWeek: number;
  preferredDurationMin: number;
  availableEquipment: string[];
  targetMuscleGroups: string[];
  workoutPreferences: string[];
  dietaryPreferences: string[];
  limitations: string[];
  limitationNotes?: string | null;
  activityLevel: ActivityLevel;
  assessmentCompleted: boolean;
}

export interface ResumeState {
  currentDayNumber: number;
  lastCompletedDayNumber?: number | null;
  lastCompletedTitle?: string | null;
  lastCompletedAt?: string | null;
  nextWorkoutDayId?: string | null;
  nextWorkoutDayNumber?: number | null;
  nextWorkoutDayName?: string | null;
  nextWorkoutTitle?: string | null;
  completedWorkoutsInCycle: number;
  totalWorkoutsInCycle: number;
  lastActiveAt: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'USER' | 'COACH' | 'ADMIN';
  isGuest?: boolean;
  themePreference: 'dark' | 'light';
  createdAt: string;
  profile: FitnessProfile | null;
  resumeState?: ResumeState | null;
}

export interface Exercise {
  id: string;
  externalId?: string | null;
  source: 'SEED' | 'WGER' | 'CUSTOM';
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
  imageUrl?: string | null;
  videoUrl?: string | null;
}

export interface WorkoutDayExercise {
  id: string;
  workoutDayId: string;
  exerciseId: string;
  orderIndex: number;
  sets: number;
  reps: string;
  restSeconds: number;
  targetRpe?: string | null;
  notes?: string | null;
  exercise: Exercise;
}

export type WorkoutDayStatus = 'SCHEDULED' | 'COMPLETED' | 'SKIPPED';

export interface WorkoutDay {
  id: string;
  planId: string;
  dayNumber: number;
  dayName: string;
  title: string;
  isRestDay: boolean;
  status?: WorkoutDayStatus;
  originalDayName?: string | null;
  isExtendedDay?: boolean;
  focusMuscles: string[];
  warmupNotes: string;
  cooldownNotes: string;
  recoveryNotes?: string | null;
  estimatedMinutes: number;
  exercises: WorkoutDayExercise[];
}

export interface WorkoutPlan {
  id: string;
  userId: string;
  name: string;
  splitType: SplitType;
  description: string;
  goal: string;
  experienceLevel: ExperienceLevel;
  daysPerWeek: number;
  durationMin: number;
  skippedDaysCount?: number;
  cycleLengthDays?: number;
  recoveryGuidance: string;
  progressionStrategy: string;
  isActive: boolean;
  createdAt: string;
  days: WorkoutDay[];
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  dailyCalories: number;
  calorieDelta: number;
  phase: 'bulking' | 'cutting' | 'maintenance';
  proteinG: number;
  carbsG: number;
  fatG: number;
  hydrationLiters: number;
  macroPercentages: { protein: number; carbs: number; fat: number };
}

export const FITNESS_GOALS = [
  { id: 'MUSCLE_BUILDING', label: 'Muscle Building / Bulking', desc: 'Maximize lean muscle mass with structured progressive overload', group: 'popular' },
  { id: 'FAT_LOSS', label: 'Fat Loss / Cutting', desc: 'Preserve muscle & strength while steadily losing body fat', group: 'popular' },
  { id: 'LEAN_ATHLETIC', label: 'Lean & Athletic Physique', desc: 'Balanced strength, conditioning, and athletic body composition', group: 'popular' },
  { id: 'LEAN_TONED', label: 'Lean & Toned Physique', desc: 'Sculpted muscle definition with sustainable training volume', group: 'popular' },
  { id: 'GLUTE_DEVELOPMENT', label: 'Glute Development', desc: 'Targeted posterior-chain and glute hypertrophy emphasis', group: 'specialty' },
  { id: 'STRENGTH_DEVELOPMENT', label: 'Strength Development', desc: 'Build peak force on core compound barbell and free-weight lifts', group: 'specialty' },
  { id: 'MUSCLE_DEFINITION', label: 'Muscle Definition', desc: 'High-quality hypertrophy volume paired with clean conditioning', group: 'specialty' },
  { id: 'FULL_BODY_FITNESS', label: 'Full-Body Fitness', desc: 'Well-rounded upper, lower, and core strength across the week', group: 'general' },
  { id: 'GENERAL_FITNESS', label: 'General Fitness & Health', desc: 'Sustainable energy, mobility, and lifelong strength habits', group: 'general' },
];

export const EQUIPMENT_OPTIONS = [
  { id: 'barbell', label: 'Barbell' },
  { id: 'dumbbell', label: 'Dumbbells' },
  { id: 'cables', label: 'Cable Machine' },
  { id: 'machines', label: 'Gym Machines' },
  { id: 'bench', label: 'Weight Bench' },
  { id: 'squat_rack', label: 'Squat Rack' },
  { id: 'pullup_bar', label: 'Pull-Up / Dip Bar' },
  { id: 'kettlebell', label: 'Kettlebells' },
  { id: 'resistance_bands', label: 'Resistance Bands' },
  { id: 'bodyweight', label: 'Bodyweight Only' },
];

export const MUSCLE_GROUPS = [
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'biceps', label: 'Biceps' },
  { id: 'triceps', label: 'Triceps' },
  { id: 'quads', label: 'Quads' },
  { id: 'hamstrings', label: 'Hamstrings' },
  { id: 'glutes', label: 'Glutes' },
  { id: 'calves', label: 'Calves' },
  { id: 'core', label: 'Core' },
];

export const WORKOUT_PREFERENCES = [
  { id: 'compound_focus', label: 'Compound Lifts Focus' },
  { id: 'hypertrophy', label: 'Hypertrophy / Pump' },
  { id: 'strength', label: 'Heavy Strength Sets' },
  { id: 'gym_machines', label: 'Machine-Friendly' },
  { id: 'low_impact', label: 'Joint-Friendly / Low Impact' },
  { id: 'home_friendly', label: 'Minimal / Home Setup' },
];

export const DIETARY_PREFERENCES = [
  { id: 'balanced', label: 'Balanced Omnivore' },
  { id: 'high_protein', label: 'High Protein' },
  { id: 'budget_friendly', label: 'Budget-Friendly Staples' },
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'vegan', label: 'Vegan / Plant-Based' },
  { id: 'halal', label: 'Halal-Friendly' },
  { id: 'dairy_free', label: 'Dairy-Free' },
  { id: 'gluten_free', label: 'Gluten-Free' },
];

export const LIMITATION_OPTIONS = [
  { id: 'none', label: 'No Limitations' },
  { id: 'lower_back', label: 'Lower Back Sensitivity' },
  { id: 'knees', label: 'Knee Sensitivity' },
  { id: 'shoulders', label: 'Shoulder Impingement / Pain' },
  { id: 'wrists', label: 'Wrist Discomfort' },
  { id: 'neck', label: 'Neck Tension' },
  { id: 'ankles', label: 'Ankle Mobility / Pain' },
];

export const SPLIT_OPTIONS: { id: SplitType; label: string; desc: string }[] = [
  { id: 'BEGINNER_FULL_BODY', label: 'Beginner Full-Body', desc: '2–3 days/wk foundational movement mastery' },
  { id: 'FULL_BODY', label: 'Full Body Workout', desc: '2–3 days/wk high-frequency athletic balance' },
  { id: 'UPPER_LOWER', label: 'Upper / Lower Split', desc: '4 days/wk ideal balance of stimulus & recovery' },
  { id: 'PPL', label: 'Push, Pull, Legs (PPL)', desc: '3, 5, or 6 days/wk focused movement splits' },
  { id: 'BRO_SPLIT', label: 'Body-Part Split', desc: '5 days/wk dedicated muscle group hypertrophy' },
  { id: 'STRENGTH', label: 'Strength Training', desc: '3–5 days/wk compound strength progression' },
];

export function formatGoalLabel(goalId?: string | null): string {
  if (!goalId) return 'General Fitness';
  return FITNESS_GOALS.find((g) => g.id === goalId)?.label ?? goalId.replace(/_/g, ' ');
}

export function formatLevelLabel(level?: ExperienceLevel | null): string {
  if (!level) return 'Beginner';
  if (level === 'ADVANCED') return 'Advanced / Pro';
  return level.charAt(0) + level.slice(1).toLowerCase();
}
