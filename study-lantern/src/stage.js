// Lightbox stage + real-world keepsake wooden shadow box & dark study desk environment
import * as THREE from 'three';
import { vnoise, mulberry, TAU } from './motion.js';
import { cv, tex, paint, drawText } from './paper.js';

export const CAVITY_W = 0.56;
export const CAVITY_H = 0.33;
export const CAVITY_D = 0.16;

export function stage(o = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(o.bg || '#03050a');
  const U = {
    uLight: { value: new THREE.Vector3(...(o.light || [0, 0.04, -0.12])) },
    uLightR: { value: o.lightR ?? 0.17 },
    uLightCol: { value: new THREE.Color(o.lightCol || '#ffcf88') },
    uLit: { value: 1 },
    uFloor: { value: o.floor ?? 0.24 },
  };
  const cam = new THREE.PerspectiveCamera(o.fov ?? 26, 16 / 9, 0.01, 20);
  const key = new THREE.SpotLight(o.keyCol || '#ffeedd', o.key ?? 2.3, 0, o.keyAngle ?? 0.78, 1, 0);
  key.position.set(...(o.keyPos || [0, 0.34, 0.28]));
  key.target.position.set(...(o.keyTarget || [0, -0.03, -0.08]));
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0;
  key.shadow.radius = o.shadowR ?? 10;
  key.shadow.blurSamples = 18;
  key.shadow.camera.near = 0.05;
  key.shadow.camera.far = 3;
  scene.add(key, key.target);

  const amb = new THREE.AmbientLight(o.ambCol || '#9fb0d8', o.amb ?? 0.48);
  scene.add(amb);

  const layers = [];
  return {
    scene,
    U,
    cam,
    key,
    amb,
    layers,
    base: { key: o.key ?? 2.3, amb: o.amb ?? 0.48 },
    add(...ms) {
      for (const m of ms) {
        scene.add(m);
        if (m.material?.userData?.u) layers.push(m);
      }
      return ms[0];
    },
  };
}

// Physical keepsake wooden lightbox (0.56 x 0.33 m cavity) on a dark study desk with spill light
export function addShadowBoxAndDesk(S, o = {}) {
  const grp = new THREE.Group();
  const cw = CAVITY_W;
  const ch = CAVITY_H;
  const cd = CAVITY_D;
  const wallT = 0.024;
  const outerW = cw + wallT * 2;
  const outerH = ch + wallT * 2;

  // Wood texture for walnut box housing
  const wc = cv(512, 512);
  const wx = wc.getContext('2d');
  wx.fillStyle = '#332016';
  wx.fillRect(0, 0, 512, 512);
  const R = mulberry(42);
  for (let i = 0; i < 240; i++) {
    const y = R() * 512;
    wx.strokeStyle = R() < 0.5 ? 'rgba(20,10,6,0.28)' : 'rgba(92,56,34,0.18)';
    wx.lineWidth = 1 + R() * 2.5;
    wx.beginPath();
    wx.moveTo(0, y);
    wx.bezierCurveTo(170, y + (R() - 0.5) * 14, 340, y + (R() - 0.5) * 14, 512, y + (R() - 0.5) * 8);
    wx.stroke();
  }
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex(wc),
    roughness: 0.68,
    metalness: 0.04,
  });
  const blackVelvet = new THREE.MeshStandardMaterial({
    color: '#090b10',
    roughness: 0.96,
    metalness: 0.0,
  });

  // Outer frame pieces (top, bottom, left, right)
  const topB = new THREE.Mesh(new THREE.BoxGeometry(outerW, wallT, cd + 0.015), woodMat);
  topB.position.set(0, ch / 2 + wallT / 2, -cd / 2 + 0.004);
  const botB = new THREE.Mesh(new THREE.BoxGeometry(outerW, wallT, cd + 0.015), woodMat);
  botB.position.set(0, -ch / 2 - wallT / 2, -cd / 2 + 0.004);
  const leftB = new THREE.Mesh(new THREE.BoxGeometry(wallT, ch, cd + 0.015), woodMat);
  leftB.position.set(-cw / 2 - wallT / 2, 0, -cd / 2 + 0.004);
  const rightB = new THREE.Mesh(new THREE.BoxGeometry(wallT, ch, cd + 0.015), woodMat);
  rightB.position.set(cw / 2 + wallT / 2, 0, -cd / 2 + 0.004);
  const backB = new THREE.Mesh(new THREE.BoxGeometry(outerW, outerH, 0.014), woodMat);
  backB.position.set(0, 0, -cd - 0.003);

  // Inner black velvet lining strips
  const inT = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd), blackVelvet);
  inT.rotation.x = Math.PI / 2;
  inT.position.set(0, ch / 2 - 0.0005, -cd / 2);
  const inB = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd), blackVelvet);
  inB.rotation.x = -Math.PI / 2;
  inB.position.set(0, -ch / 2 + 0.0005, -cd / 2);
  const inL = new THREE.Mesh(new THREE.PlaneGeometry(cd, ch), blackVelvet);
  inL.rotation.y = Math.PI / 2;
  inL.position.set(-cw / 2 + 0.0005, 0, -cd / 2);
  const inR = new THREE.Mesh(new THREE.PlaneGeometry(cd, ch), blackVelvet);
  inR.rotation.y = -Math.PI / 2;
  inR.position.set(cw / 2 - 0.0005, 0, -cd / 2);

  // Brass corner toggle switch on bottom right wood bezel (no glow wash)
  const brass = new THREE.MeshStandardMaterial({ color: '#c49a52', roughness: 0.35, metalness: 0.72 });
  const swPlate = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.009, 0.003), brass);
  swPlate.position.set(cw / 2 - 0.018, -ch / 2 - wallT * 0.5, 0.012);
  const swKnob = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.005, 0.008), brass);
  swKnob.position.set(cw / 2 - 0.018, -ch / 2 - wallT * 0.5, 0.016);

  // Dark study desk underneath the wooden lamp
  const dc = cv(1024, 512);
  const dx = dc.getContext('2d');
  dx.fillStyle = '#111014';
  dx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 320; i++) {
    const y = R() * 512;
    dx.strokeStyle = R() < 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(56,44,36,0.12)';
    dx.lineWidth = 1 + R() * 2;
    dx.beginPath();
    dx.moveTo(0, y);
    dx.lineTo(1024, y + (R() - 0.5) * 6);
    dx.stroke();
  }
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.1),
    new THREE.MeshStandardMaterial({ map: tex(dc), roughness: 0.85, metalness: 0.04 })
  );
  desk.rotation.x = -Math.PI / 2 + 0.01;
  desk.position.set(0, -ch / 2 - wallT - 0.001, 0.14);
  desk.receiveShadow = true;

  // Open paper revision notebook on desk corner catching warm box spill light
  const nbCanvas = paint(0.24, 0.18, x => {
    x.fillStyle = '#241e1a';
    x.fillRect(-0.12, -0.09, 0.24, 0.18);
    x.fillStyle = '#cfc3aa';
    x.fillRect(-0.112, -0.082, 0.108, 0.164);
    x.fillRect(0.004, -0.082, 0.108, 0.164);
    x.strokeStyle = 'rgba(40,35,30,0.25)';
    x.lineWidth = 0.0008;
    for (let i = 0; i < 9; i++) {
      const yy = 0.055 - i * 0.015;
      x.beginPath(); x.moveTo(-0.1, yy); x.lineTo(-0.015, yy); x.stroke();
      x.beginPath(); x.moveTo(0.015, yy); x.lineTo(0.1, yy); x.stroke();
    }
    if (o.notebookTag) {
      drawText(x, o.notebookTag, 0.058, 0.068, 0.01, '"IM Fell English", serif', { fill: '#3a2d24', weight: 600 });
    }
  }, 1800);
  const notebook = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.18),
    new THREE.MeshStandardMaterial({ map: tex(nbCanvas), roughness: 0.9 })
  );
  notebook.rotation.x = -Math.PI / 2 + 0.01;
  notebook.rotation.z = -0.14;
  notebook.position.set(0.27, -ch / 2 - wallT + 0.002, 0.13);

  // Warm spill point light from the front cavity onto the wooden sill & desk
  const spillLight = new THREE.PointLight(o.spillCol || '#ffbe68', 0, 1.2, 1.6);
  spillLight.position.set(0, 0.01, 0.16);

  grp.add(topB, botB, leftB, rightB, backB, inT, inB, inL, inR, swPlate, swKnob, desk, notebook, spillLight);
  S.scene.add(grp);

  return {
    grp,
    spillLight,
    swKnob,
    setSpill(k) {
      spillLight.intensity = 1.65 * k;
      swKnob.rotation.x = k > 0.5 ? -0.35 : 0.35;
    },
  };
}

export function aim(cam, p, t, o = {}) {
  const h = o.hand ?? 0.0006;
  const f = o.handF ?? 0.35;
  cam.position.set(
    p[0] + (vnoise(t * f + 3) - 0.5) * h,
    p[1] + (vnoise(t * f + 17) - 0.5) * h,
    p[2]
  );
  cam.lookAt(
    p[3] + (vnoise(t * f * 0.8 + 40) - 0.5) * h * 0.6,
    p[4] + (vnoise(t * f * 0.8 + 55) - 0.5) * h * 0.6,
    p[5]
  );
  if (o.roll) cam.rotateZ(o.roll);
  if (o.fov && cam.fov !== o.fov) {
    cam.fov = o.fov;
    cam.updateProjectionMatrix();
  }
}

export function dispose(scene) {
  scene.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      for (const k of ['map', 'emissiveMap', 'alphaMap', 'bumpMap']) m[k]?.dispose?.();
      m.dispose();
    }
    if (o.customDepthMaterial) o.customDepthMaterial.dispose();
  });
}
