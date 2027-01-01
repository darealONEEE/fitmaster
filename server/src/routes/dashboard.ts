import { Router, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { calculateNutritionGuidance } from '../services/nutritionService';
import { getDailyMotivationalTip } from '../services/lifestyleService';
import { computeResumeState } from '../services/smartCoach';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const [user, activePlan, recentWorkouts, weightLogs, prCount] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          fullName: true,
          email: true,
          themePreference: true,
          lastViewedDayNumber: true,
          lastActiveAt: true,
          profile: true,
        },
      }),
      prisma.workoutPlan.findFirst({
        where: { userId, isActive: true },
        orderBy: { createdAt: 'desc' },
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
      }),
      prisma.workoutLog.findMany({
        where: { userId },
        orderBy: { completedAt: 'desc' },
        take: 20,
        include: { exerciseLogs: true },
      }),
      prisma.weightLog.findMany({
        where: { userId },
        orderBy: { loggedAt: 'desc' },
        take: 6,
      }),
      prisma.personalRecord.count({ where: { userId } }),
    ]);

    const profile = user?.profile ?? null;

    const jsDay = new Date().getDay();
    const fallbackToday = jsDay === 0 ? 7 : jsDay;
    const queryToday = Number(req.query.today);
    const todayNumber =
      Number.isInteger(queryToday) && queryToday >= 1 && queryToday <= 7
        ? queryToday
        : fallbackToday;
    const todayWorkout = activePlan?.days.find((d) => d.dayNumber === todayNumber) ?? null;

    const resumeState = computeResumeState(
      activePlan,
      recentWorkouts,
      user?.lastViewedDayNumber ?? 1,
      user?.lastActiveAt ?? new Date()
    );

    const actualScheduledWorkouts = activePlan
      ? activePlan.days.filter((d) => !d.isRestDay && d.status !== 'SKIPPED').length
      : profile?.gymDaysPerWeek ?? 3;
    const targetDaysPerWeek = Math.max(1, actualScheduledWorkouts);
    const completedInCycle = resumeState.completedWorkoutsInCycle;
    const weeklyCompletionPercent = Math.min(
      100,
      Math.round((completedInCycle / targetDaysPerWeek) * 100)
    );

    const nutritionTargets = profile ? calculateNutritionGuidance(profile).targets : null;
    const dailyTip = getDailyMotivationalTip(profile?.experienceLevel ?? 'BEGINNER');

    const latestWeightKg = weightLogs[0]?.weightKg ?? profile?.currentWeightKg ?? null;
    const oldestRecentWeightKg = weightLogs[weightLogs.length - 1]?.weightKg ?? latestWeightKg;
    const recentWeightChangeKg =
      latestWeightKg !== null && oldestRecentWeightKg !== null
        ? Math.round((latestWeightKg - oldestRecentWeightKg) * 10) / 10
        : 0;

    res.json({
      user: {
        id: user?.id,
        fullName: user?.fullName,
        email: user?.email,
        isGuest: false,
      },
      profile,
      resumeState,
      activePlan: activePlan
        ? {
            id: activePlan.id,
            name: activePlan.name,
            splitType: activePlan.splitType,
            daysPerWeek: activePlan.daysPerWeek,
            durationMin: activePlan.durationMin,
            skippedDaysCount: activePlan.skippedDaysCount,
            cycleLengthDays: activePlan.cycleLengthDays,
            schedule: activePlan.days.map((d) => ({
              id: d.id,
              dayNumber: d.dayNumber,
              dayName: d.dayName,
              title: d.title,
              isRestDay: d.isRestDay,
              status: d.status,
              originalDayName: d.originalDayName,
              isExtendedDay: d.isExtendedDay,
              focusMuscles: d.focusMuscles,
              exerciseCount: d.exercises.length,
              isToday: d.dayNumber === todayNumber,
              completedThisWeek: d.status === 'COMPLETED',
            })),
          }
        : null,
      todayWorkout,
      nutritionTargets,
      stats: {
        workoutsThisWeek: completedInCycle,
        targetDaysPerWeek,
        weeklyCompletionPercent,
        totalLoggedWorkouts: recentWorkouts.length,
        personalRecordsCount: prCount,
        latestWeightKg,
        recentWeightChangeKg,
      },
      recentActivities: recentWorkouts.slice(0, 5).map((w) => ({
        id: w.id,
        title: w.workoutTitle,
        completedAt: w.completedAt,
        durationMin: w.durationMin,
        perceivedEffort: w.perceivedEffort,
        exerciseCount: w.exerciseLogs.length,
        totalVolumeKg: Math.round(w.exerciseLogs.reduce((s, e) => s + e.totalVolumeKg, 0)),
      })),
      dailyTip,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
