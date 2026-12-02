// Paper-cut Lightbox layers: metric Canvas2D textures -> grain + warm top rim + dark bottom shade ->
// backlit cloudy pulp shader + emissive glow maps + cast shadows + paper text strips + analytic bursts.
import * as THREE from 'three';
import { mulberry, TAU, clamp } from './motion.js';

export const PPM = 4600;   // pixels per metre; keeps sheet build crisp & responsive across batch runs
export const PAPER = '#9a9a9a';
export const PAPER_BASE = new THREE.Color(PAPER).r;

export const tint = (m, hex, k = 1) => m.material.color.set(hex).multiplyScalar(k / PAPER_BASE);

export const cut = (x, fn) => {
  x.save();
  x.globalCompositeOperation = 'destination-out';
  x.fillStyle = '#000';
  x.strokeStyle = '#000';
  fn();
  x.restore();
};

export function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

function makeGrain(n, seed) {
  const c = cv(n, n);
  const x = c.getContext('2d');
  const R = mulberry(seed);
  const img = x.createImageData(n, n);
  const d = img.data;
  for (let i = 0; i < n * n; i++) {
    const v = R();
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v < 0.5 ? 0 : 255;
    d[i * 4 + 3] = Math.abs(v - 0.5) * 32;
  }
  x.putImageData(img, 0, 0);
  x.lineCap = 'round';
  for (let i = 0; i < n * 1.4; i++) {
    const px = R() * n;
    const py = R() * n;
    const a = R() * TAU;
    const l = 5 + R() * 22;
    x.strokeStyle = R() < 0.5 ? 'rgba(40,30,20,0.10)' : 'rgba(255,255,255,0.16)';
    x.lineWidth = 0.5 + R() * 0.8;
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(
      px + Math.cos(a + 0.5) * l * 0.5,
      py + Math.sin(a + 0.5) * l * 0.5,
      px + Math.cos(a) * l,
      py + Math.sin(a) * l
    );
    x.stroke();
  }
  return c;
}

export const GRAIN = makeGrain(512, 11);

function makeCloud(n, seed) {
  const R = mulberry(seed);
  const c = cv(n, n);
  const x = c.getContext('2d');
  x.fillStyle = '#808080';
  x.fillRect(0, 0, n, n);
  for (const [cnt, rmin, rmax, a] of [[55, 42, 120, 0.22], [240, 12, 40, 0.16], [850, 3, 10, 0.12]]) {
    for (let i = 0; i < cnt; i++) {
      const px = R() * n;
      const py = R() * n;
      const r = rmin + R() * (rmax - rmin);
      const v = R() < 0.5 ? 0 : 255;
      for (const ox of [-n, 0, n]) {
        for (const oy of [-n, 0, n]) {
          const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r);
          g.addColorStop(0, `rgba(${v},${v},${v},${a})`);
          g.addColorStop(1, `rgba(${v},${v},${v},0)`);
          x.fillStyle = g;
          x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2);
        }
      }
    }
  }
  x.lineCap = 'round';
  for (let i = 0; i < n * 1.8; i++) {
    const px = R() * n;
    const py = R() * n;
    const a = R() * TAU;
    const l = 6 + R() * 28;
    x.strokeStyle = `rgba(255,255,255,${0.05 + R() * 0.12})`;
    x.lineWidth = 0.6 + R();
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(
      px + Math.cos(a + 0.6) * l * 0.5,
      py + Math.sin(a + 0.6) * l * 0.5,
      px + Math.cos(a) * l,
      py + Math.sin(a) * l
    );
    x.stroke();
  }
  return c;
}

let cloudTex = null;
export function CLOUD() {
  if (!cloudTex) {
    cloudTex = new THREE.CanvasTexture(makeCloud(512, 3));
    cloudTex.wrapS = cloudTex.wrapT = THREE.RepeatWrapping;
  }
  return cloudTex;
}

export function paint(w, h, draw, ppm = PPM) {
  const c = cv(w * ppm, h * ppm);
  const x = c.getContext('2d');
  x.setTransform(ppm, 0, 0, -ppm, c.width / 2, c.height / 2);
  draw(x, ppm);
  x.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}

export function drawText(x, s, px, py, size, font, o = {}) {
  x.save();
  x.translate(px, py);
  x.scale(0.001, -0.001);
  if (o.rot) x.rotate(o.rot);
  x.font = `${o.weight || ''} ${size * 1000}px ${font}`.trim();
  x.textAlign = o.align || 'center';
  x.textBaseline = o.base || 'middle';
  x.fillStyle = o.fill || '#000';
  x.fillText(s, 0, 0);
  if (o.stroke) {
    x.lineWidth = o.stroke * 1000;
    x.strokeStyle = o.fill;
    x.stroke();
  }
  x.restore();
}

export function finish(c, o = {}) {
  const x = c.getContext('2d');
  const W = c.width;
  const H = c.height;
  if (o.grain !== false) {
    x.save();
    x.globalCompositeOperation = 'source-atop';
    x.globalAlpha = o.grainA ?? 0.9;
    x.fillStyle = x.createPattern(GRAIN, 'repeat');
    x.fillRect(0, 0, W, H);
    x.restore();
  }
  const band = (dy, col, blur) => {
    const t = cv(W, H);
    const y = t.getContext('2d');
    y.drawImage(c, 0, 0);
    y.globalCompositeOperation = 'destination-out';
    y.drawImage(c, 0, dy);
    y.globalCompositeOperation = 'source-in';
    y.fillStyle = col;
    y.fillRect(0, 0, W, H);
    x.save();
    x.globalCompositeOperation = 'source-atop';
    if (blur) x.filter = `blur(${blur}px)`;
    x.drawImage(t, 0, 0);
    x.restore();
  };
  if (o.rim !== 0) band(o.rimPx ?? 3, o.rimCol || `rgba(255,236,200,${o.rim ?? 0.36})`, 0.6);
  if (o.under !== 0) band(-(o.underPx ?? 3), `rgba(0,0,0,${o.under ?? 0.28})`, 0.8);
  return c;
}

export function tex(c, o = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

export function paperMat(map, U, o = {}) {
  const m = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.5,
    alphaToCoverage: true,
    roughness: o.rough ?? 0.92,
    metalness: o.metal ?? 0,
    side: THREE.FrontSide,
    emissive: o.emissiveMap ? new THREE.Color(o.glowCol || '#ffffff') : new THREE.Color(0),
    emissiveMap: o.emissiveMap || null,
    emissiveIntensity: o.glow ?? 0,
  });
  if (o.color) m.color.set(o.color);
  const own = {
    uTrans: { value: o.trans ?? 0.25 },
    uGlowLit: { value: 1 },
    tCloud: { value: CLOUD() },
    uCloudS: { value: o.cloudS ?? 9 },
    uClip: { value: new THREE.Vector4(0, 0, 100, 0) },
    uBoxClip: { value: new THREE.Vector4(10, 10, 0, 0) }, // halfW, halfH, cx, enabled(>0.5)
  };
  m.userData.u = own;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = 'varying vec3 vWP;\n' +
      s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = 'varying vec3 vWP; uniform vec3 uLight, uLightCol; uniform float uLightR, uLit, uTrans, uGlowLit, uCloudS, uFloor; uniform sampler2D tCloud; uniform vec4 uClip, uBoxClip;\n' +
      s.fragmentShader
        .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
          {
            float cd = length(vWP.xy - uClip.xy) - uClip.z;
            if (uClip.w < .5 ? cd > 0. : cd < 0.) discard;
            if (uBoxClip.w > .5) {
              if (abs(vWP.x - uBoxClip.z) > uBoxClip.x || abs(vWP.y) > uBoxClip.y) discard;
            }
          }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance *= uGlowLit;
          {
            float d = length(vWP.xy - uLight.xy);
            float fall = mix(uFloor, 1., exp(-d * d / (uLightR * uLightR)));
            float g = texture2D(tCloud, vMapUv * uCloudS).r;
            totalEmissiveRadiance += diffuseColor.rgb * uLightCol * (uTrans * uLit * fall * (.35 + 1.3 * g));
          }`);
  };
  m.customProgramCacheKey = () => 'studyPaper' + (o.emissiveMap ? 'g' : '');
  return m;
}

const depthCache = new Map();
function depthMat(map) {
  if (!depthCache.has(map.uuid)) {
    depthCache.set(map.uuid, new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    }));
  }
  return depthCache.get(map.uuid);
}

export function sheet(o) {
  const ppm = o.ppm || PPM;
  const c = finish(paint(o.w, o.h, o.draw, ppm), o.finish || {});
  const map = tex(c);
  let emissiveMap = null;
  if (o.glowDraw) {
    emissiveMap = tex(paint(o.w, o.h, o.glowDraw, ppm * (o.glowRes ?? 0.6)));
  }
  const mat = paperMat(map, o.U, { ...o, emissiveMap });
  const geo = new THREE.PlaneGeometry(o.w, o.h);
  geo.translate(-(o.ax || 0), -(o.ay || 0), 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = o.shadow ?? true;
  mesh.receiveShadow = o.recv ?? true;
  mesh.customDepthMaterial = depthMat(map);
  mesh.position.set((o.x || 0) + (o.ax || 0), (o.y || 0) + (o.ay || 0), o.z || 0);
  mesh.userData = { canvas: c, map };
  return mesh;
}

export function skyPanel(o) {
  const c = paint(o.w, o.h, (x, k) => {
    const g = x.createLinearGradient(0, o.h / 2, 0, -o.h / 2);
    o.stops.forEach(([p, col]) => g.addColorStop(p, col));
    x.fillStyle = g;
    x.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
    if (o.extra) o.extra(x, k);
    if (o.motes) {
      const R = mulberry(o.seed || 7);
      for (let i = 0; i < o.motes; i++) {
        const px = (R() - 0.5) * o.w;
        const py = (R() - 0.5) * o.h;
        const r = (0.4 + R() * R() * 1.4) / k;
        const a = 0.14 + R() * 0.36;
        x.fillStyle = `rgba(255,244,216,${a})`;
        x.beginPath();
        x.arc(px, py, r, 0, TAU);
        x.fill();
      }
    }
  }, o.ppm || 1400);
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = ctx.createPattern(GRAIN, 'repeat');
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.restore();
  const mat = new THREE.MeshBasicMaterial({
    map: tex(c),
    color: new THREE.Color(1, 1, 1).multiplyScalar(o.gain ?? 1),
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), mat);
  mesh.position.set(o.x || 0, o.y || 0, o.z ?? -0.145);
  mesh.userData.base = o.gain ?? 1;
  mesh.userData.mat = mat;
  return mesh;
}

// Cut-paper text strip anchored on left edge so growing horizontally never squashes glyphs.
export function paperTextStrip(o) {
  const w = o.w ?? 0.14;
  const h = o.h ?? 0.016;
  const fillBg = o.bg ?? '#a8946e';
  const accent = o.accent ?? '#c94a3d';
  const ink = o.ink ?? '#14100c';
  const badge = o.badge ?? '';
  const font = o.font ?? '"IM Fell English", Georgia, serif';
  const mesh = sheet({
    U: o.U,
    w,
    h,
    x: o.x ?? 0,
    y: o.y ?? 0,
    z: o.z ?? -0.04,
    ax: -w / 2,
    trans: o.trans ?? 0.02,
    rough: 0.98,
    shadow: false,
    recv: false,
    ppm: 10000,
    finish: { rim: 0.15, under: 0.18 },
    draw: c => {
      c.fillStyle = fillBg;
      c.beginPath();
      c.moveTo(-w / 2, -h / 2);
      c.lineTo(w / 2 - h * 0.24, -h / 2);
      c.lineTo(w / 2, 0);
      c.lineTo(w / 2 - h * 0.24, h / 2);
      c.lineTo(-w / 2, h / 2);
      c.closePath();
      c.fill();
      let tx = -w / 2 + h * 0.35;
      if (badge) {
        c.fillStyle = accent;
        c.fillRect(-w / 2 + h * 0.22, -h * 0.32, h * 0.64, h * 0.64);
        drawText(c, badge, -w / 2 + h * 0.54, -h * 0.02, h * 0.42, font, { fill: '#f8ebd2', weight: 700 });
        tx = -w / 2 + h * 1.08;
      }
      drawText(c, o.label, tx, -h * 0.03, o.fontSize ?? h * 0.52, font, {
        fill: ink,
        weight: 600,
        align: 'left',
      });
    },
  });
  mesh.userData.stripW = w;
  mesh.userData.stripH = h;
  mesh.userData.label = o.label;
  mesh.userData.reveal = k => {
    k = clamp(k, 0.0001, 1);
    mesh.scale.x = k;
    mesh.material.map.repeat.x = k;
    mesh.visible = k > 0.01;
  };
  return mesh;
}

// Analytic soft glow (zero square texture edges)
export function analyticBurst(w, h, col = '#ffc87a') {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({
      uniforms: { col: { value: new THREE.Color(col) }, k: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vUv; uniform vec3 col; uniform float k; void main(){ vec2 d = (vUv - vec2(.5, .5)) * 2.0; float a = pow(max(0., 1. - length(d)), 2.4); gl_FragColor = vec4(col * a * k, 1.); }',
    })
  );
  mesh.renderOrder = 10;
  mesh.userData.set = k => { mesh.material.uniforms.k.value = k; };
  return mesh;
}
