import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  themePreference: z.enum(['dark', 'light']).optional(),
  age: z.number().int().min(13, 'Minimum age is 13').max(100),
  biologicalSex: z.enum(['MALE', 'FEMALE']),
  genderIdentity: z.string().trim().max(50).optional().nullable(),
  heightCm: z.number().min(100).max(250),
  currentWeightKg: z.number().min(30).max(300),
  targetWeightKg: z.number().min(30).max(300).optional().nullable(),
  bodyFatPercent: z.number().min(3).max(65).optional().nullable(),
  chestCm: z.number().min(40).max(200).optional().nullable(),
  waistCm: z.number().min(40).max(200).optional().nullable(),
  hipsCm: z.number().min(40).max(200).optional().nullable(),
  armsCm: z.number().min(15).max(80).optional().nullable(),
  thighsCm: z.number().min(25).max(120).optional().nullable(),
  experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  primaryGoal: z.string().min(2).max(60),
  secondaryGoals: z.array(z.string()).default([]),
  gymDaysPerWeek: z.number().int().min(2).max(7),
  preferredDurationMin: z.number().int().min(20).max(240),
  availableEquipment: z.array(z.string()).min(1, 'Select at least one equipment option'),
  targetMuscleGroups: z.array(z.string()).default([]),
  workoutPreferences: z.array(z.string()).default([]),
  dietaryPreferences: z.array(z.string()).default(['balanced']),
  limitations: z.array(z.string()).default([]),
  limitationNotes: z.string().max(400).optional().nullable(),
  activityLevel: z.enum(['SEDENTARY', 'LIGHT', 'MODERATE', 'ACTIVE', 'VERY_ACTIVE']).default('MODERATE'),
});

const themeSchema = z.object({
  themePreference: z.enum(['dark', 'light']),
});

router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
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
    if (!user) throw new AppError('User not found.', 404);
    res.json({ user, profile: user.profile });
  } catch (err) {
    next(err);
  }
});

router.put('/', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = profileSchema.parse(req.body);
    const userId = req.user!.userId;

    const { fullName, themePreference, ...profileFields } = data;

    if (fullName || themePreference) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          ...(fullName ? { fullName } : {}),
          ...(themePreference ? { themePreference } : {}),
        },
      });
    }

    const existing = await prisma.fitnessProfile.findUnique({ where: { userId } });

    const profile = await prisma.fitnessProfile.upsert({
      where: { userId },
      update: {
        ...profileFields,
        assessmentCompleted: true,
      },
      create: {
        userId,
        ...profileFields,
        assessmentCompleted: true,
      },
    });

    // Seed an initial weight log, or append a new entry when weight changes in Assessment / Profile
    const weightCount = await prisma.weightLog.count({ where: { userId } });
    const weightChanged =
      existing && Math.abs(existing.currentWeightKg - profile.currentWeightKg) >= 0.1;
    if (weightCount === 0 || (!existing && profile.currentWeightKg) || weightChanged) {
      await prisma.weightLog.create({
        data: {
          userId,
          weightKg: profile.currentWeightKg,
          bodyFatPercent: profile.bodyFatPercent ?? null,
          notes:
            weightCount === 0
              ? 'Initial fitness assessment weight'
              : 'Updated from Fitness Assessment / Profile',
        },
      });
    }

    // Record baseline measurements or append a new snapshot whenever assessment measurements change
    const hasMeasurements =
      profile.chestCm || profile.waistCm || profile.hipsCm || profile.armsCm || profile.thighsCm;
    const measurementCount = await prisma.measurementLog.count({ where: { userId } });
    const measurementsChanged =
      existing &&
      (existing.chestCm !== profile.chestCm ||
        existing.waistCm !== profile.waistCm ||
        existing.hipsCm !== profile.hipsCm ||
        existing.armsCm !== profile.armsCm ||
        existing.thighsCm !== profile.thighsCm);
    if (hasMeasurements && (measurementCount === 0 || measurementsChanged)) {
      await prisma.measurementLog.create({
        data: {
          userId,
          chestCm: profile.chestCm,
          waistCm: profile.waistCm,
          hipsCm: profile.hipsCm,
          armsCm: profile.armsCm,
          thighsCm: profile.thighsCm,
          notes:
            measurementCount === 0
              ? 'Baseline assessment measurements'
              : 'Updated from Fitness Assessment',
        },
      });
    }

    const updatedUser = await prisma.user.findUnique({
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

    res.json({ user: updatedUser, profile });
  } catch (err) {
    next(err);
  }
});

router.patch('/theme', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { themePreference } = themeSchema.parse(req.body);
    await prisma.user.update({
      where: { id: req.user!.userId },
      data: { themePreference },
    });
    res.json({ themePreference });
  } catch (err) {
    next(err);
  }
});

export default router;
