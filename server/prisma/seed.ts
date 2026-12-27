import { PrismaClient, ExperienceLevel, BiologicalSex, ActivityLevel, RecordType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export interface SeedExercise {
  externalId: string;
  name: string;
  description: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  category: string;
  equipment: string[];
  difficulty: ExperienceLevel;
  movementPattern: string;
  isCompound: boolean;
  contraindications: string[];
  instructions: string[];
  cues: string[];
  videoUrl?: string;
}

export const CURATED_EXERCISES: SeedExercise[] = [
  // ================= CHEST / HORIZONTAL PUSH =================
  {
    externalId: 'seed-barbell-bench-press',
    name: 'Barbell Bench Press',
    description: 'Classic horizontal pressing compound lift targeting chest, anterior deltoids, and triceps for upper-body mass and maximal pressing strength.',
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'shoulders'],
    category: 'Chest',
    equipment: ['barbell', 'bench'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'horizontal_push',
    isCompound: true,
    contraindications: ['shoulders', 'wrists'],
    instructions: [
      'Lie flat on a bench with eyes directly beneath the bar and feet planted firmly on the floor.',
      'Retract and depress your shoulder blades into the bench to create a stable upper-back arch.',
      'Grip the bar slightly wider than shoulder width, unrack, and position it over your mid-chest.',
      'Lower the bar under control to your lower sternum with elbows tucked around 45 degrees.',
      'Drive through your feet and press the bar back up to lockout while keeping glutes on the bench.'
    ],
    cues: ['Keep wrists stacked over elbows', 'Control a 2-second eccentric', 'Touch lower chest softly without bouncing'],
    videoUrl: 'https://www.youtube.com/results?search_query=barbell+bench+press+proper+form'
  },
  {
    externalId: 'seed-dumbbell-bench-press',
    name: 'Flat Dumbbell Bench Press',
    description: 'Joint-friendly chest press allowing a natural wrist and shoulder path while correcting left-right strength imbalances.',
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'shoulders'],
    category: 'Chest',
    equipment: ['dumbbell', 'bench'],
    difficulty: 'BEGINNER',
    movementPattern: 'horizontal_push',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Sit on the bench with dumbbells resting on your thighs, then kick them up as you lie back.',
      'Set your shoulder blades back and down with dumbbells held at chest level, palms angled slightly inward.',
      'Press both dumbbells upward in a slight arc until arms are extended without clanking weights.',
      'Lower slowly until you feel a comfortable stretch across your chest.'
    ],
    cues: ['Angle dumbbells 30–45 degrees to protect shoulders', 'Keep feet rooted throughout the set'],
    videoUrl: 'https://www.youtube.com/results?search_query=flat+dumbbell+bench+press+form'
  },
  {
    externalId: 'seed-incline-dumbbell-press',
    name: 'Incline Dumbbell Press',
    description: 'Targets the clavicular (upper) chest and front deltoids using a 30-degree bench angle for balanced upper-torso aesthetics.',
    primaryMuscle: 'chest',
    secondaryMuscles: ['shoulders', 'triceps'],
    category: 'Chest',
    equipment: ['dumbbell', 'bench'],
    difficulty: 'BEGINNER',
    movementPattern: 'horizontal_push',
    isCompound: true,
    contraindications: ['shoulders'],
    instructions: [
      'Set an adjustable bench to a 30-degree incline.',
      'Press dumbbells up from upper-chest level with elbows slightly tucked below shoulder line.',
      'Pause briefly at the top, then lower slowly for 2–3 seconds to full stretch.'
    ],
    cues: ['Avoid setting bench too steep (over 45° shifts load to shoulders)', 'Keep ribs down'],
    videoUrl: 'https://www.youtube.com/results?search_query=incline+dumbbell+press+form'
  },
  {
    externalId: 'seed-machine-chest-press',
    name: 'Seated Machine Chest Press',
    description: 'Guided pressing movement ideal for beginners learning chest recruitment or advanced lifters pushing close to failure safely.',
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'shoulders'],
    category: 'Chest',
    equipment: ['machines'],
    difficulty: 'BEGINNER',
    movementPattern: 'horizontal_push',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Adjust the seat so the handles align with your mid-chest.',
      'Keep your back and head against the pad and shoulders pulled down.',
      'Press handles forward smoothly without shrugging, then return slowly before weight plates touch.'
    ],
    cues: ['Drive elbows together mentally', 'Maintain steady tempo'],
    videoUrl: 'https://www.youtube.com/results?search_query=seated+machine+chest+press+form'
  },
  {
    externalId: 'seed-push-up',
    name: 'Standard Push-Up',
    description: 'Foundational bodyweight pressing exercise developing chest, shoulders, triceps, and anterior core stability anywhere.',
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'shoulders', 'core'],
    category: 'Chest',
    equipment: ['bodyweight'],
    difficulty: 'BEGINNER',
    movementPattern: 'horizontal_push',
    isCompound: true,
    contraindications: ['wrists'],
    instructions: [
      'Start in a high plank with hands slightly wider than shoulders and body in a straight line.',
      'Brace your abs and glutes, then lower your chest toward the floor with elbows at ~45 degrees.',
      'Push the floor away to return to full lockout, protracting slightly at the top.'
    ],
    cues: ['Elevate hands on a bench to make easier', 'Do not let hips sag'],
    videoUrl: 'https://www.youtube.com/results?search_query=perfect+push+up+form'
  },
  {
    externalId: 'seed-cable-chest-fly',
    name: 'Standing Cable Chest Fly',
    description: 'Constant-tension isolation movement that emphasizes the pectoral muscles across their full shortened-to-lengthened range.',
    primaryMuscle: 'chest',
    secondaryMuscles: ['shoulders'],
    category: 'Chest',
    equipment: ['cables'],
    difficulty: 'BEGINNER',
    movementPattern: 'chest_isolation',
    isCompound: false,
    contraindications: ['shoulders'],
    instructions: [
      'Set cable pulleys to chest height and step forward into a staggered stance.',
      'With a slight soft bend in the elbows, sweep your arms forward until wrists meet in front of your sternum.',
      'Squeeze the chest for 1 second and open arms slowly back to a controlled stretch.'
    ],
    cues: ['Keep elbow angle fixed throughout', 'Move from the shoulder joint, not the elbows'],
    videoUrl: 'https://www.youtube.com/results?search_query=standing+cable+chest+fly+form'
  },
  {
    externalId: 'seed-chest-dips',
    name: 'Parallel Bar Chest Dips',
    description: 'Advanced closed-chain upper-body push lift delivering heavy lower-chest, anterior delt, and tricep stimulation.',
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'shoulders'],
    category: 'Chest',
    equipment: ['pullup_bar', 'bodyweight'],
    difficulty: 'ADVANCED',
    movementPattern: 'horizontal_push',
    isCompound: true,
    contraindications: ['shoulders', 'wrists'],
    instructions: [
      'Grip parallel dip bars, lock arms out, and lean torso forward ~20–30 degrees.',
      'Lower slowly until upper arms are roughly parallel to the floor.',
      'Press back up cleanly without swinging your legs.'
    ],
    cues: ['Stop at comfortable shoulder depth', 'Keep shoulders depressed away from ears'],
    videoUrl: 'https://www.youtube.com/results?search_query=chest+dips+proper+form'
  },

  // ================= BACK / PULL =================
  {
    externalId: 'seed-lat-pulldown',
    name: 'Wide-Grip Lat Pulldown',
    description: 'Primary vertical pulling exercise building lat width, upper-back control, and foundational pulling strength.',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'shoulders'],
    category: 'Back',
    equipment: ['cables', 'machines'],
    difficulty: 'BEGINNER',
    movementPattern: 'vertical_pull',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Secure thighs firmly under the knee pad and grip the bar slightly wider than shoulder width.',
      'Lean back slightly (~10–15°), depress your shoulder blades, and pull elbows down toward your hips.',
      'Bring the bar to upper-chest height, pause briefly, and extend arms fully overhead under control.'
    ],
    cues: ['Pull with your elbows, not your hands', 'Avoid swinging torso backward'],
    videoUrl: 'https://www.youtube.com/results?search_query=lat+pulldown+proper+form'
  },
  {
    externalId: 'seed-pull-up',
    name: 'Pull-Up',
    description: 'Premier bodyweight vertical pull for lat development, relative upper-body strength, and grip endurance.',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'core'],
    category: 'Back',
    equipment: ['pullup_bar', 'bodyweight'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'vertical_pull',
    isCompound: true,
    contraindications: ['shoulders'],
    instructions: [
      'Hang from a pull-up bar with an overhand grip slightly wider than shoulder width.',
      'Initiate by pulling shoulder blades down and back, then drive chest toward the bar.',
      'Clear chin over the bar, pause briefly, and lower all the way to a controlled dead hang.'
    ],
    cues: ['Use resistance bands for assistance if needed', 'Keep ribs tucked and legs steady'],
    videoUrl: 'https://www.youtube.com/results?search_query=pull+up+proper+form'
  },
  {
    externalId: 'seed-seated-cable-row',
    name: 'Seated Cable Row',
    description: 'Controlled horizontal row targeting mid-back rhomboids, traps, and lats with minimal lower-back fatigue.',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'shoulders'],
    category: 'Back',
    equipment: ['cables'],
    difficulty: 'BEGINNER',
    movementPattern: 'horizontal_pull',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Sit upright with knees slightly bent and neutral spine, holding a V-bar or neutral-grip attachment.',
      'Pull the handle toward your lower ribcage while squeezing shoulder blades together.',
      'Extend arms forward slowly to allow a controlled scapular stretch without rounding your lower back.'
    ],
    cues: ['Keep chest proud', 'Lead with elbows close to torso'],
    videoUrl: 'https://www.youtube.com/results?search_query=seated+cable+row+form'
  },
  {
    externalId: 'seed-chest-supported-db-row',
    name: 'Chest-Supported Dumbbell Row',
    description: 'High-stability upper-back and lat row that removes lower-back strain — ideal for lifters with lumbar sensitivity.',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'shoulders'],
    category: 'Back',
    equipment: ['dumbbell', 'bench'],
    difficulty: 'BEGINNER',
    movementPattern: 'horizontal_pull',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Lie chest-down on a 30-degree incline bench holding dumbbells hanging straight beneath your shoulders.',
      'Row dumbbells back toward your hips, pausing 1 second at the top.',
      'Lower slowly to full arm extension while keeping chest pressed into the pad.'
    ],
    cues: ['Zero momentum', 'Think about putting elbows into your back pockets'],
    videoUrl: 'https://www.youtube.com/results?search_query=chest+supported+dumbbell+row+form'
  },
  {
    externalId: 'seed-barbell-bent-over-row',
    name: 'Barbell Bent-Over Row',
    description: 'Heavy free-weight horizontal pull developing back thickness, posterior-chain bracing, and pulling power.',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'core', 'hamstrings'],
    category: 'Back',
    equipment: ['barbell'],
    difficulty: 'ADVANCED',
    movementPattern: 'horizontal_pull',
    isCompound: true,
    contraindications: ['lower_back'],
    instructions: [
      'Hinge at the hips to roughly a 45-degree torso angle with a flat back and braced core.',
      'Grip the bar just outside your knees and row it smoothly toward your navel.',
      'Lower under control without jerking the torso upward.'
    ],
    cues: ['Maintain a rigid neutral spine', 'Keep bar close to thighs'],
    videoUrl: 'https://www.youtube.com/results?search_query=barbell+bent+over+row+form'
  },
  {
    externalId: 'seed-single-arm-db-row',
    name: 'Single-Arm Dumbbell Row',
    description: 'Unilateral horizontal pull that builds lats and upper-back symmetry while reinforcing anti-rotation core control.',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'core'],
    category: 'Back',
    equipment: ['dumbbell', 'bench'],
    difficulty: 'BEGINNER',
    movementPattern: 'horizontal_pull',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Place one knee and hand on a flat bench with your torso nearly parallel to the floor.',
      'Row the dumbbell in an arc toward your hip, keeping your elbow close to your side.',
      'Lower slowly for a deep lat stretch without twisting your spine.'
    ],
    cues: ['Sweep back toward hip, not straight up to shoulder', 'Square your hips'],
    videoUrl: 'https://www.youtube.com/results?search_query=single+arm+dumbbell+row+form'
  },
  {
    externalId: 'seed-face-pull',
    name: 'Cable Face Pull',
    description: 'Essential rear-delt and external-rotation exercise that strengthens upper-back posture and supports shoulder longevity.',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['back'],
    category: 'Shoulders',
    equipment: ['cables', 'resistance_bands'],
    difficulty: 'BEGINNER',
    movementPattern: 'rear_delt',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Attach a rope at eye level and grip both ends with thumbs pointing back toward you.',
      'Pull the rope apart toward your forehead while externally rotating your shoulders into a double-biceps pose.',
      'Hold the squeeze for 1–2 seconds and return slowly.'
    ],
    cues: ['Use light-to-moderate weight with strict control', 'Lead with wrists and thumbs back'],
    videoUrl: 'https://www.youtube.com/results?search_query=cable+face+pull+proper+form'
  },
  {
    externalId: 'seed-band-pull-apart',
    name: 'Resistance Band Pull-Apart',
    description: 'Accessible posture and rear-delt strengthener suitable for warm-ups, home training, and shoulder health.',
    primaryMuscle: 'back',
    secondaryMuscles: ['shoulders'],
    category: 'Back',
    equipment: ['resistance_bands'],
    difficulty: 'BEGINNER',
    movementPattern: 'rear_delt',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Hold a light resistance band at shoulder height with straight arms and palms facing down.',
      'Pull the band apart until it touches your chest by squeezing your shoulder blades together.',
      'Return slowly under tension.'
    ],
    cues: ['Keep shoulders down away from ears', 'Avoid arching your lower back'],
    videoUrl: 'https://www.youtube.com/results?search_query=band+pull+apart+form'
  },

  // ================= SHOULDERS =================
  {
    externalId: 'seed-overhead-barbell-press',
    name: 'Standing Barbell Overhead Press',
    description: 'Foundational vertical press for anterior deltoid mass, overhead lockout strength, and full-body bracing.',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['triceps', 'core'],
    category: 'Shoulders',
    equipment: ['barbell', 'squat_rack'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'vertical_push',
    isCompound: true,
    contraindications: ['shoulders', 'lower_back', 'neck'],
    instructions: [
      'Unrack the bar at collarbone height with hands just outside shoulders and elbows slightly in front of the bar.',
      'Squeeze glutes and brace abs tightly.',
      'Press the bar straight overhead, moving your head slightly back then through once the bar clears.',
      'Lower cleanly back to your upper chest.'
    ],
    cues: ['Do not lean excessively backward', 'Stack bar over mid-foot at lockout'],
    videoUrl: 'https://www.youtube.com/results?search_query=standing+barbell+overhead+press+form'
  },
  {
    externalId: 'seed-seated-db-shoulder-press',
    name: 'Seated Dumbbell Shoulder Press',
    description: 'Controlled overhead press targeting the front and side deltoids with seated torso support.',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['triceps'],
    category: 'Shoulders',
    equipment: ['dumbbell', 'bench'],
    difficulty: 'BEGINNER',
    movementPattern: 'vertical_push',
    isCompound: true,
    contraindications: ['shoulders'],
    instructions: [
      'Sit on an upright bench (75–85° angle) with dumbbells at ear level and elbows angled slightly forward.',
      'Press dumbbells overhead smoothly without banging them together.',
      'Lower slowly to ear/chin level under full control.'
    ],
    cues: ['Press in the scapular plane (30° forward)', 'Keep lower back gently supported'],
    videoUrl: 'https://www.youtube.com/results?search_query=seated+dumbbell+shoulder+press+form'
  },
  {
    externalId: 'seed-dumbbell-lateral-raise',
    name: 'Dumbbell Lateral Raise',
    description: 'Key isolation movement for medial deltoids to build shoulder width and athletic upper-body proportions.',
    primaryMuscle: 'shoulders',
    secondaryMuscles: [],
    category: 'Shoulders',
    equipment: ['dumbbell'],
    difficulty: 'BEGINNER',
    movementPattern: 'shoulder_isolation',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Stand tall holding light dumbbells at your sides with a slight bend in the elbows.',
      'Raise arms out to the sides (slightly forward in the scapular plane) up to shoulder height.',
      'Pause briefly at the top and lower slowly over 2–3 seconds.'
    ],
    cues: ['Push weights out toward the walls rather than shrugging up', 'Use strict tempo over heavy weight'],
    videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+lateral+raise+form'
  },
  {
    externalId: 'seed-cable-lateral-raise',
    name: 'Single-Arm Cable Lateral Raise',
    description: 'Provides smooth resistance at the bottom of the lateral raise where dumbbells have minimal tension.',
    primaryMuscle: 'shoulders',
    secondaryMuscles: [],
    category: 'Shoulders',
    equipment: ['cables'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'shoulder_isolation',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Set the pulley around wrist/hip height and stand sideways to the stack.',
      'Sweep the arm out and up to shoulder height with a slight elbow bend.',
      'Lower slowly back across your thigh without letting tension drop.'
    ],
    cues: ['Keep torso upright without leaning aggressively', 'Lead with the elbow'],
    videoUrl: 'https://www.youtube.com/results?search_query=cable+lateral+raise+form'
  },
  {
    externalId: 'seed-pike-pushup',
    name: 'Pike Push-Up',
    description: 'Bodyweight vertical pressing exercise targeting shoulders and triceps without equipment.',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['triceps', 'core'],
    category: 'Shoulders',
    equipment: ['bodyweight'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'vertical_push',
    isCompound: true,
    contraindications: ['shoulders', 'wrists'],
    instructions: [
      'Start in a downward-dog pike position with hips high and hands shoulder-width apart.',
      'Lower the top of your head slightly forward of your hands in a tripod pattern.',
      'Press back up through your shoulders to full arm extension.'
    ],
    cues: ['Bend knees slightly if hamstrings are tight', 'Control every inch'],
    videoUrl: 'https://www.youtube.com/results?search_query=pike+push+up+form'
  },

  // ================= LEGS — QUADS / KNEE DOMINANT =================
  {
    externalId: 'seed-barbell-back-squat',
    name: 'Barbell Back Squat',
    description: 'King of lower-body compound lifts for quadriceps, glutes, adductors, and total-body structural strength.',
    primaryMuscle: 'quads',
    secondaryMuscles: ['glutes', 'hamstrings', 'core'],
    category: 'Legs',
    equipment: ['barbell', 'squat_rack'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'knee_dominant',
    isCompound: true,
    contraindications: ['lower_back', 'knees'],
    instructions: [
      'Set the barbell securely across your upper traps, unrack, and step back to a shoulder-width stance with toes turned out slightly.',
      'Take a deep belly breath, brace your core, and sit down and back between your hips.',
      'Descend until hip crease reaches at least knee level while knees track over toes.',
      'Drive through mid-foot to stand back up smoothly.'
    ],
    cues: ['Keep chest and hips rising together', 'Maintain full-foot tripod contact'],
    videoUrl: 'https://www.youtube.com/results?search_query=barbell+back+squat+proper+form'
  },
  {
    externalId: 'seed-goblet-squat',
    name: 'Dumbbell Goblet Squat',
    description: 'Beginner-friendly anterior-loaded squat that naturally teaches upright posture, deep mobility, and quad/glute activation.',
    primaryMuscle: 'quads',
    secondaryMuscles: ['glutes', 'core'],
    category: 'Legs',
    equipment: ['dumbbell', 'kettlebell'],
    difficulty: 'BEGINNER',
    movementPattern: 'knee_dominant',
    isCompound: true,
    contraindications: ['knees'],
    instructions: [
      'Hold a dumbbell or kettlebell vertically against your chest with elbows tucked down.',
      'Stand shoulder-width apart and squat down between your knees while keeping torso upright.',
      'Drive evenly through your feet to stand up and squeeze glutes softly at the top.'
    ],
    cues: ['Keep elbows inside knees at the bottom', 'Heels stay planted'],
    videoUrl: 'https://www.youtube.com/results?search_query=goblet+squat+proper+form'
  },
  {
    externalId: 'seed-leg-press',
    name: '45-Degree Leg Press',
    description: 'High-output lower-body machine press building quads and glutes while sparing the lower back from axial spinal loading.',
    primaryMuscle: 'quads',
    secondaryMuscles: ['glutes', 'hamstrings'],
    category: 'Legs',
    equipment: ['machines'],
    difficulty: 'BEGINNER',
    movementPattern: 'knee_dominant',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Sit firmly with lower back and glutes pressed flat against the pad; place feet shoulder-width on the sled.',
      'Release safeties and lower the sled smoothly until knees reach ~90–100 degrees without your hips peeling off the seat.',
      'Press through mid-foot to just shy of hard knee lockout.'
    ],
    cues: ['Never lock knees aggressively', 'Keep tailbone glued to the pad'],
    videoUrl: 'https://www.youtube.com/results?search_query=leg+press+proper+form'
  },
  {
    externalId: 'seed-bulgarian-split-squat',
    name: 'Bulgarian Split Squat',
    description: 'Potent unilateral lower-body builder for quads, glutes, hip stability, and correcting leg strength asymmetries.',
    primaryMuscle: 'quads',
    secondaryMuscles: ['glutes', 'hamstrings', 'core'],
    category: 'Legs',
    equipment: ['dumbbell', 'bench', 'bodyweight'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'knee_dominant',
    isCompound: true,
    contraindications: ['knees', 'ankles'],
    instructions: [
      'Stand ~2 feet in front of a bench and rest the top of your rear foot on the bench.',
      'Lower your back knee toward the floor while keeping your front shin controlled and torso slightly leaned forward for glute emphasis.',
      'Drive through the front foot to return to standing.'
    ],
    cues: ['Start bodyweight to dial in stance length', 'Keep front knee tracking over toes'],
    videoUrl: 'https://www.youtube.com/results?search_query=bulgarian+split+squat+form'
  },
  {
    externalId: 'seed-walking-lunge',
    name: 'Dumbbell Walking Lunges',
    description: 'Dynamic single-leg movement combining quad/glute hypertrophy, balance, and conditioning.',
    primaryMuscle: 'quads',
    secondaryMuscles: ['glutes', 'hamstrings'],
    category: 'Legs',
    equipment: ['dumbbell', 'bodyweight'],
    difficulty: 'BEGINNER',
    movementPattern: 'knee_dominant',
    isCompound: true,
    contraindications: ['knees'],
    instructions: [
      'Hold dumbbells at your sides and step forward into a controlled stride.',
      'Lower until both knees form roughly 90-degree angles, hovering the back knee gently above the floor.',
      'Drive through your front heel to step smoothly into the next stride.'
    ],
    cues: ['Keep torso tall and braced', 'Avoid narrow tightrope steps'],
    videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+walking+lunges+form'
  },
  {
    externalId: 'seed-leg-extension',
    name: 'Seated Leg Extension',
    description: 'Direct quadriceps isolation machine that safely trains the rectus femoris and knees through full extension.',
    primaryMuscle: 'quads',
    secondaryMuscles: [],
    category: 'Legs',
    equipment: ['machines'],
    difficulty: 'BEGINNER',
    movementPattern: 'quad_isolation',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Align the machine pivot with your knee joint and rest the shin pad comfortably above your ankles.',
      'Extend legs smoothly to the top, pausing 1 second to squeeze the quads.',
      'Lower slowly for 2–3 seconds.'
    ],
    cues: ['Grip side handles to anchor hips down', 'Avoid kicking weight up with momentum'],
    videoUrl: 'https://www.youtube.com/results?search_query=leg+extension+machine+form'
  },
  {
    externalId: 'seed-bodyweight-squat',
    name: 'Bodyweight Squat',
    description: 'Accessible lower-body staple for beginners, home workouts, and active conditioning.',
    primaryMuscle: 'quads',
    secondaryMuscles: ['glutes', 'core'],
    category: 'Legs',
    equipment: ['bodyweight'],
    difficulty: 'BEGINNER',
    movementPattern: 'knee_dominant',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Stand shoulder-width apart with toes turned out ~15 degrees.',
      'Push hips back and bend knees to lower down to comfortable depth.',
      'Stand up steadily while keeping knees aligned with toes.'
    ],
    cues: ['Arms forward for counterbalance', 'Control the descent'],
    videoUrl: 'https://www.youtube.com/results?search_query=bodyweight+squat+form'
  },

  // ================= LEGS — HAMSTRINGS & GLUTES / HIP HINGE =================
  {
    externalId: 'seed-romanian-deadlift-barbell',
    name: 'Barbell Romanian Deadlift (RDL)',
    description: 'Premier hip-hinge lift for hamstring hypertrophy, glute strength, and posterior-chain durability.',
    primaryMuscle: 'hamstrings',
    secondaryMuscles: ['glutes', 'back'],
    category: 'Legs',
    equipment: ['barbell'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'hip_hinge',
    isCompound: true,
    contraindications: ['lower_back'],
    instructions: [
      'Stand hip-width apart holding the barbell against your thighs with a soft 15-degree knee bend.',
      'Push your hips straight backward while shaving the bar closely down your legs.',
      'Stop when your hips stop moving backward (typically mid-shin) and feel a strong hamstring stretch.',
      'Drive hips forward forcefully to return upright.'
    ],
    cues: ['Keep lats engaged so bar stays close', 'Neutral spine — no rounding'],
    videoUrl: 'https://www.youtube.com/results?search_query=barbell+romanian+deadlift+form'
  },
  {
    externalId: 'seed-dumbbell-rdl',
    name: 'Dumbbell Romanian Deadlift',
    description: 'Approachable hip-hinge pattern teaching posterior-chain mechanics while targeting hamstrings and glutes.',
    primaryMuscle: 'hamstrings',
    secondaryMuscles: ['glutes', 'back'],
    category: 'Legs',
    equipment: ['dumbbell', 'kettlebell'],
    difficulty: 'BEGINNER',
    movementPattern: 'hip_hinge',
    isCompound: true,
    contraindications: ['lower_back'],
    instructions: [
      'Hold dumbbells in front of your thighs with knees softly unlocked.',
      'Hinge hips backward toward the wall behind you while keeping weights close to your legs.',
      'Squeeze glutes and drive hips through to stand tall.'
    ],
    cues: ['Think "close a car door with your hips"', 'Keep neck neutral with spine'],
    videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+romanian+deadlift+form'
  },
  {
    externalId: 'seed-barbell-hip-thrust',
    name: 'Barbell Hip Thrust',
    description: 'Gold-standard glute builder producing peak gluteus maximus activation at lockout with minimal knee stress.',
    primaryMuscle: 'glutes',
    secondaryMuscles: ['hamstrings', 'core'],
    category: 'Glutes',
    equipment: ['barbell', 'bench'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'glute_bridge',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Rest your upper back (just below shoulder blades) against a sturdy bench with a padded barbell across your hip crease.',
      'Position feet so shins are vertical at the top of the lift.',
      'Drive through your heels to extend hips fully into a posterior pelvic tilt, pausing 1–2 seconds at the top.',
      'Lower hips smoothly with chin tucked slightly forward.'
    ],
    cues: ['Look forward, not up at the ceiling', 'Avoid hyperextending your lower back'],
    videoUrl: 'https://www.youtube.com/results?search_query=barbell+hip+thrust+proper+form'
  },
  {
    externalId: 'seed-glute-bridge',
    name: 'Weighted / Bodyweight Glute Bridge',
    description: 'Joint-safe, lower-back-friendly glute exercise ideal for beginners, home workouts, and glute specialization.',
    primaryMuscle: 'glutes',
    secondaryMuscles: ['hamstrings', 'core'],
    category: 'Glutes',
    equipment: ['bodyweight', 'dumbbell', 'resistance_bands'],
    difficulty: 'BEGINNER',
    movementPattern: 'glute_bridge',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Lie on your back with knees bent, feet flat hip-width apart, and optional dumbbell across hips.',
      'Brace abs, drive through heels, and lift hips until torso forms a straight line from knees to shoulders.',
      'Squeeze glutes hard for 1–2 seconds and lower under control.'
    ],
    cues: ['Keep ribs knitted down', 'Add a mini-band above knees for extra glute medius engagement'],
    videoUrl: 'https://www.youtube.com/results?search_query=glute+bridge+proper+form'
  },
  {
    externalId: 'seed-cable-glute-kickback',
    name: 'Cable Glute Kickback',
    description: 'Targeted glute isolation exercise allowing precise tension on the upper and lower glutes.',
    primaryMuscle: 'glutes',
    secondaryMuscles: ['hamstrings'],
    category: 'Glutes',
    equipment: ['cables', 'resistance_bands'],
    difficulty: 'BEGINNER',
    movementPattern: 'glute_isolation',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Attach an ankle cuff to a low cable pulley and hold the frame for stability with a slight forward lean.',
      'Kick your leg smoothly back and slightly outward (~15–20°), squeezing the glute at peak extension.',
      'Return slowly without swinging your lower back.'
    ],
    cues: ['Keep pelvis still — motion comes only from the hip', 'Pause 1 second at peak squeeze'],
    videoUrl: 'https://www.youtube.com/results?search_query=cable+glute+kickback+form'
  },
  {
    externalId: 'seed-seated-leg-curl',
    name: 'Seated Leg Curl',
    description: 'Superior hamstring isolation machine placing the hamstrings in a lengthened hip-flexed position for optimal hypertrophy.',
    primaryMuscle: 'hamstrings',
    secondaryMuscles: ['calves'],
    category: 'Legs',
    equipment: ['machines'],
    difficulty: 'BEGINNER',
    movementPattern: 'hamstring_isolation',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Lock the thigh pad firmly over your legs and align your knees with the machine pivot.',
      'Curl heels back underneath the seat cleanly, hold 1 second, and extend slowly to full stretch.'
    ],
    cues: ['Keep toes lightly pulled up (dorsiflexed)', 'Control the eccentric'],
    videoUrl: 'https://www.youtube.com/results?search_query=seated+leg+curl+proper+form'
  },
  {
    externalId: 'seed-conventional-deadlift',
    name: 'Conventional Barbell Deadlift',
    description: 'Ultimate full-body strength lift targeting posterior chain, back, glutes, hamstrings, and grip.',
    primaryMuscle: 'hamstrings',
    secondaryMuscles: ['glutes', 'back', 'core', 'quads'],
    category: 'Legs',
    equipment: ['barbell'],
    difficulty: 'ADVANCED',
    movementPattern: 'hip_hinge',
    isCompound: true,
    contraindications: ['lower_back'],
    instructions: [
      'Stand with mid-foot directly under the barbell, feet hip-width apart.',
      'Hinge down, grip bar just outside legs, pull slack out by engaging lats and lifting chest.',
      'Push the floor away with your legs until bar passes knees, then drive hips smoothly to lockout.',
      'Hinge hips back first to lower bar cleanly to the floor.'
    ],
    cues: ['Bar travels in a vertical line over mid-foot', 'Do not hyperextend at the top'],
    videoUrl: 'https://www.youtube.com/results?search_query=conventional+deadlift+proper+form'
  },
  {
    externalId: 'seed-kettlebell-swing',
    name: 'Russian Kettlebell Swing',
    description: 'Explosive posterior-chain power and conditioning drill training glutes, hamstrings, and athletic hip snap.',
    primaryMuscle: 'glutes',
    secondaryMuscles: ['hamstrings', 'core', 'back'],
    category: 'Full Body',
    equipment: ['kettlebell'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'hip_hinge',
    isCompound: true,
    contraindications: ['lower_back'],
    instructions: [
      'Start with kettlebell a foot ahead, hike it back high between your thighs with a flat back.',
      'Snap hips forward powerfully so the bell floats to chest height — arms act only as hooks.',
      'Wait until arms reconnect with torso before hinging into the next rep.'
    ],
    cues: ['Hinge, do not squat the swing', 'Tight plank at the top of every rep'],
    videoUrl: 'https://www.youtube.com/results?search_query=russian+kettlebell+swing+form'
  },
  {
    externalId: 'seed-standing-calf-raise',
    name: 'Standing Calf Raise',
    description: 'Strengthens the gastrocnemius and Achilles tendon complex through a full loaded stretch and peak contraction.',
    primaryMuscle: 'calves',
    secondaryMuscles: [],
    category: 'Legs',
    equipment: ['machines', 'dumbbell', 'bodyweight'],
    difficulty: 'BEGINNER',
    movementPattern: 'calf_isolation',
    isCompound: false,
    contraindications: ['ankles'],
    instructions: [
      'Stand with the balls of your feet on an elevated step or calf block with heels hanging off.',
      'Lower heels slowly into a deep 2-second stretch at the bottom.',
      'Press smoothly onto your big toes and pause 1 second at full height.'
    ],
    cues: ['Pause at the bottom to remove elastic bounce', 'Keep knees nearly straight'],
    videoUrl: 'https://www.youtube.com/results?search_query=standing+calf+raise+form'
  },

  // ================= ARMS — BICEPS & TRICEPS =================
  {
    externalId: 'seed-dumbbell-bicep-curl',
    name: 'Alternating Dumbbell Bicep Curl',
    description: 'Classic elbow flexion and supination exercise targeting both heads of the biceps.',
    primaryMuscle: 'biceps',
    secondaryMuscles: [],
    category: 'Arms',
    equipment: ['dumbbell'],
    difficulty: 'BEGINNER',
    movementPattern: 'arm_isolation',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Stand tall holding dumbbells at your sides with palms facing inward.',
      'Curl one dumbbell up while rotating your palm upward (supinating) at the top.',
      'Lower slowly to full arm extension without swinging your torso.'
    ],
    cues: ['Keep elbows pinned near your ribs', 'Full stretch at the bottom'],
    videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+bicep+curl+form'
  },
  {
    externalId: 'seed-hammer-curl',
    name: 'Dumbbell Hammer Curl',
    description: 'Neutral-grip curl emphasizing the brachialis and brachioradialis for forearm thickness and elbow stability.',
    primaryMuscle: 'biceps',
    secondaryMuscles: [],
    category: 'Arms',
    equipment: ['dumbbell'],
    difficulty: 'BEGINNER',
    movementPattern: 'arm_isolation',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Hold dumbbells with a neutral palms-facing-in grip throughout the entire movement.',
      'Curl weights smoothly up toward shoulders and lower over 2–3 seconds.'
    ],
    cues: ['Wrist stays neutral and strong', 'No body English'],
    videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+hammer+curl+form'
  },
  {
    externalId: 'seed-cable-bicep-curl',
    name: 'Cable Straight-Bar Curl',
    description: 'Constant-tension cable curl maintaining steady load through the entire bicep range of motion.',
    primaryMuscle: 'biceps',
    secondaryMuscles: [],
    category: 'Arms',
    equipment: ['cables'],
    difficulty: 'BEGINNER',
    movementPattern: 'arm_isolation',
    isCompound: false,
    contraindications: ['wrists'],
    instructions: [
      'Attach a straight or EZ bar to a low pulley and grip shoulder-width palms up.',
      'Curl smoothly toward your shoulders while keeping upper arms still.',
      'Lower slowly with control.'
    ],
    cues: ['Squeeze biceps at the top for 1 second', 'Stand tall'],
    videoUrl: 'https://www.youtube.com/results?search_query=cable+bicep+curl+form'
  },
  {
    externalId: 'seed-tricep-rope-pushdown',
    name: 'Cable Tricep Rope Pushdown',
    description: 'Joint-friendly tricep isolation movement targeting the lateral and medial heads cleanly.',
    primaryMuscle: 'triceps',
    secondaryMuscles: [],
    category: 'Arms',
    equipment: ['cables', 'resistance_bands'],
    difficulty: 'BEGINNER',
    movementPattern: 'arm_isolation',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Attach a rope to a high pulley, tuck elbows cleanly at your sides, and hinge slightly forward.',
      'Extend forearms down and spread the rope ends slightly at full lockout.',
      'Control the return until forearms meet biceps.'
    ],
    cues: ['Only the forearm moves', 'Lock out firmly without shrugging'],
    videoUrl: 'https://www.youtube.com/results?search_query=tricep+rope+pushdown+form'
  },
  {
    externalId: 'seed-overhead-tricep-extension',
    name: 'Overhead Dumbbell/Cable Tricep Extension',
    description: 'Places the long head of the triceps under deep loaded stretch for superior arm hypertrophy.',
    primaryMuscle: 'triceps',
    secondaryMuscles: [],
    category: 'Arms',
    equipment: ['dumbbell', 'cables'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'arm_isolation',
    isCompound: false,
    contraindications: ['shoulders'],
    instructions: [
      'Hold a dumbbell overhead with both hands (or cable rope behind head), elbows pointing forward/up.',
      'Lower the weight behind your head into a deep tricep stretch.',
      'Extend elbows smoothly back overhead without flaring aggressively.'
    ],
    cues: ['Keep ribs down and core braced', 'Slow controlled bottom stretch'],
    videoUrl: 'https://www.youtube.com/results?search_query=overhead+tricep+extension+form'
  },
  {
    externalId: 'seed-close-grip-pushup',
    name: 'Close-Grip / Diamond Push-Up',
    description: 'Effective bodyweight tricep and inner-chest builder requiring zero gym equipment.',
    primaryMuscle: 'triceps',
    secondaryMuscles: ['chest', 'shoulders'],
    category: 'Arms',
    equipment: ['bodyweight'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'arm_isolation',
    isCompound: true,
    contraindications: ['wrists'],
    instructions: [
      'Set hands inside shoulder width in a plank position.',
      'Lower chest toward hands while keeping elbows tucked tightly to your ribs.',
      'Press up cleanly to full tricep lockout.'
    ],
    cues: ['Elevate hands on a bench if needed to maintain strict form'],
    videoUrl: 'https://www.youtube.com/results?search_query=close+grip+push+up+form'
  },

  // ================= CORE & CONDITIONING =================
  {
    externalId: 'seed-front-plank',
    name: 'Forearm Front Plank',
    description: 'Foundational anti-extension core exercise building spine stability and bracing endurance.',
    primaryMuscle: 'core',
    secondaryMuscles: ['shoulders', 'glutes'],
    category: 'Core',
    equipment: ['bodyweight'],
    difficulty: 'BEGINNER',
    movementPattern: 'core',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Place forearms on the floor with elbows directly under shoulders and legs extended.',
      'Squeeze glutes, lightly tuck your pelvis, and brace your abs as if bracing for a punch.',
      'Hold a straight line from head to heels while breathing steadily.'
    ],
    cues: ['Pull elbows gently toward toes to intensify tension', 'Do not let hips drop'],
    videoUrl: 'https://www.youtube.com/results?search_query=proper+forearm+plank+form'
  },
  {
    externalId: 'seed-dead-bug',
    name: 'Dead Bug Core Brace',
    description: 'Lower-back-safe core control drill teaching deep transverse abdominis stability during limb movement.',
    primaryMuscle: 'core',
    secondaryMuscles: [],
    category: 'Core',
    equipment: ['bodyweight'],
    difficulty: 'BEGINNER',
    movementPattern: 'core',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Lie on your back with arms pointing toward ceiling and hips/knees bent at 90 degrees.',
      'Press your lower back gently flat into the floor.',
      'Slowly extend opposite arm and leg toward the floor while exhaling, then return and switch sides.'
    ],
    cues: ['Never let lower back arch off the mat', 'Move slowly and deliberately'],
    videoUrl: 'https://www.youtube.com/results?search_query=dead+bug+exercise+form'
  },
  {
    externalId: 'seed-cable-woodchop',
    name: 'Cable Pallof Press / Anti-Rotation Hold',
    description: 'Athletic rotational core stability exercise protecting the spine during heavy squats, rows, and sport.',
    primaryMuscle: 'core',
    secondaryMuscles: ['shoulders'],
    category: 'Core',
    equipment: ['cables', 'resistance_bands'],
    difficulty: 'BEGINNER',
    movementPattern: 'core',
    isCompound: false,
    contraindications: [],
    instructions: [
      'Stand sideways to a chest-height cable or anchored band with handle held at sternum.',
      'Press handle straight forward in front of your chest, resisting the pull trying to twist your torso.',
      'Hold 2 seconds, return to chest, and repeat before switching sides.'
    ],
    cues: ['Keep hips and shoulders square', 'Exhale as you press out'],
    videoUrl: 'https://www.youtube.com/results?search_query=pallof+press+proper+form'
  },
  {
    externalId: 'seed-hanging-knee-raise',
    name: 'Hanging Knee / Leg Raise',
    description: 'Challenging lower-ab and hip-flexor flexion exercise for strong, defined abdominals.',
    primaryMuscle: 'core',
    secondaryMuscles: ['back'],
    category: 'Core',
    equipment: ['pullup_bar'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'core',
    isCompound: false,
    contraindications: ['shoulders'],
    instructions: [
      'Hang steadily from a pull-up bar with lats lightly engaged to stop swinging.',
      'Curl your pelvis upward as you raise knees (or straight legs) toward your chest.',
      'Lower slowly under full control.'
    ],
    cues: ['Focus on curling the tailbone up, not just lifting legs', 'Eliminate momentum'],
    videoUrl: 'https://www.youtube.com/results?search_query=hanging+knee+raise+form'
  },
  {
    externalId: 'seed-cable-crunch',
    name: 'Kneeling Cable Rope Crunch',
    description: 'Loadable spinal flexion exercise allowing progressive overload for thicker, stronger abdominals.',
    primaryMuscle: 'core',
    secondaryMuscles: [],
    category: 'Core',
    equipment: ['cables'],
    difficulty: 'INTERMEDIATE',
    movementPattern: 'core',
    isCompound: false,
    contraindications: ['lower_back'],
    instructions: [
      'Kneel below a high pulley holding a rope beside your ears/forehead.',
      'Keep hips stationary and flex your spine to curl ribs down toward your pelvis.',
      'Pause at the bottom contraction and uncurl slowly.'
    ],
    cues: ['Round your torso rather than hinging at the hips', 'Exhale hard on the crunch'],
    videoUrl: 'https://www.youtube.com/results?search_query=kneeling+cable+crunch+form'
  },
  {
    externalId: 'seed-farmers-carry',
    name: 'Heavy Dumbbell Farmer’s Carry',
    description: 'Functional full-body conditioning, grip, trap, and core bracing finisher.',
    primaryMuscle: 'core',
    secondaryMuscles: ['back', 'shoulders', 'quads'],
    category: 'Full Body',
    equipment: ['dumbbell', 'kettlebell'],
    difficulty: 'BEGINNER',
    movementPattern: 'conditioning',
    isCompound: true,
    contraindications: [],
    instructions: [
      'Pick up a heavy pair of dumbbells or kettlebells with a flat back.',
      'Stand tall with shoulders back and down, ribs braced, and walk briskly with crisp short steps for 30–40 meters.',
      'Set weights down with control using a hinge/squat.'
    ],
    cues: ['Walk tall like you have a book on your head', 'Do not lean side to side'],
    videoUrl: 'https://www.youtube.com/results?search_query=farmers+carry+proper+form'
  }
];

async function main() {
  console.log('Seeding FitMaster exercise library...');

  for (const ex of CURATED_EXERCISES) {
    await prisma.exercise.upsert({
      where: { externalId: ex.externalId },
      update: {
        name: ex.name,
        description: ex.description,
        primaryMuscle: ex.primaryMuscle,
        secondaryMuscles: ex.secondaryMuscles,
        category: ex.category,
        equipment: ex.equipment,
        difficulty: ex.difficulty,
        movementPattern: ex.movementPattern,
        isCompound: ex.isCompound,
        contraindications: ex.contraindications,
        instructions: ex.instructions,
        cues: ex.cues,
        videoUrl: ex.videoUrl,
        source: 'SEED',
      },
      create: {
        externalId: ex.externalId,
        name: ex.name,
        description: ex.description,
        primaryMuscle: ex.primaryMuscle,
        secondaryMuscles: ex.secondaryMuscles,
        category: ex.category,
        equipment: ex.equipment,
        difficulty: ex.difficulty,
        movementPattern: ex.movementPattern,
        isCompound: ex.isCompound,
        contraindications: ex.contraindications,
        instructions: ex.instructions,
        cues: ex.cues,
        videoUrl: ex.videoUrl,
        source: 'SEED',
      },
    });
  }

  console.log(`Upserted ${CURATED_EXERCISES.length} curated exercises.`);

  // Seed demo user for quick exploration
  const demoEmail = 'alex@fitmaster.app';
  const existingDemo = await prisma.user.findUnique({ where: { email: demoEmail } });

  if (!existingDemo) {
    const passwordHash = await bcrypt.hash('FitMaster123!', 10);
    const demoUser = await prisma.user.create({
      data: {
        email: demoEmail,
        passwordHash,
        fullName: 'Alex Rivera',
        role: 'USER',
        themePreference: 'dark',
        profile: {
          create: {
            age: 27,
            biologicalSex: BiologicalSex.MALE,
            genderIdentity: 'Male',
            heightCm: 178,
            currentWeightKg: 76.5,
            targetWeightKg: 80.0,
            bodyFatPercent: 15.5,
            chestCm: 101,
            waistCm: 81,
            hipsCm: 96,
            armsCm: 36,
            thighsCm: 57,
            experienceLevel: ExperienceLevel.INTERMEDIATE,
            primaryGoal: 'MUSCLE_BUILDING',
            secondaryGoals: ['STRENGTH_DEVELOPMENT'],
            gymDaysPerWeek: 4,
            preferredDurationMin: 60,
            availableEquipment: ['barbell', 'dumbbell', 'cables', 'machines', 'bench', 'squat_rack', 'pullup_bar', 'bodyweight'],
            targetMuscleGroups: ['chest', 'back', 'shoulders', 'quads'],
            workoutPreferences: ['compound_focus', 'hypertrophy'],
            dietaryPreferences: ['high_protein', 'budget_friendly'],
            limitations: [],
            activityLevel: ActivityLevel.MODERATE,
            assessmentCompleted: true,
          },
        },
      },
    });

    // Historical weight logs (past 5 weeks)
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const sampleWeights = [
      { daysAgo: 35, weightKg: 74.8, bodyFatPercent: 15.8, notes: 'Starting lean bulk phase' },
      { daysAgo: 28, weightKg: 75.2, bodyFatPercent: 15.7, notes: 'Consistent protein intake' },
      { daysAgo: 21, weightKg: 75.6, bodyFatPercent: 15.6, notes: 'Energy feels great' },
      { daysAgo: 14, weightKg: 76.0, bodyFatPercent: 15.6, notes: 'Hit bench PR' },
      { daysAgo: 7, weightKg: 76.3, bodyFatPercent: 15.5, notes: 'Solid recovery & sleep' },
      { daysAgo: 1, weightKg: 76.5, bodyFatPercent: 15.5, notes: 'Morning weigh-in' },
    ];

    for (const w of sampleWeights) {
      await prisma.weightLog.create({
        data: {
          userId: demoUser.id,
          weightKg: w.weightKg,
          bodyFatPercent: w.bodyFatPercent,
          loggedAt: new Date(now - w.daysAgo * dayMs),
          notes: w.notes,
        },
      });
    }

    // Historical measurement logs
    await prisma.measurementLog.createMany({
      data: [
        {
          userId: demoUser.id,
          chestCm: 99.5,
          waistCm: 81.5,
          hipsCm: 95.5,
          armsCm: 35.2,
          thighsCm: 56.0,
          loggedAt: new Date(now - 30 * dayMs),
          notes: 'Baseline measurements',
        },
        {
          userId: demoUser.id,
          chestCm: 101.0,
          waistCm: 81.0,
          hipsCm: 96.0,
          armsCm: 36.0,
          thighsCm: 57.0,
          loggedAt: new Date(now - 2 * dayMs),
          notes: '30-day check-in — arms and chest up, waist steady',
        },
      ],
    });

    // Sample workout logs + exercise logs + PRs
    const bench = await prisma.exercise.findUnique({ where: { externalId: 'seed-barbell-bench-press' } });
    const squat = await prisma.exercise.findUnique({ where: { externalId: 'seed-barbell-back-squat' } });
    const row = await prisma.exercise.findUnique({ where: { externalId: 'seed-seated-cable-row' } });

    const sampleWorkouts = [
      { daysAgo: 18, title: 'Upper Body Strength', duration: 62, rpe: 8, benchW: 72.5, squatW: null, rowW: 60 },
      { daysAgo: 15, title: 'Lower Body Power', duration: 58, rpe: 8, benchW: null, squatW: 95, rowW: null },
      { daysAgo: 11, title: 'Upper Body Strength', duration: 64, rpe: 8, benchW: 75, squatW: null, rowW: 62.5 },
      { daysAgo: 8, title: 'Lower Body Power', duration: 60, rpe: 9, benchW: null, squatW: 100, rowW: null },
      { daysAgo: 4, title: 'Upper Body Strength', duration: 60, rpe: 8, benchW: 77.5, squatW: null, rowW: 65 },
      { daysAgo: 2, title: 'Lower Body Power', duration: 59, rpe: 8, benchW: null, squatW: 102.5, rowW: null },
    ];

    for (const sw of sampleWorkouts) {
      const exerciseCreates = [];
      if (sw.benchW && bench) {
        exerciseCreates.push({
          exerciseId: bench.id,
          exerciseName: bench.name,
          setsCompleted: 4,
          repsPerSet: [8, 8, 8, 7],
          weightsKg: [sw.benchW, sw.benchW, sw.benchW, sw.benchW],
          topWeightKg: sw.benchW,
          totalVolumeKg: sw.benchW * 31,
          estimated1RmKg: Math.round(sw.benchW * (1 + 8 / 30) * 10) / 10,
        });
      }
      if (sw.rowW && row) {
        exerciseCreates.push({
          exerciseId: row.id,
          exerciseName: row.name,
          setsCompleted: 3,
          repsPerSet: [10, 10, 10],
          weightsKg: [sw.rowW, sw.rowW, sw.rowW],
          topWeightKg: sw.rowW,
          totalVolumeKg: sw.rowW * 30,
          estimated1RmKg: Math.round(sw.rowW * (1 + 10 / 30) * 10) / 10,
        });
      }
      if (sw.squatW && squat) {
        exerciseCreates.push({
          exerciseId: squat.id,
          exerciseName: squat.name,
          setsCompleted: 4,
          repsPerSet: [6, 6, 6, 6],
          weightsKg: [sw.squatW, sw.squatW, sw.squatW, sw.squatW],
          topWeightKg: sw.squatW,
          totalVolumeKg: sw.squatW * 24,
          estimated1RmKg: Math.round(sw.squatW * (1 + 6 / 30) * 10) / 10,
        });
      }

      await prisma.workoutLog.create({
        data: {
          userId: demoUser.id,
          workoutTitle: sw.title,
          completedAt: new Date(now - sw.daysAgo * dayMs),
          durationMin: sw.duration,
          perceivedEffort: sw.rpe,
          exerciseLogs: { create: exerciseCreates },
        },
      });
    }

    if (bench && squat && row) {
      await prisma.personalRecord.createMany({
        data: [
          {
            userId: demoUser.id,
            exerciseId: bench.id,
            exerciseName: bench.name,
            recordType: RecordType.MAX_WEIGHT,
            value: 77.5,
            unit: 'kg',
            achievedAt: new Date(now - 4 * dayMs),
            notes: '4x8 clean reps',
          },
          {
            userId: demoUser.id,
            exerciseId: squat.id,
            exerciseName: squat.name,
            recordType: RecordType.MAX_WEIGHT,
            value: 102.5,
            unit: 'kg',
            achievedAt: new Date(now - 2 * dayMs),
            notes: '4x6 below parallel',
          },
          {
            userId: demoUser.id,
            exerciseId: row.id,
            exerciseName: row.name,
            recordType: RecordType.MAX_WEIGHT,
            value: 65,
            unit: 'kg',
            achievedAt: new Date(now - 4 * dayMs),
            notes: '3x10 strict pause',
          },
        ],
      });
    }

    console.log('Seeded demo user: alex@fitmaster.app / FitMaster123!');
  } else {
    console.log('Demo user already exists, skipping demo seed.');
  }
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
