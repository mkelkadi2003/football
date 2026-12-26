import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlan } from '../src/lib/planning.ts';
import { saveAssessment, recordFeedback, progress, parseWorkspace, toggleExercise, currentDay } from '../src/lib/workspace.ts';

const assessment = () => ({
  age: 16, position: 'Winger', preferredFoot: 'Right', experienceLevel: 'Amateur',
  trainingAvailability: 4, equipment: ['Football', 'Partner', 'Goal', 'Pitch'],
  space: [], location: 'Football Pitch', teamDays: [1, 5],
  strengths: [], weaknesses: ['Weak finishing'], customStrengths: [], customWeaknesses: [],
  skills: [{ name: 'Shooting & Finishing', level: 4, confidence: 5 }], goals: [],
});
const date = '2026-12-22T00:00:00.000Z';
const feedback = { completed: true, rating: 'difficult', challengingExercises: [], discomfort: '', improvementNoticed: '' };

test('plans respect commitments, equipment and weekly rest capacity', () => {
  const a = assessment();
  const plan = generatePlan(a, 'one', date);
  assert.equal(plan.sessions.length, 3);
  assert.ok(plan.sessions.every(s => !a.teamDays.includes(s.weekday)));
  assert.equal(new Set(plan.sessions.map(s => s.weekday)).size, 3);
  assert.equal(plan.sessions[0].theme, 'finishing');
  assert.ok(plan.sessions.every(s => s.exercises.every(e => e.source)));
  assert.ok(plan.sessions.every(s => s.exercises.every(x => x.equipment.every(e => a.equipment.includes(e)))));
});

test('solo sessions use available equipment and invalid inputs fail', () => {
  const a = { ...assessment(), equipment: ['Football'], location: 'Home / Backyard', teamDays: [] };
  const plan = generatePlan(a, 'solo', date);
  assert.ok(plan.sessions.every(s => s.exercises.every(x => x.equipment.every(e => e === 'Football'))));
  assert.throws(() => generatePlan({ ...a, age: 3 }, 'bad', date));
  assert.throws(() => generatePlan({ ...a, equipment: [] }, 'bad', date));
  assert.throws(() => generatePlan({ ...a, trainingAvailability: 8 }, 'bad', date));
});

test('busy weeks and difficult feedback do not add extra sessions', () => {
  const a = { ...assessment(), teamDays: [0, 1, 2, 3, 4, 5] };
  assert.equal(generatePlan(a, 'busy', date).sessions.length, 0);
  const plan = generatePlan(assessment(), 'one', date);
  plan.sessions[0].feedback = feedback;
  const next = generatePlan({ ...assessment(), teamDays: [] }, 'two', date, plan);
  assert.equal(next.sessions.length, 3);
});

test('history, feedback and export round trips remain consistent', () => {
  const a = assessment();
  const first = saveAssessment(null, a, date);
  first.plans.push(generatePlan(a, 'one', date));
  const logged = recordFeedback(first, 1, feedback);
  assert.equal(first.plans[0].sessions[0].completed, false);
  const next = saveAssessment(logged, { ...a, skills: [{ ...a.skills[0], level: 6 }] }, date);
  const stats = progress(next);
  assert.equal(stats.completed, 1);
  assert.equal(stats.difficult, 1);
  assert.equal(stats.skills[0].change, 2);
  assert.deepEqual(parseWorkspace(JSON.stringify(next)), next);
  assert.throws(() => recordFeedback(next, 99, feedback));
  assert.throws(() => parseWorkspace('{"version":1}'));
});

const main = plan => plan.sessions.flatMap(s => s.exercises.filter(e => !['warm-up', 'cool-down'].includes(e.category)).map(e => e.key));
const positions = ['Striker', 'Winger', 'Central Midfielder', 'Attacking Midfielder', 'Defensive Midfielder', 'Full Back', 'Center Back', 'Goalkeeper'];

test('every day of the week is different, even with only a ball', () => {
  for (const position of positions) for (const equipment of [['Football'], ['Football', 'Cones', 'Wall or Rebounder', 'Partner', 'Pitch', 'Goal']]) {
    for (let days = 1; days <= 7; days++) {
      const a = { ...assessment(), position, equipment, location: 'Home / Backyard', teamDays: [], trainingAvailability: days };
      const { sessions } = generatePlan(a, 'x', date);
      assert.equal(sessions.length, Math.min(days, 5));
      assert.equal(new Set(sessions.map(s => s.focus)).size, sessions.length);
      assert.equal(new Set(sessions.map(s => s.exercises[0].key)).size, sessions.length);
      assert.equal(new Set(sessions.map(s => s.exercises.at(-1).key)).size, sessions.length);
      const keys = main({ sessions });
      assert.equal(keys.length, sessions.length * 3);
      assert.equal(new Set(keys).size, keys.length);
      for (const s of sessions) assert.equal(new Set(s.exercises.map(e => e.animation)).size, 5, `${position} ${s.theme}`);
    }
  }
});

test('the next plan changes the ball drills', () => {
  const a = { ...assessment(), equipment: ['Football'], location: 'Home / Backyard', teamDays: [], trainingAvailability: 5 };
  const first = generatePlan(a, 'one', date);
  const second = generatePlan(a, 'two', date, first);
  const technical = plan => plan.sessions.flatMap(s => s.exercises.filter(e => e.category === 'technical').map(e => e.key));
  assert.equal(technical(second).filter(k => technical(first).includes(k)).length, 0);
});

test('load follows feedback and weak-foot clips follow the preferred foot', () => {
  const a = { ...assessment(), teamDays: [] };
  const rated = rating => {
    const plan = generatePlan(a, 'one', date);
    plan.sessions.forEach(s => { s.feedback = { ...feedback, rating }; });
    return generatePlan(a, 'two', date, plan).sessions[0].exercises[1].sets;
  };
  assert.deepEqual(['difficult', 'appropriate', 'easy'].map(rated), ['2', '3', '4']);
  assert.equal(generatePlan({ ...a, age: 9 }, 'kid', date).sessions[0].exercises[1].sets, '2');
  const clip = foot => generatePlan({ ...a, preferredFoot: foot, weaknesses: ['Poor weak-foot ability'] }, 'f', date)
    .sessions.flatMap(s => s.exercises).find(e => e.key === 'weak-strike').animation;
  assert.deepEqual([clip('Right'), clip('Left')], ['shot_left', 'shot']);
});

test('ticking every exercise completes the session and unticking reopens it', () => {
  const a = assessment();
  let w = saveAssessment(null, a, date);
  w.plans.push(generatePlan(a, 'one', date));
  const total = w.plans[0].sessions[0].exercises.length;
  for (let i = 0; i < total; i++) {
    assert.equal(w.plans[0].sessions[0].completed, false);
    w = toggleExercise(w, 1, i);
  }
  assert.equal(w.plans[0].sessions[0].completed, true);
  assert.equal(toggleExercise(w, 1, 0).plans[0].sessions[0].completed, false);
  assert.throws(() => toggleExercise(w, 1, 99));
  assert.deepEqual(parseWorkspace(JSON.stringify(w)), JSON.parse(JSON.stringify(w)));
  const weekdaysOf = w.plans[0].sessions.map(s => s.weekday);
  // 2026-12-21 is a Monday.
  assert.equal(currentDay(w.plans[0], new Date(2026, 11, 21 + weekdaysOf[1])), 2);
  assert.equal(currentDay(undefined), 1);
});
