import { Router, Response, NextFunction } from 'express';
import { ExperienceLevel } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { getAdaptiveLifestyleContent, getDailyMotivationalTip } from '../services/lifestyleService';

const router = Router();

router.use(authenticate);

router.get('/tips', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const profile = await prisma.fitnessProfile.findUnique({
      where: { userId: req.user!.userId },
      select: { experienceLevel: true },
    });

    const levelOverride = typeof req.query.level === 'string' ? req.query.level.toUpperCase() : undefined;
    const validOverride =
      levelOverride && ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].includes(levelOverride)
        ? (levelOverride as ExperienceLevel)
        : undefined;

    const effectiveLevel: ExperienceLevel = validOverride ?? profile?.experienceLevel ?? 'BEGINNER';
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;

    const data = getAdaptiveLifestyleContent(effectiveLevel, category);
    res.json({
      userLevel: profile?.experienceLevel ?? 'BEGINNER',
      ...data,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/daily-tip', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const profile = await prisma.fitnessProfile.findUnique({
      where: { userId: req.user!.userId },
      select: { experienceLevel: true },
    });
    const level: ExperienceLevel = profile?.experienceLevel ?? 'BEGINNER';
    res.json({ tip: getDailyMotivationalTip(level) });
  } catch (err) {
    next(err);
  }
});

export default router;
