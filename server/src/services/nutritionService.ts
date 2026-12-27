import { ActivityLevel, FitnessProfile } from '@prisma/client';
import { env } from '../config/env';

export interface FoodItem {
  name: string;
  serving: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  category: 'protein' | 'carb' | 'fat' | 'produce';
  tags: string[];
  budgetTier: 'budget' | 'moderate';
  bestFor: ('bulking' | 'cutting' | 'maintenance')[];
}

export const AFFORDABLE_FOODS: FoodItem[] = [
  { name: 'Whole Eggs', serving: '2 large eggs', calories: 145, proteinG: 12, carbsG: 1, fatG: 10, category: 'protein', tags: ['vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Chicken Breast (skinless)', serving: '150g cooked', calories: 248, proteinG: 46, carbsG: 0, fatG: 5, category: 'protein', tags: ['high_protein', 'gluten_free', 'dairy_free', 'halal', 'budget_friendly'], budgetTier: 'budget', bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Canned Tuna in Water', serving: '1 can (120g drained)', calories: 130, proteinG: 28, carbsG: 0, fatG: 1, category: 'protein', tags: ['high_protein', 'gluten_free', 'dairy_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['cutting', 'maintenance'] },
  { name: 'Plain Greek Yogurt (2%)', serving: '200g cup', calories: 146, proteinG: 20, carbsG: 8, fatG: 4, category: 'protein', tags: ['vegetarian', 'gluten_free', 'high_protein', 'budget_friendly'], budgetTier: 'budget', bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Firm Tofu', serving: '150g', calories: 135, proteinG: 15, carbsG: 3, fatG: 7, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Cooked Lentils', serving: '1 cup (200g)', calories: 230, proteinG: 18, carbsG: 40, fatG: 1, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Lean Ground Beef (90/10)', serving: '150g cooked', calories: 325, proteinG: 38, carbsG: 0, fatG: 18, category: 'protein', tags: ['high_protein', 'gluten_free', 'dairy_free', 'halal'], budgetTier: 'moderate', bestFor: ['bulking', 'maintenance'] },
  { name: 'Cottage Cheese (Low-Fat)', serving: '200g', calories: 165, proteinG: 24, carbsG: 7, fatG: 4, category: 'protein', tags: ['vegetarian', 'gluten_free', 'high_protein', 'budget_friendly'], budgetTier: 'budget', bestFor: ['cutting', 'maintenance'] },
  { name: 'Rolled Oats', serving: '80g dry (~1 cup)', calories: 305, proteinG: 11, carbsG: 54, fatG: 5, category: 'carb', tags: ['vegan', 'vegetarian', 'dairy_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['bulking', 'maintenance', 'cutting'] },
  { name: 'White or Brown Rice', serving: '1 cup cooked (180g)', calories: 230, proteinG: 4, carbsG: 50, fatG: 1, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['bulking', 'maintenance'] },
  { name: 'Potatoes (Boiled or Baked)', serving: '250g medium', calories: 215, proteinG: 5, carbsG: 49, fatG: 0, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['cutting', 'maintenance', 'bulking'] },
  { name: 'Bananas', serving: '1 large banana', calories: 120, proteinG: 1, carbsG: 31, fatG: 0, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['bulking', 'maintenance', 'cutting'] },
  { name: 'Whole-Grain Bread', serving: '2 slices', calories: 170, proteinG: 8, carbsG: 30, fatG: 2, category: 'carb', tags: ['vegan', 'vegetarian', 'dairy_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['bulking', 'maintenance'] },
  { name: 'Natural Peanut Butter', serving: '2 tbsp (32g)', calories: 190, proteinG: 7, carbsG: 7, fatG: 16, category: 'fat', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['bulking'] },
  { name: 'Extra Virgin Olive Oil', serving: '1 tbsp (14g)', calories: 120, proteinG: 0, carbsG: 0, fatG: 14, category: 'fat', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['bulking', 'maintenance'] },
  { name: 'Frozen Mixed Vegetables & Broccoli', serving: '2 cups (180g)', calories: 65, proteinG: 4, carbsG: 12, fatG: 0, category: 'produce', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free', 'budget_friendly'], budgetTier: 'budget', bestFor: ['cutting', 'maintenance', 'bulking'] },
];

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};

export function calculateNutritionGuidance(profile: FitnessProfile) {
  // Mifflin-St Jeor Equation
  const sexOffset = profile.biologicalSex === 'MALE' ? 5 : -161;
  const bmr = Math.round(10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age + sexOffset);

  const activityFactor = ACTIVITY_MULTIPLIERS[profile.activityLevel] ?? 1.55;
  // Subtle training volume bump if gymDaysPerWeek is high and base activity is sedentary/light
  const trainingBonus = profile.gymDaysPerWeek >= 5 && profile.activityLevel === 'SEDENTARY' ? 150 : 0;
  const tdee = Math.round(bmr * activityFactor + trainingBonus);

  let calorieDelta = 0;
  let phase: 'bulking' | 'cutting' | 'maintenance' = 'maintenance';
  let proteinMultiplier = 1.8; // g per kg
  let fatRatio = 0.27;

  switch (profile.primaryGoal) {
    case 'MUSCLE_BUILDING':
      calorieDelta = 300;
      phase = 'bulking';
      proteinMultiplier = 2.0;
      fatRatio = 0.25;
      break;
    case 'STRENGTH_DEVELOPMENT':
    case 'GLUTE_DEVELOPMENT':
      calorieDelta = 200;
      phase = 'bulking';
      proteinMultiplier = 2.0;
      fatRatio = 0.26;
      break;
    case 'FAT_LOSS':
      calorieDelta = -450;
      phase = 'cutting';
      proteinMultiplier = 2.1;
      fatRatio = 0.26;
      break;
    case 'MUSCLE_DEFINITION':
    case 'LEAN_ATHLETIC':
    case 'LEAN_TONED':
      calorieDelta = -200;
      phase = 'cutting';
      proteinMultiplier = 2.0;
      fatRatio = 0.27;
      break;
    default:
      calorieDelta = 0;
      phase = 'maintenance';
      proteinMultiplier = 1.7;
      fatRatio = 0.28;
      break;
  }

  // Safe general educational floor
  const minCalories = profile.biologicalSex === 'MALE' ? 1500 : 1250;
  const dailyCalories = Math.max(minCalories, Math.round((tdee + calorieDelta) / 10) * 10);

  const proteinG = Math.round(profile.currentWeightKg * proteinMultiplier);
  const fatG = Math.round((dailyCalories * fatRatio) / 9);
  const remainingCals = Math.max(100, dailyCalories - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingCals / 4);
  const actualKcal = Math.max(1, proteinG * 4 + carbsG * 4 + fatG * 9);
  const proteinPct = Math.round(((proteinG * 4) / actualKcal) * 100);
  const fatPct = Math.round(((fatG * 9) / actualKcal) * 100);
  const carbsPct = Math.max(0, 100 - proteinPct - fatPct);

  // Hydration estimate: ~35 ml/kg + 500 ml per hour of training
  const hydrationLiters =
    Math.round(((profile.currentWeightKg * 35 + (profile.preferredDurationMin / 60) * 500) / 1000) * 10) / 10;

  // Filter foods cleanly based on dietary preferences
  const prefs = new Set(profile.dietaryPreferences.map((p) => p.toLowerCase()));
  const filteredFoods = AFFORDABLE_FOODS.filter((food) => {
    if (prefs.has('vegan') && !food.tags.includes('vegan')) return false;
    if (prefs.has('vegetarian') && !food.tags.includes('vegetarian')) return false;
    if (prefs.has('dairy_free') && !food.tags.includes('dairy_free')) return false;
    if (prefs.has('gluten_free') && !food.tags.includes('gluten_free')) return false;
    return true;
  });

  const isPlantBased = prefs.has('vegan') || prefs.has('vegetarian');

  const mealSuggestions = [
    {
      meal: 'Breakfast',
      title: isPlantBased ? 'High-Protein Overnight Oats & Soy/Pea Shake' : 'Protein Oats with Eggs or Greek Yogurt',
      description: isPlantBased
        ? 'Rolled oats cooked with plant milk, chia seeds, banana, peanut butter, and a scoop of plant protein.'
        : 'Rolled oats topped with banana & cinnamon alongside 2–3 whole eggs or 200g plain Greek yogurt.',
      approxMacros: {
        calories: Math.round(dailyCalories * 0.25),
        proteinG: Math.round(proteinG * 0.25),
      },
    },
    {
      meal: 'Lunch',
      title: isPlantBased ? 'Crispy Tofu, Lentil & Rice Power Bowl' : 'Grilled Chicken, Rice & Roasted Veggies',
      description: isPlantBased
        ? 'Seasoned pan-seared tofu, cooked lentils, steamed rice, frozen mixed greens, and olive oil dressing.'
        : 'Seasoned chicken breast (or canned tuna), jasmine/brown rice or boiled potatoes, broccoli, and 1 tbsp olive oil.',
      approxMacros: {
        calories: Math.round(dailyCalories * 0.32),
        proteinG: Math.round(proteinG * 0.32),
      },
    },
    {
      meal: 'Dinner',
      title: isPlantBased ? 'Chickpea & Tempeh Stir-Fry with Potatoes' : 'Lean Beef / Fish, Potatoes & Big Salad',
      description: isPlantBased
        ? 'Hearty vegetable stir-fry with tempeh/tofu, roasted baby potatoes, garlic, and sesame-ginger sauce.'
        : 'Lean ground beef, eggs, or baked fish with baked potatoes (high satiety for cutting) or pasta (for bulking) and greens.',
      approxMacros: {
        calories: Math.round(dailyCalories * 0.30),
        proteinG: Math.round(proteinG * 0.30),
      },
    },
    {
      meal: 'Snack / Post-Workout',
      title: isPlantBased ? 'Banana, Peanut Butter & Roasted Edamame' : 'Greek Yogurt / Cottage Cheese & Fruit Bowl',
      description:
        phase === 'bulking'
          ? 'Add granola, honey, or peanut butter for easy extra calories without feeling overly full.'
          : 'Focus on high-protein, high-volume berries or apples to stay full between meals.',
      approxMacros: {
        calories: Math.round(dailyCalories * 0.13),
        proteinG: Math.round(proteinG * 0.13),
      },
    },
  ];

  const preWorkoutTips = [
    'Eat 60–120 minutes before training: combine easy-to-digest carbs (banana, oats, rice, toast) with 20–30g lean protein.',
    'Keep fat and heavy fiber modest right before lifting to avoid sluggish digestion during squats or rows.',
    'Drink 400–500 ml of water with a pinch of electrolytes/salt 30–60 minutes before stepping into the gym.',
  ];

  const postWorkoutTips = [
    'Aim for 25–40g of quality protein within 1–3 hours after training to maximize muscle protein synthesis.',
    'Pair post-workout protein with carbohydrates (rice, potatoes, fruit, oats) to replenish muscle glycogen.',
    'Total daily protein and calorie consistency matters far more than hitting an exact 30-minute "anabolic window".',
  ];

  const hydrationReminders = [
    `Daily baseline target: ~${hydrationLiters} L (${Math.round(hydrationLiters * 4)} glasses) — increase on hot or high-sweat days.`,
    'Start your morning with 400–500 ml of water before coffee.',
    'Sip 150–250 ml every 15–20 minutes during workouts; pale-straw urine color is a practical hydration check.',
  ];

  return {
    disclaimer:
      'Educational Guidance Only: These calorie, macro, and hydration estimates are calculated using general sports nutrition equations for educational purposes and are not medical advice or clinical prescriptions. Consult a registered dietitian or physician for medical or clinical nutrition needs.',
    targets: {
      bmr,
      tdee,
      dailyCalories,
      calorieDelta,
      phase,
      proteinG,
      carbsG,
      fatG,
      hydrationLiters,
      macroPercentages: {
        protein: proteinPct,
        carbs: carbsPct,
        fat: fatPct,
      },
    },
    mealSuggestions,
    bulkingFoods: filteredFoods.filter((f) => f.bestFor.includes('bulking')),
    cuttingFoods: filteredFoods.filter((f) => f.bestFor.includes('cutting')),
    allRecommendedFoods: filteredFoods,
    preWorkoutTips,
    postWorkoutTips,
    hydrationReminders,
  };
}

const foodSearchCache = new Map<string, { data: unknown[]; expiresAt: number }>();

export async function searchFoodDatabase(query: string) {
  const q = query.trim();
  if (!q) {
    return {
      source: 'local',
      results: AFFORDABLE_FOODS.map((f) => ({
        name: f.name,
        serving: f.serving,
        calories: f.calories,
        proteinG: f.proteinG,
        carbsG: f.carbsG,
        fatG: f.fatG,
      })),
    };
  }

  const cacheKey = q.toLowerCase();
  const cached = foodSearchCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return { source: 'usda_cached', results: cached.data };
  }

  try {
    const url = `${env.usdaApiBaseUrl}/foods/search?api_key=${encodeURIComponent(env.usdaApiKey)}&query=${encodeURIComponent(q)}&pageSize=8&dataType=Foundation,SR%20Legacy`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`USDA HTTP ${res.status}`);

    const payload = (await res.json()) as {
      foods?: {
        description: string;
        foodNutrients?: { nutrientName: string; unitName?: string; value: number }[];
      }[];
    };

    const mapped = (payload.foods ?? []).map((food) => {
      const findNutrient = (match: string) =>
        Math.round(
          food.foodNutrients?.find((n) => n.nutrientName.toLowerCase().includes(match))?.value ?? 0
        );
      const energyKcal = Math.round(
        food.foodNutrients?.find(
          (n) =>
            n.nutrientName.toLowerCase().includes('energy') &&
            n.unitName?.toUpperCase() === 'KCAL'
        )?.value ?? findNutrient('energy')
      );
      return {
        name: food.description,
        serving: '100g',
        calories: energyKcal,
        proteinG: findNutrient('protein'),
        carbsG: findNutrient('carbohydrate'),
        fatG: findNutrient('total lipid'),
      };
    });

    if (mapped.length > 0) {
      foodSearchCache.set(cacheKey, { data: mapped, expiresAt: Date.now() + 15 * 60 * 1000 });
      return { source: 'usda_live', results: mapped };
    }
  } catch (err) {
    console.warn('[NutritionService] USDA fallback:', err instanceof Error ? err.message : err);
  }

  const localMatches = AFFORDABLE_FOODS.filter((f) =>
    f.name.toLowerCase().includes(q.toLowerCase()) ||
    f.category.toLowerCase().includes(q.toLowerCase())
  ).map((f) => ({
    name: f.name,
    serving: f.serving,
    calories: f.calories,
    proteinG: f.proteinG,
    carbsG: f.carbsG,
    fatG: f.fatG,
  }));

  return { source: 'local_fallback', results: localMatches };
}
