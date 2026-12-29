import { Router, Response, NextFunction } from 'express';
import multer from 'multer';
import { RecordType, WorkoutDayStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { deleteProgressPhotoAsset, uploadProgressPhoto } from '../lib/supabaseStorage';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
    }
  },
});

const weightSchema = z.object({
  weightKg: z.number().min(30).max(300),
  bodyFatPercent: z.number().min(3).max(65).optional().nullable(),
  notes: z.string().max(300).optional().nullable(),
  loggedAt: z.string().datetime().optional(),
});

const measurementSchema = z.object({
  chestCm: z.number().min(40).max(200).optional().nullable(),
  waistCm: z.number().min(40).max(200).optional().nullable(),
  hipsCm: z.number().min(40).max(200).optional().nullable(),
  armsCm: z.number().min(15).max(80).optional().nullable(),
  thighsCm: z.number().min(25).max(120).optional().nullable(),
  calvesCm: z.number().min(15).max(80).optional().nullable(),
  shouldersCm: z.number().min(60).max(200).optional().nullable(),
  notes: z.string().max(300).optional().nullable(),
});

const workoutLogSchema = z.object({
  planId: z.string().optional().nullable(),
  workoutDayId: z.string().optional().nullable(),
  workoutTitle: z.string().trim().min(2).max(120),
  durationMin: z.number().int().min(1).max(300).default(45),
  perceivedEffort: z.number().int().min(1).max(10).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  exercises: z
    .array(
      z.object({
        exerciseId: z.string().optional().nullable(),
        exerciseName: z.string().trim().min(1).max(120),
        setsCompleted: z.number().int().min(1).max(20),
        repsPerSet: z.array(z.number().int().min(1).max(200)).default([]),
        weightsKg: z.array(z.number().min(0).max(1500)).default([]),
        notes: z.string().max(300).optional().nullable(),
      })
    )
    .default([]),
});

router.use(authenticate);

// Comprehensive progress overview & historical analytics comparison
router.get('/summary', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const [profile, weightLogs, measurementLogs, workoutLogs, personalRecords, progressPhotos] =
      await Promise.all([
        prisma.fitnessProfile.findUnique({ where: { userId } }),
        prisma.weightLog.findMany({ where: { userId }, orderBy: { loggedAt: 'asc' } }),
        prisma.measurementLog.findMany({ where: { userId }, orderBy: { loggedAt: 'asc' } }),
        prisma.workoutLog.findMany({
          where: { userId },
          orderBy: { completedAt: 'desc' },
          take: 40,
          include: { exerciseLogs: true },
        }),
        prisma.personalRecord.findMany({
          where: { userId },
          orderBy: { achievedAt: 'desc' },
        }),
        prisma.progressPhoto.findMany({
          where: { userId },
          orderBy: { takenAt: 'desc' },
        }),
      ]);

    // Weight trend comparison
    const firstWeight = weightLogs[0]?.weightKg ?? profile?.currentWeightKg ?? null;
    const latestWeight = weightLogs[weightLogs.length - 1]?.weightKg ?? profile?.currentWeightKg ?? null;
    const weightDeltaKg =
      firstWeight !== null && latestWeight !== null
        ? Math.round((latestWeight - firstWeight) * 10) / 10
        : 0;

    // Waist comparison
    const firstMeasurement = measurementLogs[0] ?? null;
    const latestMeasurement = measurementLogs[measurementLogs.length - 1] ?? null;
    const waistDeltaCm =
      firstMeasurement?.waistCm && latestMeasurement?.waistCm
        ? Math.round((latestMeasurement.waistCm - firstMeasurement.waistCm) * 10) / 10
        : null;

    // Strength progression series grouped by exerciseName
    const strengthSeriesMap = new Map<
      string,
      { date: string; topWeightKg: number; estimated1RmKg: number; totalVolumeKg: number }[]
    >();

    const chronologicalWorkouts = [...workoutLogs].reverse();
    for (const w of chronologicalWorkouts) {
      const dateStr = w.completedAt.toISOString().slice(0, 10);
      for (const ex of w.exerciseLogs) {
        const list = strengthSeriesMap.get(ex.exerciseName) ?? [];
        list.push({
          date: dateStr,
          topWeightKg: ex.topWeightKg,
          estimated1RmKg: ex.estimated1RmKg,
          totalVolumeKg: Math.round(ex.totalVolumeKg),
        });
        strengthSeriesMap.set(ex.exerciseName, list);
      }
    }

    const strengthProgression: Record<
      string,
      { date: string; topWeightKg: number; estimated1RmKg: number; totalVolumeKg: number }[]
    > = {};
    for (const [name, points] of strengthSeriesMap.entries()) {
      strengthProgression[name] = points;
    }

    // Goal alignment insight
    let progressInsight = 'Log your workouts and weekly weigh-ins to unlock trend analysis.';
    if (profile && weightLogs.length >= 2) {
      const goal = profile.primaryGoal;
      if (goal === 'FAT_LOSS' || goal === 'MUSCLE_DEFINITION') {
        progressInsight =
          weightDeltaKg < -0.2
            ? `Trending on track: down ${Math.abs(weightDeltaKg)} kg since your first weigh-in while building gym consistency.`
            : weightDeltaKg > 0.5
            ? `Weight is up +${weightDeltaKg} kg. Review daily calorie tracking and step count if fat loss is your primary priority.`
            : 'Weight has stayed steady — great for recomposition if your strength numbers are climbing.';
      } else if (goal === 'MUSCLE_BUILDING' || goal === 'STRENGTH_DEVELOPMENT' || goal === 'GLUTE_DEVELOPMENT') {
        progressInsight =
          weightDeltaKg > 0.2
            ? `Solid lean-gain momentum: up +${weightDeltaKg} kg since starting alongside ${workoutLogs.length} logged workouts.`
            : 'Weight is holding steady. Consider adding ~150–250 kcal/day if strength gains plateau.';
      } else {
        progressInsight = `You have logged ${workoutLogs.length} workouts and ${personalRecords.length} personal records. Consistency is driving steady fitness gains.`;
      }
    }

    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const workoutsLast30Days = workoutLogs.filter((w) => w.completedAt.getTime() >= thirtyDaysAgo).length;
    const totalVolumeLast30Days = Math.round(
      workoutLogs
        .filter((w) => w.completedAt.getTime() >= thirtyDaysAgo)
        .reduce(
          (sum, w) => sum + w.exerciseLogs.reduce((es, e) => es + e.totalVolumeKg, 0),
          0
        )
    );

    res.json({
      overview: {
        currentWeightKg: latestWeight,
        startingWeightKg: firstWeight,
        targetWeightKg: profile?.targetWeightKg ?? null,
        weightDeltaKg,
        waistDeltaCm,
        totalWorkouts: workoutLogs.length,
        workoutsLast30Days,
        totalVolumeLast30Days,
        personalRecordsCount: personalRecords.length,
        progressInsight,
      },
      weightLogs,
      measurementLogs,
      workoutLogs,
      personalRecords,
      strengthProgression,
      progressPhotos,
    });
  } catch (err) {
    next(err);
  }
});

// Log weight entry
router.post('/weight', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = weightSchema.parse(req.body);
    const userId = req.user!.userId;

    const entry = await prisma.weightLog.create({
      data: {
        userId,
        weightKg: data.weightKg,
        bodyFatPercent: data.bodyFatPercent ?? null,
        notes: data.notes ?? null,
        loggedAt: data.loggedAt ? new Date(data.loggedAt) : new Date(),
      },
    });

    // Sync latest weight to profile
    await prisma.fitnessProfile.updateMany({
      where: { userId },
      data: {
        currentWeightKg: data.weightKg,
        ...(data.bodyFatPercent !== undefined && data.bodyFatPercent !== null
          ? { bodyFatPercent: data.bodyFatPercent }
          : {}),
      },
    });

    res.status(201).json({ weightLog: entry });
  } catch (err) {
    next(err);
  }
});

router.delete('/weight/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const deleted = await prisma.weightLog.deleteMany({
      where: { id, userId: req.user!.userId },
    });
    if (deleted.count === 0) throw new AppError('Weight entry not found.', 404);
    res.json({ message: 'Weight log removed.' });
  } catch (err) {
    next(err);
  }
});

// Log body measurements
router.post('/measurements', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = measurementSchema.parse(req.body);
    const entry = await prisma.measurementLog.create({
      data: {
        userId: req.user!.userId,
        ...data,
      },
    });
    res.status(201).json({ measurementLog: entry });
  } catch (err) {
    next(err);
  }
});

// Log completed workout & detect Personal Records automatically
router.post('/workouts', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = workoutLogSchema.parse(req.body);
    const userId = req.user!.userId;

    const exerciseCreates = data.exercises.map((ex) => {
      const weights = ex.weightsKg.length > 0 ? ex.weightsKg : Array(ex.setsCompleted).fill(0);
      const reps = ex.repsPerSet.length > 0 ? ex.repsPerSet : Array(ex.setsCompleted).fill(10);

      let topWeightKg = 0;
      let totalVolumeKg = 0;
      let best1Rm = 0;

      for (let i = 0; i < Math.max(weights.length, reps.length); i++) {
        const w = weights[i] ?? weights[weights.length - 1] ?? 0;
        const r = reps[i] ?? reps[reps.length - 1] ?? 0;
        if (w > topWeightKg) topWeightKg = w;
        totalVolumeKg += w * r;
        if (w > 0 && r > 0) {
          // Epley estimated 1RM formula
          const e1rm = r === 1 ? w : w * (1 + r / 30);
          if (e1rm > best1Rm) best1Rm = e1rm;
        }
      }

      return {
        exerciseId: ex.exerciseId || null,
        exerciseName: ex.exerciseName,
        setsCompleted: ex.setsCompleted,
        repsPerSet: reps,
        weightsKg: weights,
        topWeightKg: Math.round(topWeightKg * 10) / 10,
        totalVolumeKg: Math.round(totalVolumeKg * 10) / 10,
        estimated1RmKg: Math.round(best1Rm * 10) / 10,
        notes: ex.notes ?? null,
      };
    });

    const workoutLog = await prisma.workoutLog.create({
      data: {
        userId,
        planId: data.planId ?? null,
        workoutDayId: data.workoutDayId ?? null,
        workoutTitle: data.workoutTitle,
        durationMin: data.durationMin,
        perceivedEffort: data.perceivedEffort ?? null,
        notes: data.notes ?? null,
        exerciseLogs: {
          create: exerciseCreates,
        },
      },
      include: { exerciseLogs: true },
    });

    // Mark corresponding workout day as COMPLETED
    if (data.workoutDayId) {
      await prisma.workoutDay.updateMany({
        where: { id: data.workoutDayId, plan: { userId } },
        data: { status: WorkoutDayStatus.COMPLETED },
      });
    }

    // Batched Personal Record detection (eliminates N+1 per-exercise queries)
    const bestByExercise = new Map<string, (typeof workoutLog.exerciseLogs)[number]>();
    for (const ex of workoutLog.exerciseLogs) {
      if (ex.topWeightKg <= 0) continue;
      const prev = bestByExercise.get(ex.exerciseName);
      if (!prev || ex.topWeightKg > prev.topWeightKg) {
        bestByExercise.set(ex.exerciseName, ex);
      }
    }

    const candidateNames = Array.from(bestByExercise.keys());
    const newRecords = [];

    if (candidateNames.length > 0) {
      const existingRecords = await prisma.personalRecord.findMany({
        where: {
          userId,
          recordType: RecordType.MAX_WEIGHT,
          exerciseName: { in: candidateNames },
        },
        orderBy: { value: 'desc' },
      });

      const existingBestMap = new Map<string, (typeof existingRecords)[number]>();
      for (const rec of existingRecords) {
        if (!existingBestMap.has(rec.exerciseName)) {
          existingBestMap.set(rec.exerciseName, rec);
        }
      }

      const prOps = [];
      for (const [exerciseName, ex] of bestByExercise.entries()) {
        const existingBest = existingBestMap.get(exerciseName);
        if (!existingBest || ex.topWeightKg > existingBest.value) {
          prOps.push(
            existingBest
              ? prisma.personalRecord.update({
                  where: { id: existingBest.id },
                  data: {
                    value: ex.topWeightKg,
                    achievedAt: new Date(),
                    notes: `Achieved during ${data.workoutTitle} (est. 1RM: ${ex.estimated1RmKg} kg)`,
                  },
                })
              : prisma.personalRecord.create({
                  data: {
                    userId,
                    exerciseId: ex.exerciseId,
                    exerciseName: ex.exerciseName,
                    recordType: RecordType.MAX_WEIGHT,
                    value: ex.topWeightKg,
                    unit: 'kg',
                    notes: `Achieved during ${data.workoutTitle} (est. 1RM: ${ex.estimated1RmKg} kg)`,
                  },
                })
          );
        }
      }

      if (prOps.length > 0) {
        const createdOrUpdated = await prisma.$transaction(prOps);
        newRecords.push(...createdOrUpdated);
      }
    }

    res.status(201).json({ workoutLog, newRecords });
  } catch (err) {
    next(err);
  }
});

// Upload optional progress photo
router.post(
  '/photos',
  upload.single('photo'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw new AppError('Please attach an image file (JPG, PNG, or WebP, max 5MB).', 400);
      }
      const caption = typeof req.body.caption === 'string' ? req.body.caption.slice(0, 200) : null;
      const weightKg = req.body.weightKg ? Number(req.body.weightKg) : null;

      const imageUrl = await uploadProgressPhoto(
        req.user!.userId,
        req.file.buffer,
        req.file.mimetype,
        req.file.originalname
      );

      const photo = await prisma.progressPhoto.create({
        data: {
          userId: req.user!.userId,
          imageUrl,
          caption,
          weightKg: weightKg && !Number.isNaN(weightKg) ? weightKg : null,
        },
      });
      res.status(201).json({ photo });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/photos/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const photo = await prisma.progressPhoto.findFirst({
      where: { id, userId: req.user!.userId },
    });
    if (!photo) throw new AppError('Photo not found.', 404);

    await prisma.progressPhoto.delete({ where: { id: photo.id } });
    await deleteProgressPhotoAsset(photo.imageUrl);
    res.json({ message: 'Progress photo deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
