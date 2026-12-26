import { performance } from 'node:perf_hooks';
import { generatePlan } from '../src/lib/planning.ts';
import { saveAssessment, parseWorkspace } from '../src/lib/workspace.ts';

const assessment = {
  age: 21, position: 'Winger', preferredFoot: 'Right', experienceLevel: 'Amateur',
  trainingAvailability: 4, equipment: ['Football', 'Partner', 'Goal', 'Pitch'],
  space: [], location: 'Football Pitch', teamDays: [1],
  strengths: [], weaknesses: ['Weak finishing'], customStrengths: [], customWeaknesses: [],
  skills: [{ name: 'Shooting & Finishing', level: 5, confidence: 5 }], goals: [],
};
const date = '2026-12-22T00:00:00.000Z';
const start = performance.now();
for (let i = 0; i < 1000; i++) generatePlan(assessment, String(i), date);
const planned = performance.now();
let workspace = null;
for (let i = 0; i < 100; i++) workspace = saveAssessment(workspace, assessment, date);
const raw = JSON.stringify(workspace);
for (let i = 0; i < 100; i++) parseWorkspace(raw);
console.log(`1,000 plans: ${(planned - start).toFixed(1)} ms`);
console.log(`100 snapshots and 100 import validations: ${(performance.now() - planned).toFixed(1)} ms`);
