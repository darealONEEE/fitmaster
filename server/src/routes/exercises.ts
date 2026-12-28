import { Router, Response, NextFunction } from 'express';
import { ExperienceLevel } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { queryExercises, syncExercisesFromWger } from '../services/exerciseApiService';
import {
  findDemoPhotosByExerciseName,
  inferMovementPattern,
  searchFreeExerciseDb,
} from '../services/freeExerciseDbService';

const router = Router();

const createExerciseSchema = z.object({
  externalId: z.string().max(120).optional().nullable(),
  name: z.string().trim().min(2, 'Exercise name must be at least 2 characters').max(120),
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

function categoryFromMuscle(muscle: string): string {
  const m = muscle.toLowerCase();
  if (m === 'chest') return 'Chest';
  if (m === 'back') return 'Back';
  if (m === 'shoulders') return 'Shoulders';
  if (m === 'biceps' || m === 'triceps') return 'Arms';
  if (m === 'glutes') return 'Glutes';
  if (m === 'quads' || m === 'hamstrings' || m === 'calves') return 'Legs';
  return 'Core';
}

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
    const limit = req.query.limit ? Math.min(Number(req.query.limit) || 200, 300) : 200;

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

// Search 800+ Free Exercise DB external catalog (with Start & End execution photos)
router.get('/external-catalog', async (req, res: Response, next: NextFunction) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const muscle = typeof req.query.muscle === 'string' ? req.query.muscle : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : 30;
    const result = await searchFreeExerciseDb({ search, muscle, limit });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Fetch matching 2-frame execution photos from Free Exercise DB for any exercise name
router.get('/demo', async (req, res: Response, next: NextFunction) => {
  try {
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    if (!name) {
      res.json({ demo: null });
      return;
    }
    const demo = await findDemoPhotosByExerciseName(name);
    res.json({ demo });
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

// Create or import any custom/API exercise into the database
router.post('/', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = createExerciseSchema.parse(req.body);
    const normalizedMuscle = data.primaryMuscle.toLowerCase();
    const pattern = data.movementPattern || inferMovementPattern(data.name, normalizedMuscle);
    const category = data.category || categoryFromMuscle(normalizedMuscle);
    const slug = data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const externalId = data.externalId || `custom-${slug}`;

    const existing = await prisma.exercise.findUnique({ where: { externalId } });
    if (existing) {
      res.json({ exercise: existing });
      return;
    }

    const exercise = await prisma.exercise.create({
      data: {
        externalId,
        source: 'CUSTOM',
        name: data.name,
        description:
          data.description ||
          `Custom ${normalizedMuscle} exercise (${data.equipment.join(', ').replace(/_/g, ' ')}).`,
        primaryMuscle: normalizedMuscle,
        secondaryMuscles: data.secondaryMuscles.map((m) => m.toLowerCase()),
        category,
        equipment: data.equipment.map((e) => e.toLowerCase()),
        difficulty: data.difficulty,
        movementPattern: pattern,
        isCompound: data.isCompound ?? data.secondaryMuscles.length > 0,
        contraindications: [],
        instructions:
          data.instructions.length > 0
            ? data.instructions
            : [
                'Set up with a braced core and neutral spine before starting the movement.',
                'Move smoothly through a controlled full range of motion targeting the working muscle.',
                'Control the lowering phase for 2 seconds and breathe steadily on every rep.',
              ],
        cues: data.cues.length > 0 ? data.cues : ['Prioritize clean form and controlled tempo'],
        imageUrl: data.imageUrl ?? null,
        videoUrl:
          data.videoUrl ??
          `https://www.youtube.com/results?search_query=${encodeURIComponent(data.name + ' proper form')}`,
      },
    });

    res.status(201).json({ exercise });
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
