export interface MealOptionTemplate {
  id: string;
  title: string;
  description: string;
  tags: string[]; // 'omnivore' | 'vegetarian' | 'vegan' | 'dairy_free' | 'gluten_free'
  phases?: ('bulking' | 'cutting' | 'maintenance')[];
}

export interface StapleFoodOption {
  name: string;
  serving: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  category: 'protein' | 'carb' | 'fat' | 'produce';
  tags: string[];
  bestFor: ('bulking' | 'cutting' | 'maintenance')[];
}

export type MealSlotKey = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack / Post-Workout';

export const MEAL_SLOT_SHARES: Record<MealSlotKey, number> = {
  Breakfast: 0.25,
  Lunch: 0.32,
  Dinner: 0.30,
  'Snack / Post-Workout': 0.13,
};

export const MEAL_POOLS: Record<MealSlotKey, MealOptionTemplate[]> = {
  Breakfast: [
    {
      id: 'bf-1',
      title: 'Protein Oats with Boiled Eggs & Banana',
      description: 'Rolled oats cooked with cinnamon and sliced banana, paired with 2–3 whole boiled eggs for steady morning energy.',
      tags: ['omnivore', 'vegetarian', 'dairy_free'],
    },
    {
      id: 'bf-2',
      title: 'Savory Egg & Spinach Scramble with Toast',
      description: '3 whole eggs + egg whites scrambled with spinach and tomatoes over 2 slices of whole-grain toast.',
      tags: ['omnivore', 'vegetarian', 'dairy_free'],
    },
    {
      id: 'bf-3',
      title: 'Greek Yogurt Parfait with Oats & Peanut Butter',
      description: '250g plain Greek yogurt layered with toasted oats, honey, berries, and 1 tbsp natural peanut butter.',
      tags: ['omnivore', 'vegetarian', 'gluten_free'],
    },
    {
      id: 'bf-4',
      title: 'High-Protein Tuna & Avocado Rice Bowl',
      description: 'Warm jasmine rice topped with seasoned canned tuna, a soft-boiled egg, cucumber, and light soy drizzle.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'bf-5',
      title: 'Cottage Cheese Banana Pancakes',
      description: 'Blended rolled oats, low-fat cottage cheese, 2 eggs, and ripe banana griddled into high-protein pancakes.',
      tags: ['omnivore', 'vegetarian'],
    },
    {
      id: 'bf-6',
      title: 'Chicken & Veggie Breakfast Omelet with Potatoes',
      description: 'Diced leftover chicken breast folded into a 3-egg omelet alongside pan-roasted baby potatoes.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'bf-v1',
      title: 'Overnight Protein Oats with Chia & Soy Milk',
      description: 'Rolled oats soaked in fortified soy milk with chia seeds, banana slices, peanut butter, and plant protein.',
      tags: ['vegan', 'vegetarian', 'dairy_free'],
    },
    {
      id: 'bf-v2',
      title: 'Turmeric Tofu Scramble & Whole-Grain Toast',
      description: 'Crumbled firm tofu sautéed with nutritional yeast, bell peppers, and spinach served on whole-grain toast.',
      tags: ['vegan', 'vegetarian', 'dairy_free'],
    },
    {
      id: 'bf-v3',
      title: 'Peanut Butter Berry Protein Smoothie Bowl',
      description: 'Blended pea/soy protein, frozen berries, rolled oats, and banana topped with pumpkin seeds.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
  ],
  Lunch: [
    {
      id: 'ln-1',
      title: 'Grilled Chicken, Steamed Rice & Broccoli',
      description: '150–180g garlic-herb chicken breast with jasmine or brown rice, steamed broccoli, and 1 tbsp olive oil.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'ln-2',
      title: 'Spicy Tuna & Sweet Potato Power Plate',
      description: 'Drained tuna mixed with light yogurt or mustard, roasted sweet potatoes, and crunchy green beans.',
      tags: ['omnivore', 'gluten_free'],
    },
    {
      id: 'ln-3',
      title: 'Lean Ground Beef & Rice Burrito Bowl',
      description: 'Seasoned 90/10 lean beef, cooked rice, black beans, shredded lettuce, salsa, and lime juice.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'ln-4',
      title: 'Chicken Stir-Fry Noodles with Mixed Veggies',
      description: 'Sliced chicken breast wok-tossed with garlic, frozen stir-fry veggies, soy sauce, and egg or rice noodles.',
      tags: ['omnivore', 'dairy_free'],
    },
    {
      id: 'ln-5',
      title: 'Baked Tilapia / Fish Fillet with Mashed Potatoes',
      description: 'Lemon-pepper white fish fillet paired with boiled/mashed potatoes and steamed carrots & peas.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'ln-6',
      title: 'High-Protein Egg & Chicken Wrap',
      description: 'Whole-wheat tortilla packed with grilled chicken strips, boiled egg slices, spinach, and yogurt dressing.',
      tags: ['omnivore'],
    },
    {
      id: 'ln-v1',
      title: 'Crispy Tofu, Lentil & Rice Power Bowl',
      description: 'Pan-seared firm tofu, seasoned cooked lentils, steamed rice, broccoli, and sesame-ginger drizzle.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'ln-v2',
      title: 'Chickpea & Spinach Curry with Basmati Rice',
      description: 'Budget-friendly simmered chickpeas, diced tomatoes, spinach, and warm spices served over rice.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'ln-v3',
      title: 'Black Bean, Quinoa & Roasted Corn Bowl',
      description: 'Protein-rich quinoa and black beans topped with roasted corn, avocado, salsa, and cilantro.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
  ],
  Dinner: [
    {
      id: 'dn-1',
      title: 'Lean Beef, Baked Potatoes & Big Green Salad',
      description: 'Pan-seared lean ground beef with crispy baked potatoes (high satiety) and mixed salad with olive oil.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'dn-2',
      title: 'Garlic Butter Chicken Thighs & Roasted Veggies',
      description: 'Trimmed chicken thighs roasted with zucchini, carrots, and baby potatoes for an affordable high-protein dinner.',
      tags: ['omnivore', 'gluten_free'],
    },
    {
      id: 'dn-3',
      title: 'Pan-Seared Salmon / Sardines & Jasmine Rice',
      description: 'Omega-3 rich salmon or budget canned sardines in olive oil over warm rice with steamed bok choy.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'dn-4',
      title: 'High-Protein Turkey / Chicken Pasta Marinara',
      description: 'Whole-wheat pasta tossed with lean minced chicken or turkey, tomato marinara sauce, and steamed spinach.',
      tags: ['omnivore', 'dairy_free'],
    },
    {
      id: 'dn-5',
      title: 'Egg Fried Rice with Chicken & Edamame',
      description: 'Day-old rice stir-fried with 2 eggs, diced chicken breast, shelled edamame, peas, and green onions.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'dn-6',
      title: 'Grilled Pork Tenderloin & Sweet Potato Mash',
      description: 'Lean pork tenderloin (one of the most affordable lean meats) with mashed sweet potato and green beans.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'dn-v1',
      title: 'Tempeh & Broccoli Stir-Fry with Potatoes',
      description: 'Savory garlic-soy tempeh strips stir-fried with broccoli and bell peppers over roasted baby potatoes.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'dn-v2',
      title: 'Red Lentil Pasta with Roasted Veggie Marinara',
      description: 'High-protein red lentil pasta simmered with zucchini, mushrooms, tomato basil sauce, and olive oil.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'dn-v3',
      title: 'Stuffed Baked Sweet Potato with Black Beans & Tofu',
      description: 'Roasted sweet potato loaded with spiced black beans, crumbled tofu, corn, and tahini drizzle.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
  ],
  'Snack / Post-Workout': [
    {
      id: 'sn-1',
      title: 'Greek Yogurt & Berry Recovery Bowl',
      description: '200g plain Greek yogurt with fresh or frozen berries and a sprinkle of oats or honey.',
      tags: ['omnivore', 'vegetarian', 'gluten_free'],
    },
    {
      id: 'sn-2',
      title: 'Banana & Peanut Butter Protein Shake',
      description: 'Whey or plant protein shaken with cold milk/water alongside a ripe banana and 1 tbsp peanut butter.',
      tags: ['omnivore', 'vegetarian', 'gluten_free'],
    },
    {
      id: 'sn-3',
      title: 'Cottage Cheese, Pineapple & Cinnamon Cup',
      description: 'Slow-digesting casein protein from 200g low-fat cottage cheese paired with sweet pineapple chunks.',
      tags: ['omnivore', 'vegetarian', 'gluten_free'],
    },
    {
      id: 'sn-4',
      title: 'Hard-Boiled Eggs & Rice Cakes',
      description: '2 hard-boiled eggs with a pinch of sea salt plus 2–3 lightly salted rice cakes for quick glycogen refill.',
      tags: ['omnivore', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'sn-5',
      title: 'Tuna & Whole-Grain Crackers Mini-Plate',
      description: 'Half can of seasoned tuna on crisp whole-grain crackers — 15g+ protein in under 2 minutes.',
      tags: ['omnivore', 'dairy_free'],
    },
    {
      id: 'sn-6',
      title: 'Apple Slices with Peanut Butter & Milk',
      description: 'Crisp apple wedges dipped in natural peanut butter alongside a tall glass of milk or soy milk.',
      tags: ['omnivore', 'vegetarian', 'gluten_free'],
    },
    {
      id: 'sn-v1',
      title: 'Roasted Edamame & Banana',
      description: 'Crunchy salted roasted edamame paired with a ripe banana for fast post-workout carbs and plant protein.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'sn-v2',
      title: 'Soy Protein Shake & Rice Cakes with Peanut Butter',
      description: '1 scoop soy/pea protein blended with water plus 2 rice cakes thinly spread with peanut butter.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
    {
      id: 'sn-v3',
      title: 'Hummus, Carrot Sticks & Spiced Chickpeas',
      description: 'Crispy oven-roasted chickpeas and creamy hummus with sliced carrots and cucumber.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
    },
  ],
};

export const EXPANDED_EVERYDAY_FOODS: StapleFoodOption[] = [
  { name: 'Whole Eggs', serving: '2 large eggs', calories: 145, proteinG: 12, carbsG: 1, fatG: 10, category: 'protein', tags: ['vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Chicken Breast (skinless)', serving: '150g cooked', calories: 248, proteinG: 46, carbsG: 0, fatG: 5, category: 'protein', tags: ['gluten_free', 'dairy_free', 'halal'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Canned Tuna in Water', serving: '1 can (120g drained)', calories: 130, proteinG: 28, carbsG: 0, fatG: 1, category: 'protein', tags: ['gluten_free', 'dairy_free'], bestFor: ['cutting', 'maintenance'] },
  { name: 'Plain Greek Yogurt (2%)', serving: '200g cup', calories: 146, proteinG: 20, carbsG: 8, fatG: 4, category: 'protein', tags: ['vegetarian', 'gluten_free'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Firm Tofu', serving: '150g', calories: 135, proteinG: 15, carbsG: 3, fatG: 7, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Cooked Lentils', serving: '1 cup (200g)', calories: 230, proteinG: 18, carbsG: 40, fatG: 1, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Lean Ground Beef (90/10)', serving: '150g cooked', calories: 325, proteinG: 38, carbsG: 0, fatG: 18, category: 'protein', tags: ['gluten_free', 'dairy_free', 'halal'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Cottage Cheese (Low-Fat)', serving: '200g', calories: 165, proteinG: 24, carbsG: 7, fatG: 4, category: 'protein', tags: ['vegetarian', 'gluten_free'], bestFor: ['cutting', 'maintenance'] },
  { name: 'Chicken Thighs (trimmed)', serving: '150g cooked', calories: 280, proteinG: 36, carbsG: 0, fatG: 14, category: 'protein', tags: ['gluten_free', 'dairy_free', 'halal'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Canned Sardines', serving: '1 can (100g)', calories: 208, proteinG: 25, carbsG: 0, fatG: 11, category: 'protein', tags: ['gluten_free', 'dairy_free'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'White Fish (Tilapia / Bangus)', serving: '150g cooked', calories: 192, proteinG: 39, carbsG: 0, fatG: 4, category: 'protein', tags: ['gluten_free', 'dairy_free'], bestFor: ['cutting', 'maintenance'] },
  { name: 'Shelled Edamame', serving: '1 cup (155g)', calories: 188, proteinG: 18, carbsG: 14, fatG: 8, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Egg Whites (Liquid or Boiled)', serving: '200g (6 whites)', calories: 104, proteinG: 22, carbsG: 1, fatG: 0, category: 'protein', tags: ['vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['cutting'] },
  { name: 'Cooked Chickpeas', serving: '1 cup (164g)', calories: 269, proteinG: 15, carbsG: 45, fatG: 4, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Rolled Oats', serving: '80g dry (~1 cup)', calories: 305, proteinG: 11, carbsG: 54, fatG: 5, category: 'carb', tags: ['vegan', 'vegetarian', 'dairy_free'], bestFor: ['bulking', 'maintenance', 'cutting'] },
  { name: 'White or Brown Rice', serving: '1 cup cooked (180g)', calories: 230, proteinG: 4, carbsG: 50, fatG: 1, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Boiled or Baked Potatoes', serving: '250g medium', calories: 215, proteinG: 5, carbsG: 49, fatG: 0, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['cutting', 'maintenance', 'bulking'] },
  { name: 'Sweet Potatoes (Kamote)', serving: '200g cooked', calories: 180, proteinG: 4, carbsG: 41, fatG: 0, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Bananas (Saba or Cavendish)', serving: '1 large banana', calories: 120, proteinG: 1, carbsG: 31, fatG: 0, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking', 'maintenance', 'cutting'] },
  { name: 'Whole-Grain Bread', serving: '2 slices', calories: 170, proteinG: 8, carbsG: 30, fatG: 2, category: 'carb', tags: ['vegan', 'vegetarian', 'dairy_free'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Whole-Wheat Pasta', serving: '100g dry', calories: 348, proteinG: 14, carbsG: 71, fatG: 2, category: 'carb', tags: ['vegan', 'vegetarian', 'dairy_free'], bestFor: ['bulking'] },
  { name: 'Natural Peanut Butter', serving: '2 tbsp (32g)', calories: 190, proteinG: 7, carbsG: 7, fatG: 16, category: 'fat', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking'] },
  { name: 'Extra Virgin Olive Oil', serving: '1 tbsp (14g)', calories: 120, proteinG: 0, carbsG: 0, fatG: 14, category: 'fat', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Avocado', serving: '1/2 medium (100g)', calories: 160, proteinG: 2, carbsG: 9, fatG: 15, category: 'fat', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking', 'cutting'] },
  { name: 'Frozen Mixed Veggies & Broccoli', serving: '2 cups (180g)', calories: 65, proteinG: 4, carbsG: 12, fatG: 0, category: 'produce', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['cutting', 'maintenance', 'bulking'] },
  { name: 'Cucumber, Lettuce & Tomato Salad', serving: '1 large bowl (250g)', calories: 45, proteinG: 2, carbsG: 9, fatG: 0, category: 'produce', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['cutting'] },
  { name: 'Apples / Watermelon / Berries', serving: '1 large serving (200g)', calories: 90, proteinG: 1, carbsG: 22, fatG: 0, category: 'produce', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['cutting', 'maintenance'] },
];

export function getLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dateSeedNumber(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function filterMealsForDiet(
  slot: MealSlotKey,
  dietaryPreferences: string[]
): MealOptionTemplate[] {
  const prefs = new Set(dietaryPreferences.map((p) => p.toLowerCase()));
  const pool = MEAL_POOLS[slot];
  const filtered = pool.filter((m) => {
    if (prefs.has('vegan') && !m.tags.includes('vegan')) return false;
    if (prefs.has('vegetarian') && !m.tags.includes('vegetarian') && !m.tags.includes('vegan')) return false;
    if (prefs.has('dairy_free') && !m.tags.includes('dairy_free')) return false;
    if (prefs.has('gluten_free') && !m.tags.includes('gluten_free')) return false;
    return true;
  });
  return filtered.length > 0 ? filtered : pool;
}

export function filterStaplesForDiet(
  phase: 'bulking' | 'cutting',
  dietaryPreferences: string[]
): StapleFoodOption[] {
  const prefs = new Set(dietaryPreferences.map((p) => p.toLowerCase()));
  const filtered = EXPANDED_EVERYDAY_FOODS.filter((f) => {
    if (!f.bestFor.includes(phase)) return false;
    if (prefs.has('vegan') && !f.tags.includes('vegan')) return false;
    if (prefs.has('vegetarian') && !f.tags.includes('vegetarian') && !f.tags.includes('vegan')) return false;
    if (prefs.has('dairy_free') && !f.tags.includes('dairy_free')) return false;
    if (prefs.has('gluten_free') && !f.tags.includes('gluten_free')) return false;
    return true;
  });
  return filtered.length > 0 ? filtered : EXPANDED_EVERYDAY_FOODS.filter((f) => f.bestFor.includes(phase));
}

export function pickRotatedStaples(
  pool: StapleFoodOption[],
  seed: number,
  count = 8
): StapleFoodOption[] {
  if (pool.length <= count) return pool;
  const result: StapleFoodOption[] = [];
  const start = seed % pool.length;
  for (let i = 0; i < count; i++) {
    result.push(pool[(start + i * 2) % pool.length]);
  }
  // Ensure unique items
  const unique = Array.from(new Map(result.map((f) => [f.name, f])).values());
  if (unique.length < count) {
    for (const item of pool) {
      if (unique.length >= count) break;
      if (!unique.some((u) => u.name === item.name)) unique.push(item);
    }
  }
  return unique;
}
