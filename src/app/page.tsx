"use client";

import { ar } from "@/lib/ar";
import { appFetch } from "@/lib/app-fetch";
import { ExerciseDemo } from "./movement-coach";
import React, { useState, useEffect } from "react";
import { 
  Trophy, Activity, Target, ShieldAlert, Award, ArrowRight, CheckCircle2, 
  RefreshCw, Sliders, Calendar, User, Dumbbell, Check, AlertCircle, Sparkles
} from "lucide-react";

export default function FootballDNADashboard() {
  const [activeTab, setActiveTab] = useState<'assessment' | 'program' | 'session' | 'explanation' | 'control'>('assessment');
  const [userId] = useState('demo-user');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Assessment Form State
  const [assessment, setAssessment] = useState({
    age: 21,
    position: 'Winger',
    preferredFoot: 'Right',
    experienceLevel: 'Amateur',
    trainingAvailability: 4,
    equipment: ['Football', 'Cones', 'Resistance Bands', 'Wall/Rebounder'],
    space: ['Pitch', 'Garden/Backyard'],
    location: 'Football Pitch',
    strengths: ['Fast acceleration', 'Good passing'],
    weaknesses: ['Weak finishing', 'Poor weak-foot ability'],
    customStrengths: ['Great stamina'],
    customWeaknesses: ['Heading accuracy'],
    skills: [
      { name: 'Ball Control', level: 7, confidence: 8, comment: 'Comfortable under moderate pressure', testResult: '15 juggles in 30s' },
      { name: 'Passing & Vision', level: 8, confidence: 8, comment: 'Good short and medium passes', testResult: '8/10 target passes' },
      { name: 'Dribbling & Agility', level: 7, confidence: 7, comment: 'Fast in 1v1 situations', testResult: '11.2s agility test' },
      { name: 'Shooting & Finishing', level: 5, confidence: 5, comment: 'Struggle with long shots and weak foot', testResult: '4/10 on target' },
      { name: 'Physical & Endurance', level: 8, confidence: 9, comment: 'High work rate throughout 90 mins', testResult: 'Level 11 beep test' }
    ],
    goals: ['Improve weak-foot shooting', 'Become clinical inside the box', 'Master 1v1 dribbling moves']
  });

  const [program, setProgram] = useState<any>(null);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [sessionFeedback, setSessionFeedback] = useState({
    completed: true,
    rating: 'appropriate' as 'easy' | 'appropriate' | 'difficult',
    challengingExercises: [] as string[],
    discomfort: 'None',
    improvementNoticed: 'Better first touch and sharper acceleration'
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
    fetchAssessment();
    fetchProgram();
  }, []);

  const fetchAssessment = async () => {
    try {
      const res = await appFetch(`/api/assessment?userId=${userId}`);
      const data = await res.json();
      if (!data.success) setMessage("Error loading assessment: " + (data.error || "Please try again."));
      if (data.success && data.data) {
        setAssessment(prev => ({ ...prev, ...data.data }));
      }
    } catch {
      setMessage("Error loading assessment. Check your connection and try again.");
    }
  };

  const fetchProgram = async () => {
    try {
      const res = await appFetch(`/api/program?userId=${userId}`);
      const data = await res.json();
      if (data.success && data.data) {
        setProgram(data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAssessmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const res = await appFetch('/api/assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...assessment, userId })
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Assessment saved successfully! Generating your personalized training program...');
        await handleGenerateProgram();
      } else {
        setMessage('Error saving assessment: ' + data.error);
      }
    } catch (err: any) {
      setMessage('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateProgram = async () => {
    setLoading(true);
    try {
      const res = await appFetch('/api/program', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      const data = await res.json();
      if (data.success) {
        setProgram(data.data);
        setActiveTab('program');
        setMessage('Smart Training Program generated successfully based on your DNA!');
      } else {
        setMessage('Error generating program: ' + data.error);
      }
    } catch (err: any) {
      setMessage('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSessionSubmit = async (dayNumber: number) => {
    if (!program) return;
    setLoading(true);
    try {
      const res = await appFetch('/api/session', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          programId: program._id,
          dayNumber,
          feedback: sessionFeedback
        })
      });
      const data = await res.json();
      if (data.success) {
        setProgram(data.data);
        setMessage(`Session Day ${dayNumber} feedback recorded successfully! Program adapted.`);
      } else {
        setMessage('Error submitting session feedback: ' + (data.error || 'Please try again.'));
      }
    } catch (err: any) {
      setMessage('Error submitting session feedback: ' + err.message);
    } finally {
      setLoading(false);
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
            <p className="text-xs text-slate-400">Age {assessment.age} • {assessment.trainingAvailability} days/wk</p>
          </div>
          <button 
            onClick={() => setActiveTab('assessment')}
            className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition border border-slate-700 flex items-center gap-2"
          >
            <Sliders className="w-4 h-4" /> Assessment
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="tab-nav px-6 flex overflow-x-auto gap-2 py-2">
        {[
          { id: 'assessment', label: 'Assessment', icon: User },
          { id: 'program', label: 'Training plan', icon: Calendar },
          { id: 'session', label: 'Session log', icon: Activity },
          { id: 'explanation', label: 'Analysis', icon: Sparkles },
          { id: 'control', label: 'Settings', icon: ShieldAlert },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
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
        {activeTab === "assessment" && <div className="preview-demo"><ExerciseDemo /></div>}
        {message && (
          <div role="status" className={`mb-6 border p-4 rounded-xl flex items-center justify-between gap-3 ${message.toLowerCase().includes("error") ? "notice-error" : "notice-success"}`}>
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
                    <User className="w-5 h-5 text-emerald-400" /> Personal Information & DNA Profile
                  </h2>
                  <p className="text-sm text-slate-400">اضبط ملفك لتخصيص التدريب وفقاً لاحتياجاتك.</p>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-6 py-2.5 rounded-xl font-bold text-sm transition shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center gap-2"
                >
                  {loading ? 'Saving...' : 'Save & Generate Program'} <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">العمر</label>
                  <input
                    type="number"
                    min="1" max="100" required
                    value={assessment.age}
                    onChange={(e) => setAssessment({ ...assessment, age: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">المركز</label>
                  <select
                    value={ar(assessment.position)}
                    onChange={(e) => setAssessment({ ...assessment, position: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {positions.map(p => <option key={ar(p)} value={ar(p)}>{ar(p)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">القدم المفضلة</label>
                  <select
                    value={assessment.preferredFoot}
                    onChange={(e) => setAssessment({ ...assessment, preferredFoot: e.target.value as any })}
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
                    value={ar(assessment.experienceLevel)}
                    onChange={(e) => setAssessment({ ...assessment, experienceLevel: e.target.value as any })}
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

            {/* Strengths & Weaknesses Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Strengths */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-400" /> Strengths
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
                  <ShieldAlert className="w-5 h-5 text-amber-400" /> Weaknesses & Growth Areas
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
                  <Target className="w-5 h-5 text-emerald-400" /> Skill Self-Rating (Subjective Scale 1-10)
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
                          min="1"
                          max="10"
                          value={skill.level}
                          onChange={(e) => {
                            const newSkills = [...assessment.skills];
                            newSkills[index].level = Number(e.target.value);
                            setAssessment({ ...assessment, skills: newSkills });
                          }}
                          className="w-full accent-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">الثقة (١–١٠)</label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={skill.confidence}
                          onChange={(e) => {
                            const newSkills = [...assessment.skills];
                            newSkills[index].confidence = Number(e.target.value);
                            setAssessment({ ...assessment, skills: newSkills });
                          }}
                          className="w-full accent-emerald-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        placeholder="ملاحظة شخصية اختيارية"
                        value={skill.comment || ''}
                        onChange={(e) => {
                          const newSkills = [...assessment.skills];
                          newSkills[index].comment = e.target.value;
                          setAssessment({ ...assessment, skills: newSkills });
                        }}
                        className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="نتيجة اختبار عملي اختيارية"
                        value={skill.testResult || ''}
                        onChange={(e) => {
                          const newSkills = [...assessment.skills];
                          newSkills[index].testResult = e.target.value;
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
                disabled={loading}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-8 py-3 rounded-xl font-bold text-sm transition shadow-lg shadow-emerald-500/20 flex items-center gap-2"
              >
                {loading ? 'Analyzing & Generating...' : 'Save Assessment & Generate Program'} <ArrowRight className="w-4 h-4" />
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
                      <RefreshCw className="w-4 h-4" /> Regenerate Program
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
                    <Sparkles className="w-5 h-5 text-emerald-400" /> Smart Prioritization Analysis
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
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-emerald-400" /> Weekly Training Sessions ({program.sessions?.length || 0})
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    {program.sessions?.map((session: any) => (
                      <button
                        key={session.dayNumber}
                        onClick={() => setSelectedDay(session.dayNumber)}
                        className={`p-4 rounded-xl border text-left transition ${
                          selectedDay === session.dayNumber
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold shadow-lg shadow-emerald-500/20'
                            : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-xs opacity-80">يوم {session.dayNumber}</div>
                        <div className="text-sm font-bold truncate mt-1">{ar(session.focus)}</div>
                        <div className="text-xs mt-2 flex items-center gap-1">
                          {session.completed ? <span className="text-emerald-400">✓ Completed</span> : 'Pending'}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Selected Session Exercises */}
                  {program.sessions?.find((s: any) => s.dayNumber === selectedDay) && (() => {
                    const session = program.sessions.find((s: any) => s.dayNumber === selectedDay);
                    return (
                      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
                        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                          <div>
                            <h4 className="text-xl font-bold text-white">{ar(session.dayName)}</h4>
                            <p className="text-sm text-emerald-400">{ar(session.focus)}</p>
                          </div>
                          <button
                            onClick={() => setActiveTab('session')}
                            className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2"
                          >
                            <Activity className="w-4 h-4" /> Log Session Feedback
                          </button>
                        </div>

                        <div className="space-y-4">
                          {session.exercises.map((ex: any, idx: number) => (
                            <div key={idx} className="bg-slate-950 border border-slate-800 p-5 rounded-xl space-y-3">
                              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-xs font-bold uppercase">{ar(ex.category)}</span>
                                  <h5 className="font-bold text-white text-base">{ar(ex.title)}</h5>
                                </div>
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="bg-slate-900 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-800">Difficulty: {ar(ex.difficulty)}</span>
                                  {ex.sets && <span className="bg-slate-900 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-800">{ex.sets} × {ex.reps}</span>}
                                </div>
                              </div>

                              <p className="text-sm text-slate-300">{ar(ex.description)}</p>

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
                              <ExerciseDemo category={ex.category} title={ex.title} />
                            </div>
                          ))}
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
                  Go to Assessment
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
                    <Activity className="w-5 h-5 text-emerald-400" /> Post-Session Feedback & Dynamic Adaptation
                  </h3>
                  <p className="text-sm text-slate-400">سجّل مجهودك وإكمالك للجلسة لتعديل التدريبات القادمة.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">اختر يوم الجلسة</label>
                    <select
                      value={selectedDay}
                      onChange={(e) => setSelectedDay(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                    >
                      {program.sessions?.map((s: any) => (
                        <option key={s.dayNumber} value={s.dayNumber}>يوم {s.dayNumber}: {ar(s.focus)}</option>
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
                          onClick={() => setSessionFeedback({ ...sessionFeedback, rating: r.id as any })}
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
                    disabled={loading}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-3 rounded-xl font-bold text-sm transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                  >
                    {loading ? 'Submitting & Adapting...' : 'Submit Feedback & Update Program'} <Check className="w-4 h-4" />
                  </button>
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
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
              <div>
                <span className="text-xs uppercase font-bold bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/30">تحليل التدريب الذكي</span>
                <h3 className="text-2xl font-black text-white mt-3">لماذا تناسبك هذه الخطة؟</h3>
                <p className="text-sm text-slate-300 mt-2">
                  صُممت هذه الخطة حسب مركزك الكروي ({ar(assessment.position)}), self-assessed skill levels, identified growth weaknesses, and weekly availability.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-800">
                <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl space-y-3">
                  <h4 className="font-bold text-white text-base flex items-center gap-2">
                    <Target className="w-5 h-5 text-emerald-400" /> Main Priorities
                  </h4>
                  <ul className="space-y-2 text-sm text-slate-300">
                    <li className="flex items-center gap-2">✓ تحسين نقاط الضعف دون الإفراط في التدريب</li>
                    <li className="flex items-center gap-2">✓ الحفاظ على نقاط القوة ({assessment.strengths.map(ar).join('، ')})</li>
                    <li className="flex items-center gap-2">✓ تدريبات تكتيكية تناسب مركزك</li>
                  </ul>
                </div>

                <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl space-y-3">
                  <h4 className="font-bold text-white text-base flex items-center gap-2">
                    <Activity className="w-5 h-5 text-emerald-400" /> Progress Measurement & Reassessment
                  </h4>
                  <p className="text-sm text-slate-300">
                    Progress is measured through post-session feedback, practical test result updates, and confidence tracking. We recommend full reassessment every 4 weeks to adjust training difficulty.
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
                  <ShieldAlert className="w-5 h-5 text-emerald-400" /> Player Control & Program Management
                </h3>
                <p className="text-sm text-slate-400">تحكّم في مسار تطورك الكروي.</p>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-sm">تعديل التقييم والأهداف</h4>
                    <p className="text-xs text-slate-400">حدّث مركزك ونقاط قوتك وضعفك وتقييم مهاراتك في أي وقت.</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('assessment')}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-xl text-xs font-bold transition"
                  >
                    Edit Assessment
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
                    Regenerate Program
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

