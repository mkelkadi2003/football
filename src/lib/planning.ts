import { cooldowns, drills, support, themes, warmups, type CatalogExercise, type Exercise, type Theme } from './exercises.ts';
export type { Exercise } from './exercises.ts';

export interface Skill {
  name: string;
  level: number;
  confidence: number;
  comment?: string;
  testResult?: string;
}

export interface AssessmentData {
  age: number;
  position: string;
  preferredFoot: string;
  experienceLevel: string;
  trainingAvailability: number;
  equipment: string[];
  space: string[];
  location: string;
  strengths: string[];
  weaknesses: string[];
  customStrengths: string[];
  customWeaknesses: string[];
  skills: Skill[];
  goals: string[];
  teamDays?: number[];
}

export interface Feedback {
  completed: boolean;
  rating: 'easy' | 'appropriate' | 'difficult';
  challengingExercises: string[];
  discomfort: string;
  improvementNoticed: string;
}

export interface PlannedSession {
  dayNumber: number;
  weekday: number;
  dayName: string;
  theme?: Theme;
  focus: string;
  exercises: Exercise[];
  completed: boolean;
  feedback?: Feedback;
}
export interface Plan {
  _id: string;
  teamDays?: number[];
  title: string;
  description: string;
  priorities: string[];
  mainFocus: string;
  difficulty: string;
  volumeAndRecovery: string;
  sessions: PlannedSession[];
  createdAt: string;
}

export const weekdays = ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'];
export const equipmentOptions = ['Football', 'Cones', 'Wall or Rebounder', 'Partner', 'Pitch', 'Goal'];

export function generatePlan(a: AssessmentData, id: string, createdAt: string, previous?: Plan): Plan {
  if (!Number.isInteger(a.age) || a.age < 6 || a.age > 100 ||
      !Number.isInteger(a.trainingAvailability) || a.trainingAvailability < 1 || a.trainingAvailability > 7) {
    throw new Error('أدخل عمراً من ٦ إلى ١٠٠ وعدد أيام صحيحاً من ١ إلى ٧.');
  }
  if (!a.equipment.includes('Football')) throw new Error('أضف كرة قدم إلى المعدات المتاحة لإنشاء الخطة.');
  const busy = new Set((a.teamDays ?? []).filter(d => Number.isInteger(d) && d >= 0 && d < 7));
  // Reserve two days without organized training across the whole week.
  const demanding = previous?.sessions.some(s => s.feedback?.rating === 'difficult') ?? false;
  const count = Math.min(Math.max(0, a.trainingAvailability - (demanding ? 1 : 0)), Math.max(0, 5 - busy.size));
  const chosen: number[] = [];
  const order = [0, 2, 4, 1, 5, 3, 6];
  for (const day of order) {
    if (chosen.length >= count) break;
    if (!busy.has(day)) chosen.push(day);
  }
  chosen.sort((x, y) => x - y);
  const available = new Set(a.equipment);
  if (a.location === 'Football Pitch') available.add('Pitch');
  const usable = (e: CatalogExercise) => e.equipment.every(item => available.has(item));
  const weaknesses = new Set([...a.weaknesses, ...a.customWeaknesses]);
  const strengths = new Set([...a.strengths, ...a.customStrengths]);
  const getTopicTags = (values: string[]) => {
    const tags = new Set<string>();
    for (const value of values) {
      if (/pass|تمرير|رؤية/i.test(value)) tags.add('Passing & Vision');
      if (/touch|control|استقبال|لمسة|تحكم/i.test(value)) tags.add('Ball Control');
      if (/dribbl|1v1|مراوغ|رشاقة/i.test(value)) tags.add('Dribbling & Agility');
      if (/shoot|finish|تسديد|إنهاء/i.test(value)) tags.add('Shooting & Finishing');
      if (/fit|endur|stamina|strength|لياقة|تحمل|قوة|سرعة/i.test(value)) tags.add('Physical & Endurance');
    }
    return tags;
  };
  const goalTags = getTopicTags(a.goals);
  const customWeakTags = getTopicTags(a.customWeaknesses);
  const skillNames = ['Ball Control', 'Passing & Vision', 'Dribbling & Agility', 'Shooting & Finishing', 'Physical & Endurance'];
  const lowSkills = [...a.skills].sort((x, y) => x.level - y.level || x.confidence - y.confidence).map(s => s.name);
  const positionTags: Record<string, string[]> = {
    Winger: ['Dribbling & Agility', 'Shooting & Finishing'], Striker: ['Shooting & Finishing'],
    'Central Midfielder': ['Passing & Vision'], 'Attacking Midfielder': ['Passing & Vision', 'Shooting & Finishing'],
    'Defensive Midfielder': ['Passing & Vision'], 'Full Back': ['Passing & Vision', 'Dribbling & Agility'],
    'Center Back': ['Ball Control', 'Passing & Vision'], Goalkeeper: ['Passing & Vision', 'Ball Control'],
  };
  const scoreTags = (tags: string[]) => tags.reduce((n, tag) => n +
    (weaknesses.has(tag) || customWeakTags.has(tag) ? 5 : 0) + (strengths.has(tag) ? 1 : 0) +
    (goalTags.has(tag) ? 3 : 0) + (lowSkills.includes(tag) ? skillNames.length - lowSkills.indexOf(tag) : 0) +
    ((positionTags[a.position] ?? []).includes(tag) ? 2 : 0), 0);

  // Every day of the week gets its own theme. A theme skipped last week moves up.
  const lastThemes = new Set(previous?.sessions.map(s => s.theme));
  const lastKeys = new Set(previous?.sessions.flatMap(s => s.exercises.map(e => e.key)));
  const rankedThemes = (Object.keys(themes) as Theme[])
    .map(theme => ({ theme, score: scoreTags(themes[theme].tags) + (lastThemes.size && !lastThemes.has(theme) ? 4 : 0) }))
    .sort((x, y) => y.score - x.score).map(t => t.theme);

  // Main exercises never repeat inside a week. Last week's are used only when nothing else fits.
  const used = new Set<string>();
  const pick = (pool: CatalogExercise[], day: CatalogExercise[]) => {
    const best = pool.filter(e => usable(e) && !used.has(e.key) && !day.some(d => d.key === e.key))
      .map(e => ({
        e,
        score: scoreTags(e.tags) + (e.equipment.length > 1 ? 2 : 0) - (lastKeys.has(e.key) ? 100 : 0) -
          (day.some(d => d.animation === e.animation) ? 200 : 0),
      })).sort((x, y) => y.score - x.score)[0]?.e;
    if (best) { used.add(best.key); day.push(best); }
  };

  const eased = previous?.sessions.filter(s => s.feedback?.rating === 'easy').length ?? 0;
  const base = a.age < 13 || a.experienceLevel === 'Beginner' ? 2 : 3;
  const lighter = demanding ? -1 : previous && eased > previous.sessions.length / 2 && a.age >= 13 ? 1 : 0;
  const sets = String(base + lighter);
  const mirror: Record<string, string> = { pass: 'pass_left', pass_left: 'pass', shot: 'shot_left', shot_left: 'shot' };

  const reason = (tags: string[]) => {
    const weak = [...weaknesses].find(t => tags.includes(t));
    if (weak) return 'يعالج نقطة ضعف اخترتها في التقييم.';
    if (tags.some(t => goalTags.has(t))) return 'يخدم هدفاً كتبته في التقييم.';
    if (tags.some(t => (positionTags[a.position] ?? []).includes(t))) return 'مهارة مهمة لمركزك.';
    return 'يكمل باقي مهاراتك خلال الأسبوع.';
  };
  const finalize = (e: CatalogExercise, theme: Theme): Exercise => {
    const main = e.category !== 'warm-up' && e.category !== 'cool-down';
    const tags = e.tags.length ? e.tags : themes[theme].tags;
    return {
      ...e, done: false,
      animation: a.preferredFoot === 'Left' ? mirror[e.animation] ?? e.animation : e.animation,
      ...(main ? { sets } : {}),
      whySelected: main ? reason(tags) : e.category === 'warm-up' ? 'يجهّز جسمك لتمارين اليوم.' : 'يهدّئ العضلات التي استخدمتها اليوم.',
      targetsWeakness: main
        ? tags.find(t => weaknesses.has(t)) ?? tags.find(t => lowSkills.includes(t)) ?? tags[0]
        : e.developsStrength,
      developsStrength: [...strengths].find(s => tags.includes(s)) ?? e.developsStrength,
    };
  };

  const dayThemes = rankedThemes.slice(0, chosen.length);
  const plannedDays = dayThemes.map(theme => {
    const day: CatalogExercise[] = [];
    if (theme === 'physical') {
      pick(support, day); pick(support, day); pick(support, day);
    } else {
      pick(drills[theme], day); pick(drills[theme], day); pick(support, day);
    }
    return day;
  });
  const sessions = chosen.map((weekday, index): PlannedSession => {
    const theme = dayThemes[index];
    return {
      dayNumber: index + 1, weekday, dayName: weekdays[weekday], theme, focus: themes[theme].title,
      exercises: [warmups[theme], ...plannedDays[index], cooldowns[theme]].map(e => finalize(e, theme)),
      completed: false,
    };
  });
  return {
    _id: id, createdAt, title: 'خطة التطوير الأسبوعية',
    description: 'لكل يوم هدف وتمارين مختلفة حسب تقييمك ومعداتك والتزامات فريقك.',
    priorities: [...new Set(sessions.map(s => s.focus))],
    mainFocus: a.position, difficulty: 'اضبط الشدة مع مدرب وفق مستواك',
    volumeAndRecovery: busy.size > 5
      ? 'تتجاوز التزامات الفريق خمسة أيام. راجع الجدول مع مدرب قبل إضافة تدريب.'
      : `${sessions.length} جلسات إضافية مقترحة. راعِ أيام الفريق واترك يومين دون تدريب منظم.${demanding ? ' خُفّض العدد والمجموعات بعد الإبلاغ عن جلسة صعبة.' : lighter ? ' زادت المجموعات لأن أغلب جلساتك كانت سهلة.' : ''}`,
    sessions, teamDays: [...busy].sort((x, y) => x - y),
  };
}
