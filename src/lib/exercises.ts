export type Theme = 'touch' | 'passing' | 'dribbling' | 'finishing' | 'physical';

export interface Exercise {
  /** Stable identifier. Missing on plans saved before the catalog had one. */
  key?: string;
  /** Clip name in public/models/player.glb. */
  animation?: string;
  sets?: string;
  reps?: string;
  done?: boolean;
  title: string;
  category: 'warm-up' | 'technical' | 'position-specific' | 'physical' | 'cool-down';
  description: string;
  whySelected: string;
  targetsWeakness: string;
  developsStrength: string;
  howToPerform: string;
  restInterval: string;
  difficulty: 'Easy' | 'Moderate';
  equipment: string[];
  source: string;
  tags: string[];
}
export type CatalogExercise = Exercise & { key: string; animation: string; reps: string };

export const sources = {
  mastery: 'https://www.thefa.com/bootroom/resources/coaching/mastering-the-ball',
  passing: 'https://inside.fifa.com/talent-development/fifa-training-centre/news/train-like-a-pro-with-the-fifa-training-centre-making-and-receiving-passes',
  receiving: 'https://www.thefa.com/bootroom/resources/coaching/spotlight-on-receiving',
  wall: 'https://www.thefa.com/-/media/thefacom-new/files/get-involved/disability/football-your-way/frame-football/fa_fyw_cp-sport-frame-football-skill-cards.ashx',
  duel: 'https://www.thefa.com/bootroom/resources/coaching/what-does-an-effective-1v1-practice-look-like',
  finishing: 'https://www.thefa.com/bootroom/resources/coaching/what-should-a-finishing-session-look-like-for-5-11s',
  warmup: 'https://www.nhs.uk/live-well/exercise/how-to-warm-up-before-exercising/',
  cooldown: 'https://www.nhs.uk/live-well/exercise/how-to-stretch-after-exercising/',
  strength: 'https://www.nhs.uk/live-well/exercise/strength-exercises/',
  balance: 'https://www.nhs.uk/live-well/exercise/balance-exercises/',
};

export const themes: Record<Theme, { title: string; tags: string[] }> = {
  touch: { title: 'اللمسة الأولى والتحكم', tags: ['Ball Control', 'Weak first touch', 'Excellent ball control'] },
  passing: { title: 'التمرير والرؤية', tags: ['Passing & Vision', 'Poor decision-making', 'Difficulty crossing accurately', 'Good passing', 'Good vision', 'Good crossing'] },
  dribbling: { title: 'المراوغة وتغيير الاتجاه', tags: ['Dribbling & Agility', 'Difficulty beating defenders', 'Poor agility', 'Strong dribbling'] },
  finishing: { title: 'التسديد والإنهاء', tags: ['Shooting & Finishing', 'Weak finishing', 'Good finishing'] },
  physical: { title: 'القوة والتوازن', tags: ['Physical & Endurance', 'Low endurance', 'Weak aerial ability', 'Good physical endurance'] },
};

type Row = {
  key: string; animation: string; title: string; description: string; how: string; reps: string;
  source: string; tags?: string[]; equipment?: string[]; develops?: string; rest?: string;
  category?: Exercise['category']; difficulty?: Exercise['difficulty'];
};
const build = (category: Exercise['category'], defaults: Partial<Row>) => (row: Row): CatalogExercise => {
  const r = { ...defaults, ...row };
  return {
    key: r.key, animation: r.animation, title: r.title, category: r.category ?? category,
    description: r.description, howToPerform: r.how, reps: r.reps,
    whySelected: '', targetsWeakness: '', developsStrength: r.develops ?? '',
    restInterval: r.rest ?? '٤٥ إلى ٦٠ ثانية بين المجموعات', difficulty: r.difficulty ?? 'Easy',
    equipment: r.equipment ?? ['Football'], source: r.source, tags: r.tags ?? [],
  };
};

const warm = build('warm-up', { rest: 'دون راحة طويلة. حافظ على حركة مريحة', develops: 'الاستعداد للحركة', source: sources.warmup, equipment: [] });
export const warmups: Record<Theme, CatalogExercise> = {
  touch: warm({ key: 'warm-dribble', animation: 'dribble', title: 'جري خفيف بالكرة', equipment: ['Football'], description: 'حركة مريحة مع الكرة ترفع النشاط تدريجياً.', how: 'تحرك بالكرة في مساحة خالية بلمسات قصيرة. ابدأ ببطء ثم زد السرعة قليلاً كل دقيقة.', reps: '٥ دقائق', source: sources.warmup }),
  passing: warm({ key: 'warm-leg-swing', animation: 'leg_swing', title: 'مرجحة الساقين', description: 'تهيئة مفصل الورك قبل التمرير.', how: 'قف مستقيماً وثبّت جذعك. مرجح ساقاً واحدة للأمام والخلف بتحكم ثم بدّل الساق.', reps: '١٠ مرجحات لكل ساق مرتين', source: sources.warmup }),
  dribbling: warm({ key: 'warm-shuffle', animation: 'side_shuffle', title: 'خطوات جانبية', description: 'تهيئة الجسم لتغيير الاتجاه.', how: 'اثنِ ركبتيك قليلاً وتحرك جانبياً بخطوات قصيرة دون أن تتقاطع القدمان. ارجع في الاتجاه الآخر.', reps: '٤ دقائق بإيقاع مريح', source: sources.warmup }),
  finishing: warm({ key: 'warm-knees', animation: 'high_knees', title: 'رفع الركبتين', description: 'تنشيط الورك والساقين قبل التسديد.', how: 'ارفع ركبتيك بالتبادل حتى مستوى الورك مع حركة الذراعين. انزل على مقدمة القدم بهدوء.', reps: '٣٠ ثانية ثم مشي ٣٠ ثانية، ٤ مرات', source: sources.warmup }),
  physical: warm({ key: 'warm-arms', animation: 'arm_circles', title: 'دوائر الذراعين', description: 'تهيئة الكتفين والجذع قبل تمارين القوة.', how: 'مدّ ذراعيك جانباً وارسم دوائر تكبر تدريجياً. اعكس الاتجاه في منتصف المدة ثم امشِ دقيقتين.', reps: 'دقيقتان ثم مشي سريع دقيقتين', source: sources.warmup }),
};

const cool = build('cool-down', { rest: 'تنفس بهدوء بين الجانبين', develops: 'المرونة', source: sources.cooldown, equipment: [] });
export const cooldowns: Record<Theme, CatalogExercise> = {
  touch: cool({ key: 'cool-walk', animation: 'walk', title: 'مشي هادئ', description: 'خفّض وتيرة الحركة تدريجياً.', how: 'امشِ بخطوات مريحة حتى يهدأ تنفسك.', reps: '٥ دقائق', source: sources.cooldown }),
  passing: cool({ key: 'cool-hamstring', animation: 'hamstring_stretch', title: 'إطالة خلف الفخذ', description: 'إطالة هادئة بعد التمرير.', how: 'مدّ ساقاً أمامك على الكعب واثنِ الأخرى. مِل من الورك وظهرك مستقيم حتى تشعر بشد خفيف.', reps: '١٥ ثانية لكل ساق مرتين', source: sources.cooldown }),
  dribbling: cool({ key: 'cool-calf', animation: 'calf_stretch', title: 'إطالة الساق', description: 'إطالة عضلة الساق بعد تغيير الاتجاه.', how: 'خذ خطوة للأمام واثنِ الركبة الأمامية. أبقِ الساق الخلفية مستقيمة وكعبها على الأرض.', reps: '١٥ ثانية لكل ساق مرتين', source: sources.cooldown }),
  finishing: cool({ key: 'cool-quad', animation: 'quad_stretch', title: 'إطالة أمام الفخذ', description: 'إطالة العضلة المستخدمة في التسديد.', how: 'قف على ساق واحدة وأمسك القدم الأخرى خلفك. قرّب الركبتين واستند إلى شيء ثابت إن احتجت.', reps: '١٥ ثانية لكل ساق مرتين', source: sources.cooldown }),
  physical: cool({ key: 'cool-breathing', animation: 'breathing', title: 'تنفس مع رفع الذراعين', description: 'تهدئة الجسم بعد تمارين القوة.', how: 'ارفع ذراعيك ببطء مع الشهيق وأنزلهما مع الزفير. حافظ على كتفين مرتاحين.', reps: '٨ أنفاس بطيئة', source: sources.cooldown }),
};

const touch = build('technical', { source: sources.mastery, develops: 'التحكم بالكرة', tags: ['Ball Control', 'Weak first touch'] });
const pass = build('technical', { source: sources.passing, develops: 'التمرير', tags: ['Passing & Vision'] });
const dribble = build('technical', { source: sources.mastery, develops: 'المراوغة', tags: ['Dribbling & Agility', 'Poor agility'] });
const finish = build('technical', { source: sources.finishing, develops: 'الإنهاء', tags: ['Shooting & Finishing', 'Weak finishing'], rest: '٦٠ إلى ٩٠ ثانية بين المجموعات' });

export const drills: Record<Exclude<Theme, 'physical'>, CatalogExercise[]> = {
  touch: [
    touch({ key: 'toe-taps', animation: 'toe_taps', title: 'لمس الكرة بالنعل', description: 'لمسات متبادلة سريعة فوق الكرة.', how: 'ضع الكرة أمامك والمس أعلاها بمقدمة نعل كل قدم بالتبادل. ابقَ خفيفاً على قدميك وارفع نظرك.', reps: '٣٠ ثانية', source: sources.mastery, tags: ['Ball Control', 'Weak first touch', 'Poor agility'] }),
    touch({ key: 'inside-touches', animation: 'inside_touches', title: 'لمسات بباطن القدمين', description: 'نقل الكرة بين القدمين بإيقاع ثابت.', how: 'مرر الكرة بين باطن قدميك بلمسات قصيرة مع ثني خفيف للركبتين. زد الإيقاع عندما تثبت الكرة.', reps: '٣٠ ثانية', source: sources.mastery }),
    touch({ key: 'sole-roll', animation: 'sole_roll', title: 'دحرجة الكرة بالنعل', description: 'سحب الكرة جانبياً تحت السيطرة.', how: 'دحرج الكرة بنعل قدمك من جانب إلى آخر ثم أوقفها بالقدم الثانية. كرر في الاتجاه المعاكس.', reps: '١٠ مرات لكل اتجاه', source: sources.mastery, tags: ['Ball Control', 'Poor weak-foot ability'] }),
    touch({ key: 'juggling', animation: 'juggle', title: 'تنطيط الكرة بالقدم', description: 'لمسات هوائية لتحسين الإحساس بالكرة.', how: 'ارفع الكرة بوجه القدم حتى مستوى الركبة وبدّل القدمين. اترك الكرة تلمس الأرض بين اللمسات إن كنت مبتدئاً.', reps: '٦٠ ثانية', difficulty: 'Moderate', source: sources.mastery }),
    touch({ key: 'wall-control', animation: 'wall_pass', title: 'لمسة أولى من الحائط', description: 'تهدئة كرة مرتدة وتجهيزها للمسة التالية.', how: 'مرر إلى حائط آمن. اسحب قدمك قليلاً عند وصول الكرة لتهدئتها ثم مرر من جديد.', reps: '١٢ لمسة لكل قدم', equipment: ['Football', 'Wall or Rebounder'], source: sources.wall, tags: ['Ball Control', 'Weak first touch', 'Poor weak-foot ability'] }),
  ],
  passing: [
    pass({ key: 'target-pass', animation: 'pass', title: 'تمرير دقيق نحو علامة', description: 'دقة التمرير الأرضي بباطن القدم.', how: 'اختر علامة على بعد ٨ أمتار في مساحة خالية. ضع قدم الارتكاز بجوار الكرة ومرر بباطن القدم ثم استرجع الكرة.', reps: '١٠ تمريرات', source: sources.passing, tags: ['Passing & Vision', 'Good passing', 'Difficulty crossing accurately'] }),
    pass({ key: 'weak-pass', animation: 'pass_left', title: 'تمرير بالقدم الأضعف', description: 'بناء الثقة في القدم غير المفضلة.', how: 'مرر من مسافة قصيرة بباطن قدمك الأضعف. ثبّت الكاحل ووجّه قدم الارتكاز نحو الهدف.', reps: '١٠ تمريرات', source: sources.passing, tags: ['Passing & Vision', 'Poor weak-foot ability'] }),
    pass({ key: 'turn-pass', animation: 'drag_back', title: 'استدارة ثم تمرير', description: 'فتح زاوية جديدة قبل التمرير.', how: 'اسحب الكرة للخلف بالنعل واستدر معها، ثم ارفع نظرك ومرر نحو المساحة الخالية.', reps: '٨ مرات لكل جهة', difficulty: 'Moderate', source: sources.receiving, tags: ['Passing & Vision', 'Poor decision-making', 'Good vision'] }),
    pass({ key: 'moving-pass', animation: 'dribble', title: 'تمرير أثناء الحركة', description: 'ربط الجري بالكرة بالتمرير.', how: 'تقدم بالكرة ٦ إلى ٨ أمتار وانظر حولك، ثم مرر نحو علامة دون أن تتوقف.', reps: '٨ محاولات', difficulty: 'Moderate', source: sources.passing, tags: ['Passing & Vision', 'Poor decision-making'] }),
    pass({ key: 'wall-pass', animation: 'wall_pass', title: 'التمرير إلى الحائط', description: 'تمرير واستقبال بإيقاع متواصل.', how: 'مرر الكرة إلى حائط آمن واستقبلها ثم مرر بلمستين. جرّب القدمين ضمن حدود راحتك.', reps: '١٥ تمريرة لكل قدم', equipment: ['Football', 'Wall or Rebounder'], source: sources.wall, tags: ['Passing & Vision', 'Good passing', 'Poor weak-foot ability'] }),
    pass({ key: 'partner-pass', animation: 'wall_pass', title: 'تمرير واستقبال مع زميل', description: 'استقبال التمريرة وإعادتها بدقة.', how: 'قف على بعد ٨ إلى ١٠ أمتار من زميلك وتبادلا تمريرات أرضية. جهّز جسمك قبل الاستقبال ووجّه اللمسة نحو المساحة.', reps: '١٥ تمريرة لكل لاعب', equipment: ['Football', 'Partner'], source: sources.receiving, tags: ['Passing & Vision', 'Good passing', 'Poor decision-making'] }),
  ],
  dribbling: [
    dribble({ key: 'step-over', animation: 'step_over', title: 'خدعة المرور فوق الكرة', description: 'خداع المدافع بحركة القدم والكتف.', how: 'مرر قدمك فوق الكرة من الداخل للخارج مع ميل الكتف، ثم انطلق بالقدم الأخرى في الاتجاه المعاكس.', reps: '٨ مرات لكل جهة', difficulty: 'Moderate', source: sources.mastery, tags: ['Dribbling & Agility', 'Difficulty beating defenders'] }),
    dribble({ key: 'drag-back', animation: 'drag_back', title: 'سحب الكرة وتغيير الاتجاه', description: 'التخلص من الضغط بالعودة للخلف.', how: 'أوقف الكرة بالنعل واسحبها خلفك، ثم استدر وابتعد بلمسة قصيرة. احمِ الكرة بجسمك.', reps: '٨ مرات لكل قدم', source: sources.mastery }),
    dribble({ key: 'zigzag', animation: 'zigzag', title: 'مراوغة متعرجة', description: 'تغيير الاتجاه بداخل القدم وخارجها.', how: 'تقدم في خط متعرج وغيّر الاتجاه كل لمستين أو ثلاث. اخفض مركز جسمك عند كل تغيير.', reps: '٦ مرات لمسافة ١٠ أمتار', source: sources.mastery, tags: ['Dribbling & Agility', 'Poor agility', 'Strong dribbling'] }),
    dribble({ key: 'tempo-dribble', animation: 'dribble', title: 'مراوغة بتغيير الإيقاع', description: 'الانتقال من جري هادئ إلى جري أسرع مع الكرة.', how: 'اجرِ بالكرة ببطء ثم أسرع عدة أمتار بسرعة تتحكم فيها، ثم اهدأ. أبقِ الكرة قريبة منك.', reps: '٦ مرات لمسافة ١٥ متراً', source: sources.mastery }),
    dribble({ key: 'cone-weave', animation: 'cone_weave', title: 'مراوغة بين الأقماع', description: 'تحكم قريب في مساحات ضيقة.', how: 'ضع الأقماع على خط واحد بينها متر ونصف. مرّ بينها بلمسات قصيرة بالقدمين ثم ارجع.', reps: '٦ جولات', equipment: ['Football', 'Cones'], source: sources.mastery, tags: ['Dribbling & Agility', 'Poor agility', 'Strong dribbling'] }),
    dribble({ key: 'one-v-one', animation: 'step_over', title: 'مواجهة لاعب ضد لاعب', category: 'position-specific', description: 'قرار المراوغة أو الحماية في مواجهة فردية.', how: 'ابدأ باستقبال الكرة من زميلك ثم حاول تجاوزه نحو خط النهاية. بدّلا الأدوار وتدرّجا في الضغط.', reps: '٦ محاولات لكل لاعب', difficulty: 'Moderate', equipment: ['Football', 'Partner', 'Pitch'], source: sources.duel, tags: ['Dribbling & Agility', 'Difficulty beating defenders', 'Poor decision-making'] }),
  ],
  finishing: [
    finish({ key: 'laces-strike', animation: 'shot', title: 'تسديد بوجه القدم', description: 'ضبط تقنية التسديد في مساحة خالية.', how: 'اقترب بزاوية وضع قدم الارتكاز بجوار الكرة. سدد بوجه القدم وتابع الحركة للأمام. تأكد من خلو مسار الكرة.', reps: '٨ تسديدات بقوة متوسطة', difficulty: 'Moderate', source: sources.finishing }),
    finish({ key: 'weak-strike', animation: 'shot_left', title: 'تسديد بالقدم الأضعف', description: 'إنهاء بالقدمين في مواقف مختلفة.', how: 'ابدأ من مسافة قريبة وبقوة خفيفة. ركّز على نقطة الالتقاء مع الكرة ثم زد القوة تدريجياً.', reps: '٨ تسديدات', difficulty: 'Moderate', source: sources.finishing, tags: ['Shooting & Finishing', 'Poor weak-foot ability', 'Weak finishing'] }),
    finish({ key: 'placed-finish', animation: 'pass', title: 'إنهاء موجّه بباطن القدم', description: 'دقة التوجيه قبل القوة.', how: 'حدد زاوية منخفضة أو علامة واضحة ووجّه الكرة إليها بباطن القدم مع تثبيت الكاحل.', reps: '١٠ محاولات', source: sources.finishing, tags: ['Shooting & Finishing', 'Weak finishing', 'Good finishing'] }),
    finish({ key: 'touch-finish', animation: 'touch_shot', title: 'لمسة تجهيز ثم تسديد', description: 'الربط بين اللمسة الأولى والإنهاء.', how: 'ادفع الكرة خطوة للأمام بلمسة واحدة ثم سدد مباشرة. بدّل اتجاه اللمسة في كل محاولة.', reps: '٨ محاولات', difficulty: 'Moderate', source: sources.finishing, tags: ['Shooting & Finishing', 'Weak finishing', 'Weak first touch'] }),
    finish({ key: 'goal-finish', animation: 'shot', title: 'التسديد نحو هدف', description: 'إنهاء بعد تمريرة من زميل.', how: 'استقبل الكرة من زميل ثم سدد نحو مساحة واضحة من الهدف. غيّر زاوية الاستقبال بما يناسب مستواك.', reps: '٨ تسديدات', difficulty: 'Moderate', equipment: ['Football', 'Partner', 'Goal', 'Pitch'], source: sources.finishing, tags: ['Shooting & Finishing', 'Weak finishing', 'Good finishing'] }),
  ],
};

const body = build('physical', { equipment: [], source: sources.strength, develops: 'القوة والثبات', tags: ['Physical & Endurance'] });
/** Bodyweight work. Fills the physical day and adds one item to every other day. */
export const support: CatalogExercise[] = [
  body({ key: 'squat', animation: 'squat', title: 'قرفصاء بوزن الجسم', description: 'قوة أساسية للفخذين والورك.', how: 'باعد قدميك بعرض الكتفين وانزل كأنك تجلس على كرسي. أبقِ الكعبين على الأرض والصدر مرفوعاً.', reps: '١٠ عدات', source: sources.strength }),
  body({ key: 'lunge', animation: 'lunge', title: 'اندفاع أمامي', description: 'قوة وتوازن لكل ساق.', how: 'خذ خطوة للأمام وانزل حتى تنثني الركبتان، ثم ادفع للعودة وبدّل الساق.', reps: '٨ عدات لكل ساق', source: sources.strength }),
  body({ key: 'plank', animation: 'plank', title: 'ثبات البلانك', description: 'ثبات الجذع أثناء الالتحام والجري.', how: 'استند إلى ساعديك وأطراف قدميك وحافظ على خط مستقيم من الرأس للكعب. تنفس بانتظام.', reps: '٢٠ ثانية', source: sources.strength }),
  body({ key: 'balance', animation: 'balance', title: 'توازن على ساق واحدة', description: 'ثبات الكاحل والركبة.', how: 'قف على ساق واحدة مع ثني خفيف للركبة وارفع الأخرى. ثبّت نظرك على نقطة أمامك.', reps: '٢٠ ثانية لكل ساق', source: sources.balance, tags: ['Physical & Endurance', 'Poor agility'] }),
  body({ key: 'bridge', animation: 'bridge', title: 'جسر الأرداف', description: 'تقوية الورك وخلف الفخذ.', how: 'استلقِ على ظهرك واثنِ ركبتيك. ارفع حوضك حتى يستقيم الجسم ثم انزل ببطء.', reps: '١٠ عدات', source: sources.strength }),
  body({ key: 'calf-raise', animation: 'calf_raise', title: 'رفع الكعبين', description: 'قوة الساق للارتقاء والانطلاق.', how: 'ارتفع على أطراف قدميك ببطء، اثبت لحظة ثم انزل بتحكم.', reps: '١٢ عدة', source: sources.strength, tags: ['Physical & Endurance', 'Weak aerial ability'] }),
  body({ key: 'jump-land', animation: 'jump_land', title: 'قفز وهبوط بتحكم', description: 'ارتقاء خفيف مع هبوط آمن.', how: 'اقفز قفزة متوسطة واهبط بهدوء على القدمين مع ثني الركبتين. ثبّت الوضع ثانيتين قبل التكرار.', reps: '٥ قفزات', difficulty: 'Moderate', source: sources.strength, tags: ['Physical & Endurance', 'Weak aerial ability'] }),
  body({ key: 'steady-run', animation: 'run', title: 'جري هادئ على فترات', description: 'تحمل أساسي بسرعة مريحة.', how: 'اجرِ بسرعة تسمح لك بالكلام ثم امشِ حتى يهدأ تنفسك.', reps: 'دقيقتان جري ودقيقة مشي', rest: 'المشي هو فترة الراحة', source: sources.warmup, tags: ['Physical & Endurance', 'Low endurance'] }),
];
