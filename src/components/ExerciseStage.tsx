"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Pause, Play, RotateCcw } from "lucide-react";

const MODEL = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/models/player.glb`;
let model: Promise<GLTF> | null = null;
function loadModel() {
  model ??= new GLTFLoader().loadAsync(MODEL).catch(error => { model = null; throw error; });
  return model;
}

type View = { target: [number, number, number]; position: [number, number, number] };
// The player faces +Z. Floor exercises are framed from the side, strikes a little wider.
const standing: View = { target: [0, 0.9, 0.1], position: [2.1, 1.45, 3.5] };
const floor: View = { target: [0, 0.3, 0], position: [3.1, 1.1, 1.0] };
const strike: View = { target: [0, 0.8, 0.3], position: [3.6, 1.6, 2.9] };
const views: Record<string, View> = {
  plank: floor, bridge: floor,
  pass: strike, pass_left: strike, wall_pass: strike, shot: strike, shot_left: strike, touch_shot: strike, cone_weave: strike,
};

type Stage = { play: (clip: string) => boolean; reset: () => void; speed: (value: number) => void; dispose: () => void };

function createStage(host: HTMLElement, gltf: GLTF): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.domElement.style.display = "block";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;

  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x24362c, 1.8));
  const sun = new THREE.DirectionalLight(0xffffff, 2.6);
  sun.position.set(2.5, 5, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5 });
  scene.add(sun);
  const groundGeometry = new THREE.CircleGeometry(2.6, 64);
  const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x1f4a30, roughness: 1 });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const player = gltf.scene;
  player.traverse(node => {
    if (node instanceof THREE.Mesh) { node.castShadow = true; node.frustumCulled = false; }
  });
  scene.add(player);

  const mixer = new THREE.AnimationMixer(player);
  let view = standing;
  const reset = () => {
    controls.target.set(...view.target);
    // Step back on narrow screens so the whole body stays visible.
    const distance = Math.max(1, 1.05 / camera.aspect);
    camera.position.set(...view.position).sub(controls.target).multiplyScalar(distance).add(controls.target);
    controls.update();
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    reset();
  };
  const sizes = new ResizeObserver(resize);
  sizes.observe(host);

  let last = performance.now();
  const frame = (now: number) => {
    mixer.update(Math.min((now - last) / 1000, 0.1));
    last = now;
    controls.update();
    renderer.render(scene, camera);
  };
  const visible = new IntersectionObserver(([entry]) => {
    last = performance.now();
    renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
  });
  visible.observe(host);

  return {
    play(name) {
      const clip = THREE.AnimationClip.findByName(gltf.animations, name);
      if (!clip) return false;
      mixer.stopAllAction();
      mixer.clipAction(clip).reset().play();
      view = views[name] ?? standing;
      reset();
      return true;
    },
    reset,
    speed(value) { mixer.timeScale = value; },
    dispose() {
      sizes.disconnect();
      visible.disconnect();
      renderer.setAnimationLoop(null);
      mixer.stopAllAction();
      mixer.uncacheRoot(player);
      scene.remove(player);
      controls.dispose();
      groundGeometry.dispose();
      groundMaterial.dispose();
      sun.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export default function ExerciseStage({ animation, title }: { animation?: string; title: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    let live = true;
    let created: Stage | null = null;
    loadModel().then(gltf => {
      if (!live || !host.current) return;
      created = createStage(host.current, gltf);
      setStage(created);
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; created?.dispose(); };
  }, []);

  useEffect(() => { if (animation) stage?.play(animation); }, [stage, animation]);
  useEffect(() => { stage?.speed(playing ? (slow ? 0.4 : 1) : 0); }, [stage, playing, slow]);

  const control = "bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-bold flex items-center gap-1.5";
  return (
    <figure className="exercise-stage" aria-label={`عرض ثلاثي الأبعاد: ${title}`}>
      <div ref={host} className="exercise-stage-canvas">
        {!stage && <p className="exercise-stage-note" role="status">{failed ? "تعذر عرض الشخصية ثلاثية الأبعاد على هذا الجهاز. اتبع خطوات التنفيذ المكتوبة." : "جارٍ تحميل الشخصية..."}</p>}
      </div>
      <figcaption>
        <strong>{title}</strong>
        {stage && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={control} onClick={() => setPlaying(!playing)}>
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {playing ? "إيقاف" : "تشغيل"}
            </button>
            <button type="button" className={control} aria-pressed={slow} onClick={() => setSlow(!slow)}>{slow ? "سرعة عادية" : "حركة بطيئة"}</button>
            <button type="button" className={control} onClick={() => stage.reset()}><RotateCcw className="w-4 h-4" /> إعادة الزاوية</button>
          </div>
        )}
        <span>اسحب على الشخصية لتغيير زاوية المشاهدة.</span>
      </figcaption>
    </figure>
  );
}
