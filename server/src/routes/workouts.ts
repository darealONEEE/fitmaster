import { Router, Response, NextFunction } from 'express';
import { SplitType, WorkoutDayStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { getCachedAllExercises, invalidateExerciseCatalogCache } from '../lib/cache';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import {
  generatePersonalizedWorkoutPlan,
  getExerciseAlternatives,
  refitRemainingDaysThroughSunday,
} from '../services/workoutEngine';
import { computeResumeState, computeSmartInsights } from '../services/smartCoach';
import { inferMovementPattern } from '../services/freeExerciseDbService';

const router = Router();

const generateSchema = z.object({
  preferredSplit: z
    .enum(['FULL_BODY', 'PPL', 'UPPER_LOWER', 'BRO_SPLIT', 'STRENGTH', 'BEGINNER_FULL_BODY'])
    .optional(),
  daysPerWeek: z.number().int().min(2).max(7).optional(),
  startDayNumber: z.number().int().min(1).max(7).optional(),
});

const updateExerciseSchema = z.object({
  exerciseId: z.string().min(1).optional(),
  sets: z.number().int().min(1).max(12).optional(),
  reps: z.string().min(1).max(30).optional(),
  restSeconds: z.number().int().min(15).max(420).optional(),
  targetRpe: z.string().max(30).optional().nullable(),
  notes: z.string().max(300).optional().nullable(),
});

const customExerciseInputSchema = z.object({
  externalId: z.string().max(120).optional().nullable(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(600).optional(),
  primaryMuscle: z.string().trim().min(2).max(40).default('chest'),
  secondaryMuscles: z.array(z.string()).default([]),
  category: z.string().trim().max(40).optional(),
  equipment: z.array(z.string()).min(1).default(['bodyweight']),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).default('INTERMEDIATE'),
  movementPattern: z.string().max(50).optional(),
  isCompound: z.boolean().optional(),
  instructions: z.array(z.string()).default([]),
  cues: z.array(z.string()).default([]),
  imageUrl: z.string().url().optional().nullable(),
  videoUrl: z.string().url().optional().nullable(),
});

const addExerciseSchema = z
  .object({
    exerciseId: z.string().min(1).optional(),
    customExercise: customExerciseInputSchema.optional(),
    sets: z.number().int().min(1).max(12).default(3),
    reps: z.string().min(1).max(30).default('8-12'),
    restSeconds: z.number().int().min(15).max(420).default(90),
    targetRpe: z.string().max(30).optional(),
    notes: z.string().max(300).optional(),
  })
  .refine((v) => Boolean(v.exerciseId || v.customExercise), {
    message: 'Provide an exerciseId or customExercise payload.',
  });

const resumeCursorSchema = z.object({
  dayNumber: z.number().int().min(1).max(30),
});

const swapDaySchema = z.object({
  targetDayId: z.string().min(1),
});

const reorderExercisesSchema = z.object({
  orderedItemIds: z.array(z.string().min(1)).min(1),
});

const planInclude = {
  days: {
    orderBy: { dayNumber: 'asc' as const },
    include: {
      exercises: {
        orderBy: { orderIndex: 'asc' as const },
        include: { exercise: true },
      },
    },
  },
};

router.use(authenticate);

// List all user's workout plans
router.get('/plans', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const plans = await prisma.workoutPlan.findMany({
      where: { userId: req.user!.userId },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
      include: planInclude,
    });
    res.json({ plans });
  } catch (err) {
    next(err);
  }
});

// Get currently active workout plan + resume state + Phase 5 smart insights
router.get('/active', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const [user, plan, workoutLogs, allExercises] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, include: { profile: true } }),
      prisma.workoutPlan.findFirst({
        where: { userId, isActive: true },
        orderBy: { createdAt: 'desc' },
        include: planInclude,
      }),
      prisma.workoutLog.findMany({
        where: { userId },
        orderBy: { completedAt: 'desc' },
        take: 40,
        include: { exerciseLogs: true },
      }),
      getCachedAllExercises(),
    ]);

    const resumeState = computeResumeState(
      plan,
      workoutLogs,
      user?.lastViewedDayNumber ?? 1,
      user?.lastActiveAt ?? new Date()
    );
    const insights = computeSmartInsights(
      plan,
      workoutLogs,
      allExercises,
      user?.profile?.experienceLevel ?? 'INTERMEDIATE'
    );

    const dayLogs: Record<string, (typeof workoutLogs)[number]> = {};
    for (const log of workoutLogs) {
      if (log.workoutDayId && !dayLogs[log.workoutDayId]) {
        dayLogs[log.workoutDayId] = log;
      }
    }

    res.json({ plan, resumeState, insights, dayLogs });
  } catch (err) {
    next(err);
  }
});

// Phase 5 Smart Insights endpoint (progressive overload + muscle recovery/volume map)
router.get('/smart-insights', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const [profile, plan, workoutLogs, allExercises] = await Promise.all([
      prisma.fitnessProfile.findUnique({ where: { userId } }),
      prisma.workoutPlan.findFirst({
        where: { userId, isActive: true },
        orderBy: { createdAt: 'desc' },
        include: planInclude,
      }),
      prisma.workoutLog.findMany({
        where: { userId },
        orderBy: { completedAt: 'desc' },
        take: 40,
        include: { exerciseLogs: true },
      }),
      getCachedAllExercises(),
    ]);

    const insights = computeSmartInsights(
      plan,
      workoutLogs,
      allExercises,
      profile?.experienceLevel ?? 'INTERMEDIATE'
    );
    res.json({ insights });
  } catch (err) {
    next(err);
  }
});

// Update Resume Where You Stopped day cursor
router.post('/resume-cursor', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { dayNumber } = resumeCursorSchema.parse(req.body);
    await prisma.user.update({
      where: { id: req.user!.userId },
      data: { lastViewedDayNumber: dayNumber, lastActiveAt: new Date() },
    });
    res.json({ ok: true, dayNumber });
  } catch (err) {
    next(err);
  }
});

// Generate a new personalized workout plan (supports updating daysPerWeek directly)
router.post('/generate', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const body = generateSchema.parse(req.body ?? {});
    const userId = req.user!.userId;

    if (body.daysPerWeek) {
      await prisma.fitnessProfile.updateMany({
        where: { userId },
        data: { gymDaysPerWeek: body.daysPerWeek },
      });
    }

    const plan = await generatePersonalizedWorkoutPlan(
      userId,
      body.preferredSplit as SplitType | undefined,
      body.startDayNumber
    );
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        themePreference: true,
        createdAt: true,
        profile: true,
      },
    });
    res.status(201).json({ plan, user });
  } catch (err) {
    if (err instanceof Error && err.message.includes('assessment')) {
      next(new AppError(err.message, 400));
      return;
    }
    next(err);
  }
});

// Apply 1-week Deload (-35% sets, RPE 6.5)
router.post('/deload', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const plan = await prisma.workoutPlan.findFirst({
      where: { userId, isActive: true },
      orderBy: { createdAt: 'desc' },
      include: planInclude,
    });
    if (!plan) throw new AppError('No active workout plan found.', 404);
    if (plan.name.includes('Deload')) {
      res.json({ plan, message: 'Deload Week is already active on this plan.' });
      return;
    }

    const updates = [];
    for (const day of plan.days) {
      if (day.isRestDay || day.status === WorkoutDayStatus.SKIPPED) continue;
      for (const item of day.exercises) {
        updates.push(
          prisma.workoutDayExercise.update({
            where: { id: item.id },
            data: {
              sets: Math.max(2, Math.round(item.sets * 0.65)),
              targetRpe: 'RPE 6.5 (Deload)',
            },
          })
        );
      }
    }

    await prisma.$transaction([
      ...updates,
      prisma.workoutPlan.update({
        where: { id: plan.id },
        data: { name: `${plan.name} — Deload Week` },
      }),
    ]);

    const updated = await prisma.workoutPlan.findUnique({ where: { id: plan.id }, include: planInclude });
    res.json({
      plan: updated,
      message: 'Applied 1-week Deload (-35% sets, RPE 6.5) to shed fatigue while keeping form sharp.',
    });
  } catch (err) {
    next(err);
  }
});

// Skip a gym day and adapt/regenerate remaining days through Sunday (never overflows past Sunday)
router.post('/days/:dayId/skip', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const dayId = String(req.params.dayId);
    const targetDay = await prisma.workoutDay.findUnique({
      where: { id: dayId },
      include: { plan: true },
    });

    if (!targetDay || targetDay.plan.userId !== req.user!.userId) {
      throw new AppError('Workout day not found.', 404);
    }
    if (targetDay.status === WorkoutDayStatus.SKIPPED) {
      throw new AppError('This day is already marked skipped.', 400);
    }
    if (targetDay.status === WorkoutDayStatus.COMPLETED) {
      throw new AppError('Completed workouts cannot be skipped.', 400);
    }
    if (targetDay.isRestDay) {
      throw new AppError('Rest days do not need to be skipped.', 400);
    }

    const result = await refitRemainingDaysThroughSunday({
      planId: targetDay.planId,
      userId: req.user!.userId,
      pivotDayNumber: targetDay.dayNumber,
      mode: 'skip',
      pivotDayId: targetDay.id,
      pivotDayName: targetDay.dayName,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Restore a skipped day and adapt remaining days through Sunday
router.post('/days/:dayId/unskip', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const dayId = String(req.params.dayId);
    const skippedDay = await prisma.workoutDay.findUnique({
      where: { id: dayId },
      include: { plan: true },
    });

    if (!skippedDay || skippedDay.plan.userId !== req.user!.userId) {
      throw new AppError('Workout day not found.', 404);
    }
    if (skippedDay.status !== WorkoutDayStatus.SKIPPED) {
      throw new AppError('Only skipped days can be restored.', 400);
    }

    const result = await refitRemainingDaysThroughSunday({
      planId: skippedDay.planId,
      userId: req.user!.userId,
      pivotDayNumber: skippedDay.dayNumber,
      mode: 'unskip',
      pivotDayId: skippedDay.id,
      pivotDayName: skippedDay.dayName,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Swap two uncompleted (SCHEDULED) days' workouts while keeping real calendar weekdays intact
router.post('/days/:dayId/swap', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { targetDayId } = swapDaySchema.parse(req.body);
    const sourceDayId = String(req.params.dayId);

    if (sourceDayId === targetDayId) {
      throw new AppError('Choose a different day to swap with.', 400);
    }

    const [sourceDay, targetDay] = await Promise.all([
      prisma.workoutDay.findUnique({
        where: { id: sourceDayId },
        include: { plan: true, exercises: { select: { id: true } } },
      }),
      prisma.workoutDay.findUnique({
        where: { id: targetDayId },
        include: { plan: true, exercises: { select: { id: true } } },
      }),
    ]);

    if (
      !sourceDay ||
      !targetDay ||
      sourceDay.plan.userId !== req.user!.userId ||
      targetDay.plan.userId !== req.user!.userId ||
      sourceDay.planId !== targetDay.planId
    ) {
      throw new AppError('Workout days not found in your active plan.', 404);
    }

    if (
      sourceDay.status === WorkoutDayStatus.COMPLETED ||
      targetDay.status === WorkoutDayStatus.COMPLETED
    ) {
      throw new AppError('Completed workout days are locked and cannot be swapped.', 400);
    }
    if (
      sourceDay.status === WorkoutDayStatus.SKIPPED ||
      targetDay.status === WorkoutDayStatus.SKIPPED
    ) {
      throw new AppError('Skipped days cannot be swapped. Restore the skipped day first.', 400);
    }

    const sourceExIds = sourceDay.exercises.map((e) => e.id);
    const targetExIds = targetDay.exercises.map((e) => e.id);

    await prisma.$transaction(async (tx) => {
      await tx.workoutDay.update({
        where: { id: sourceDay.id },
        data: {
          title: targetDay.title,
          isRestDay: targetDay.isRestDay,
          focusMuscles: targetDay.focusMuscles,
          warmupNotes: targetDay.warmupNotes,
          cooldownNotes: targetDay.cooldownNotes,
          recoveryNotes: targetDay.recoveryNotes,
          estimatedMinutes: targetDay.estimatedMinutes,
        },
      });

      await tx.workoutDay.update({
        where: { id: targetDay.id },
        data: {
          title: sourceDay.title,
          isRestDay: sourceDay.isRestDay,
          focusMuscles: sourceDay.focusMuscles,
          warmupNotes: sourceDay.warmupNotes,
          cooldownNotes: sourceDay.cooldownNotes,
          recoveryNotes: sourceDay.recoveryNotes,
          estimatedMinutes: sourceDay.estimatedMinutes,
        },
      });

      if (sourceExIds.length > 0) {
        await tx.workoutDayExercise.updateMany({
          where: { id: { in: sourceExIds } },
          data: { workoutDayId: targetDay.id },
        });
      }
      if (targetExIds.length > 0) {
        await tx.workoutDayExercise.updateMany({
          where: { id: { in: targetExIds } },
          data: { workoutDayId: sourceDay.id },
        });
      }
    });

    const updatedPlan = await prisma.workoutPlan.findUnique({
      where: { id: sourceDay.planId },
      include: planInclude,
    });

    const sourceShort = sourceDay.title.split('—')[0].trim();
    const targetShort = targetDay.title.split('—')[0].trim();
    res.json({
      plan: updatedPlan,
      message: `Swapped ${sourceDay.dayName} (${sourceShort}) with ${targetDay.dayName} (${targetShort}). ${sourceDay.dayName} is now ${targetShort}.`,
    });
  } catch (err) {
    next(err);
  }
});

// Reorder exercises within a workout day (e.g., move Barbell Squat to #2)
router.patch('/days/:dayId/reorder', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { orderedItemIds } = reorderExercisesSchema.parse(req.body);
    const dayId = String(req.params.dayId);

    const day = await prisma.workoutDay.findUnique({
      where: { id: dayId },
      include: { plan: true, exercises: { select: { id: true } } },
    });

    if (!day || day.plan.userId !== req.user!.userId) {
      throw new AppError('Workout day not found.', 404);
    }
    if (day.status === WorkoutDayStatus.COMPLETED) {
      throw new AppError('Completed workouts cannot be reordered.', 400);
    }

    const validIds = new Set(day.exercises.map((e) => e.id));
    const filteredOrder = orderedItemIds.filter((id) => validIds.has(id));
    const remainingIds = day.exercises
      .map((e) => e.id)
      .filter((id) => !filteredOrder.includes(id));
    const finalOrder = [...filteredOrder, ...remainingIds];

    await prisma.$transaction(
      finalOrder.map((id, idx) =>
        prisma.workoutDayExercise.update({
          where: { id },
          data: { orderIndex: idx },
        })
      )
    );

    res.json({ ok: true, orderedItemIds: finalOrder });
  } catch (err) {
    next(err);
  }
});

// Activate a saved plan
router.patch('/plans/:planId/activate', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const planId = String(req.params.planId);
    const plan = await prisma.workoutPlan.findFirst({
      where: { id: planId, userId: req.user!.userId },
    });
    if (!plan) throw new AppError('Workout plan not found.', 404);

    await prisma.$transaction([
      prisma.workoutPlan.updateMany({
        where: { userId: req.user!.userId, isActive: true },
        data: { isActive: false },
      }),
      prisma.workoutPlan.update({
        where: { id: plan.id },
        data: { isActive: true },
      }),
    ]);

    const updated = await prisma.workoutPlan.findUnique({ where: { id: plan.id }, include: planInclude });
    res.json({ plan: updated });
  } catch (err) {
    next(err);
  }
});

// Get smart alternative exercises for swapping
router.get('/alternatives/:exerciseId', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const exerciseId = String(req.params.exerciseId);
    const alternatives = await getExerciseAlternatives(exerciseId, req.user!.userId);
    res.json({ alternatives });
  } catch (err) {
    next(err);
  }
});

// Edit or swap an exercise inside a workout day
router.patch('/day-exercises/:itemId', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = updateExerciseSchema.parse(req.body);
    const itemId = String(req.params.itemId);
    const existing = await prisma.workoutDayExercise.findUnique({
      where: { id: itemId },
      include: { workoutDay: { include: { plan: true } } },
    });

    if (!existing || existing.workoutDay.plan.userId !== req.user!.userId) {
      throw new AppError('Workout exercise item not found.', 404);
    }

    if (data.exerciseId) {
      const targetEx = await prisma.exercise.findUnique({ where: { id: data.exerciseId } });
      if (!targetEx) throw new AppError('Replacement exercise not found.', 404);
    }

    const updated = await prisma.workoutDayExercise.update({
      where: { id: existing.id },
      data: {
        ...(data.exerciseId !== undefined ? { exerciseId: data.exerciseId } : {}),
        ...(data.sets !== undefined ? { sets: data.sets } : {}),
        ...(data.reps !== undefined ? { reps: data.reps } : {}),
        ...(data.restSeconds !== undefined ? { restSeconds: data.restSeconds } : {}),
        ...(data.targetRpe !== undefined ? { targetRpe: data.targetRpe } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
      },
      include: { exercise: true },
    });

    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

// Add any catalog, external API, or custom exercise to a workout day
router.post('/days/:dayId/exercises', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = addExerciseSchema.parse(req.body);
    const dayId = String(req.params.dayId);
    const day = await prisma.workoutDay.findUnique({
      where: { id: dayId },
      include: { plan: true, exercises: true },
    });

    if (!day || day.plan.userId !== req.user!.userId) {
      throw new AppError('Workout day not found.', 404);
    }

    let ex = data.exerciseId
      ? await prisma.exercise.findUnique({ where: { id: data.exerciseId } })
      : null;

    if (!ex && data.customExercise) {
      const c = data.customExercise;
      const muscle = c.primaryMuscle.toLowerCase();
      const slug = c.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const externalId = c.externalId || `custom-${slug}`;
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

      ex = await prisma.exercise.upsert({
        where: { externalId },
        update: {},
        create: {
          externalId,
          source: 'CUSTOM',
          name: c.name,
          description:
            c.description ||
            `Custom ${muscle} movement (${c.equipment.join(', ').replace(/_/g, ' ')}).`,
          primaryMuscle: muscle,
          secondaryMuscles: c.secondaryMuscles.map((m) => m.toLowerCase()),
          category: c.category || categoryMap[muscle] || 'Full Body',
          equipment: c.equipment.map((e) => e.toLowerCase()),
          difficulty: c.difficulty,
          movementPattern: c.movementPattern || inferMovementPattern(c.name, muscle),
          isCompound: c.isCompound ?? c.secondaryMuscles.length > 0,
          contraindications: [],
          instructions:
            c.instructions.length > 0
              ? c.instructions
              : [
                  'Set up with a braced core and stable stance before initiating the lift.',
                  'Move smoothly through a controlled full range of motion.',
                  'Control the lowering phase for 2 seconds and keep steady breathing.',
                ],
          cues: c.cues.length > 0 ? c.cues : ['Prioritize strict form and controlled tempo'],
          imageUrl: c.imageUrl ?? null,
          videoUrl:
            c.videoUrl ??
            `https://www.youtube.com/results?search_query=${encodeURIComponent(c.name + ' proper form')}`,
        },
      });
      invalidateExerciseCatalogCache();
    }

    if (!ex) throw new AppError('Exercise not found.', 404);

    const item = await prisma.workoutDayExercise.create({
      data: {
        workoutDayId: day.id,
        exerciseId: ex.id,
        orderIndex: day.exercises.length,
        sets: data.sets,
        reps: data.reps,
        restSeconds: data.restSeconds,
        targetRpe: data.targetRpe ?? 'RPE 8',
        notes: data.notes ?? ex.cues[0] ?? null,
      },
      include: { exercise: true },
    });

    const nextFocusMuscles = Array.from(new Set([...day.focusMuscles, ex.primaryMuscle]));
    if (day.isRestDay) {
      await prisma.workoutDay.update({
        where: { id: day.id },
        data: {
          isRestDay: false,
          status: WorkoutDayStatus.SCHEDULED,
          title: 'Custom Training Session',
          focusMuscles: nextFocusMuscles,
          estimatedMinutes: Math.max(day.estimatedMinutes, 35),
        },
      });
    } else if (nextFocusMuscles.length !== day.focusMuscles.length) {
      await prisma.workoutDay.update({
        where: { id: day.id },
        data: { focusMuscles: nextFocusMuscles },
      });
    }

    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// Remove an exercise from a workout day
router.delete('/day-exercises/:itemId', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const itemId = String(req.params.itemId);
    const existing = await prisma.workoutDayExercise.findUnique({
      where: { id: itemId },
      include: { workoutDay: { include: { plan: true } } },
    });

    if (!existing || existing.workoutDay.plan.userId !== req.user!.userId) {
      throw new AppError('Workout exercise item not found.', 404);
    }

    await prisma.workoutDayExercise.delete({ where: { id: existing.id } });
    res.json({ message: 'Exercise removed from workout day.' });
  } catch (err) {
    next(err);
  }
});

export default router;
