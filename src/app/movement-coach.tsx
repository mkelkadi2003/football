"use client";

import { useEffect, useRef, useState } from "react";

type Motion = "warmup" | "passing" | "receive" | "agility" | "running" | "stretch";
type Vec = { x: number; y: number; z: number };
type Point = { x: number; y: number; depth: number; scale: number };

const motions: Record<Motion, { label: string; steps: string[] }> = {
  warmup: { label: "الإحماء الحركي", steps: ["قف باستقامة واترك مساحة حولك.", "ارفع ركبة بالتبادل مع تحريك الذراع المقابلة.", "ابدأ ببطء وزد الإيقاع تدريجياً."] },
  passing: { label: "تمرير الكرة", steps: ["ضع قدم الارتكاز بجانب الكرة.", "مرر بباطن القدم مع توجيه الجسم نحو الهدف.", "أعد القدم إلى وضع الاستعداد وكرر الحركة."] },
  receive: { label: "الاستلام وتغيير الاتجاه", steps: ["تحرك خطوة نحو الكرة وافتح جسمك للجهة المطلوبة.", "استقبل الكرة بقدمك ووجّه اللمسة الأولى جانباً.", "تحرك خلف الكرة واستعد للتمريرة التالية."] },
  agility: { label: "تغيير الاتجاه", steps: ["اثنِ الركبتين قليلاً وحافظ على توازنك.", "خذ خطوات جانبية سريعة في الاتجاهين.", "حافظ على التحكم قبل زيادة السرعة."] },
  running: { label: "الانطلاق السريع", steps: ["مِل بجسمك قليلاً إلى الأمام.", "حرّك الذراعين بالتبادل مع الساقين.", "ادفع الأرض بقدمك وحافظ على إيقاع متزن."] },
  stretch: { label: "التمدد والاستشفاء", steps: ["خذ خطوة واسعة إلى الأمام.", "اثنِ الركبة الأمامية بلطف مع ثبات الجذع.", "تنفّس بهدوء وتوقف إذا شعرت بألم."] },
};

export function motionForExercise(category: string, title: string): Motion {
  if (category === "warm-up") return "warmup";
  if (category === "cool-down") return "stretch";
  if (/agility|ladder/i.test(title)) return "agility";
  if (category === "position-specific" || /first touch|rebound/i.test(title)) return "receive";
  if (category === "physical") return "running";
  return "passing";
}

const vec = (x: number, y: number, z: number): Vec => ({ x, y, z });
const add = (a: Vec, b: Vec): Vec => vec(a.x + b.x, a.y + b.y, a.z + b.z);
const limb = (origin: Vec, length: number, forward: number, side = 0): Vec =>
  add(origin, vec(length * Math.sin(side), -length * Math.cos(forward) * Math.cos(side), length * Math.sin(forward) * Math.cos(side)));

function drawAvatar(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, motion: Motion) {
  const ratio = Math.min(width / 440, height / 270);
  const angle = 0.58;
  const sin = Math.sin, cos = Math.cos;
  function project(p: Vec): Point {
    const x = p.x * cos(angle) + p.z * sin(angle);
    const z = -p.x * sin(angle) + p.z * cos(angle);
    const perspective = 5 / (5 - z);
    const scale = 108 * ratio * perspective;
    return { x: width * .5 + x * scale, y: height * .88 - p.y * scale, depth: z, scale };
  }
  ctx.clearRect(0, 0, width, height);
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#142b31"); bg.addColorStop(1, "#0d1a20");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#82b7a52b"; ctx.lineWidth = 1;
  function line(a: Vec, b: Vec) {
    const p = project(a), q = project(b);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
  for (let i = -7; i <= 7; i++) {
    line(vec(i * .4, 0, -3), vec(i * .4, 0, 2));
    line(vec(-2.8, 0, i * .4), vec(2.8, 0, i * .4));
  }
  const phase = time * Math.PI * 2;
  const wave = sin(phase);
  let shift = 0, hipY = .94, lean = .08;
  let left = 0, right = 0, kneeL = .08, kneeR = .08, armL = 0, armR = 0, spread = .05;
  if (motion === "warmup" || motion === "running") {
    const amplitude = motion === "running" ? .95 : .72;
    left = wave * amplitude; right = -wave * amplitude;
    kneeL = .15 + Math.max(0, -cos(phase)) * .85;
    kneeR = .15 + Math.max(0, cos(phase)) * .85;
    armL = -left * .9; armR = -right * .9;
    lean = motion === "running" ? .28 : .12;
    hipY = .86 + .025 * Math.abs(cos(phase));
  } else if (motion === "passing") {
    const kick = Math.max(0, sin(phase));
    right = -.38 * Math.max(0, -cos(phase)) + 1.12 * kick;
    kneeR = .12 + .7 * Math.max(0, -cos(phase));
    left = .04; kneeL = .12; armL = .24 * kick; armR = -.25 * kick;
    lean = .13; hipY = .92;
  } else if (motion === "receive") {
    const touch = .5 - .5 * cos(phase);
    shift = .24 * touch; hipY = .88; lean = .18;
    left = -.15; right = .62 * touch; kneeL = .2; kneeR = .18 + .28 * (1 - touch);
    armL = .25 * touch; armR = -.2 * touch; spread = .13;
  } else if (motion === "agility") {
    shift = .53 * wave; hipY = .79; lean = .19;
    left = .12; right = -.12; kneeL = .42; kneeR = .42;
    spread = .22 + .18 * Math.abs(wave); armL = -.14; armR = .14;
  } else {
    const lunge = .5 - .5 * cos(phase * .5);
    left = .15 + .72 * lunge; right = -.12 - .5 * lunge;
    kneeL = .12 + .95 * lunge; kneeR = .1 + .2 * lunge;
    hipY = .94 - .24 * lunge; lean = .1 + .1 * lunge;
    armL = .15; armR = .15;
  }

  const hip = vec(shift, hipY, 0);
  const shoulder = add(hip, vec(0, .48 * cos(lean), .48 * sin(lean)));
  const head = add(shoulder, vec(0, .22, .035));
  const objects: { depth: number; draw: () => void }[] = [];
  function capsule(a: Vec, b: Vec, radius: number, color: string, dark: string) {
    const p = project(a), q = project(b);
    objects.push({ depth: (p.depth + q.depth) / 2, draw: () => {
      const r = radius * (p.scale + q.scale) / 2;
      const g = ctx.createLinearGradient(p.x - r, p.y - r, p.x + r, p.y + r);
      g.addColorStop(0, color); g.addColorStop(1, dark);
      ctx.strokeStyle = g; ctx.lineWidth = r * 2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    } });
  }
  function sphere(p: Vec, radius: number, light: string, dark: string) {
    const q = project(p), r = radius * q.scale;
    objects.push({ depth: q.depth + .01, draw: () => {
      const g = ctx.createRadialGradient(q.x - r * .35, q.y - r * .4, r * .1, q.x, q.y, r);
      g.addColorStop(0, light); g.addColorStop(1, dark);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.fill();
    } });
  }
  const shadow = project(vec(shift, 0, 0));
  ctx.fillStyle = "#0005"; ctx.beginPath();
  ctx.ellipse(shadow.x, shadow.y + 3 * ratio, 42 * ratio, 10 * ratio, 0, 0, Math.PI * 2); ctx.fill();
  for (const side of [-1, 1]) {
    const isLeft = side < 0;
    const h = add(hip, vec(side * .105, 0, 0));
    const f = isLeft ? left : right, k = isLeft ? kneeL : kneeR;
    const knee = limb(h, .43, f, side * spread);
    const ankle = limb(knee, .42, f - k, side * spread);
    const foot = add(ankle, vec(0, -.035, .17));
    capsule(h, knee, .083, "#66847a", "#293c39");
    const shortEnd = add(h, vec((knee.x - h.x) * .57, (knee.y - h.y) * .57, (knee.z - h.z) * .57));
    capsule(h, shortEnd, .105, "#354b52", "#17272f");
    capsule(knee, ankle, .052, "#d2e6d6", "#6d8b83");
    capsule(ankle, foot, .061, "#c0ff75", "#426326");
    const sh = add(shoulder, vec(side * .22, -.025, 0));
    const af = isLeft ? armL : armR;
    const elbow = limb(sh, .29, af - .12, side * .18);
    const wrist = limb(elbow, .27, af + .5, side * .12);
    capsule(sh, elbow, .065, "#c28b67", "#694635");
    capsule(sh, add(sh, vec((elbow.x-sh.x)*.36, (elbow.y-sh.y)*.36, (elbow.z-sh.z)*.36)), .085, "#b8ff65", "#598b30");
    capsule(elbow, wrist, .047, "#d7a17c", "#77513c");
    sphere(wrist, .054, "#e1ab86", "#78503d");
  }
  capsule(hip, shoulder, .185, "#b1ff61", "#477b28");
  capsule(shoulder, add(shoulder, vec(0, .11, .01)), .065, "#d7a17c", "#78503d");
  sphere(head, .133, "#dfa47c", "#754b35");
  sphere(add(head, vec(0, .09, -.025)), .097, "#35413f", "#1c2426");
  if (motion === "receive") {
    const touch = .5 - .5 * cos(phase);
    sphere(vec(.17 + .35 * touch, .105, .7 - .3 * touch), .105, "#f5f6e9", "#82968e");
  }
  if (motion === "passing") {
    sphere(vec(.17, .105, .42), .105, "#f5f6e9", "#82968e");
  }
  objects.sort((a, b) => a.depth - b.depth).forEach(o => o.draw());
}

export default function MovementCoach({ initialMotion = "warmup", compact = false }: { initialMotion?: Motion; compact?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  const [motion, setMotion] = useState<Motion>(initialMotion);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let frame = 0, last = 0;
    const render = (now: number) => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) { frame = requestAnimationFrame(render); return; }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (playing && last) clock.current += Math.min((now - last) / 1000, .05) * speed;
      last = now;
      drawAvatar(ctx, w, h, clock.current, motion);
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [motion, playing, speed]);

  return <section className="movement-coach" aria-label="شرح الحركة بالشخصية المجسمة">
    <div className="coach-heading"><strong>مدرب الحركة المجسم</strong><span>عرض توضيحي</span></div>
    <canvas ref={canvas} className="coach-canvas" role="img" aria-label={`عرض حركي ثلاثي الأبعاد: ${motions[motion].label}`} />
    <div className="coach-controls">
      {!compact && <select aria-label="نوع الحركة" value={motion} onChange={e => { setMotion(e.target.value as Motion); clock.current = 0; }}>
        {Object.entries(motions).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
      </select>}
      <button type="button" onClick={() => setPlaying(!playing)}>{playing ? "إيقاف مؤقت" : "تشغيل"}</button>
      <select aria-label="سرعة العرض" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
        <option value={.5}>سرعة 0.5×</option><option value={1}>سرعة 1×</option><option value={1.5}>سرعة 1.5×</option>
      </select>
    </div>
    <ol className="coach-steps">{motions[motion].steps.map(step => <li key={step}>{step}</li>)}</ol>
    <p className="coach-note">محاكاة تعليمية مبسطة. نفّذ الحركة بهدوء ووفق قدرتك.</p>
  </section>;
}
export function ExerciseDemo({ category = "warm-up", title = "" }: { category?: string; title?: string }) {
  const [open, setOpen] = useState(false);
  return <details className="coach-details" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>شاهد شرح الحركة بالشخصية المجسمة</summary>
    {open && <MovementCoach initialMotion={motionForExercise(category, title)} />}
  </details>;
}
