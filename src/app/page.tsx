"use client";

import { ar } from "@/lib/ar";
import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { generatePlan, equipmentOptions, weekdays, type AssessmentData, type Feedback } from "@/lib/planning";
import { STORAGE_KEY, parseWorkspace, saveAssessment, recordFeedback, progress, toggleExercise, currentDay, type Workspace } from "@/lib/workspace";
import {
  Trophy, Activity, Target, ShieldAlert, Award, ArrowRight, CheckCircle2,
  RefreshCw, Sliders, Calendar, User, Dumbbell, Check, AlertCircle, Sparkles, Play
} from "lucide-react";

const ExerciseStage = dynamic(() => import("@/components/ExerciseStage"), {
  ssr: false,
  loading: () => <p className="exercise-stage p-6 text-sm text-slate-400" role="status">جارٍ تحميل الشخصية...</p>,
});

export default function FootballDNADashboard() {
  const [activeTab, setActiveTab] = useState<'assessment' | 'program' | 'session' | 'explanation' | 'control'>('assessment');
  const loading = false;
  const [message, setMessage] = useState('');

  // Assessment Form State
  const [assessment, setAssessment] = useState<AssessmentData>({
    age: 21,
    position: 'Winger',
    preferredFoot: 'Right',
    experienceLevel: 'Amateur',
    trainingAvailability: 4,
    equipment: ['Football'],
    space: [],
    teamDays: [],
    location: 'Football Pitch',
    strengths: [],
    weaknesses: [],
    customStrengths: [],
    customWeaknesses: [],
    skills: [
      { name: 'Ball Control', level: 5, confidence: 5 },
      { name: 'Passing & Vision', level: 5, confidence: 5 },
      { name: 'Dribbling & Agility', level: 5, confidence: 5 },
      { name: 'Shooting & Finishing', level: 5, confidence: 5 },
      { name: 'Physical & Endurance', level: 5, confidence: 5 }
    ],
    goals: []
  });

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [ready, setReady] = useState(false);
  const program = workspace?.plans[0] ?? null;
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [activeExercise, setActiveExercise] = useState(0);
  const [today, setToday] = useState<number | null>(null);
  const openDay = (day: number) => { setSelectedDay(day); setActiveExercise(0); };
  const [sessionFeedback, setSessionFeedback] = useState<Feedback>({
    completed: false,
    rating: 'appropriate' as 'easy' | 'appropriate' | 'difficult',
    challengingExercises: [] as string[],
    discomfort: '',
    improvementNoticed: ''
  });

  const predefinedStrengths = [
    'Excellent ball control', 'Good passing', 'Fast acceleration', 'Strong dribbling',
    'Good vision', 'Good finishing', 'Strong positioning', 'Good crossing', 'Good physical endurance'
  ];

  const predefinedWeaknesses = [
    'Weak finishing', 'Poor weak-foot ability', 'Difficulty beating defenders',
    'Weak first touch', 'Poor agility', 'Low endurance', 'Poor decision-making',
    'Weak aerial ability', 'Difficulty crossing accurately'
  ];

  const positions = ['Striker', 'Winger', 'Central Midfielder', 'Attacking Midfielder', 'Defensive Midfielder', 'Full Back', 'Center Back', 'Goalkeeper'];

  useEffect(() => {
    const timer = window.setTimeout(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const restored = parseWorkspace(saved);
        setWorkspace(restored);
        setAssessment(restored.assessment);
        setSelectedDay(currentDay(restored.plans[0]));
      }
    } catch {
      setMessage('تعذر قراءة البيانات المحلية. يمكنك استعادة نسخة من الإعدادات.');
    }
    setToday((new Date().getDay() + 6) % 7);
    setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const persist = (next: Workspace) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setWorkspace(next);
      return true;
    } catch {
      setMessage('تعذر حفظ البيانات في المتصفح. تحقق من مساحة التخزين.');
      return false;
    }
  };

  const handleGenerateProgram = () => {
    try {
      const now = new Date().toISOString();
      const base = workspace ?? { version: 1 as const, assessment, assessments: [], plans: [] };
      const plan = generatePlan(base.assessment, crypto.randomUUID(), now, base.plans[0]);
      if (!persist({ ...base, plans: [plan, ...base.plans] })) return;
      openDay(currentDay(plan));
      setActiveTab('program');
      setMessage('تم إنشاء الخطة الأسبوعية.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إنشاء الخطة.');
    }
  };

  const handleAssessmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const now = new Date().toISOString();
      const plan = generatePlan(assessment, crypto.randomUUID(), now, workspace?.plans[0]);
      const next = saveAssessment(workspace, assessment, now);
      if (!persist({ ...next, plans: [plan, ...next.plans] })) return;
      openDay(currentDay(plan));
      setActiveTab('program');
      setMessage('تم حفظ التقييم وإنشاء الخطة.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إنشاء الخطة.');
    }
  };

  const handleSessionSubmit = (day: number) => {
    if (!workspace) return;
    try {
      if (persist(recordFeedback(workspace, day, sessionFeedback))) {
        setMessage('تم حفظ ملاحظات الجلسة.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ الجلسة.');
    }
  };

  const handleToggleExercise = (day: number, index: number) => {
    if (!workspace) return;
    const next = toggleExercise(workspace, day, index);
    const session = next.plans[0].sessions.find(s => s.dayNumber === day);
    if (!persist(next) || !session?.exercises[index].done) return;
    // Move the character on to the next exercise that is still open.
    const following = session.exercises.findIndex((e, i) => i > index && !e.done);
    if (following >= 0) setActiveExercise(following);
    setMessage(session.completed ? 'أحسنت! اكتملت تمارين اليوم. سجّل ملاحظاتك لتعديل الخطة القادمة.' : '');
  };

  const exportWorkspace = () => {
    if (!workspace) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'football-dna.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const importWorkspace = async (file?: File) => {
    if (!file) return;
    try {
      const next = parseWorkspace(await file.text());
      if (!window.confirm('استبدال مساحة العمل الحالية بالنسخة المستوردة؟')) return;
      if (persist(next)) {
        setAssessment(next.assessment);
        openDay(currentDay(next.plans[0]));
        setMessage('تم استيراد مساحة العمل.');
      }
    } catch {
      setMessage('تعذر استيراد الملف. اختر نسخة صالحة من Football DNA.');
    }
  };

  return (
    <div className="app-shell min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Header */}
      <header className="site-header px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center space-x-3">
          <div className="bg-emerald-500 p-2 rounded-xl text-slate-950 shadow-lg shadow-emerald-500/20">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              Football DNA <span className="text-xs uppercase bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">المدرب الذكي</span>
            </h1>
            <p className="text-xs text-slate-400">استوديو تطوير اللاعبين</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-emerald-400">{ar(assessment.position)} • {ar(assessment.experienceLevel)}</p>
            <p className="text-xs text-slate-400">العمر {assessment.age} • {assessment.trainingAvailability} أيام أسبوعياً</p>
          </div>
          <button
            onClick={() => setActiveTab('assessment')}
            className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition border border-slate-700 flex items-center gap-2"
          >
            <Sliders className="w-4 h-4" /> التقييم
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="tab-nav px-6 flex overflow-x-auto gap-2 py-2">
        {([
          { id: 'assessment', label: 'Assessment', icon: User },
          { id: 'program', label: 'Training plan', icon: Calendar },
          { id: 'session', label: 'Session log', icon: Activity },
          { id: 'explanation', label: 'Analysis', icon: Sparkles },
          { id: 'control', label: 'Settings', icon: ShieldAlert },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              onClick={() => {
                if (tab.id === 'session') setSessionFeedback(program?.sessions.find(s => s.dayNumber === selectedDay)?.feedback ?? { completed: false, rating: 'appropriate', challengingExercises: [], discomfort: '', improvementNoticed: '' });
                setActiveTab(tab.id);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                activeTab === tab.id
                  ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-4 h-4" /> {ar(tab.label)}
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      <main className="dashboard-main flex-1 max-w-7xl w-full mx-auto p-6">
        {activeTab === 'assessment' && (
          <section className="profile-hero" aria-label="Player development overview">
            <div className="hero-copy">
              <div className="hero-kicker"><span className="live-dot" /> تطوير اللاعب</div>
              <h2>طوّر <span>بصمتك الكروية.</span></h2>
              <p>حدّد نقاط قوتك وأهدافك وأنشئ خطة تدريب تناسب أسلوب لعبك.</p>
              <div className="hero-stats">
                <div><span>المركز</span><strong>{ar(assessment.position)}</strong></div>
                <div><span>المستوى</span><strong>{ar(assessment.experienceLevel)}</strong></div>
                <div><span>التدريب</span><strong>{assessment.trainingAvailability} أيام أسبوعياً</strong></div>
              </div>
            </div>
            <div className="pitch-art" aria-hidden="true">
              <svg viewBox="0 0 300 220" fill="none">
                <g stroke="currentColor" strokeWidth="1.4">
                  <rect x="25" y="20" width="250" height="180" rx="5"/>
                  <path d="M150 20v180 M25 65h42v90H25 M275 65h-42v90h42 M25 85h15v50H25 M275 85h-15v50h15"/>
                  <circle cx="150" cy="110" r="32"/>
                  <path d="M67 88a28 28 0 0 1 0 44 M233 88a28 28 0 0 0 0 44"/>
                </g>
                <path d="M82 151 Q115 76 150 110 T218 72" stroke="#a9ff55" strokeWidth="2" strokeDasharray="5 5"/>
                <g fill="#a9ff55"><circle cx="82" cy="151" r="5"/><circle cx="150" cy="110" r="5"/><circle cx="218" cy="72" r="6"/></g>
              </svg>
              <span>الرؤية التكتيكية / 01</span>
            </div>
          </section>
        )}
        {message && (
          <div role="status" className={`mb-6 border p-4 rounded-xl flex items-center justify-between gap-3 ${/تعذر|أدخل|أضف|غير موجودة/.test(message) ? "notice-error" : "notice-success"}`}>
            <span className="text-sm">{ar(message)}</span>
            <button onClick={() => setMessage('')} className="text-emerald-400 hover:text-emerald-200 text-xs font-bold">إغلاق</button>
          </div>
        )}

        {/* TAB 1: ASSESSMENT */}
        {activeTab === 'assessment' && (
          <form onSubmit={handleAssessmentSubmit} className="space-y-8">
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <div className="section-heading flex flex-wrap justify-between items-center gap-4 mb-6">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <User className="w-5 h-5 text-emerald-400" /> المعلومات الشخصية وملف اللاعب
                  </h2>
                  <p className="text-sm text-slate-400">اضبط ملفك لتخصيص التدريب وفقاً لاحتياجاتك.</p>
                </div>
                <button
                  type="submit"
                  disabled={loading || !ready}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-6 py-2.5 rounded-xl font-bold text-sm transition shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center gap-2"
                >
                  حفظ وإنشاء الخطة <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">العمر</label>
                  <input
                    type="number"
                    aria-label="العمر"
                    min="6" max="100" required
                    value={assessment.age}
                    onChange={(e) => setAssessment({ ...assessment, age: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">المركز</label>
                  <select
                    aria-label="المركز"
                    value={assessment.position}
                    onChange={(e) => setAssessment({ ...assessment, position: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {positions.map(p => <option key={ar(p)} value={p}>{ar(p)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">القدم المفضلة</label>
                  <select
                    aria-label="القدم المفضلة"
                    value={assessment.preferredFoot}
                    onChange={(e) => setAssessment({ ...assessment, preferredFoot: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Right">اليمنى</option>
                    <option value="Left">اليسرى</option>
                    <option value="Both">القدمان</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">مستوى الخبرة</label>
                  <select
                    aria-label="مستوى الخبرة"
                    value={assessment.experienceLevel}
                    onChange={(e) => setAssessment({ ...assessment, experienceLevel: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Beginner">مبتدئ</option>
                    <option value="Amateur">هاوٍ</option>
                    <option value="Semi-Pro">شبه محترف</option>
                    <option value="Professional">محترف</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">أيام التدريب أسبوعياً</label>
                  <input
                    type="number"
                    aria-label="أيام التدريب الإضافي أسبوعياً"
                    min="1"
                    max="7"
                    value={assessment.trainingAvailability}
                    onChange={(e) => setAssessment({ ...assessment, trainingAvailability: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">مكان التدريب</label>
                  <select
                    aria-label="مكان التدريب"
                    value={assessment.location}
                    onChange={(e) => setAssessment({ ...assessment, location: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Football Pitch">ملعب كرة قدم</option>
                    <option value="Gym">صالة الألعاب</option>
                    <option value="Home / Backyard">المنزل / الفناء</option>
                    <option value="Academy">الأكاديمية</option>
                  </select>
                </div>
              </div>
            </div>

            <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
              <h3 className="text-base font-bold text-white">المعدات والالتزامات</h3>
              <p className="text-sm text-slate-400">اختر ما يتوفر فعلياً وأيام تدريب الفريق أو المباريات. تُحجز أيام الفريق من الجدول الإضافي. أدخل أيام التدريب الإضافي التي تستطيع الالتزام بها.</p>
              <p className="text-sm text-amber-300">راجع بياناتك والتقييمات الافتراضية قبل إنشاء الخطة. استشر مدرباً لتحديد الشدة المناسبة، خاصة للاعبين الصغار.</p>
              <fieldset>
                <legend className="text-sm text-slate-300 mb-2">المعدات المتاحة</legend>
                <div className="flex flex-wrap gap-2">
                  {equipmentOptions.map(item => (
                    <label key={item} className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-sm">
                      <input type="checkbox" className="accent-emerald-500" checked={assessment.equipment.includes(item)}
                        onChange={e => setAssessment({ ...assessment, equipment: e.target.checked ? [...assessment.equipment, item] : assessment.equipment.filter(x => x !== item) })} />
                      {ar(item)}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-sm text-slate-300 mb-2">أيام الفريق والمباريات</legend>
                <div className="flex flex-wrap gap-2">
                  {weekdays.map((day, index) => (
                    <label key={day} className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-sm">
                      <input type="checkbox" className="accent-emerald-500" checked={assessment.teamDays?.includes(index) ?? false}
                        onChange={e => setAssessment({ ...assessment, teamDays: e.target.checked ? [...(assessment.teamDays ?? []), index] : (assessment.teamDays ?? []).filter(x => x !== index) })} />
                      {day}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block text-sm text-slate-300">أهدافك (هدف في كل سطر)
                <textarea className="w-full border rounded-xl p-3 mt-2" rows={3} value={assessment.goals.join('\n')}
                  onChange={e => setAssessment({ ...assessment, goals: e.target.value.split('\n') })} />
              </label>
              <label className="block text-sm text-slate-300">نقاط قوة إضافية (كل نقطة في سطر)
                <textarea className="w-full border rounded-xl p-3 mt-2" rows={2} value={assessment.customStrengths.join('\n')}
                  onChange={e => setAssessment({ ...assessment, customStrengths: e.target.value.split('\n') })} />
              </label>
              <label className="block text-sm text-slate-300">مجالات تحسين إضافية (كل مجال في سطر)
                <textarea className="w-full border rounded-xl p-3 mt-2" rows={2} value={assessment.customWeaknesses.join('\n')}
                  onChange={e => setAssessment({ ...assessment, customWeaknesses: e.target.value.split('\n') })} />
              </label>
            </section>

            {/* Strengths & Weaknesses Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Strengths */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-400" /> نقاط القوة
                </h3>
                <p className="text-xs text-slate-400 mb-4">اختر مهاراتك الأقوى للعمل على تطويرها.</p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {predefinedStrengths.map(str => {
                    const selected = assessment.strengths.includes(str);
                    return (
                      <button
                        type="button"
                        key={ar(str)}
                        onClick={() => {
                          const updated = selected
                            ? assessment.strengths.filter(s => s !== str)
                            : [...assessment.strengths, str];
                          setAssessment({ ...assessment, strengths: updated });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition border ${
                          selected
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        {selected ? '✓ ' : '+ '} {ar(str)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weaknesses */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-400" /> مجالات التحسين
                </h3>
                <p className="text-xs text-slate-400 mb-4">حدّد المهارات التي تحتاج إلى تحسينها في التدريب.</p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {predefinedWeaknesses.map(weak => {
                    const selected = assessment.weaknesses.includes(weak);
                    return (
                      <button
                        type="button"
                        key={ar(weak)}
                        onClick={() => {
                          const updated = selected
                            ? assessment.weaknesses.filter(w => w !== weak)
                            : [...assessment.weaknesses, weak];
                          setAssessment({ ...assessment, weaknesses: updated });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition border ${
                          selected
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        {selected ? '✓ ' : '+ '} {ar(weak)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Skill Rating (Scale 1-10) */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <div className="mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-400" /> التقييم الذاتي للمهارات (١–١٠)
                </h3>
                <p className="text-xs text-slate-400">قيّم مستواك وثقتك وأضف نتائج الاختبارات العملية اختيارياً.</p>
              </div>

              <div className="space-y-4">
                {assessment.skills.map((skill, index) => (
                  <div key={ar(skill.name)} className="skill-card bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-3">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <span className="font-semibold text-white text-sm">{ar(skill.name)}</span>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="text-slate-400">المستوى: <strong className="text-emerald-400 text-sm">{skill.level}/10</strong></span>
                        <span className="text-slate-400">الثقة: <strong className="text-emerald-400 text-sm">{skill.confidence}/10</strong></span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">المستوى (١–١٠)</label>
                        <input
                          type="range"
                          aria-label={`مستوى ${ar(skill.name)}`}
                          min="1"
                          max="10"
                          value={skill.level}
                          onChange={(e) => {
                            const newSkills = [...assessment.skills];
                            newSkills[index] = { ...newSkills[index], level: Number(e.target.value) };
                            setAssessment({ ...assessment, skills: newSkills });
                          }}
                          className="w-full accent-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">الثقة (١–١٠)</label>
                        <input
                          type="range"
                          aria-label={`الثقة في ${ar(skill.name)}`}
                          min="1"
                          max="10"
                          value={skill.confidence}
                          onChange={(e) => {
                            const newSkills = [...assessment.skills];
                            newSkills[index] = { ...newSkills[index], confidence: Number(e.target.value) };
                            setAssessment({ ...assessment, skills: newSkills });
                          }}
                          className="w-full accent-emerald-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        aria-label={`ملاحظة ${ar(skill.name)}`}
                        placeholder="ملاحظة شخصية اختيارية"
                        value={skill.comment || ''}
                        onChange={(e) => {
                          const newSkills = [...assessment.skills];
                          newSkills[index] = { ...newSkills[index], comment: e.target.value };
                          setAssessment({ ...assessment, skills: newSkills });
                        }}
                        className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        aria-label={`نتيجة اختبار ${ar(skill.name)}`}
                        placeholder="نتيجة اختبار عملي اختيارية"
                        value={skill.testResult || ''}
                        onChange={(e) => {
                          const newSkills = [...assessment.skills];
                          newSkills[index] = { ...newSkills[index], testResult: e.target.value };
                          setAssessment({ ...assessment, skills: newSkills });
                        }}
                        className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || !ready}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-8 py-3 rounded-xl font-bold text-sm transition shadow-lg shadow-emerald-500/20 flex items-center gap-2"
              >
                حفظ التقييم وإنشاء الخطة <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: PROGRAM */}
        {activeTab === 'program' && (
          <div className="space-y-6">
            {program ? (
              <>
                <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/20 rounded-2xl p-6 shadow-xl">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                    <div>
                      <span className="text-xs uppercase font-bold bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/30">الخطة التدريبية النشطة</span>
                      <h2 className="text-2xl font-black text-white mt-2">{ar(program.title)}</h2>
                      <p className="text-sm text-slate-300 mt-1">{ar(program.description)}</p>
                    </div>
                    <button
                      onClick={handleGenerateProgram}
                      className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition border border-slate-700 flex items-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" /> إعادة إنشاء الخطة
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-800 text-sm">
                    <div>
                      <span className="text-xs text-slate-400 block mb-1">التركيز الأساسي</span>
                      <strong className="text-emerald-400">{ar(program.mainFocus)}</strong>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block mb-1">الصعوبة والحجم</span>
                      <strong className="text-white">{ar(program.difficulty)}</strong>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block mb-1">دورة الاستشفاء</span>
                      <strong className="text-white">{ar(program.volumeAndRecovery)}</strong>
                    </div>
                  </div>
                </div>

                {/* Priorities */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
                  <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-emerald-400" /> أولويات التدريب
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {program.priorities?.map((p: string, idx: number) => (
                      <div key={idx} className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                        <span className="text-sm text-slate-300">{ar(p)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sessions */}
                <div className="space-y-4">
                  {program.sessions.some(s => s.exercises.some(e => !e.animation)) && (
                    <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl text-amber-300 text-sm flex flex-wrap items-center justify-between gap-3">
                      <span>هذه خطة قديمة بتمارين متشابهة. أعد إنشاءها ليصبح لكل يوم تمارين مختلفة مع عرض الحركة.</span>
                      <button onClick={handleGenerateProgram} className="bg-emerald-500 text-slate-950 px-4 py-2 rounded-xl text-xs font-bold">تحديث الخطة</button>
                    </div>
                  )}
                  {program.teamDays && (
                    <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
                      <h3 className="font-bold mb-3">جدول الأسبوع</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                        {weekdays.map((day, index) => {
                          const session = program.sessions.find(s => s.weekday === index);
                          const team = program.teamDays?.includes(index);
                          return (
                            <div key={day} aria-current={today === index ? 'date' : undefined} className={`bg-slate-950 border rounded-xl p-3 text-sm ${today === index ? 'border-emerald-400' : 'border-slate-800'}`}>
                              <strong className="block">{day}{today === index && ' (اليوم)'}</strong>
                              <span className={session ? 'text-emerald-400' : 'text-slate-400'}>
                                {session ? ar(session.focus) : team ? 'التزام الفريق' : 'دون تدريب منظم'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-emerald-400" /> جلسات الأسبوع ({program.sessions?.length || 0})
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    {program.sessions?.map((session) => (
                      <button
                        key={session.dayNumber}
                        onClick={() => openDay(session.dayNumber)}
                        aria-pressed={selectedDay === session.dayNumber}
                        className={`p-4 rounded-xl border text-left transition ${
                          selectedDay === session.dayNumber
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold shadow-lg shadow-emerald-500/20'
                            : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-xs opacity-80">{weekdays[session.weekday] ?? `يوم ${session.dayNumber}`}</div>
                        <div className="text-sm font-bold truncate mt-1">{ar(session.focus)}</div>
                        <div className="text-xs mt-2 flex items-center gap-1">
                          {session.completed ? '✓ مكتملة' : `${session.exercises.filter(e => e.done).length} من ${session.exercises.length} تمارين`}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Selected Session Exercises */}
                  {program.sessions?.find((s) => s.dayNumber === selectedDay) && (() => {
                    const session = program.sessions.find(s => s.dayNumber === selectedDay)!;
                    const shown = session.exercises[activeExercise] ?? session.exercises[0];
                    const animated = session.exercises.some(e => e.animation);
                    return (
                      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
                        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                          <div>
                            <h4 className="text-xl font-bold text-white">{ar(session.dayName)}</h4>
                            <p className="text-sm text-emerald-400">{ar(session.focus)}</p>
                          </div>
                          <button
                            onClick={() => { setSessionFeedback(session.feedback ?? { completed: false, rating: 'appropriate', challengingExercises: [], discomfort: '', improvementNoticed: '' }); setActiveTab('session'); }}
                            className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2"
                          >
                            <Activity className="w-4 h-4" /> تسجيل ملاحظات الجلسة
                          </button>
                        </div>

                        <div className={animated ? 'session-layout' : ''}>
                        {animated && <ExerciseStage animation={shown.animation} title={ar(shown.title)} />}
                        <div className="space-y-4">
                          {session.exercises.map((ex, idx) => (
                            <div key={idx} className={`bg-slate-950 border p-5 rounded-xl space-y-3 ${animated && idx === activeExercise ? 'border-emerald-400' : 'border-slate-800'}`}>
                              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-xs font-bold uppercase">{ar(ex.category)}</span>
                                  <h5 className="font-bold text-white text-base">{ar(ex.title)}</h5>
                                </div>
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="bg-slate-900 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-800">الصعوبة: {ar(ex.difficulty)}</span>
                                </div>
                              </div>

                              <p className="text-sm text-slate-300">{ar(ex.description)}</p>

                              <div className="flex flex-wrap items-center gap-3">
                                {ex.reps && <strong className="text-emerald-400 text-sm">{ex.sets ? `${Number(ex.sets).toLocaleString('ar-EG')} مجموعات × ` : ''}{ex.reps}</strong>}
                                {ex.animation && (
                                  <button
                                    type="button"
                                    onClick={() => { setActiveExercise(idx); document.querySelector('.exercise-stage')?.scrollIntoView({ block: 'nearest' }); }}
                                    className="bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5"
                                  >
                                    <Play className="w-4 h-4" /> شاهد الحركة
                                  </button>
                                )}
                                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                                  <input type="checkbox" checked={ex.done ?? false} onChange={() => handleToggleExercise(session.dayNumber, idx)} className="w-5 h-5 accent-emerald-500" />
                                  تم<span className="sr-only"> {ar(ex.title)}</span>
                                </label>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-900/60 p-3 rounded-lg border border-slate-800/80">
                                <div><strong className="text-emerald-400">سبب الاختيار:</strong> {ar(ex.whySelected)}</div>
                                <div><strong className="text-amber-400">نقطة الضعف المستهدفة:</strong> {ar(ex.targetsWeakness)}</div>
                                <div><strong className="text-blue-400">نقطة القوة المطوّرة:</strong> {ar(ex.developsStrength)}</div>
                                <div><strong className="text-purple-400">فترة الراحة:</strong> {ar(ex.restInterval)}</div>
                              </div>

                              <div className="text-xs bg-slate-900 p-3 rounded-lg border border-slate-800">
                                <strong className="text-white block mb-1">طريقة التنفيذ:</strong>
                                <p className="text-slate-300">{ar(ex.howToPerform)}</p>
                              </div>
                              {ex.source && <a className="text-sm text-emerald-400 underline" href={ex.source} target="_blank" rel="noreferrer">مرجع التدريب</a>}
                            </div>
                          ))}
                        </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </>
            ) : (
              <div className="text-center py-16 bg-slate-900/40 border border-slate-800 rounded-2xl">
                <Dumbbell className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-white">لا توجد خطة تدريبية</h3>
                <p className="text-sm text-slate-400 mb-6">أكمل تقييم اللاعب لإنشاء خطتك الشخصية.</p>
                <button
                  onClick={() => setActiveTab('assessment')}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-6 py-2.5 rounded-xl font-bold text-sm transition"
                >
                  انتقل إلى التقييم
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SESSION EXECUTION & FEEDBACK */}
        {activeTab === 'session' && (
          <div className="max-w-3xl mx-auto space-y-6">
            {program ? (
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <Activity className="w-5 h-5 text-emerald-400" /> ملاحظات ما بعد الجلسة
                  </h3>
                  <p className="text-sm text-slate-400">سجّل مجهودك وإكمالك للجلسة لمراجعة تقدمك مع المدرب.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">اختر يوم الجلسة</label>
                    <select
                      value={selectedDay}
                      onChange={(e) => {
                        const day = Number(e.target.value);
                        openDay(day);
                        setSessionFeedback(program.sessions.find(s => s.dayNumber === day)?.feedback ?? { completed: false, rating: 'appropriate', challengingExercises: [], discomfort: '', improvementNoticed: '' });
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                    >
                      {program.sessions?.map((s) => (
                        <option key={s.dayNumber} value={s.dayNumber}>{weekdays[s.weekday] ?? `يوم ${s.dayNumber}`}: {ar(s.focus)}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="completed"
                      checked={sessionFeedback.completed}
                      onChange={(e) => setSessionFeedback({ ...sessionFeedback, completed: e.target.checked })}
                      className="w-5 h-5 accent-emerald-500 rounded bg-slate-950 border-slate-800"
                    />
                    <label htmlFor="completed" className="text-sm font-semibold text-white">هل أكملت هذه الجلسة؟</label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">ما مدى صعوبة الجلسة؟</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { id: 'easy', label: 'Easy / Light' },
                        { id: 'appropriate', label: 'Appropriate / Balanced' },
                        { id: 'difficult', label: 'Difficult / Demanding' },
                      ].map(r => (
                        <button
                          type="button"
                          key={r.id}
                          onClick={() => setSessionFeedback({ ...sessionFeedback, rating: r.id as Feedback['rating'] })}
                          className={`p-3 rounded-xl border text-xs font-bold transition ${
                            sessionFeedback.rating === r.id
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20'
                              : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          {ar(r.label)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">هل شعرت بألم أو إرهاق؟</label>
                    <input
                      type="text"
                      value={sessionFeedback.discomfort}
                      onChange={(e) => setSessionFeedback({ ...sessionFeedback, discomfort: e.target.value })}
                      placeholder="مثلاً شد خفيف في العضلات"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">هل لاحظت تحسناً في أدائك؟</label>
                    <input
                      type="text"
                      value={sessionFeedback.improvementNoticed}
                      onChange={(e) => setSessionFeedback({ ...sessionFeedback, improvementNoticed: e.target.value })}
                      placeholder="مثلاً تحسن اللمسة الأولى"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <button
                    onClick={() => handleSessionSubmit(selectedDay)}
                    disabled={loading || !ready}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-3 rounded-xl font-bold text-sm transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                  >
                    حفظ الملاحظات <Check className="w-4 h-4" />
                  </button>
                  <p className="text-sm text-amber-300">إذا شعرت بألم أو دوار، توقف عن التدريب واطلب مشورة مختص صحي. راجع الملاحظات مع مدربك قبل زيادة الحمل.</p>
                </div>
              </div>
            ) : (
              <div className="text-center py-16 bg-slate-900/40 border border-slate-800 rounded-2xl">
                <p className="text-slate-400">أنشئ خطة تدريبية أولاً.</p>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: EXPLANATION */}
        {activeTab === 'explanation' && (
          <div className="max-w-4xl mx-auto space-y-6">
            {workspace && (() => {
              const stats = progress(workspace);
              return (
                <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                  <h3 className="text-xl font-bold">تقدم اللاعب</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      ['جلسات الخطة الحالية', stats.planned], ['المكتملة عبر الخطط', stats.completed],
                      ['الصعبة عبر الخطط', stats.difficult], ['التقييمات', stats.assessments],
                    ].map(([label, value]) => (
                      <div key={label} className="bg-slate-950 rounded-xl p-4">
                        <span className="text-sm text-slate-400">{label}</span>
                        <strong className="block text-2xl text-emerald-400">{value}</strong>
                      </div>
                    ))}
                  </div>
                  <h4 className="font-bold">تغير التقييم الذاتي</h4>
                  <p className="text-sm text-slate-400">التغير بين أول وآخر تقييم محفوظ. هذه تقديرات شخصية وقد تختلف عن نتائج الاختبارات.</p>
                  {stats.skills.map(skill => (
                    <div key={skill.name} className="flex justify-between gap-3 border-b border-slate-800 pb-2 text-sm">
                      <span>{ar(skill.name)}</span>
                      <span>{skill.values.at(-1)?.level ?? '—'}/10 · {skill.change === null ? 'لا توجد مقارنة بعد' : `${skill.change > 0 ? '+' : ''}${skill.change}`}</span>
                    </div>
                  ))}
                </section>
              );
            })()}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
              <div>
                <span className="text-xs uppercase font-bold bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/30">تحليل التدريب الذكي</span>
                <h3 className="text-2xl font-black text-white mt-3">لماذا تناسبك هذه الخطة؟</h3>
                <p className="text-sm text-slate-300 mt-2">
                  تُرتب الأنشطة حسب المركز والتقييم الذاتي والأهداف والمعدات المتاحة.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-800">
                <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl space-y-3">
                  <h4 className="font-bold text-white text-base flex items-center gap-2">
                    <Target className="w-5 h-5 text-emerald-400" /> الأولويات
                  </h4>
                  <ul className="space-y-2 text-sm text-slate-300">
                    <li className="flex items-center gap-2">✓ التركيز على مجالات التحسين المحددة</li>
                    <li className="flex items-center gap-2">✓ الحفاظ على نقاط القوة ({assessment.strengths.map(ar).join('، ')})</li>
                    <li className="flex items-center gap-2">✓ تدريبات تكتيكية تناسب مركزك</li>
                  </ul>
                </div>

                <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl space-y-3">
                  <h4 className="font-bold text-white text-base flex items-center gap-2">
                    <Activity className="w-5 h-5 text-emerald-400" /> قياس التقدم وإعادة التقييم
                  </h4>
                  <p className="text-sm text-slate-300">
                    قارن تقييماتك المحفوظة وراجع ملاحظات الجلسات مع مدربك. سجّل تقييماً جديداً عندما ترغب في متابعة التغير.
                  </p>
                </div>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl text-amber-300 text-xs flex items-center gap-3">
                <AlertCircle className="w-6 h-6 shrink-0" />
                <span><strong>تنبيه:</strong> هذه الخطة إرشادية وتعتمد على بياناتك. التطور يحتاج إلى الاستمرارية والاستشفاء المناسب.</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: USER CONTROL */}
        {activeTab === 'control' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-emerald-400" /> إدارة اللاعب والخطة
                </h3>
                <p className="text-sm text-slate-400">تحكّم في مسار تطورك الكروي.</p>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-3">
                  <h4 className="font-bold">بيانات مساحة العمل</h4>
                  <p className="text-sm text-slate-400">تُحفظ البيانات في هذا المتصفح. صدّر نسخة للاحتفاظ بها أو نقلها إلى جهاز آخر.</p>
                  <button type="button" onClick={exportWorkspace} disabled={!workspace} className="bg-slate-800 px-4 py-2 rounded-xl disabled:opacity-50">تصدير نسخة</button>
                  <label className="block text-sm">استيراد نسخة
                    <input type="file" accept=".json,application/json" className="block mt-2 w-full rounded-xl border p-2"
                      onChange={e => { void importWorkspace(e.target.files?.[0]); e.target.value = ''; }} />
                  </label>
                </div>
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-sm">تعديل التقييم والأهداف</h4>
                    <p className="text-xs text-slate-400">حدّث مركزك ونقاط قوتك وضعفك وتقييم مهاراتك في أي وقت.</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('assessment')}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-xl text-xs font-bold transition"
                  >
                    تعديل التقييم
                  </button>
                </div>

                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-sm">إعادة إنشاء الخطة</h4>
                    <p className="text-xs text-slate-400">أنشئ خطة جديدة بناءً على تقييمك المحدّث.</p>
                  </div>
                  <button
                    onClick={handleGenerateProgram}
                    className="bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 px-4 py-2 rounded-xl text-xs font-bold transition"
                  >
                    إعادة إنشاء الخطة
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
