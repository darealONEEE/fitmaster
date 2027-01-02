import { Router, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { calculateNutritionGuidance, searchFoodDatabase } from '../services/nutritionService';
import { getFilipinoMealsFromApi } from '../services/filipinoMealApiService';

const router = Router();

router.use(authenticate);

router.get('/plan', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const profile = await prisma.fitnessProfile.findUnique({
      where: { userId: req.user!.userId },
    });
    if (!profile) {
      throw new AppError('Complete your fitness assessment to view personalized nutrition guidance.', 400);
    }

    const guidance = calculateNutritionGuidance(profile);
    res.json({
      profileSummary: {
        primaryGoal: profile.primaryGoal,
        currentWeightKg: profile.currentWeightKg,
        targetWeightKg: profile.targetWeightKg,
        dietaryPreferences: profile.dietaryPreferences,
      },
      ...guidance,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/foods/search', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const result = await searchFoodDatabase(q);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Live Filipino meal recipes via TheMealDB API (12h cached with safe fallback)
router.get('/filipino-meals', async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const result = await getFilipinoMealsFromApi();
    res.set('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
