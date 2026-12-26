import type { AssessmentData, Feedback, Plan } from './planning';

export interface Snapshot {
  date: string;
  assessment: AssessmentData;
}
export interface Workspace {
  version: 1;
  assessment: AssessmentData;
  assessments: Snapshot[];
  plans: Plan[];
}
export const STORAGE_KEY = 'football-dna.workspace.v1';

export function saveAssessment(workspace: Workspace | null, assessment: AssessmentData, date: string): Workspace {
  const snapshot = structuredClone(assessment);
  return {
    version: 1, assessment: snapshot,
    assessments: [...(workspace?.assessments ?? []), { date, assessment: snapshot }],
    plans: workspace?.plans ?? [],
  };
}

export function recordFeedback(workspace: Workspace, day: number, feedback: Feedback): Workspace {
  if (!workspace.plans.length || !workspace.plans[0].sessions.some(s => s.dayNumber === day)) {
    throw new Error('الجلسة غير موجودة.');
  }
  const plan = workspace.plans[0];
  return {
    ...workspace,
    plans: [{
      ...plan,
      sessions: plan.sessions.map(s => s.dayNumber === day ? { ...s, completed: feedback.completed, feedback } : s),
    }, ...workspace.plans.slice(1)],
  };
}

/** Ticks one exercise. The session counts as completed once all of them are ticked. */
export function toggleExercise(workspace: Workspace, day: number, index: number): Workspace {
  const plan = workspace.plans[0];
  const target = plan?.sessions.find(s => s.dayNumber === day);
  if (!target?.exercises[index]) throw new Error('التمرين غير موجود.');
  const exercises = target.exercises.map((e, i) => i === index ? { ...e, done: !e.done } : e);
  const completed = exercises.every(e => e.done);
  const session = {
    ...target, exercises, completed,
    ...(target.feedback ? { feedback: { ...target.feedback, completed } } : {}),
  };
  return {
    ...workspace,
    plans: [{ ...plan, sessions: plan.sessions.map(s => s === target ? session : s) }, ...workspace.plans.slice(1)],
  };
}

/** Today's session, else the next one this week, else the first. weekday: 0 is Monday. */
export function currentDay(plan: Plan | undefined, date = new Date()): number {
  const today = (date.getDay() + 6) % 7;
  return (plan?.sessions.find(s => s.weekday >= today) ?? plan?.sessions[0])?.dayNumber ?? 1;
}

export function progress(workspace: Workspace) {
  const sessions = workspace.plans.flatMap(p => p.sessions);
  return {
    planned: workspace.plans[0]?.sessions.length ?? 0,
    completed: sessions.filter(s => s.completed).length,
    difficult: sessions.filter(s => s.feedback?.rating === 'difficult').length,
    assessments: workspace.assessments.length,
    skills: (workspace.assessment.skills ?? []).map(skill => {
      const values = workspace.assessments.flatMap(s => {
        const match = s.assessment.skills.find(item => item.name === skill.name);
        return match ? [{ date: s.date, level: match.level }] : [];
      });
      return { name: skill.name, values, change: values.length > 1 ? values[values.length - 1].level - values[0].level : null };
    }),
  };
}

// Reject incomplete or incompatible saved workspaces before rendering them.
export function parseWorkspace(raw: string): Workspace {
  const value = JSON.parse(raw);
  const a = value?.assessment;
  const strings = (items: unknown): items is string[] => Array.isArray(items) && items.every(i => typeof i === 'string');
  const validAssessment = (item: typeof a) => item && Number.isInteger(item.age) &&
    item.age >= 6 && item.age <= 100 && Number.isInteger(item.trainingAvailability) &&
    item.trainingAvailability >= 1 && item.trainingAvailability <= 7 &&
    ['position', 'preferredFoot', 'experienceLevel', 'location'].every(k => typeof item[k] === 'string') &&
    ['equipment', 'space', 'strengths', 'weaknesses', 'customStrengths', 'customWeaknesses', 'goals'].every(k => strings(item[k])) &&
    Array.isArray(item.skills) && item.skills.every((s: SkillLike) => typeof s.name === 'string' &&
      Number.isInteger(s.level) && s.level >= 1 && s.level <= 10 &&
      Number.isInteger(s.confidence) && s.confidence >= 1 && s.confidence <= 10) &&
    (item.teamDays === undefined || (Array.isArray(item.teamDays) && item.teamDays.every((d: number) => Number.isInteger(d) && d >= 0 && d < 7)));
  if (value?.version !== 1 || !validAssessment(a) || !Array.isArray(value.assessments) ||
      !value.assessments.every((s: Snapshot) => typeof s.date === 'string' && validAssessment(s.assessment)) ||
      !Array.isArray(value.plans) || !value.plans.every((p: Plan) =>
        typeof p._id === 'string' && typeof p.title === 'string' && typeof p.description === 'string' &&
        typeof p.mainFocus === 'string' && typeof p.difficulty === 'string' && typeof p.volumeAndRecovery === 'string' &&
        strings(p.priorities) && Array.isArray(p.sessions) && p.sessions.every(s =>
          Number.isInteger(s.dayNumber) && typeof s.focus === 'string' && typeof s.dayName === 'string' &&
          typeof s.completed === 'boolean' && Array.isArray(s.exercises) && s.exercises.every(e =>
            typeof e.title === 'string' && typeof e.description === 'string' && typeof e.howToPerform === 'string' &&
            typeof e.category === 'string' && typeof e.difficulty === 'string' &&
            typeof e.whySelected === 'string' && typeof e.targetsWeakness === 'string' &&
            typeof e.developsStrength === 'string' && typeof e.restInterval === 'string')))) {
    throw new Error('ملف البيانات غير متوافق.');
  }
  return value as Workspace;
}

type SkillLike = { name: string; level: number; confidence: number };
