import { Router, Response, NextFunction } from 'express';
import { ExperienceLevel } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { queryExercises, syncExercisesFromWger } from '../services/exerciseApiService';

const router = Router();

// Public or authenticated exercise browsing with filters + optional live WGER integration
router.get('/', async (req, res: Response, next: NextFunction) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const muscle = typeof req.query.muscle === 'string' ? req.query.muscle : undefined;
    const equipment = typeof req.query.equipment === 'string' ? req.query.equipment : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const difficultyParam = typeof req.query.difficulty === 'string' ? req.query.difficulty.toUpperCase() : undefined;
    const difficulty =
      difficultyParam && ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].includes(difficultyParam)
        ? (difficultyParam as ExperienceLevel)
        : undefined;
    const includeExternal = req.query.syncExternal === 'true';
    const limit = req.query.limit ? Math.min(Number(req.query.limit) || 100, 150) : 100;

    const result = await queryExercises({
      search,
      muscle,
      equipment,
      difficulty,
      category,
      includeExternal,
      limit,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Metadata facets for filters
router.get('/meta/filters', async (_req, res: Response, next: NextFunction) => {
  try {
    const exercises = await prisma.exercise.findMany({
      select: { primaryMuscle: true, category: true, equipment: true },
    });

    const muscles = Array.from(new Set(exercises.map((e) => e.primaryMuscle))).sort();
    const categories = Array.from(new Set(exercises.map((e) => e.category))).sort();
    const equipment = Array.from(new Set(exercises.flatMap((e) => e.equipment))).sort();

    res.json({
      muscles,
      categories,
      equipment,
      difficulties: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
    });
  } catch (err) {
    next(err);
  }
});

// Trigger on-demand WGER sync (authenticated)
router.post('/sync', authenticate, async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const result = await syncExercisesFromWger(30);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const exercise = await prisma.exercise.findUnique({ where: { id } });
    if (!exercise) throw new AppError('Exercise not found.', 404);
    res.json({ exercise });
  } catch (err) {
    next(err);
  }
});

export default router;
