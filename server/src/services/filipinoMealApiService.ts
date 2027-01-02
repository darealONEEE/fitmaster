export type MealSlotKey = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack / Post-Workout';

export interface ExternalFilipinoMeal {
  id: string;
  externalId: string;
  slot: MealSlotKey;
  title: string;
  description: string;
  tags: string[];
  imageUrl: string | null;
  youtubeUrl: string | null;
  ingredients: string[];
  instructions: string;
  source: 'themealdb_filipino';
}

interface MealDbSummary {
  idMeal: string;
  strMeal: string;
  strMealThumb?: string;
}

interface MealDbDetail extends Record<string, string | null | undefined> {
  idMeal: string;
  strMeal: string;
  strCategory?: string;
  strArea?: string;
  strInstructions?: string;
  strMealThumb?: string;
  strYoutube?: string;
}

const THEMEALDB_BASE = 'https://www.themealdb.com/api/json/v1/1';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

let cachedFilipinoMeals: { data: ExternalFilipinoMeal[]; expiresAt: number } | null = null;
let inFlightFetch: Promise<ExternalFilipinoMeal[]> | null = null;

function inferSlotAndTags(meal: MealDbDetail): { slot: MealSlotKey; tags: string[]; fitnessTip: string } {
  const name = (meal.strMeal || '').toLowerCase();
  const cat = (meal.strCategory || '').toLowerCase();

  if (name.includes('tortang talong') || name.includes('egg')) {
    return {
      slot: 'Breakfast',
      tags: ['omnivore', 'vegetarian', 'dairy_free', 'gluten_free'],
      fitnessTip: 'Pair with steamed rice or pandesal and extra egg whites for higher breakfast protein.',
    };
  }

  if (
    cat === 'vegetarian' ||
    cat === 'vegan' ||
    name.includes('eggplant') ||
    name.includes('tofu') ||
    name.includes('monggo')
  ) {
    const slot: MealSlotKey = name.includes('crispy') ? 'Snack / Post-Workout' : 'Lunch';
    return {
      slot,
      tags: ['omnivore', 'vegetarian', 'vegan', 'dairy_free'],
      fitnessTip: 'Pair with pan-seared tokwa (tofu) or lean grilled chicken and steamed rice to hit your protein target.',
    };
  }

  if (name.includes('bistek') || name.includes('asado') || name.includes('adobo')) {
    return {
      slot: 'Lunch',
      tags: ['omnivore', 'dairy_free'],
      fitnessTip: 'Use lean beef cuts or skinless chicken breast, go easy on oil, and serve with measured rice + greens.',
    };
  }

  return {
    slot: 'Dinner',
    tags: ['omnivore', 'dairy_free'],
    fitnessTip: 'Choose leaner cuts, load up on vegetables (carrots, potatoes, bell peppers), and portion rice to your goal.',
  };
}

function extractIngredients(meal: MealDbDetail): string[] {
  const list: string[] = [];
  for (let i = 1; i <= 20; i++) {
    const ing = meal[`strIngredient${i}`]?.trim();
    const meas = meal[`strMeasure${i}`]?.trim();
    if (!ing) continue;
    list.push(meas ? `${meas} ${ing}` : ing);
  }
  return list;
}

function summarizeInstructions(raw?: string | null): string {
  if (!raw) return '';
  const cleaned = raw.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return cleaned.length > 700 ? `${cleaned.slice(0, 697).trim()}...` : cleaned;
}

/**
 * Fetches live Filipino recipes from TheMealDB public API (`filter.php?a=Filipino`),
 * enriches them with full ingredients & instructions, and caches for 12 hours.
 * Never throws on external API failure — returns an empty array so curated Pinoy meals take over seamlessly.
 */
export async function getFilipinoMealsFromApi(): Promise<{
  source: 'themealdb_live' | 'themealdb_cached' | 'fallback';
  meals: ExternalFilipinoMeal[];
}> {
  const now = Date.now();
  if (cachedFilipinoMeals && now < cachedFilipinoMeals.expiresAt) {
    return { source: 'themealdb_cached', meals: cachedFilipinoMeals.data };
  }

  if (!inFlightFetch) {
    inFlightFetch = (async () => {
      const listRes = await fetch(`${THEMEALDB_BASE}/filter.php?a=Filipino`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      });
      if (!listRes.ok) {
        throw new Error(`TheMealDB HTTP ${listRes.status}`);
      }
      const listJson = (await listRes.json()) as { meals?: MealDbSummary[] | null };
      const summaries = (listJson.meals ?? []).slice(0, 12);

      const details = await Promise.all(
        summaries.map(async (item): Promise<ExternalFilipinoMeal | null> => {
          try {
            const detRes = await fetch(
              `${THEMEALDB_BASE}/lookup.php?i=${encodeURIComponent(item.idMeal)}`,
              {
                headers: { Accept: 'application/json' },
                signal: AbortSignal.timeout(4500),
              }
            );
            if (!detRes.ok) return null;
            const detJson = (await detRes.json()) as { meals?: MealDbDetail[] | null };
            const full = detJson.meals?.[0];
            if (!full) return null;

            const ingredients = extractIngredients(full);
            const { slot, tags, fitnessTip } = inferSlotAndTags(full);
            const topIngredients = ingredients.slice(0, 5).join(', ');

            return {
              id: `themealdb-${full.idMeal}`,
              externalId: full.idMeal,
              slot,
              title: full.strMeal,
              description: `${fitnessTip}${topIngredients ? ` Key ingredients: ${topIngredients}.` : ''}`,
              tags,
              imageUrl: full.strMealThumb || item.strMealThumb || null,
              youtubeUrl: full.strYoutube || null,
              ingredients,
              instructions: summarizeInstructions(full.strInstructions),
              source: 'themealdb_filipino',
            };
          } catch {
            return null;
          }
        })
      );

      const valid = details.filter((m): m is ExternalFilipinoMeal => m !== null);
      if (valid.length > 0) {
        cachedFilipinoMeals = {
          data: valid,
          expiresAt: Date.now() + CACHE_TTL_MS,
        };
      }
      return valid;
    })().finally(() => {
      inFlightFetch = null;
    });
  }

  try {
    const meals = await inFlightFetch;
    return {
      source: meals.length > 0 ? 'themealdb_live' : 'fallback',
      meals,
    };
  } catch (err) {
    console.warn(
      '[FilipinoMealApiService] TheMealDB fallback:',
      err instanceof Error ? err.message : err
    );
    return { source: 'fallback', meals: [] };
  }
}
