import { ExperienceLevel } from '@prisma/client';

export interface LifestyleTopic {
  id: string;
  title: string;
  category: string;
  readTimeMin: number;
  summary: string;
  levels: Record<
    ExperienceLevel,
    {
      headline: string;
      guidance: string[];
      actionStep: string;
    }
  >;
}

export const LIFESTYLE_TOPICS: LifestyleTopic[] = [
  {
    id: 'gym-etiquette',
    title: 'Proper Gym Etiquette',
    category: 'Gym Culture',
    readTimeMin: 3,
    summary: 'How to share space respectfully, move with confidence, and build positive gym habits.',
    levels: {
      BEGINNER: {
        headline: 'Simple rules so you feel right at home on day one',
        guidance: [
          'Always re-rack dumbbells and weight plates back where you found them in order.',
          'Wipe down benches and machine pads with spray/towels after sweating on them.',
          'Ask politely "How many sets do you have left?" or "Can I work in?" instead of hovering silently.',
          'Give lifters space while they are mid-set — never step right in front of someone in front of the dumbbell rack.',
        ],
        actionStep: 'Bring a small gym towel and water bottle to every session and re-rack immediately after your last set.',
      },
      INTERMEDIATE: {
        headline: 'Sharing peak-hour equipment efficiently',
        guidance: [
          'Avoid reserving 3 machines at once during busy hours — pair supersets with a dumbbell or bodyweight station nearby.',
          'Strip barbells completely after squatting, benching, or deadlifting so the next lifter knows the station is free.',
          'Use collars on barbells and keep gym bags tucked out of main walkways.',
        ],
        actionStep: 'Offer to let someone "work in" during 2–3 minute rest periods on machines or cables.',
      },
      ADVANCED: {
        headline: 'Setting the standard on the training floor',
        guidance: [
          'Control eccentric barbell landings when not using bumper plates on lifting platforms.',
          'When spotting heavy compounds, confirm liftoff preferences and assist only when bar speed stalls completely.',
          'Lead by example: leave squat racks set at neutral height and plates organized by denomination.',
        ],
        actionStep: 'Confirm spotter cues explicitly ("touch only if the bar drops") before heavy RPE 9 sets.',
      },
    },
  },
  {
    id: 'sleep-recovery',
    title: 'Sleep & Recovery',
    category: 'Recovery',
    readTimeMin: 4,
    summary: 'Training provides the stimulus; sleep and recovery build the muscle and strength.',
    levels: {
      BEGINNER: {
        headline: 'Why rest days make you stronger, not lazier',
        guidance: [
          'Aim for 7–9 hours of sleep per night — growth hormone and tissue repair peak during deep sleep.',
          'Muscle soreness (DOMS) is normal for the first 2–3 weeks; light walking helps more than total bed rest.',
          'Avoid training the exact same muscles hard on back-to-back days.',
        ],
        actionStep: 'Set a consistent bedtime alarm 30 minutes before sleep and dim screens.',
      },
      INTERMEDIATE: {
        headline: 'Balancing training stress with life stress',
        guidance: [
          'Your nervous system shares one recovery bucket — poor sleep, work stress, and calorie deficits reduce training capacity.',
          'Track morning energy, resting mood, and grip/bar speed as simple readiness indicators.',
          'Keep caffeine at least 8 hours away from bedtime so deep sleep architecture stays intact.',
        ],
        actionStep: 'If you sleep under 6 hours twice in a row, keep weights the same and trim 1 set from accessory work.',
      },
      ADVANCED: {
        headline: 'Managing systemic fatigue and planned deloads',
        guidance: [
          'Schedule a reactive or proactive deload every 4–6 mesocycle weeks (cut working sets by 40% while keeping load crisp).',
          'Separate high-axial-fatigue sessions (heavy squats/deadlifts) by at least 72 hours.',
          'Use low-intensity Zone 2 walks or nasal breathing cooldowns post-session to shift back into parasympathetic recovery.',
        ],
        actionStep: 'Audit weekly joint aches, sleep quality, and bar velocity every Sunday to decide whether to push or deload.',
      },
    },
  },
  {
    id: 'muscle-recovery-techniques',
    title: 'Muscle Recovery Techniques',
    category: 'Recovery',
    readTimeMin: 3,
    summary: 'Evidence-backed methods to reduce soreness and stay ready for your next session.',
    levels: {
      BEGINNER: {
        headline: 'Stick to the big rocks that actually work',
        guidance: [
          'Sleep, adequate daily protein, and hydration deliver 90% of recovery results.',
          'A 10–20 minute easy walk on rest days increases blood flow and eases stiff legs.',
          '5 minutes of gentle static stretching after workouts helps calm your nervous system.',
        ],
        actionStep: 'Take a 15-minute walk after dinner on your rest days this week.',
      },
      INTERMEDIATE: {
        headline: 'Smart active recovery without overcomplicating gadgets',
        guidance: [
          'Use 3–5 minutes of targeted foam rolling or mobility strictly on tight joints before warming up.',
          'Save ice baths for acute pain or back-to-back tournaments — immediate cold immersion after lifting can slightly blunt hypertrophy signaling.',
          'Prioritize post-workout carbohydrates when training 4–6 days/week to refill glycogen.',
        ],
        actionStep: 'Replace random 30-minute foam rolling with 5 minutes of dynamic hip/thoracic warm-up plus a solid post-workout meal.',
      },
      ADVANCED: {
        headline: 'Local vs. central recovery optimization',
        guidance: [
          'Distinguish local muscular soreness from central nervous system fatigue (lethargy, low motivation, slow warm-up weights).',
          'Rotate high-stretch eccentrics strategically across the week so overlapping connective tissues recover.',
          'Pair contrast showers or sauna sessions away from immediate post-hypertrophy windows if desired for relaxation.',
        ],
        actionStep: 'Log session RPE and soreness scores in FitMaster to identify which lifts generate the highest fatigue-to-stimulus ratio.',
      },
    },
  },
  {
    id: 'progressive-overload',
    title: 'Progressive Overload',
    category: 'Training Science',
    readTimeMin: 4,
    summary: 'The core engine of muscle growth and strength gain over months and years.',
    levels: {
      BEGINNER: {
        headline: 'Do a little more over time — without rushing',
        guidance: [
          'Progressive overload simply means gradually challenging your muscles more than last week.',
          'First, master clean, repeatable form. Then aim to add 1 rep per set until you reach the top of your target rep range.',
          'Once all sets hit the top rep target cleanly, increase the weight by the smallest jump (1–2.5 kg) and start at the bottom of the range again.',
        ],
        actionStep: 'Log every workout in FitMaster so you always know what weight and reps to beat next week.',
      },
      INTERMEDIATE: {
        headline: 'Using double progression and tempo control',
        guidance: [
          'Progress is not only weight on the bar: cleaner range of motion, slower 2–3s eccentrics, and better stability all count.',
          'Use double progression on hypertrophy lifts (e.g., 3×8–12) and micro-plates (1.25 kg) on overhead presses and curls.',
          'Expect non-linear progress — holding steady during a cut is a win.',
        ],
        actionStep: 'Pick 3 anchor lifts this month and apply strict double progression across 4 consecutive weeks.',
      },
      ADVANCED: {
        headline: 'Periodized progression & stimulus-to-fatigue ratio',
        guidance: [
          'Use dynamic double progression (progress each set independently) or wave-loading (e.g., 3×8 → 4×6 → 5×5) across a mesocycle.',
          'Start a training block at 2–3 RIR (RPE 7–8) and ramp volume/proximity to failure toward 0–1 RIR right before a deload.',
          'Audit exercise swaps only when a lift stalls for 3+ weeks despite solid sleep and nutrition.',
        ],
        actionStep: 'Map a 5-week progression wave targeting +2.5–5% e1RM or +1 set per lagging muscle group before deloading.',
      },
    },
  },
  {
    id: 'proper-form',
    title: 'Proper Exercise Form',
    category: 'Technique',
    readTimeMin: 4,
    summary: 'Clean biomechanics maximize target-muscle tension while keeping joints healthy.',
    levels: {
      BEGINNER: {
        headline: 'Control the weight instead of letting momentum move it',
        guidance: [
          'Lower every repetition slowly (about 2 seconds) and lift smoothly without jerking your back.',
          'Use a full, pain-free range of motion — lighter weights with great form beat heavy half-reps every time.',
          'Breathe out during the hard push/pull phase and inhale as you lower the weight.',
        ],
        actionStep: 'Film 1 set of your squat or row from the side this week and compare it against FitMaster’s cues.',
      },
      INTERMEDIATE: {
        headline: 'Bracing, alignment, and standardized reps',
        guidance: [
          'Standardize every rep: same pause, same depth, same grip width so progressive overload data stays honest.',
          'Master the 360-degree Valsalva core brace on compound squats, hinges, and overhead presses.',
          'Align force lines with joint paths (e.g., 30–45° elbow tuck on pressing, neutral wrist alignment).',
        ],
        actionStep: 'Add a deliberate 1-second pause at the bottom of your first warm-up set to lock in posture.',
      },
      ADVANCED: {
        headline: 'Resistance profiles and lengthened-partial precision',
        guidance: [
          'Match exercise selection to biomechanics — e.g., cable lateral raises and seated leg curls load the stretched position maximally.',
          'Maintain strict internal stability (ribcage stacked over pelvis, scapular plane tracking) even at RPE 9.',
          'Use tempo prescriptions (e.g., 3-1-1-0) to eliminate stretch-reflex cheating on hypertrophy movements.',
        ],
        actionStep: 'Standardize eccentric tempo and pause duration on your main hypertrophy lifts to ensure true load progression.',
      },
    },
  },
  {
    id: 'workout-consistency',
    title: 'Workout Consistency',
    category: 'Habits',
    readTimeMin: 3,
    summary: 'Showing up 80% of the time for a year crushes 100% intensity for two weeks.',
    levels: {
      BEGINNER: {
        headline: 'Build the gym habit before chasing perfection',
        guidance: [
          'Schedule workouts on your calendar like non-negotiable appointments.',
          'Start with 3 manageable days per week rather than burning out with a 6-day plan.',
          'On low-energy days, commit to just doing the warm-up and first exercise — starting is the hardest part.',
        ],
        actionStep: 'Pack your gym clothes the night before and choose the exact time you will train this week.',
      },
      INTERMEDIATE: {
        headline: 'Creating a minimum effective dose fallback',
        guidance: [
          'Never miss twice in a row. If a busy week hits, switch to a 30-minute express session (2 compounds + 1 accessory).',
          'Track weekly completion streaks on your FitMaster dashboard rather than obsessing over a single off day.',
        ],
        actionStep: 'Define your 25-minute "busy day backup workout" so travel or deadlines never break momentum.',
      },
      ADVANCED: {
        headline: 'Long-horizon adherence across life seasons',
        guidance: [
          'Modulate training volume dynamically during high-stress quarters — maintenance takes only ~1/3 of your normal weekly sets.',
          'Keep training enjoyable by rotating 1–2 secondary accessories per mesocycle while anchoring core lifts.',
        ],
        actionStep: 'Review your 90-day adherence rate and trim unnecessary friction from your gym commute or session length.',
      },
    },
  },
  {
    id: 'hydration',
    title: 'Hydration & Electrolytes',
    category: 'Nutrition',
    readTimeMin: 3,
    summary: 'Even a 2% fluid deficit noticeably drops strength, focus, and endurance.',
    levels: {
      BEGINNER: {
        headline: 'Simple hydration habits for better workouts',
        guidance: [
          'Keep a reusable 750ml–1L bottle with you throughout the day and refill it 3 times.',
          'Drink a full glass of water upon waking and another 30 minutes before hitting the gym.',
          'Pale yellow urine is an easy, reliable everyday hydration signal.',
        ],
        actionStep: 'Fill your water bottle right now and aim to finish one full bottle during today’s session.',
      },
      INTERMEDIATE: {
        headline: 'Sodium, sweat rate, and muscle pump',
        guidance: [
          'If you sweat heavily or train over 60 minutes, add a pinch of salt or low-sugar electrolyte mix to your gym bottle.',
          'Adequate hydration plus carbohydrates drives cellular volumization, endurance, and better training pumps.',
        ],
        actionStep: 'Pair 500ml water + 300–500mg sodium 45 minutes pre-workout and notice the difference in stamina.',
      },
      ADVANCED: {
        headline: 'Precision fluid replacement for peak performance',
        guidance: [
          'Weigh yourself before and after intense summer or long sessions: replace ~1.25–1.5L per kg of sweat lost.',
          'Balance sodium and potassium intake especially during fat-loss phases when glycogen and water retention drop.',
        ],
        actionStep: 'Audit daily electrolyte intake whenever cramping, headaches, or flat workouts appear mid-block.',
      },
    },
  },
  {
    id: 'supplements-education',
    title: 'Supplements Education',
    category: 'Nutrition',
    readTimeMin: 4,
    summary: 'Cut through marketing hype: what has real evidence and what you can skip.',
    levels: {
      BEGINNER: {
        headline: 'Supplements are the final 5% — food and training come first',
        guidance: [
          'You do NOT need a shelf full of powders to transform your physique.',
          'Whey or plant protein powder is simply a convenient, affordable food source if you struggle to hit daily protein targets.',
          'Creatine monohydrate (3–5g daily) is the most studied, safe, and effective supplement for strength and muscle support.',
        ],
        actionStep: 'Focus on hitting whole-food protein and hydration for 30 days before buying any supplement.',
      },
      INTERMEDIATE: {
        headline: 'Evidence-tiered supplement stack',
        guidance: [
          'Tier 1 (Strong Evidence): Creatine monohydrate (5g/day, any time), protein powder (convenience), caffeine (3–6 mg/kg pre-workout if tolerated).',
          'Tier 2 (Situational): Vitamin D3, Omega-3 fish oil, or magnesium glycinate if dietary intake is low.',
          'Skip proprietary "fat burners" and overpriced BCAA blends when daily protein is already adequate.',
        ],
        actionStep: 'Check labels for third-party testing seals (NSF Certified for Sport, Informed Choice, or USP).',
      },
      ADVANCED: {
        headline: 'Nuanced ergogenic timing & tolerance management',
        guidance: [
          'Cycle or cap caffeine intake (≤400mg/day) and avoid late-afternoon pre-workouts that compromise sleep latency.',
          'Consider 6–8g L-citrulline for high-volume hypertrophy sessions or beta-alanine strictly for sustained 1–4 min glycolytic efforts.',
          'Evaluate supplements with lab work and objective training log improvements rather than placebo hype.',
        ],
        actionStep: 'Audit your current stack and remove anything without measurable performance, health, or convenience value.',
      },
    },
  },
  {
    id: 'beginner-mistakes',
    title: 'Common Gym Mistakes to Avoid',
    category: 'Fundamentals',
    readTimeMin: 4,
    summary: 'Save months of frustration by dodging the traps almost every lifter hits early on.',
    levels: {
      BEGINNER: {
        headline: 'Five early mistakes that slow down results',
        guidance: [
          'Program hopping: changing workouts every week prevents your body from adapting — stick with one plan for 8–12 weeks.',
          'Ego lifting: swinging weights too heavy for clean form risks injury and reduces target-muscle work.',
          'Skipping warm-ups or rushing right into your heaviest set cold.',
          'Ignoring protein and sleep while expecting the gym alone to change your body.',
        ],
        actionStep: 'Commit to following your current FitMaster workout plan consistently for the next 6 weeks.',
      },
      INTERMEDIATE: {
        headline: 'The "junk volume" plateau trap',
        guidance: [
          'Adding more exercises instead of pushing 3–4 quality sets closer to true effort (RPE 8–9) creates fatigue without growth.',
          'Neglecting posterior chain (hamstrings, rear delts, upper back) leads to posture imbalances and stalled pressing.',
          'Not tracking loads and reps forces guesswork every session.',
        ],
        actionStep: 'Focus on beating last week’s logged numbers on your first 2 compound lifts each session.',
      },
      ADVANCED: {
        headline: 'Avoiding chronic under-recovery and tunnel vision',
        guidance: [
          'Refusing to deload when joint tendons ache turns minor irritation into multi-month layoffs.',
          'Ignoring aerobic base fitness limits between-set recovery and high-volume leg session output.',
        ],
        actionStep: 'Include 2×20-minute low-impact Zone 2 cardio sessions weekly to enhance work capacity and recovery.',
      },
    },
  },
  {
    id: 'injury-prevention',
    title: 'Injury Prevention & Longevity',
    category: 'Safety',
    readTimeMin: 4,
    summary: 'Train smart so you can lift pain-free for decades.',
    levels: {
      BEGINNER: {
        headline: 'Warm up properly and respect pain signals',
        guidance: [
          'Spend 5 minutes elevating your heart rate plus 2 lighter ramp-up sets before your working weight.',
          'Learn the difference between normal muscle burn/fatigue and sharp joint pain — stop immediately on sharp pain.',
          'Use FitMaster’s exercise swap tool whenever a movement bothers your knees, shoulders, or lower back.',
        ],
        actionStep: 'Never skip your 2 progressive warm-up sets on your first exercise of the day.',
      },
      INTERMEDIATE: {
        headline: 'Load management is the #1 injury-prevention tool',
        guidance: [
          'Most gym tweaks come from sudden spikes in weekly volume or weight after time off — ramp back up over 2 weeks.',
          'Strengthen stabilizers: include face pulls, unilateral leg work, and anti-rotation core work every week.',
          'Keep your spine neutral under heavy squats, hinges, and rows.',
        ],
        actionStep: 'Update your limitations in FitMaster Profile Settings anytime a joint feels irritated so plans auto-adapt.',
      },
      ADVANCED: {
        headline: 'Tendon capacity, exercise variation & autoregulation',
        guidance: [
          'Tendons adapt slower than muscles — respect connective tissue recovery when strength surges rapidly.',
          'Use machine/cable variations alongside free weights to keep stimulus high while lowering axial and joint shear stress.',
          'Autoregulate top sets using RPE/RIR so a high-stress day doesn’t force a form breakdown.',
        ],
        actionStep: 'Rotate grip widths, bar types, or joint angles across mesocycles to prevent repetitive overuse.',
      },
    },
  },
  {
    id: 'motivation-discipline',
    title: 'Motivation & Discipline',
    category: 'Mindset',
    readTimeMin: 3,
    summary: 'Motivation starts the journey; systems and identity keep you moving.',
    levels: {
      BEGINNER: {
        headline: 'How to keep going when initial excitement fades',
        guidance: [
          'Focus on process goals ("complete 3 workouts this week") instead of staring at the scale every morning.',
          'Celebrate non-scale wins: better energy, deeper sleep, lifting a heavier dumbbell, or feeling less winded on stairs.',
          'Everyone in the gym started as a beginner — people are focused on their own sets, not judging yours.',
        ],
        actionStep: 'Write down one performance goal for the next 30 days (e.g., 12 full workouts or first 10 strict push-ups).',
      },
      INTERMEDIATE: {
        headline: 'Turning training into an identity and system',
        guidance: [
          'Motivation follows action — once you finish your first warm-up set, inertia takes over.',
          'Review your FitMaster progress charts monthly; visual proof of upward trends beats fleeting mood dips.',
          'Train with a playlist, partner, or fixed pre-workout ritual that signals your brain it’s go time.',
        ],
        actionStep: 'Check your Progress page every Sunday to review weight trends, volume, and PR milestones.',
      },
      ADVANCED: {
        headline: 'Mastering the long game when gains slow down',
        guidance: [
          'At advanced levels, progress is measured in quarters and years — fall in love with perfecting craft, technique, and daily execution.',
          'Set clear seasonal blocks (12-week hypertrophy, 8-week strength peak, 8-week mini-cut) to keep training purposeful.',
        ],
        actionStep: 'Define your current 12-week training block objective and align your workout split and nutrition phase to it.',
      },
    },
  },
];

export function getAdaptiveLifestyleContent(level: ExperienceLevel, category?: string) {
  const filtered =
    category && category !== 'all'
      ? LIFESTYLE_TOPICS.filter((t) => t.category.toLowerCase() === category.toLowerCase())
      : LIFESTYLE_TOPICS;

  return {
    experienceLevel: level,
    totalTopics: LIFESTYLE_TOPICS.length,
    categories: Array.from(new Set(LIFESTYLE_TOPICS.map((t) => t.category))),
    topics: filtered.map((topic) => ({
      id: topic.id,
      title: topic.title,
      category: topic.category,
      readTimeMin: topic.readTimeMin,
      summary: topic.summary,
      adapted: topic.levels[level],
      allLevels: topic.levels,
    })),
  };
}

export function getDailyMotivationalTip(level: ExperienceLevel) {
  const dayIndex = new Date().getDate() % LIFESTYLE_TOPICS.length;
  const topic = LIFESTYLE_TOPICS[dayIndex];
  const adapted = topic.levels[level];
  return {
    topicId: topic.id,
    topicTitle: topic.title,
    category: topic.category,
    headline: adapted.headline,
    tip: adapted.guidance[0],
    actionStep: adapted.actionStep,
  };
}
