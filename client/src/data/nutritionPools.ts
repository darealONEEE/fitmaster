export type MealCuisine = 'filipino' | 'classic';

export interface MealOptionTemplate {
  id: string;
  title: string;
  description: string;
  tags: string[]; // 'omnivore' | 'vegetarian' | 'vegan' | 'dairy_free' | 'gluten_free'
  phases?: ('bulking' | 'cutting' | 'maintenance')[];
  imageUrl?: string | null;
  youtubeUrl?: string | null;
  ingredients?: string[];
  instructions?: string;
  source?: 'themealdb_filipino' | 'curated_filipino' | 'curated_classic';
}

export interface ExternalFilipinoMealDto {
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

export const FILIPINO_MEAL_POOLS: Record<MealSlotKey, MealOptionTemplate[]> = {
  Breakfast: [
    {
      id: 'ph-bf-1',
      title: 'Lean Tapsilog (Beef Tapa, Garlic Rice & Boiled Eggs)',
      description: 'Pan-seared lean beef sirloin tapa with light soy-calamansi marinade, 1 cup sinangag (light oil), 2 boiled/poached eggs, and sliced tomatoes.',
      tags: ['omnivore', 'dairy_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-bf-2',
      title: 'Tortang Talong with Canned Tuna & Steamed Rice',
      description: 'Charred eggplant omelet folded with drained canned tuna in water (3 eggs) served with warm rice and calamansi-soy dip.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-bf-3',
      title: 'Bangsilog (Grilled Bangus, Eggs & Cucumber Salad)',
      description: 'Pan-grilled boneless bangus (milkfish) instead of deep-fried, 2 eggs, steamed rice, and vinegar-cucumber side salad.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-bf-4',
      title: 'High-Protein Arroz Caldo with Chicken & Boiled Eggs',
      description: 'Ginger-garlic rice porridge loaded with shredded skinless chicken breast, 2 hard-boiled eggs, spring onions, and calamansi.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-bf-5',
      title: 'Pandesal, Scrambled Eggs & Natural Peanut Butter',
      description: '3–4 warm pandesal paired with 3 scrambled eggs with tomatoes/onions and 1 tbsp peanut butter for quick pre-gym fuel.',
      tags: ['omnivore', 'vegetarian', 'dairy_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-bf-6',
      title: 'Oatmeal Champorado with Protein Milk & Saba Banana',
      description: 'Rolled oats simmered with pure unsweetened tablea/cocoa, mixed with skim/soy milk (or protein scoop) and sliced saba banana.',
      tags: ['omnivore', 'vegetarian', 'vegan', 'dairy_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-bf-v1',
      title: 'Ginisang Tokwa & Kangkong over Garlic Rice',
      description: 'Firm tokwa (tofu) pan-seared with garlic, onions, kangkong, and light soy-calamansi served over steamed or garlic rice.',
      tags: ['vegan', 'vegetarian', 'dairy_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-bf-v2',
      title: 'High-Protein Warm Taho Bowl & Boiled Saba',
      description: 'Generous bowl of warm silken tofu (taho) with light arnibal/cinnamon paired with 2 boiled saba bananas and roasted peanuts.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
  ],
  Lunch: [
    {
      id: 'ph-ln-1',
      title: 'Skinless Chicken Adobo, Steamed Rice & Boiled Egg',
      description: '180g skinless chicken breast braised in vinegar, garlic, bay leaf, and light soy sauce (minimal oil) with rice and 1 boiled egg.',
      tags: ['omnivore', 'dairy_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-ln-2',
      title: 'Chicken Tinola with Malunggay, Sayote & Rice',
      description: 'Clean ginger broth simmered with chicken breast/thigh (trimmed), sayote/green papaya, and generous malunggay leaves over steamed rice.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-ln-3',
      title: 'Inihaw na Manok (Chicken Inasal) & Ensaladang Talong',
      description: 'Char-grilled lemongrass-calamansi chicken breast/quarter paired with steamed rice and grilled eggplant-tomato salad.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-ln-4',
      title: 'Sinigang na Isda / Baboy (Lean) with Kangkong & Sitaw',
      description: 'Tamarind soup loaded with lean pork tenderloin or bangus/tanigue, kangkong, sitaw, okra, and radish served with measured rice.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-ln-5',
      title: 'Ginisang Monggo with Tokwa, Malunggay & Grilled Fish',
      description: 'Hearty mung bean stew packed with plant fiber and protein, pan-seared tokwa, malunggay leaves, and grilled tilapia/galunggong.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-ln-6',
      title: 'Lean Pork / Chicken Giniling with Carrots & Potatoes',
      description: 'Tomato-simmered lean ground chicken or pork with diced potatoes, carrots, green peas, and steamed jasmine rice.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-ln-v1',
      title: 'Ginisang Monggo with Crispy Tokwa & Malunggay',
      description: 'Protein-rich mung bean stew loaded with ampalaya/malunggay leaves and air-fried or pan-seared tokwa over steamed rice.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-ln-v2',
      title: 'Tokwa Adobo & Sitaw (Green Beans) Rice Bowl',
      description: 'Firm tofu cubes and sitaw simmered in classic Filipino garlic-vinegar-soy adobo sauce served with steamed rice.',
      tags: ['vegan', 'vegetarian', 'dairy_free'],
      source: 'curated_filipino',
    },
  ],
  Dinner: [
    {
      id: 'ph-dn-1',
      title: 'Nilagang Manok / Lean Baka with Pechay & Saba',
      description: 'Comforting clear peppercorn soup with lean beef or chicken, pechay, cabbage, potatoes, and sweet saba banana.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-dn-2',
      title: 'Paksiw na Bangus / Tilapia with Ampalaya & Talong',
      description: 'Vinegar-ginger simmered fish with bitter melon and eggplant—high protein, low oil, and great for lean recovery dinners.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-dn-3',
      title: 'Bistek Tagalog (Lean Beef) with Caramelized Onions & Rice',
      description: 'Thinly sliced lean beef marinated in calamansi and soy sauce, topped with onion rings alongside steamed broccoli/pechay.',
      tags: ['omnivore', 'dairy_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-dn-4',
      title: 'Ginataang Manok with Kalabasa & Sitaw (Light Coconut)',
      description: 'Chicken breast simmered in light coconut milk with ginger, squash, and string beans—rich in micronutrients and protein.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-dn-5',
      title: 'Sardines / Tuna Misua Soup with Patola & Boiled Egg',
      description: 'Ultra-budget 10-minute high-protein Filipino soup with sardines or tuna, patola (sponge gourd), misua noodles, and 1 egg.',
      tags: ['omnivore', 'dairy_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-dn-6',
      title: 'Grilled Tilapia, Pinakbet Veggies & Measured Rice',
      description: 'Whole grilled tilapia paired with sautéed kalabasa, sitaw, okra, and talong for a high-satiety dinner.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-dn-v1',
      title: 'Ginataang Kalabasa, Sitaw & Pan-Seared Tokwa',
      description: 'Squash and string beans simmered in light coconut milk with golden seared tofu cubes and steamed rice.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-dn-v2',
      title: 'Pinakbet with Extra Tokwa & Steamed Kamote',
      description: 'Classic mixed Filipino vegetables (kalabasa, talong, okra, sitaw) paired with protein-packed tokwa and boiled sweet potato.',
      tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
  ],
  'Snack / Post-Workout': [
    {
      id: 'ph-sn-1',
      title: 'Boiled Saba Bananas & 2 Hard-Boiled Eggs',
      description: 'Classic palengke post-workout combo: clean slow-release carbs from 2 saba bananas plus 12–14g complete protein from eggs.',
      tags: ['omnivore', 'vegetarian', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-sn-2',
      title: 'Boiled Kamote (Sweet Potato) & Tuna in Water',
      description: 'Affordable, high-volume Pinoy gym snack: 1 medium boiled kamote paired with 1 drained can of tuna + calamansi & pepper.',
      tags: ['omnivore', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-sn-3',
      title: 'High-Protein Taho (Less Arnibal) & Roasted Peanuts',
      description: 'Warm silken tofu with minimal brown sugar syrup plus a small handful of nilagang mani (boiled peanuts) for muscle recovery.',
      tags: ['omnivore', 'vegetarian', 'vegan', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-sn-4',
      title: 'Pan-Seared Tokwa with Toyo-Calamansi & Saba',
      description: '150g crispy pan-seared firm tofu dipped in vinegar-soy-garlic sauce alongside 1 boiled saba banana.',
      tags: ['omnivore', 'vegetarian', 'vegan', 'dairy_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-sn-5',
      title: 'Pandesal Tuna Melt / Egg Sandwich',
      description: '2–3 pandesal stuffed with seasoned tuna or mashed boiled eggs and calamansi for quick post-lifting carbs + protein.',
      tags: ['omnivore', 'dairy_free'],
      source: 'curated_filipino',
    },
    {
      id: 'ph-sn-6',
      title: 'Nilagang Mani (Boiled Peanuts) & Lakatan Banana',
      description: 'Budget street-side bulking snack offering easy calories, potassium, and plant protein after heavy training.',
      tags: ['omnivore', 'vegetarian', 'vegan', 'dairy_free', 'gluten_free'],
      source: 'curated_filipino',
    },
  ],
};

export const FILIPINO_EVERYDAY_FOODS: StapleFoodOption[] = [
  { name: 'Itlog (Whole Eggs)', serving: '2 large eggs', calories: 145, proteinG: 12, carbsG: 1, fatG: 10, category: 'protein', tags: ['vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Manok (Skinless Chicken Breast)', serving: '150g cooked', calories: 248, proteinG: 46, carbsG: 0, fatG: 5, category: 'protein', tags: ['gluten_free', 'dairy_free'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Canned Tuna in Water (Drained)', serving: '1 can (120g)', calories: 130, proteinG: 28, carbsG: 0, fatG: 1, category: 'protein', tags: ['gluten_free', 'dairy_free'], bestFor: ['cutting', 'maintenance'] },
  { name: 'Tokwa (Firm Tofu)', serving: '150g block', calories: 135, proteinG: 15, carbsG: 3, fatG: 7, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Bangus / Tilapia (Grilled)', serving: '150g fillet', calories: 210, proteinG: 34, carbsG: 0, fatG: 8, category: 'protein', tags: ['gluten_free', 'dairy_free'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Canned Sardines (Tomato Sauce)', serving: '1 small can', calories: 175, proteinG: 21, carbsG: 3, fatG: 9, category: 'protein', tags: ['gluten_free', 'dairy_free'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Ginisang Monggo (Cooked Mung Beans)', serving: '1 cup (200g)', calories: 212, proteinG: 14, carbsG: 38, fatG: 1, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Lean Beef (Tapa / Giniling)', serving: '150g cooked', calories: 300, proteinG: 38, carbsG: 0, fatG: 15, category: 'protein', tags: ['gluten_free', 'dairy_free'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Taho (Silken Tofu, Less Syrup)', serving: '250g cup', calories: 155, proteinG: 14, carbsG: 15, fatG: 5, category: 'protein', tags: ['vegan', 'vegetarian', 'dairy_free', 'gluten_free'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Kanin (Steamed White Rice)', serving: '1 cup (180g)', calories: 230, proteinG: 4, carbsG: 50, fatG: 1, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Saba Banana (Boiled)', serving: '2 medium pieces', calories: 190, proteinG: 2, carbsG: 48, fatG: 0, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Kamote (Boiled Sweet Potato)', serving: '200g medium', calories: 172, proteinG: 3, carbsG: 40, fatG: 0, category: 'carb', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Pandesal', serving: '2 medium pieces', calories: 180, proteinG: 6, carbsG: 34, fatG: 2, category: 'carb', tags: ['vegan', 'vegetarian', 'dairy_free'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Rolled Oats (Oatmeal)', serving: '80g dry', calories: 305, proteinG: 11, carbsG: 54, fatG: 5, category: 'carb', tags: ['vegan', 'vegetarian', 'dairy_free'], bestFor: ['bulking', 'cutting', 'maintenance'] },
  { name: 'Nilagang Mani (Boiled Peanuts)', serving: '50g shelled', calories: 160, proteinG: 7, carbsG: 10, fatG: 11, category: 'fat', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking', 'maintenance'] },
  { name: 'Natural Peanut Butter', serving: '2 tbsp (32g)', calories: 190, proteinG: 7, carbsG: 7, fatG: 16, category: 'fat', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['bulking'] },
  { name: 'Malunggay, Kangkong & Pechay', serving: '2 cups cooked', calories: 55, proteinG: 5, carbsG: 9, fatG: 0, category: 'produce', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['cutting', 'bulking', 'maintenance'] },
  { name: 'Talong, Sitaw & Kalabasa (Pinakbet Mix)', serving: '2 cups cooked', calories: 85, proteinG: 4, carbsG: 18, fatG: 0, category: 'produce', tags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'], bestFor: ['cutting', 'maintenance'] },
];

export function filterMealsForDiet(
  slot: MealSlotKey,
  dietaryPreferences: string[],
  cuisine: MealCuisine = 'filipino',
  apiFilipinoMeals: ExternalFilipinoMealDto[] = []
): MealOptionTemplate[] {
  const prefs = new Set(dietaryPreferences.map((p) => p.toLowerCase()));
  const basePool: MealOptionTemplate[] =
    cuisine === 'filipino' ? FILIPINO_MEAL_POOLS[slot] : MEAL_POOLS[slot];

  let combined: MealOptionTemplate[] = basePool;
  if (cuisine === 'filipino' && apiFilipinoMeals.length > 0) {
    const apiForSlot: MealOptionTemplate[] = apiFilipinoMeals
      .filter((m) => m.slot === slot)
      .map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        tags: m.tags,
        imageUrl: m.imageUrl,
        youtubeUrl: m.youtubeUrl,
        ingredients: m.ingredients,
        instructions: m.instructions,
        source: 'themealdb_filipino',
      }));
    // Interleave live TheMealDB Filipino API recipes with curated Filipino fitness meals
    const seenTitles = new Set<string>();
    const merged: MealOptionTemplate[] = [];
    const maxLen = Math.max(apiForSlot.length, basePool.length);
    for (let i = 0; i < maxLen; i++) {
      if (apiForSlot[i]) {
        const key = apiForSlot[i].title.toLowerCase();
        if (!seenTitles.has(key)) {
          seenTitles.add(key);
          merged.push(apiForSlot[i]);
        }
      }
      if (basePool[i]) {
        const key = basePool[i].title.toLowerCase();
        if (!seenTitles.has(key)) {
          seenTitles.add(key);
          merged.push(basePool[i]);
        }
      }
    }
    combined = merged;
  }

  const filtered = combined.filter((m) => {
    if (prefs.has('vegan') && !m.tags.includes('vegan')) return false;
    if (prefs.has('vegetarian') && !m.tags.includes('vegetarian') && !m.tags.includes('vegan')) return false;
    if (prefs.has('dairy_free') && !m.tags.includes('dairy_free')) return false;
    if (prefs.has('gluten_free') && !m.tags.includes('gluten_free')) return false;
    return true;
  });
  return filtered.length > 0 ? filtered : combined;
}

export function filterStaplesForDiet(
  phase: 'bulking' | 'cutting',
  dietaryPreferences: string[],
  cuisine: MealCuisine = 'filipino'
): StapleFoodOption[] {
  const prefs = new Set(dietaryPreferences.map((p) => p.toLowerCase()));
  const sourceList = cuisine === 'filipino' ? FILIPINO_EVERYDAY_FOODS : EXPANDED_EVERYDAY_FOODS;
  const filtered = sourceList.filter((f) => {
    if (!f.bestFor.includes(phase)) return false;
    if (prefs.has('vegan') && !f.tags.includes('vegan')) return false;
    if (prefs.has('vegetarian') && !f.tags.includes('vegetarian') && !f.tags.includes('vegan')) return false;
    if (prefs.has('dairy_free') && !f.tags.includes('dairy_free')) return false;
    if (prefs.has('gluten_free') && !f.tags.includes('gluten_free')) return false;
    return true;
  });
  return filtered.length > 0 ? filtered : sourceList.filter((f) => f.bestFor.includes(phase));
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
