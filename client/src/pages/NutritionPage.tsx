import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  ChevronDown,
  ChevronUp,
  Droplets,
  ExternalLink,
  Flame,
  Globe,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Utensils,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import {
  dateSeedNumber,
  ExternalFilipinoMealDto,
  filterMealsForDiet,
  filterStaplesForDiet,
  getLocalDateKey,
  MEAL_SLOT_SHARES,
  MealCuisine,
  MealSlotKey,
  pickRotatedStaples,
} from '../data/nutritionPools';
import { formatGoalLabel, NutritionTargets } from '../types';

interface FoodItem {
  name: string;
  serving: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  category?: string;
  budgetTier?: string;
}

interface NutritionResponse {
  disclaimer: string;
  profileSummary: {
    primaryGoal: string;
    currentWeightKg: number;
    targetWeightKg: number | null;
    dietaryPreferences: string[];
  };
  targets: NutritionTargets;
  mealSuggestions: {
    meal: string;
    title: string;
    description: string;
    approxMacros: { calories: number; proteinG: number };
  }[];
  bulkingFoods: FoodItem[];
  cuttingFoods: FoodItem[];
  preWorkoutTips: string[];
  postWorkoutTips: string[];
  hydrationReminders: string[];
}

const MEAL_SLOTS: MealSlotKey[] = [
  'Breakfast',
  'Lunch',
  'Dinner',
  'Snack / Post-Workout',
];

export default function NutritionPage() {
  const { user } = useAuth();
  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());
  const [data, setData] = useState<NutritionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [foodTab, setFoodTab] = useState<'bulking' | 'cutting'>('bulking');
  const [cuisine, setCuisine] = useState<MealCuisine>(() => {
    const saved = localStorage.getItem('fitmaster_meal_cuisine');
    return saved === 'classic' ? 'classic' : 'filipino';
  });
  const [apiFilipinoMeals, setApiFilipinoMeals] = useState<ExternalFilipinoMealDto[]>([]);
  const [filipinoApiSource, setFilipinoApiSource] = useState<string | null>(null);
  const [openRecipeSlot, setOpenRecipeSlot] = useState<string | null>(null);

  const userKey = user?.id ?? 'account';
  const waterStorageKey = `fitmaster_water_${userKey}_${todayKey}`;
  const mealOffsetKey = `fitmaster_meal_offsets_${userKey}_${todayKey}`;
  const foodOffsetKey = `fitmaster_food_offsets_${userKey}_${todayKey}`;

  // Hydration tracker starts fresh at 0 every new calendar day
  const [waterGlasses, setWaterGlasses] = useState<number>(() => {
    const saved = localStorage.getItem(waterStorageKey);
    return saved ? Math.max(0, Number(saved) || 0) : 0;
  });

  // Per-meal regenerate offsets (persisted per local day so every day auto-generates fresh meals!)
  const [mealOffsets, setMealOffsets] = useState<Record<MealSlotKey, number>>(() => {
    try {
      const saved = localStorage.getItem(mealOffsetKey);
      if (saved) return JSON.parse(saved) as Record<MealSlotKey, number>;
    } catch {
      // ignore
    }
    return { Breakfast: 0, Lunch: 0, Dinner: 0, 'Snack / Post-Workout': 0 };
  });

  // Everyday foods regenerate offsets (bulking & cutting independently)
  const [foodOffsets, setFoodOffsets] = useState<{ bulking: number; cutting: number }>(() => {
    try {
      const saved = localStorage.getItem(foodOffsetKey);
      if (saved) return JSON.parse(saved) as { bulking: number; cutting: number };
    } catch {
      // ignore
    }
    return { bulking: 0, cutting: 0 };
  });

  // Food search (USDA + local fallback)
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FoodItem[]>([]);
  const [searchSource, setSearchSource] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  // Automatic midnight rollover check: resets hydration to 0 & generates a fresh day's food automatically
  useEffect(() => {
    const id = window.setInterval(() => {
      const currentKey = getLocalDateKey();
      if (currentKey !== todayKey) {
        setTodayKey(currentKey);
        setWaterGlasses(0);
        setMealOffsets({ Breakfast: 0, Lunch: 0, Dinner: 0, 'Snack / Post-Workout': 0 });
        setFoodOffsets({ bulking: 0, cutting: 0 });
      }
    }, 30_000);
    return () => window.clearInterval(id);
  }, [todayKey]);

  // Reload stored daily hydration/offsets when user or date changes
  useEffect(() => {
    const savedWater = localStorage.getItem(waterStorageKey);
    setWaterGlasses(savedWater ? Math.max(0, Number(savedWater) || 0) : 0);

    try {
      const savedMeals = localStorage.getItem(mealOffsetKey);
      setMealOffsets(
        savedMeals
          ? (JSON.parse(savedMeals) as Record<MealSlotKey, number>)
          : { Breakfast: 0, Lunch: 0, Dinner: 0, 'Snack / Post-Workout': 0 }
      );
    } catch {
      setMealOffsets({ Breakfast: 0, Lunch: 0, Dinner: 0, 'Snack / Post-Workout': 0 });
    }

    try {
      const savedFoods = localStorage.getItem(foodOffsetKey);
      setFoodOffsets(
        savedFoods
          ? (JSON.parse(savedFoods) as { bulking: number; cutting: number })
          : { bulking: 0, cutting: 0 }
      );
    } catch {
      setFoodOffsets({ bulking: 0, cutting: 0 });
    }
  }, [waterStorageKey, mealOffsetKey, foodOffsetKey]);

  useEffect(() => {
    Promise.all([
      apiRequest<NutritionResponse>('/nutrition/plan'),
      apiRequest<{ source: string; meals: ExternalFilipinoMealDto[] }>('/nutrition/filipino-meals').catch(
        () => ({ source: 'fallback', meals: [] as ExternalFilipinoMealDto[] })
      ),
    ])
      .then(([planRes, phRes]) => {
        setData(planRes);
        setFoodTab(planRes.targets.phase === 'cutting' ? 'cutting' : 'bulking');
        if (Array.isArray(phRes?.meals)) {
          setApiFilipinoMeals(phRes.meals);
          setFilipinoApiSource(phRes.source);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleCuisineChange = (next: MealCuisine) => {
    setCuisine(next);
    setOpenRecipeSlot(null);
    try {
      localStorage.setItem('fitmaster_meal_cuisine', next);
    } catch {
      // ignore
    }
  };

  const updateWater = (next: number) => {
    const clamped = Math.max(0, Math.min(24, next));
    setWaterGlasses(clamped);
    localStorage.setItem(waterStorageKey, String(clamped));
  };

  const regenerateMealSlot = (slot: MealSlotKey) => {
    setMealOffsets((prev) => {
      const next = { ...prev, [slot]: (prev[slot] ?? 0) + 1 };
      localStorage.setItem(mealOffsetKey, JSON.stringify(next));
      return next;
    });
  };

  const regenerateAllMeals = () => {
    setMealOffsets((prev) => {
      const next: Record<MealSlotKey, number> = {
        Breakfast: (prev.Breakfast ?? 0) + 1,
        Lunch: (prev.Lunch ?? 0) + 1,
        Dinner: (prev.Dinner ?? 0) + 1,
        'Snack / Post-Workout': (prev['Snack / Post-Workout'] ?? 0) + 1,
      };
      localStorage.setItem(mealOffsetKey, JSON.stringify(next));
      return next;
    });
  };

  const regenerateEverydayFoods = () => {
    setFoodOffsets((prev) => {
      const next = { ...prev, [foodTab]: prev[foodTab] + 1 };
      localStorage.setItem(foodOffsetKey, JSON.stringify(next));
      return next;
    });
  };

  const handleFoodSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await apiRequest<{ source: string; results: FoodItem[] }>(
        `/nutrition/foods/search?q=${encodeURIComponent(query.trim())}`
      );
      setSearchResults(res.results);
      setSearchSource(res.source);
    } finally {
      setSearching(false);
    }
  };

  const dailySeed = useMemo(() => dateSeedNumber(todayKey), [todayKey]);

  const dailyMeals = useMemo(() => {
    if (!data) return [];
    const prefs = data.profileSummary.dietaryPreferences || [];
    return MEAL_SLOTS.map((slot, idx) => {
      const pool = filterMealsForDiet(slot, prefs, cuisine, apiFilipinoMeals);
      const offset = mealOffsets[slot] ?? 0;
      const picked = pool[(dailySeed + idx * 3 + offset) % pool.length];
      const share = MEAL_SLOT_SHARES[slot];
      return {
        id: picked.id,
        meal: slot,
        title: picked.title,
        description: picked.description,
        imageUrl: picked.imageUrl ?? null,
        youtubeUrl: picked.youtubeUrl ?? null,
        ingredients: picked.ingredients ?? [],
        instructions: picked.instructions ?? '',
        source: picked.source ?? (cuisine === 'filipino' ? 'curated_filipino' : 'curated_classic'),
        approxMacros: {
          calories: Math.round(data.targets.dailyCalories * share),
          proteinG: Math.round(data.targets.proteinG * share),
        },
        poolCount: pool.length,
      };
    });
  }, [data, dailySeed, mealOffsets, cuisine, apiFilipinoMeals]);

  const displayedFoods = useMemo(() => {
    if (!data) return [];
    const prefs = data.profileSummary.dietaryPreferences || [];
    const pool = filterStaplesForDiet(foodTab, prefs, cuisine);
    const offset = foodOffsets[foodTab] ?? 0;
    return pickRotatedStaples(pool, dailySeed + offset * 3 + (foodTab === 'cutting' ? 5 : 0), 8);
  }, [data, foodTab, dailySeed, foodOffsets, cuisine]);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800/60" />;
  }

  if (!data) return null;

  const { targets } = data;
  const targetGlasses = Math.round(targets.hydrationLiters * 4);
  const hydrationPct = Math.min(100, Math.round((waterGlasses / Math.max(1, targetGlasses)) * 100));
  const prettyToday = new Date(`${todayKey}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Educational Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-[#AAC4F5] bg-[#E3F2FD]/75 p-4 text-xs text-[#0D47A1] dark:border-[#0D47A1] dark:bg-[#0D47A1]/25 dark:text-[#E3F2FD]">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#2196F3] dark:text-[#90CAF9]" />
        <p>{data.disclaimer}</p>
      </div>

      {/* Targets Overview */}
      <div className="card p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                Goal: {formatGoalLabel(data.profileSummary.primaryGoal)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#E3F2FD] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#90CAF9]">
                <Calendar className="h-3 w-3" /> Menu for {prettyToday}
              </span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              Nutrition &amp; Fueling Guide
            </h1>
          </div>
          <span className="rounded-xl bg-[#E3F2FD] dark:bg-[#2196F3]/20 px-3.5 py-2 text-xs font-bold capitalize text-[#0D47A1] dark:text-[#90CAF9]">
            Phase: {targets.phase} ({targets.calorieDelta >= 0 ? `+${targets.calorieDelta}` : targets.calorieDelta} kcal vs TDEE)
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#2196F3]/40 bg-[#E3F2FD]/80 dark:bg-[#2196F3]/15 p-5">
            <div className="flex items-center justify-between text-[#0D47A1] dark:text-[#90CAF9]">
              <span className="text-xs font-bold uppercase">Daily Target</span>
              <Flame className="h-4 w-4" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold">{targets.dailyCalories.toLocaleString()}</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              kcal/day • BMR {targets.bmr} • TDEE {targets.tdee}
            </p>
          </div>

          <div className="rounded-2xl border border-[#AAC4F5]/70 bg-white p-5 dark:border-[#0D47A1]/50 dark:bg-[#0B1B36]">
            <span className="text-xs font-bold uppercase text-[#0D47A1] dark:text-[#90CAF9]">Protein</span>
            <p className="mt-2 font-display text-3xl font-bold">{targets.proteinG}g</p>
            <p className="mt-1 text-xs text-slate-500">{targets.macroPercentages.protein}% of daily intake</p>
          </div>

          <div className="rounded-2xl border border-[#AAC4F5]/70 bg-white p-5 dark:border-[#0D47A1]/50 dark:bg-[#0B1B36]">
            <span className="text-xs font-bold uppercase text-[#2196F3] dark:text-[#90CAF9]">Carbohydrates</span>
            <p className="mt-2 font-display text-3xl font-bold">{targets.carbsG}g</p>
            <p className="mt-1 text-xs text-slate-500">{targets.macroPercentages.carbs}% of daily intake</p>
          </div>

          <div className="rounded-2xl border border-[#AAC4F5]/70 bg-white p-5 dark:border-[#0D47A1]/50 dark:bg-[#0B1B36]">
            <span className="text-xs font-bold uppercase text-[#0D47A1]/75 dark:text-[#AAC4F5]">Healthy Fats</span>
            <p className="mt-2 font-display text-3xl font-bold">{targets.fatG}g</p>
            <p className="mt-1 text-xs text-slate-500">{targets.macroPercentages.fat}% of daily intake</p>
          </div>
        </div>

        {/* Visual Macro Split Bar */}
        <div className="mt-5">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#E3F2FD] dark:bg-[#071426]">
            <div className="bg-[#0D47A1]" style={{ width: `${targets.macroPercentages.protein}%` }} />
            <div className="bg-[#2196F3]" style={{ width: `${targets.macroPercentages.carbs}%` }} />
            <div className="bg-[#90CAF9]" style={{ width: `${targets.macroPercentages.fat}%` }} />
          </div>
        </div>
      </div>

      {/* Meal Ideas + Hydration Tracker */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Utensils className="h-5 w-5 text-[#2196F3] dark:text-[#90CAF9]" />
                <h2 className="font-display text-xl font-bold">Practical Daily Meal Suggestions</h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Auto-refreshes every day ·{' '}
                {cuisine === 'filipino'
                  ? apiFilipinoMeals.length > 0 && filipinoApiSource?.includes('themealdb')
                    ? 'Powered by TheMealDB Filipino API + Pinoy Fitness Kitchen'
                    : 'Filipino Fitness Kitchen (Everyday Pinoy Meals)'
                  : `Tailored to (${data.profileSummary.dietaryPreferences.map((d) => d.replace(/_/g, ' ')).join(', ')})`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#AAC4F5] bg-[#E3F2FD]/70 p-0.5 dark:border-[#0D47A1] dark:bg-[#071426]">
                <button
                  type="button"
                  onClick={() => handleCuisineChange('filipino')}
                  className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                    cuisine === 'filipino'
                      ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                      : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                  }`}
                >
                  Filipino
                </button>
                <button
                  type="button"
                  onClick={() => handleCuisineChange('classic')}
                  className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                    cuisine === 'classic'
                      ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                      : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                  }`}
                >
                  Classic
                </button>
              </div>
              <button
                type="button"
                onClick={regenerateAllMeals}
                className="btn-secondary py-1.5 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#2196F3]" /> Regenerate All
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {dailyMeals.map((m) => {
              const hasRecipeDetails = m.ingredients.length > 0 || Boolean(m.instructions);
              const isRecipeOpen = openRecipeSlot === m.meal;
              return (
                <div
                  key={m.meal}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-[#0D47A1]/50 dark:bg-[#060E1F]/65"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                        {m.meal}
                      </span>
                      {m.source === 'themealdb_filipino' && (
                        <span className="inline-flex items-center gap-1 rounded bg-[#E3F2FD] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0D47A1] dark:bg-[#0D47A1]/50 dark:text-[#90CAF9]">
                          <Globe className="h-2.5 w-2.5 text-[#2196F3]" /> TheMealDB PH
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500">
                        ~{m.approxMacros.calories} kcal • ~{m.approxMacros.proteinG}g protein
                      </span>
                      <button
                        type="button"
                        onClick={() => regenerateMealSlot(m.meal)}
                        title={`Regenerate ${m.meal}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#AAC4F5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0D47A1] transition-colors hover:border-[#2196F3] hover:bg-[#E3F2FD] dark:border-[#0D47A1] dark:bg-[#0B1B36] dark:text-[#90CAF9]"
                      >
                        <RefreshCw className="h-3 w-3 text-[#2196F3]" /> Swap Meal
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 flex items-start gap-3">
                    {m.imageUrl && (
                      <img
                        src={m.imageUrl}
                        alt={m.title}
                        loading="lazy"
                        className="h-16 w-16 shrink-0 rounded-xl border border-[#AAC4F5]/70 object-cover dark:border-[#0D47A1]/60"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base font-bold">{m.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {m.description}
                      </p>
                      {hasRecipeDetails && (
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setOpenRecipeSlot(isRecipeOpen ? null : m.meal)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0D47A1] hover:text-[#2196F3] dark:text-[#90CAF9]"
                          >
                            {isRecipeOpen ? (
                              <>
                                <ChevronUp className="h-3.5 w-3.5" /> Hide Recipe
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-3.5 w-3.5" /> View Ingredients &amp; Recipe
                              </>
                            )}
                          </button>
                          {m.youtubeUrl && (
                            <a
                              href={m.youtubeUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2196F3] hover:underline dark:text-[#90CAF9]"
                            >
                              Watch Cooking Video <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {hasRecipeDetails && isRecipeOpen && (
                    <div className="mt-3 space-y-2.5 rounded-xl border border-[#AAC4F5]/60 bg-white p-3.5 text-xs dark:border-[#0D47A1]/60 dark:bg-[#0B1B36]">
                      {m.ingredients.length > 0 && (
                        <div>
                          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                            Ingredients
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {m.ingredients.map((ing, i) => (
                              <span
                                key={i}
                                className="rounded-md bg-[#E3F2FD] px-2 py-0.5 text-[11px] font-medium text-[#0D47A1] dark:bg-[#0D47A1]/40 dark:text-[#E3F2FD]"
                              >
                                {ing}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {m.instructions && (
                        <div>
                          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                            Preparation
                          </p>
                          <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-600 dark:text-[#AAC4F5]">
                            {m.instructions}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Hydration & Pre/Post Tips */}
        <div className="space-y-6 lg:col-span-5">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="h-5 w-5 text-[#2196F3]" />
                <h2 className="font-display text-lg font-bold">Hydration Tracker</h2>
              </div>
              <span className="text-xs font-bold text-[#2196F3] dark:text-[#90CAF9]">
                {(waterGlasses * 0.25).toFixed(2)} / {targets.hydrationLiters} L
              </span>
            </div>
            <p className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#AAC4F5]">
              {prettyToday} · Resets automatically at midnight
            </p>

            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#E3F2FD] dark:bg-[#071426]">
              <div
                className="h-full rounded-full bg-[#2196F3] transition-all duration-300"
                style={{ width: `${hydrationPct}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500">{waterGlasses} of {targetGlasses} glasses (250 ml)</p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateWater(waterGlasses - 1)}
                  disabled={waterGlasses === 0}
                  title="Remove 1 glass"
                  className="btn-secondary px-2 py-1.5 text-xs disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateWater(waterGlasses + 1)}
                  className="btn-primary py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> +1 Glass
                </button>
                {waterGlasses > 0 && (
                  <button
                    type="button"
                    onClick={() => updateWater(0)}
                    title="Reset today's water"
                    className="btn-ghost px-2 py-1.5 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <ul className="mt-4 list-disc space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-400">
              {data.hydrationReminders.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-[#2196F3]" />
              <h2 className="font-display text-lg font-bold">Pre &amp; Post-Workout Fueling</h2>
            </div>
            <div className="mt-4 space-y-4 text-xs">
              <div>
                <p className="font-bold uppercase tracking-wider text-[#0D47A1] dark:text-[#90CAF9]">Before Training</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                  {data.preWorkoutTips.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              </div>
              <div>
                <p className="font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#AAC4F5]">After Training</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                  {data.postWorkoutTips.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Affordable Foods for Bulking & Cutting (Daily Rotation + Regenerate) */}
      <div className="card p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold">
              {cuisine === 'filipino' ? 'Affordable Everyday Pinoy Foods' : 'Affordable Everyday Foods'}
            </h2>
            <p className="text-xs text-slate-500">
              {cuisine === 'filipino'
                ? 'Fresh palengke & grocery-friendly Filipino staples generated daily — tap Regenerate anytime.'
                : 'Fresh grocery-friendly staples generated daily — tap Regenerate anytime for new options.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={regenerateEverydayFoods}
              className="btn-secondary py-1.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#2196F3]" /> Regenerate Foods
            </button>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setFoodTab('bulking')}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold transition-all ${
                  foodTab === 'bulking'
                    ? 'bg-[#2196F3] text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Bulking Staples
              </button>
              <button
                type="button"
                onClick={() => setFoodTab('cutting')}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold transition-all ${
                  foodTab === 'cutting'
                    ? 'bg-[#2196F3] text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Cutting Staples
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {displayedFoods.map((food) => (
            <div key={food.name} className="rounded-xl border border-slate-200/80 p-4 dark:border-[#0D47A1]/50">
              <p className="font-display text-sm font-bold">{food.name}</p>
              <p className="text-[11px] text-slate-500">{food.serving}</p>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="font-bold text-[#2196F3] dark:text-[#90CAF9]">{food.calories} kcal</span>
                <span className="text-slate-500">
                  P {food.proteinG}g • C {food.carbsG}g • F {food.fatG}g
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Food Nutrition Lookup (USDA FoodData Central via Backend) */}
      <div className="card p-6">
        <h2 className="font-display text-lg font-bold">Quick Food Nutrition Lookup</h2>
        <p className="text-xs text-slate-500">
          Powered by live USDA FoodData Central lookup with automatic offline fallback.
        </p>

        <form onSubmit={handleFoodSearch} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any food (e.g., chicken breast, oats, salmon, banana)..."
              className="input-field pl-10"
            />
          </div>
          <button type="submit" disabled={searching} className="btn-primary">
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {searchResults.length > 0 && (
          <div className="mt-4 space-y-2">
            {searchSource && (
              <p className="text-[11px] text-slate-400">
                Source: {searchSource.includes('usda') ? 'USDA FoodData Central API' : 'Local Affordable Food Database'}
              </p>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              {searchResults.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs dark:border-[#0D47A1]/50">
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-semibold">{item.name}</p>
                    <p className="text-[11px] text-slate-500">{item.serving}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-[#2196F3] dark:text-[#90CAF9]">{item.calories} kcal</p>
                    <p className="text-[11px] text-slate-500">
                      P {item.proteinG}g • C {item.carbsG}g • F {item.fatG}g
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
