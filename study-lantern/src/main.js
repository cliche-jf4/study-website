// Shared Paper-cut Lightbox entry point (?note=<slug>, ?from=a&to=b, ?ssaa=N, ?nosub=1)
// Exposes deterministic window.READY, window.DUR, window.render(t), window.EV, and window.TEXTS(t).
import * as THREE from 'three';
import { Pipe } from './post.js';
import { dispose } from './stage.js';
import { SCENE_BUILDERS } from './motifs.js';
import { clamp, seg, ss } from './motion.js';

const Q = new URLSearchParams(location.search);
const NOTE_SLUG = Q.get('note') || 'bio-01-life-process';
const SSAA = +(Q.get('ssaa') || 2);

const spec = await (await fetch(`./notes/${NOTE_SLUG}.json`)).json();
const FROM = Q.has('from') ? +Q.get('from') : 0;
const TO = Q.has('to') ? +Q.get('to') : spec.dur;
window.DUR = +(TO - FROM).toFixed(3);
window.EV = spec.soundEvents || [];

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(SSAA);
renderer.setSize(1920, 1080, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const pipe = new Pipe(renderer, 1920, 1080, SSAA);

await document.fonts.ready;
await Promise.all([
  document.fonts.load('400 38px "IM Fell English"', 'StudyHub Life Process Hooke'),
]);

const shots = spec.shots;
const live = new Map();

function getShot(i) {
  if (!live.has(i)) {
    const sh = shots[i];
    const builder = SCENE_BUILDERS[sh.sceneType];
    if (!builder) throw new Error(`Unknown sceneType: ${sh.sceneType}`);
    live.set(i, builder(spec, sh));
  }
  return live.get(i);
}

function gc(keep) {
  for (const [i, s] of live) {
    if (!keep.includes(i)) {
      dispose(s.S.scene);
      live.delete(i);
    }
  }
}

function drawShot(i, t, target) {
  const s = getShot(i);
  s.update(t);
  pipe.shot(s.S.scene, s.S.cam, s.post(), target);
  return s.grade();
}

const subEl = document.getElementById('sub');
const subTextEl = subEl.querySelector('.en');
let currentActiveShotIdx = 0;

function renderAt(t) {
  let i = shots.findIndex(sh => t >= sh.t0 && t < sh.t1);
  if (i < 0) i = shots.length - 1;
  currentActiveShotIdx = i;
  const sh = shots[i];
  const tl = t - sh.t0;

  let g;
  let mixB = 0;
  let mode = 0;
  const tr = sh.transition || { type: 'cut', dur: 0 };

  if (i > 0 && tr.type !== 'cut' && tl < tr.dur) {
    drawShot(i - 1, t, pipe.rtA);
    g = drawShot(i, t, pipe.rtB);
    mixB = ss(tl / tr.dur);
    mode = tr.type === 'iris' ? 1 : 0;
    gc([i - 1, i]);
  } else {
    g = drawShot(i, t, pipe.rtA);
    gc([i]);
  }

  const endFade = t > spec.dur - 0.5 ? 1 - ss((t - (spec.dur - 0.5)) / 0.5) : 1;
  const startFade = FROM === 0 ? ss(clamp(t / 0.35)) : 1;

  pipe.final({
    ...g,
    mixB,
    mode,
    fade: (g.fade ?? 1) * startFade * endFade,
  });

  // Framing-aware subtitle positioning (box-framing sits below box bezel; full-bleed sits on dark lower sill)
  if (sh.framing === 'box') subEl.classList.add('box-frame');
  else subEl.classList.remove('box-frame');

  let cue = null;
  let alpha = 0;
  for (const q of spec.narration || []) {
    if (t >= q.t0 && t <= q.t1) {
      cue = q;
      alpha = Math.min(ss(seg(t, q.t0, q.t0 + 0.18)), 1 - ss(seg(t, q.t1 - 0.2, q.t1)));
      break;
    }
  }
  subTextEl.textContent = cue ? cue.sub : '';
  subEl.style.opacity = Q.has('nosub') || !cue ? 0 : alpha;
}

window.render = t => renderAt(FROM + t);

// Contract for core/render/readcheck.mjs: report every active paperTextStrip with full target screen bbox
const _pMin = new THREE.Vector3();
const _pMax = new THREE.Vector3();
window.TEXTS = t => {
  const s = getShot(currentActiveShotIdx);
  const sh = shots[currentActiveShotIdx];
  const tl = t + FROM - sh.t0;
  const tr = sh.transition || { type: 'cut', dur: 0 };
  if (currentActiveShotIdx > 0 && tr.type !== 'cut' && tl < tr.dur) return [];

  s.S.cam.updateMatrixWorld();
  const W = window.innerWidth;
  const H = window.innerHeight;
  const out = [];
  for (let k = 0; k < (s.strips || []).length; k++) {
    const m = s.strips[k];
    if (!m.visible || m.scale.x <= 0.02) continue;
    const sw = m.userData.stripW;
    const shH = m.userData.stripH;
    // Left-anchored strip: origin at left edge (m.position.x), vertical center at m.position.y
    _pMin.set(m.position.x, m.position.y + shH / 2, m.position.z).project(s.S.cam);
    _pMax.set(m.position.x + sw, m.position.y - shH / 2, m.position.z).project(s.S.cam);
    const x0 = (_pMin.x * 0.5 + 0.5) * W;
    const y0 = (-_pMin.y * 0.5 + 0.5) * H;
    const x1 = (_pMax.x * 0.5 + 0.5) * W;
    const y1 = (-_pMax.y * 0.5 + 0.5) * H;
    out.push({
      id: `${sh.id}_strip_${k}`,
      text: m.userData.label,
      x0,
      y0,
      x1,
      y1,
    });
  }
  return out;
};

// Pre-warm initial shot cleanly before signalling READY
getShot(0);
window.READY = true;
