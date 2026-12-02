// Layered Paper-cut Lightbox motifs & diorama builders for Biology & Physics pilot films
// Strict Paper-cut Lightbox craft: rigid card stock, cut(x, fn) translucent holes, glowDraw windows,
// top rim / bottom shade, shadow casting discipline, zero rubbery squash-and-stretch.
import * as THREE from 'three';
import { PAPER, cut, sheet, skyPanel, paperTextStrip, analyticBurst, tint, drawText } from './paper.js';
import { stage, addShadowBoxAndDesk, aim, CAVITY_W, CAVITY_H } from './stage.js';
import { clamp, lerp, seg, ss, eio, eo, mulberry, TAU, anticipateSlide, pivotArc, staggerWave, settleDamp, lampFlicker } from './motion.js';

const FONT = '"IM Fell English", Georgia, serif';

export function enableBoxClip(S, margin = 0.003) {
  const hw = CAVITY_W / 2 - margin;
  const hh = CAVITY_H / 2 - margin;
  for (const m of S.layers) {
    if (m.material?.userData?.u?.uBoxClip) {
      m.material.userData.u.uBoxClip.value.set(hw, hh, 0, 1);
    }
  }
}

function makeDustMotes(S, U, hex = '#ffd89a', seed = 91) {
  return [0, 1].map(j => {
    const m = sheet({
      U,
      w: 0.56,
      h: 0.34,
      z: -0.025 - j * 0.032,
      trans: 0.55,
      shadow: false,
      recv: false,
      ppm: 2400,
      finish: { grain: false, rim: 0, under: 0 },
      draw: x => {
        x.fillStyle = PAPER;
        const R = mulberry(seed + j * 13);
        for (let i = 0; i < 65; i++) {
          x.beginPath();
          x.arc((R() - 0.5) * 0.52, (R() - 0.5) * 0.30, 0.00035 + R() * 0.00055, 0, TAU);
          x.fill();
        }
      },
    });
    tint(m, hex, 0.9);
    return S.add(m);
  });
}

function animateDust(dust, t) {
  dust.forEach((m, j) => {
    const p = (t * (0.006 + j * 0.003) + j * 0.14) % 0.24;
    m.position.set(0.012 * Math.sin(t * 0.4 + j * 2.1), -0.08 + p, -0.025 - j * 0.032);
  });
}

// =========================================================================
// Shared Cut-Out Drawing Primitives (metric space, y up)
// =========================================================================

function drawCellRing(x, cx, cy, rx, ry, wallT) {
  x.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + Math.PI / 6;
    const px = cx + Math.cos(a) * rx;
    const py = cy + Math.sin(a) * ry;
    i === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
  }
  x.closePath();
  x.fill();
  cut(x, () => {
    x.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + Math.PI / 6;
      const px = cx + Math.cos(a) * (rx - wallT);
      const py = cy + Math.sin(a) * (ry - wallT);
      i === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
    }
    x.closePath();
    x.fill();
  });
}

function drawCristaeCutout(x, g, cx, cy, w, h, rot) {
  const drawBody = c => {
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.beginPath();
    c.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU);
    c.fill();
    c.restore();
  };
  const drawCristae = c => {
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.lineWidth = h * 0.12;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const u = lerp(-w * 0.34, w * 0.34, i / steps);
      const y = (i % 2 === 0 ? -1 : 1) * h * 0.24;
      i === 0 ? c.moveTo(u, 0) : c.lineTo(u, y);
    }
    c.stroke();
    c.restore();
  };
  if (x) {
    drawBody(x);
    x.save();
    x.strokeStyle = '#d4b482'; // opaque pale window paper so alphaTest preserves glowing cristae!
    drawCristae(x);
    x.restore();
  }
  if (g) {
    g.strokeStyle = '#fff';
    drawCristae(g);
  }
}

function drawChloroplastStacks(x, g, cx, cy, w, h, rot) {
  const drawOuter = c => {
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.beginPath();
    c.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU);
    c.fill();
    c.restore();
  };
  const drawGrana = c => {
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    for (const gx of [-w * 0.24, 0, w * 0.24]) {
      for (let k = -1; k <= 1; k++) {
        c.beginPath();
        c.roundRect(gx - w * 0.08, k * h * 0.16 - h * 0.04, w * 0.16, h * 0.085, h * 0.02);
        c.fill();
      }
    }
    c.restore();
  };
  if (x) {
    drawOuter(x);
    x.save();
    x.fillStyle = '#cbe08c'; // opaque pale chlorophyll paper lit by emissiveMap + bloom
    drawGrana(x);
    x.restore();
  }
  if (g) {
    g.fillStyle = '#fff';
    drawGrana(g);
  }
}

// =========================================================================
// BIOLOGY PILOT 1 SCENES (`bio-01-life-process`)
// =========================================================================

function buildBioDeskWake(spec, shot) {
  const L = spec.ladder;
  const S = stage({
    bg: '#020406',
    light: [0, 0.015, -0.135],
    lightR: 0.17,
    lightCol: L.lightCol,
    key: 1.6,
    keyCol: '#ffe6c2',
    amb: 0.34,
    ambCol: '#69998d',
    floor: 0.2,
  });
  const { U } = S;
  const box = addShadowBoxAndDesk(S, { spillCol: L.lightCol, notebookTag: 'Bio Ch. 01' });

  const sky = S.add(skyPanel({
    w: 0.56,
    h: 0.33,
    z: -0.145,
    stops: [[0, L.sky], [0.55, '#15443f'], [1, '#2a6f66']],
    motes: 90,
  }));

  const far = S.add(sheet({
    U,
    w: 0.55,
    h: 0.32,
    z: -0.125,
    trans: 0.88,
    ppm: 4200,
    draw: x => {
      x.fillStyle = PAPER;
      for (let r = -1; r <= 1; r++) {
        for (let c = -2; c <= 2; c++) {
          const cx = c * 0.11 + (r % 2 ? 0.055 : 0);
          const cy = r * 0.095;
          drawCellRing(x, cx, cy, 0.062, 0.055, 0.011);
        }
      }
    },
  }));

  // Mid layer: botanical arches with glowing circular specimen slide aperture behind microscope stage
  const mid = S.add(sheet({
    U,
    w: 0.55,
    h: 0.32,
    z: -0.092,
    trans: 0.52,
    glow: 1.9,
    glowCol: L.lightCol,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.275, -0.16, 0.55, 0.32);
      cut(x, () => {
        x.beginPath();
        x.ellipse(0.065, 0.0, 0.118, 0.105, 0, 0, TAU);
        x.fill();
      });
      // Specimen ring etched inside aperture with opaque pale inner halo ring
      x.beginPath();
      x.arc(0.065, 0.0, 0.068, 0, TAU);
      x.fill();
      cut(x, () => {
        x.beginPath();
        x.arc(0.065, 0.0, 0.056, 0, TAU);
        x.fill();
      });
      x.save();
      x.strokeStyle = '#c8a070';
      x.lineWidth = 0.003;
      x.beginPath();
      x.arc(0.065, 0.0, 0.062, 0, TAU);
      x.stroke();
      x.restore();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.275, -0.16, 0.55, 0.32);
      g.strokeStyle = '#fff';
      g.lineWidth = 0.0035;
      g.beginPath();
      g.arc(0.065, 0.0, 0.062, 0, TAU);
      g.stroke();
    },
  }));

  // Articulated microscope stand (fixed base) + pivoting barrel arm
  const scopeBase = S.add(sheet({
    U,
    w: 0.28,
    h: 0.28,
    x: -0.085,
    y: -0.01,
    z: -0.064,
    trans: 0.16,
    draw: x => {
      x.fillStyle = PAPER;
      x.beginPath();
      x.roundRect(-0.082, -0.142, 0.16, 0.022, 0.008);
      x.fill();
      // Sculpted curved limb with hollowed finger cutout + brass focus wheel
      x.beginPath();
      x.moveTo(-0.042, -0.122);
      x.quadraticCurveTo(-0.084, -0.015, -0.015, 0.088);
      x.lineTo(0.012, 0.074);
      x.quadraticCurveTo(-0.048, -0.015, -0.008, -0.122);
      x.closePath();
      x.fill();
      x.fillRect(-0.015, -0.036, 0.115, 0.011);
      // Focus dial knob
      x.beginPath();
      x.arc(-0.055, 0.02, 0.014, 0, TAU);
      x.fill();
      cut(x, () => {
        x.beginPath();
        x.arc(-0.055, 0.02, 0.005, 0, TAU);
        x.fill();
      });
    },
  }));

  const scopeArm = S.add(sheet({
    U,
    w: 0.12,
    h: 0.16,
    x: -0.082,
    y: 0.068,
    ax: 0,
    ay: 0.01,
    z: -0.056,
    trans: 0.12,
    glow: 2.0,
    glowCol: L.lightCol,
    draw: x => {
      x.fillStyle = PAPER;
      x.save();
      x.rotate(-0.28);
      // Tapered optical barrel + eyepiece flared rim
      x.fillRect(-0.011, -0.044, 0.022, 0.098);
      x.fillRect(-0.016, 0.05, 0.032, 0.011);
      x.fillRect(-0.014, -0.048, 0.028, 0.008);
      // Objective nosepiece cone + glowing amber lens tip
      x.beginPath();
      x.moveTo(-0.01, -0.048);
      x.lineTo(-0.005, -0.072);
      x.lineTo(0.005, -0.072);
      x.lineTo(0.01, -0.048);
      x.closePath();
      x.fill();
      x.fillStyle = '#c8a070';
      x.beginPath();
      x.arc(0, -0.073, 0.0045, 0, TAU);
      x.fill();
      x.restore();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.06, -0.08, 0.12, 0.16);
      g.save();
      g.rotate(-0.28);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(0, -0.073, 0.0045, 0, TAU);
      g.fill();
      g.restore();
    },
  }));

  // Near foreground matte border (shadow: false so it never casts a flat bar shadow onto the cell slide!)
  const front = S.add(sheet({
    U,
    w: 0.55,
    h: 0.32,
    z: -0.026,
    trans: 0.04,
    shadow: false,
    recv: false,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.275, -0.16, 0.55, 0.036);
      x.fillRect(-0.275, 0.124, 0.55, 0.036);
      x.fillRect(-0.275, -0.16, 0.04, 0.32);
      x.fillRect(0.235, -0.16, 0.04, 0.32);
    },
  }));

  const stripTitle = S.add(paperTextStrip({
    U,
    w: 0.175,
    h: 0.019,
    x: -0.14,
    y: 0.105,
    z: -0.022,
    badge: '01',
    label: 'LIFE PROCESS · CELL',
    accent: L.accent,
  }));

  const stripFormula = S.add(paperTextStrip({
    U,
    w: 0.165,
    h: 0.017,
    x: -0.145,
    y: -0.105,
    z: -0.022,
    label: 'Magnification: M = I / A',
    accent: L.accent,
  }));

  tint(far, L.far);
  tint(mid, L.mid);
  tint(scopeBase, L.near);
  tint(scopeArm, L.near);
  tint(front, L.front);
  enableBoxClip(S);

  const strips = [stripTitle, stripFormula];

  return {
    S,
    strips,
    update(t) {
      const sw = ss(seg(t, 0.7, 1.4));
      const fl = lampFlicker(t);
      U.uLit.value = lerp(0.03, 0.95, sw) * fl;
      S.key.intensity = S.base.key * lerp(0.05, 1.0, sw);
      S.amb.intensity = S.base.amb * lerp(0.1, 1.0, sw);
      sky.userData.mat.color.setScalar(lerp(0.02, 1.0, sw));
      box.setSpill(sw);

      // Wave stagger on backlight glow windows
      mid.material.userData.u.uGlowLit.value = staggerWave(t, 0.9, 1, 0.4, 0.6) * fl;
      scopeArm.material.userData.u.uGlowLit.value = staggerWave(t, 3.8, 0, 0.3, 0.5) * fl;

      // Microscope arm pivots down cleanly along circular arc around pin joint
      const armP = seg(t, 4.2, 6.2);
      scopeArm.rotation.z = pivotArc(armP, 0.28, -0.06, -0.035);

      // Text strips reveal with anticipation slide
      stripTitle.userData.reveal(anticipateSlide(seg(t, 1.5, 2.3), 0.04));
      stripFormula.userData.reveal(anticipateSlide(seg(t, 3.4, 4.3), 0.04));

      // Box framing: camera always keeps full walnut box cleanly in frame ("never half")
      const push = eio(seg(t, 4.8, shot.t1));
      const cz = lerp(1.04, 0.93, push);
      aim(S.cam, [0, 0.005, cz, lerp(0, 0.02, push), -0.005, -0.06], t, { hand: 0.0006 });
      this._f = cz + 0.055;
    },
    post() {
      return { focus: this._f, aper: 5.5, maxCoc: 8, bloom: { strength: 0.32, radius: 0.55, threshold: 1.12 } };
    },
    grade() {
      return { expo: 1.04, vig: 0.38, sat: 1.04, contrast: 0.12, lift: [0, 0.005, 0.006] };
    },
  };
}

function buildBioCellInterior(spec, shot) {
  const L = spec.ladder;
  const S = stage({
    bg: L.sky,
    light: [0.0, 0.02, -0.135],
    lightR: 0.19,
    lightCol: L.lightCol,
    key: 2.1,
    keyCol: '#ffedd4',
    amb: 0.42,
    ambCol: '#69998d',
    floor: 0.22,
  });
  const { U } = S;

  S.add(skyPanel({ w: 0.9, h: 0.52, z: -0.145, stops: [[0, L.sky], [0.6, '#143c37'], [1, '#266159']], motes: 180 }));
  const dust = makeDustMotes(S, U, L.lightCol, 22);

  // Far sheet: repeating plant cell walls (cellulose honeycomb)
  const far = S.add(sheet({
    U,
    w: 0.78,
    h: 0.42,
    z: -0.128,
    trans: 0.88,
    ppm: 3800,
    draw: x => {
      x.fillStyle = PAPER;
      for (let c = -3; c <= 3; c++) {
        for (let r = -1; r <= 1; r++) {
          drawCellRing(x, c * 0.115 + (r % 2 ? 0.055 : 0), r * 0.11, 0.066, 0.06, 0.012);
        }
      }
    },
  }));

  // Mid-far sheet: Large permanent central sap vacuole (tonoplast glow rim)
  const vacuole = S.add(sheet({
    U,
    w: 0.72,
    h: 0.4,
    z: -0.108,
    trans: 0.62,
    glow: 1.9,
    glowCol: L.secondaryAccent,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.36, -0.2, 0.72, 0.4);
      cut(x, () => {
        x.beginPath();
        x.ellipse(-0.075, 0.01, 0.115, 0.078, 0.12, 0, TAU);
        x.fill();
        x.beginPath();
        x.ellipse(0.14, 0.025, 0.095, 0.068, -0.08, 0, TAU);
        x.fill();
      });
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.36, -0.2, 0.72, 0.4);
      g.strokeStyle = '#fff';
      g.lineWidth = 0.004;
      g.beginPath();
      g.ellipse(-0.075, 0.01, 0.11, 0.073, 0.12, 0, TAU);
      g.stroke();
    },
  }));

  // Mid sheet: Nucleus (double nuclear membrane + glowing crimson nucleolus window)
  const nucleus = S.add(sheet({
    U,
    w: 0.68,
    h: 0.38,
    z: -0.088,
    trans: 0.38,
    glow: 2.8,
    glowCol: L.accent,
    draw: x => {
      x.fillStyle = PAPER;
      x.beginPath();
      x.arc(0.065, 0.018, 0.054, 0, TAU);
      x.fill();
      cut(x, () => {
        x.beginPath();
        x.arc(0.065, 0.018, 0.034, 0, TAU);
        x.fill();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU;
          x.beginPath();
          x.arc(0.065 + Math.cos(a) * 0.044, 0.018 + Math.sin(a) * 0.044, 0.0032, 0, TAU);
          x.fill();
        }
      });
      // Chromatin outer loop + opaque warm nucleolus center so glow emits brightly!
      x.beginPath();
      x.arc(0.065, 0.018, 0.02, 0, TAU);
      x.fill();
      x.save();
      x.fillStyle = '#cfa096';
      x.beginPath();
      x.arc(0.065, 0.018, 0.011, 0, TAU);
      x.fill();
      x.restore();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.34, -0.19, 0.68, 0.38);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(0.065, 0.018, 0.011, 0, TAU);
      g.fill();
    },
  }));

  // Near organelle sheet 1: Mitochondria cristae (amber glow)
  const mito = S.add(sheet({
    U,
    w: 0.68,
    h: 0.38,
    z: -0.068,
    trans: 0.22,
    glow: 2.8,
    glowCol: L.lightCol,
    draw: x => {
      x.fillStyle = PAPER;
      drawCristaeCutout(x, null, -0.095, 0.018, 0.086, 0.042, -0.22);
      drawCristaeCutout(x, null, -0.042, -0.038, 0.066, 0.034, 0.35);
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.34, -0.19, 0.68, 0.38);
      drawCristaeCutout(null, g, -0.095, 0.018, 0.086, 0.042, -0.22);
      drawCristaeCutout(null, g, -0.042, -0.038, 0.066, 0.034, 0.35);
    },
  }));

  // Near organelle sheet 2: Chloroplast grana (sunlit chlorophyll gold-lime glow)
  const chloro = S.add(sheet({
    U,
    w: 0.68,
    h: 0.38,
    z: -0.056,
    trans: 0.16,
    glow: 2.6,
    glowCol: '#d9ff7a',
    draw: x => {
      x.fillStyle = PAPER;
      drawChloroplastStacks(x, null, 0.122, -0.032, 0.082, 0.042, 0.18);
      drawChloroplastStacks(x, null, 0.012, -0.012, 0.066, 0.036, -0.16);
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.34, -0.19, 0.68, 0.38);
      drawChloroplastStacks(null, g, 0.122, -0.032, 0.082, 0.042, 0.18);
      drawChloroplastStacks(null, g, 0.012, -0.012, 0.066, 0.036, -0.16);
    },
  }));

  // Foreground dark cellulose framing (shadow: false so it frames cleanly without casting bar shadows)
  const front = S.add(sheet({
    U,
    w: 0.8,
    h: 0.42,
    z: -0.024,
    trans: 0.04,
    shadow: false,
    recv: false,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.4, -0.21, 0.8, 0.136); // rises up to y = -0.074 (bottom ~14% of screen)
      x.fillRect(-0.4, 0.084, 0.8, 0.126); // top dark cornice down to y = +0.084
      for (let u = -0.38; u <= 0.38; u += 0.075) {
        x.beginPath();
        x.ellipse(u, -0.074, 0.045, 0.008, (u * 7) % 0.3, 0, TAU);
        x.fill();
      }
    },
  }));

  const sMito = S.add(paperTextStrip({ U, w: 0.135, h: 0.0155, x: -0.095, y: 0.064, z: -0.02, badge: 'M', label: 'Mitochondria · ATP', accent: L.accent }));
  const sChl = S.add(paperTextStrip({ U, w: 0.145, h: 0.0155, x: 0.082, y: 0.064, z: -0.02, badge: 'C', label: 'Chloroplast · Chlorophyll', accent: L.accent }));
  const sNuc = S.add(paperTextStrip({ U, w: 0.14, h: 0.0155, x: 0.065, y: -0.056, z: -0.02, badge: 'N', label: 'Nucleus · DNA Control', accent: L.accent }));

  tint(far, L.far);
  tint(vacuole, L.midFar);
  tint(nucleus, L.mid);
  tint(mito, L.near);
  tint(chloro, L.near);
  tint(front, L.front);

  return {
    S,
    strips: [sMito, sChl, sNuc],
    update(t) {
      const fl = lampFlicker(t);
      U.uLit.value = 0.96 * fl;
      animateDust(dust, t);

      // Sequenced organelle lighting cues on beats
      vacuole.material.userData.u.uGlowLit.value = staggerWave(t, shot.t0 + 0.5, 0, 0.4, 0.6);
      mito.material.userData.u.uGlowLit.value = staggerWave(t, shot.t0 + 1.8, 0, 0.4, 0.7) * fl;
      chloro.material.userData.u.uGlowLit.value = staggerWave(t, shot.t0 + 4.8, 0, 0.4, 0.7) * fl;
      nucleus.material.userData.u.uGlowLit.value = staggerWave(t, shot.t0 + 8.2, 0, 0.4, 0.7) * fl;

      // Strips appear smoothly with overlap
      sMito.userData.reveal(anticipateSlide(seg(t, shot.t0 + 1.8, shot.t0 + 2.6)));
      sChl.userData.reveal(anticipateSlide(seg(t, shot.t0 + 5.0, shot.t0 + 5.8)));
      sNuc.userData.reveal(anticipateSlide(seg(t, shot.t0 + 8.2, shot.t0 + 9.0)));

      // Lateral parallax travel left -> right + rack focus from front organelles to deep nucleus
      const p = eio(seg(t, shot.t0, shot.t1));
      const rack = ss(seg(t, shot.t0 + 7.5, shot.t0 + 10.5));
      const cx = lerp(-0.032, 0.024, p);
      const cz = lerp(0.44, 0.405, p);
      U.uLight.value.set(cx * 0.4, 0.02, -0.135);
      aim(S.cam, [cx, 0.005, cz, cx * 0.85, 0.0, -0.075], t, { hand: 0.0005 });
      this._f = lerp(cz + 0.062, cz + 0.088, rack);
    },
    post() {
      return { focus: this._f, aper: 8.5, maxCoc: 9, bloom: { strength: 0.34, radius: 0.55, threshold: 1.1 } };
    },
    grade() {
      return { expo: 1.05, vig: 0.36, sat: 1.06, contrast: 0.12 };
    },
  };
}

function buildBioMembraneEnzyme(spec, shot) {
  const L = spec.ladder;
  const S = stage({
    bg: L.sky,
    light: [0, 0.02, -0.135],
    lightR: 0.18,
    lightCol: L.lightCol,
    key: 2.0,
    keyCol: '#ffedd4',
    amb: 0.38,
    ambCol: '#69998d',
    floor: 0.2,
  });
  const { U } = S;

  const sky = S.add(skyPanel({ w: 0.85, h: 0.48, z: -0.145, stops: [[0, '#071817'], [0.6, '#143c37'], [1, '#245851']], motes: 120 }));
  const far = S.add(sheet({
    U,
    w: 0.72,
    h: 0.4,
    z: -0.124,
    trans: 0.84,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.36, -0.2, 0.72, 0.4);
      cut(x, () => {
        x.beginPath();
        x.roundRect(-0.19, -0.075, 0.15, 0.175, 0.015);
        x.fill();
        x.beginPath();
        x.roundRect(0.035, -0.075, 0.16, 0.175, 0.015);
        x.fill();
      });
    },
  }));

  // Left chamber: Semi-permeable Phospholipid Bilayer bridge + Channel pores
  const membrane = S.add(sheet({
    U,
    w: 0.32,
    h: 0.24,
    x: -0.095,
    y: 0.01,
    z: -0.088,
    trans: 0.34,
    glow: 2.4,
    glowCol: L.secondaryAccent,
    draw: x => {
      x.fillStyle = PAPER;
      for (let i = -5; i <= 5; i++) {
        if (i === -1 || i === 2) continue; // open channel gaps!
        const lx = i * 0.016;
        x.beginPath();
        x.arc(lx, 0.012, 0.0065, 0, TAU);
        x.fill();
        x.beginPath();
        x.arc(lx, -0.012, 0.0065, 0, TAU);
        x.fill();
        x.fillRect(lx - 0.0015, -0.009, 0.003, 0.018);
      }
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.16, -0.12, 0.32, 0.24);
      g.fillStyle = '#fff';
      g.fillRect(-0.022, -0.022, 0.012, 0.044);
    },
  }));

  // Active Transport ATP gate arm + Ion & Water cut-paper particles
  const atpGate = S.add(sheet({
    U,
    w: 0.04,
    h: 0.06,
    x: -0.063,
    y: 0.01,
    ax: 0,
    ay: -0.015,
    z: -0.078,
    trans: 0.18,
    glow: 2.8,
    glowCol: L.accent,
    draw: x => {
      x.fillStyle = PAPER;
      x.beginPath();
      x.roundRect(-0.008, -0.018, 0.016, 0.042, 0.005);
      x.fill();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.02, -0.03, 0.04, 0.06);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(0, 0.012, 0.004, 0, TAU);
      g.fill();
    },
  }));
  const atpBurst = S.add(analyticBurst(0.055, 0.055, L.accent));
  atpBurst.position.set(-0.063, 0.015, -0.076);

  // Moving Osmosis water particle (cool cyan disc)
  const waterDisc = S.add(sheet({
    U,
    w: 0.02,
    h: 0.02,
    x: -0.111,
    y: 0.05,
    z: -0.084,
    trans: 0.8,
    glow: 3.0,
    glowCol: L.secondaryAccent,
    shadow: false,
    recv: false,
    draw: x => {
      x.fillStyle = PAPER;
      x.beginPath();
      x.arc(0, 0, 0.0055, 0, TAU);
      x.fill();
    },
    glowDraw: g => {
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(0, 0, 0.005, 0, TAU);
      g.fill();
    },
  }));

  // Right chamber: Enzyme Wheel with V-notched Active Site + Articulated Substrate Key
  const enzyme = S.add(sheet({
    U,
    w: 0.15,
    h: 0.15,
    x: 0.1,
    y: 0.01,
    z: -0.076,
    trans: 0.24,
    glow: 2.2,
    glowCol: L.lightCol,
    draw: x => {
      x.fillStyle = PAPER;
      x.beginPath();
      x.arc(0, 0, 0.052, 0.45, TAU - 0.45);
      x.lineTo(-0.012, 0);
      x.closePath();
      x.fill();
      cut(x, () => {
        x.beginPath();
        x.arc(-0.025, 0.02, 0.007, 0, TAU);
        x.fill();
      });
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.075, -0.075, 0.15, 0.15);
      g.strokeStyle = '#fff';
      g.lineWidth = 0.003;
      g.beginPath();
      g.moveTo(0.042, 0.024);
      g.lineTo(-0.012, 0);
      g.lineTo(0.042, -0.024);
      g.stroke();
    },
  }));

  const substrate = S.add(sheet({
    U,
    w: 0.08,
    h: 0.08,
    x: 0.145,
    y: 0.01,
    z: -0.07,
    trans: 0.45,
    glow: 2.5,
    glowCol: L.lightCol,
    draw: x => {
      x.fillStyle = PAPER;
      x.beginPath();
      x.moveTo(-0.032, 0);
      x.lineTo(0.018, 0.022);
      x.lineTo(0.024, 0);
      x.lineTo(0.018, -0.022);
      x.closePath();
      x.fill();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.04, -0.04, 0.08, 0.08);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(0.005, 0, 0.006, 0, TAU);
      g.fill();
    },
  }));

  const front = S.add(sheet({
    U,
    w: 0.76,
    h: 0.42,
    z: -0.022,
    trans: 0.04,
    shadow: false,
    recv: false,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.38, -0.21, 0.76, 0.14); // bottom dark silhouette band up to y = -0.070
      x.fillRect(-0.38, 0.086, 0.76, 0.124);
      x.fillRect(-0.005, -0.08, 0.01, 0.17); // subtle center divider mullion between chambers
    },
  }));

  const sMem = S.add(paperTextStrip({ U, w: 0.15, h: 0.0155, x: -0.088, y: 0.068, z: -0.02, badge: 'T', label: 'Osmosis vs Active ATP', accent: L.accent }));
  const sEnz = S.add(paperTextStrip({ U, w: 0.155, h: 0.0155, x: 0.088, y: 0.068, z: -0.02, badge: 'E', label: '37°C Lock & Key Site', accent: L.accent }));

  tint(far, L.midFar);
  tint(membrane, L.mid);
  tint(atpGate, L.accent);
  tint(waterDisc, L.secondaryAccent);
  tint(enzyme, L.near);
  tint(substrate, '#e8be76');
  tint(front, L.front);

  return {
    S,
    strips: [sMem, sEnz],
    update(t) {
      // Silence #1 black breath at 23.0 .. 24.3s, then wake light & chambers
      const wake = ss(seg(t, shot.t0 + 1.3, shot.t0 + 2.1));
      const fl = lampFlicker(t);
      U.uLit.value = wake * 0.96 * fl;
      S.key.intensity = S.base.key * wake;
      S.amb.intensity = S.base.amb * wake;
      sky.userData.mat.color.setScalar(wake);

      // Left: Osmosis drops peacefully down pore; ATP spark fires at +4.5s (27.5s)
      const osmoP = seg(t, shot.t0 + 2.0, shot.t0 + 6.5);
      waterDisc.position.set(-0.111, lerp(0.055, -0.032, eio(osmoP)), -0.084);
      const atpP = seg(t, shot.t0 + 4.6, shot.t0 + 6.2);
      atpGate.rotation.z = pivotArc(atpP, 0.35, -0.45, -0.08);
      atpBurst.userData.set(Math.sin(clamp(seg(t, shot.t0 + 4.6, shot.t0 + 5.8)) * Math.PI) * 1.15);

      // Right: Substrate key docks cleanly on circular arc at +6.5s (29.5s), then >45C warning glow at +9.2s
      const dockP = seg(t, shot.t0 + 6.0, shot.t0 + 8.5);
      const dock = anticipateSlide(dockP, 0.08);
      substrate.position.set(lerp(0.155, 0.116, dock), 0.01 + Math.sin(dock * Math.PI) * 0.008, -0.07);

      const denat = ss(seg(t, shot.t0 + 9.2, shot.t0 + 10.6));
      enzyme.rotation.z = lerp(0, 0.24, denat); // active site warps slightly out of alignment
      enzyme.material.emissive.set(denat > 0.3 ? L.accent : L.lightCol);

      sMem.userData.reveal(anticipateSlide(seg(t, shot.t0 + 1.9, shot.t0 + 2.7)));
      sEnz.userData.reveal(anticipateSlide(seg(t, shot.t0 + 6.0, shot.t0 + 6.8)));

      // Smooth dolly in slightly while keeping both left & right chambers clear
      const push = eio(seg(t, shot.t0 + 1.3, shot.t1));
      const cz = lerp(0.45, 0.42, push);
      aim(S.cam, [0, 0.01, cz, 0, 0.01, -0.075], t, { hand: 0.0005 });
      this._f = cz + 0.072;
    },
    post() {
      return { focus: this._f, aper: 7.5, maxCoc: 8, bloom: { strength: 0.36, radius: 0.6, threshold: 1.08 } };
    },
    grade() {
      return { expo: 1.04, vig: 0.38, sat: 1.06, contrast: 0.12 };
    },
  };
}

function buildBioDeskKeepsake(spec, shot) {
  const L = spec.ladder;
  const S = stage({
    bg: '#020406',
    light: [0, 0.01, -0.135],
    lightR: 0.17,
    lightCol: L.lightCol,
    key: 1.7,
    keyCol: '#ffe6c2',
    amb: 0.36,
    ambCol: '#69998d',
    floor: 0.22,
  });
  const { U } = S;
  const box = addShadowBoxAndDesk(S, { spillCol: L.lightCol, notebookTag: 'Bio Ch. 01' });

  const sky = S.add(skyPanel({ w: 0.56, h: 0.33, z: -0.145, stops: [[0, L.sky], [0.55, '#15443f'], [1, '#286c63']], motes: 100 }));
  const far = S.add(sheet({
    U,
    w: 0.54,
    h: 0.32,
    z: -0.122,
    trans: 0.85,
    draw: x => {
      x.fillStyle = PAPER;
      drawCellRing(x, 0, 0.005, 0.15, 0.115, 0.016);
    },
  }));
  const mid = S.add(sheet({
    U,
    w: 0.54,
    h: 0.32,
    z: -0.088,
    trans: 0.44,
    glow: 2.5,
    glowCol: L.lightCol,
    draw: x => {
      x.fillStyle = PAPER;
      drawCristaeCutout(x, null, -0.068, -0.018, 0.072, 0.036, -0.2);
      drawChloroplastStacks(x, null, 0.065, -0.022, 0.075, 0.038, 0.18);
      x.beginPath();
      x.arc(0.0, 0.035, 0.038, 0, TAU);
      x.fill();
      cut(x, () => {
        x.beginPath();
        x.arc(0.0, 0.035, 0.018, 0, TAU);
        x.fill();
      });
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.27, -0.16, 0.54, 0.32);
      drawCristaeCutout(null, g, -0.068, -0.018, 0.072, 0.036, -0.2);
      drawChloroplastStacks(null, g, 0.065, -0.022, 0.075, 0.038, 0.18);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(0.0, 0.035, 0.014, 0, TAU);
      g.fill();
    },
  }));
  const front = S.add(sheet({
    U,
    w: 0.54,
    h: 0.32,
    z: -0.026,
    trans: 0.04,
    shadow: false,
    recv: false,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.27, -0.16, 0.54, 0.038);
      x.fillRect(-0.27, 0.125, 0.54, 0.035);
      x.fillRect(-0.27, -0.16, 0.045, 0.32);
      x.fillRect(0.225, -0.16, 0.045, 0.32);
    },
  }));

  const sEnd = S.add(paperTextStrip({ U, w: 0.21, h: 0.021, x: 0.0, y: -0.105, z: -0.022, badge: '01', label: 'Unit 01 · Life Process', accent: L.accent }));

  tint(far, L.far);
  tint(mid, L.mid);
  tint(front, L.front);
  enableBoxClip(S);

  return {
    S,
    strips: [sEnd],
    update(t) {
      const wake = ss(seg(t, shot.t0 + 0.9, shot.t0 + 1.8));
      const dimEnd = 1 - 0.85 * ss(seg(t, shot.t1 - 2.2, shot.t1 - 0.3));
      const fl = lampFlicker(t);
      U.uLit.value = wake * dimEnd * 0.96 * fl;
      S.key.intensity = S.base.key * wake * dimEnd;
      S.amb.intensity = S.base.amb * wake * dimEnd;
      sky.userData.mat.color.setScalar(wake * dimEnd);
      box.setSpill(wake * dimEnd);
      mid.material.userData.u.uGlowLit.value = wake * fl;
      sEnd.userData.reveal(anticipateSlide(seg(t, shot.t0 + 2.0, shot.t0 + 3.0)));

      // Keepsake pull-out cleanly framing entire lamp
      const pull = eio(seg(t, shot.t0 + 1.0, shot.t1 - 1.5));
      const cz = lerp(0.92, 1.07, pull);
      aim(S.cam, [0, 0.005, cz, 0, -0.005, -0.06], t, { hand: 0.0005 });
      this._f = cz + 0.07;
    },
    post() {
      return { focus: this._f, aper: 6.0, maxCoc: 8, bloom: { strength: 0.32, radius: 0.55, threshold: 1.12 } };
    },
    grade() {
      return { expo: 1.04, vig: 0.4, sat: 1.04, contrast: 0.12 };
    },
  };
}

// =========================================================================
// PHYSICS PILOT 2 SCENES (`phy-01-forces-and-shape`)
// =========================================================================

function buildPhySlitForces(spec, shot) {
  const L = spec.ladder;
  const S = stage({
    bg: '#020408',
    light: [0, -0.02, -0.135],
    lightR: 0.16,
    lightCol: L.lightCol,
    key: 1.7,
    keyCol: '#fff0d8',
    amb: 0.36,
    ambCol: '#6f88bd',
    floor: 0.22,
  });
  const { U } = S;
  const box = addShadowBoxAndDesk(S, { spillCol: L.lightCol, notebookTag: 'Physics U1' });

  const sky = S.add(skyPanel({ w: 0.56, h: 0.33, z: -0.145, stops: [[0, L.sky], [0.6, '#233666'], [1, '#405a8f']], motes: 80 }));
  const far = S.add(sheet({
    U,
    w: 0.55,
    h: 0.32,
    z: -0.124,
    trans: 0.24,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.275, -0.16, 0.55, 0.32);
      cut(x, () => {
        // Three crisp mechanism windows: Bend | Stretch | Compress
        for (const wx of [-0.15, 0.0, 0.15]) {
          x.beginPath();
          x.roundRect(wx - 0.058, -0.075, 0.116, 0.155, 0.012);
          x.fill();
        }
      });
    },
  }));

  // Mid mechanisms inside windows + glowing arrow cutouts
  const mechs = S.add(sheet({
    U,
    w: 0.54,
    h: 0.3,
    z: -0.088,
    trans: 0.42,
    glow: 2.3,
    glowCol: L.lightCol,
    draw: x => {
      x.fillStyle = PAPER;
      // Left (-0.15): Diving board beam bending + two opposing force arrows
      x.fillRect(-0.205, 0.018, 0.026, 0.012);
      x.beginPath();
      x.moveTo(-0.18, 0.025);
      x.quadraticCurveTo(-0.14, 0.022, -0.11, -0.012);
      x.lineTo(-0.114, -0.02);
      x.quadraticCurveTo(-0.145, 0.012, -0.18, 0.015);
      x.closePath();
      x.fill();
      // Center (0.0): Stretched rubber strip between two pull handles
      x.fillRect(-0.048, -0.008, 0.096, 0.016);
      // Right (+0.15): Compressed can / block cylinder with inward dents
      x.beginPath();
      x.moveTo(0.125, 0.042);
      x.lineTo(0.175, 0.042);
      x.lineTo(0.165, 0.0);
      x.lineTo(0.175, -0.042);
      x.lineTo(0.125, -0.042);
      x.lineTo(0.135, 0.0);
      x.closePath();
      x.fill();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.27, -0.15, 0.54, 0.3);
      g.fillStyle = '#fff';
      // Arrow slits pointing opposing directions
      g.fillRect(-0.122, 0.012, 0.008, 0.032); // bend down cue
      g.fillRect(-0.048, -0.004, 0.096, 0.008); // stretch tension line
      g.fillRect(0.115, -0.004, 0.012, 0.008); // compress left arrow
      g.fillRect(0.173, -0.004, 0.012, 0.008); // compress right arrow
    },
  }));

  // Near-plane horizontal slit shutter blades (shadow:false, recv:false, meet cleanly with zero slit at t=0)
  const shutterTop = S.add(sheet({
    U, w: 0.56, h: 0.17, x: 0, y: 0.085, z: -0.012, trans: 0.04, shadow: false, recv: false,
    draw: x => { x.fillStyle = PAPER; x.fillRect(-0.28, -0.085, 0.56, 0.17); },
  }));
  const shutterBot = S.add(sheet({
    U, w: 0.56, h: 0.17, x: 0, y: -0.085, z: -0.012, trans: 0.04, shadow: false, recv: false,
    draw: x => { x.fillStyle = PAPER; x.fillRect(-0.28, -0.085, 0.56, 0.17); },
  }));

  const sTitle = S.add(paperTextStrip({ U, w: 0.21, h: 0.02, x: -0.135, y: 0.105, z: -0.018, badge: 'F', label: 'Forces & Shape · >1 Force', accent: L.accent }));

  tint(far, L.midFar);
  tint(mechs, L.mid);
  tint(shutterTop, L.front);
  tint(shutterBot, L.front);
  enableBoxClip(S);

  return {
    S,
    strips: [sTitle],
    update(t) {
      const open = eio(seg(t, 0.25, 1.9));
      const lit = ss(seg(t, 0.15, 0.8));
      const fl = lampFlicker(t);
      U.uLit.value = lit * 0.96 * fl;
      S.key.intensity = S.base.key * lit;
      S.amb.intensity = S.base.amb * lit;
      box.setSpill(open);
      sky.userData.mat.color.setScalar(lit);

      shutterTop.position.y = lerp(0.085, 0.255, open);
      shutterBot.position.y = lerp(-0.085, -0.255, open);
      mechs.material.userData.u.uGlowLit.value = staggerWave(t, 1.5, 0, 0.4, 0.6) * fl;
      sTitle.userData.reveal(anticipateSlide(seg(t, 2.0, 2.9)));

      const push = eio(seg(t, 5.5, shot.t1));
      const cz = lerp(1.05, 0.93, push);
      aim(S.cam, [0, 0.005, cz, 0, -0.005, -0.06], t, { hand: 0.0006 });
      this._f = cz + 0.065;
    },
    post() {
      return { focus: this._f, aper: 5.5, maxCoc: 8, bloom: { strength: 0.34, radius: 0.55, threshold: 1.1 } };
    },
    grade() {
      return { expo: 1.04, vig: 0.36, sat: 1.04, contrast: 0.12 };
    },
  };
}

// Helper: builds an articulated 8-strut rigid cut-paper spring attached at topY
function createArticulatedSpring(S, U, cx, topY, z, hex) {
  const N = 8;
  const strutLen = 0.036;
  const struts = [];
  for (let i = 0; i < N; i++) {
    const m = S.add(sheet({
      U,
      w: strutLen,
      h: 0.0055,
      x: cx,
      y: topY,
      ax: -strutLen / 2,
      ay: 0,
      z: z + (i % 2) * 0.0008,
      trans: 0.22,
      draw: x => {
        x.fillStyle = PAPER;
        x.beginPath();
        x.roundRect(-strutLen / 2, -0.0024, strutLen, 0.0048, 0.002);
        x.fill();
      },
    }));
    tint(m, hex);
    struts.push(m);
  }
  const pan = S.add(sheet({
    U,
    w: 0.044,
    h: 0.022,
    x: cx,
    y: topY,
    ax: 0,
    ay: 0.009,
    z: z + 0.001,
    trans: 0.14,
    glow: 1.8,
    glowCol: '#ffc266',
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.0018, -0.002, 0.0036, 0.011);
      x.fillRect(-0.019, -0.009, 0.038, 0.005);
      // Fiducial horizontal pointer to ruler
      x.fillRect(0.019, -0.002, 0.015, 0.0022);
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.022, -0.011, 0.044, 0.022);
      g.fillStyle = '#fff';
      g.fillRect(0.019, -0.002, 0.015, 0.0022);
    },
  }));
  tint(pan, hex);
  return {
    struts,
    pan,
    setLength(extMetres) {
      // Total spring height L = clamp(0.038 + extMetres, 0.038, 0.205)
      const totalH = clamp(0.042 + extMetres, 0.04, 0.195);
      const dy = totalH / N;
      const sinA = clamp(dy / strutLen, 0.12, 0.94);
      const angle = Math.asin(sinA);
      const dx = strutLen * Math.cos(angle);
      for (let i = 0; i < N; i++) {
        const even = i % 2 === 0;
        const m = struts[i];
        const y0 = topY - i * dy;
        m.position.set(cx + (even ? -dx * 0.5 : dx * 0.5), y0, z + (i % 2) * 0.0008);
        m.rotation.z = even ? -angle : Math.PI + angle;
      }
      const bottomY = topY - totalH;
      pan.position.set(cx, bottomY, z + 0.001);
      return bottomY;
    },
  };
}

function buildPhyHookesLinear(spec, shot) {
  const L = spec.ladder;
  const S = stage({
    bg: L.sky,
    light: [0.02, 0.02, -0.135],
    lightR: 0.2,
    lightCol: L.lightCol,
    key: 2.2,
    keyCol: '#fff0d8',
    amb: 0.42,
    ambCol: '#6f88bd',
    floor: 0.24,
  });
  const { U } = S;

  S.add(skyPanel({ w: 0.9, h: 0.52, z: -0.145, stops: [[0, L.sky], [0.6, '#233666'], [1, '#405a8f']], motes: 120 }));
  const dust = makeDustMotes(S, U, L.lightCol, 55);

  // Far graph drafting grid & glowing axes on right half (x = +0.065) — opaque pale trace paper so glowMap blooms cleanly!
  const graphPanel = S.add(sheet({
    U,
    w: 0.78,
    h: 0.42,
    z: -0.124,
    trans: 0.88,
    glow: 2.6,
    glowCol: L.lightCol,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.39, -0.21, 0.78, 0.42);
      x.save();
      x.strokeStyle = '#c8a070';
      x.lineCap = 'round';
      x.lineWidth = 0.0018;
      x.beginPath();
      x.moveTo(0.015, -0.064);
      x.lineTo(0.015, 0.088);
      x.moveTo(0.015, -0.064);
      x.lineTo(0.185, -0.064);
      x.stroke();
      x.lineWidth = 0.0028;
      x.beginPath();
      x.moveTo(0.015, -0.064);
      x.lineTo(0.155, 0.068);
      x.stroke();
      x.restore();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.39, -0.21, 0.78, 0.42);
      g.strokeStyle = '#fff';
      g.lineCap = 'round';
      g.lineWidth = 0.0028;
      g.beginPath();
      g.moveTo(0.015, -0.064);
      g.lineTo(0.155, 0.068);
      g.stroke();
    },
  }));

  // Sliding mask plate uncovering the glowing F-e line smoothly as masses load
  const graphMask = S.add(sheet({
    U,
    w: 0.2,
    h: 0.18,
    x: 0.11,
    y: 0.01,
    z: -0.121,
    trans: 0.82,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.1, -0.09, 0.2, 0.18);
    },
  }));

  // Steep stiffness ray A sheet (wakes at t0 + 8.0s)
  const stiffLines = S.add(sheet({
    U,
    w: 0.24,
    h: 0.22,
    x: 0.1,
    y: 0.01,
    z: -0.116,
    trans: 0.58,
    glow: 2.5,
    glowCol: L.secondaryAccent,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.088, -0.082, 0.18, 0.16);
      cut(x, () => {
        x.fillRect(-0.082, -0.072, 0.17, 0.145); // open frame window
      });
      // Rigid glowing diagonal stiffness bar inside open frame
      x.save();
      x.strokeStyle = '#9cded4';
      x.lineWidth = 0.0026;
      x.beginPath();
      x.moveTo(-0.084, -0.074);
      x.lineTo(-0.015, 0.064);
      x.stroke();
      x.restore();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.12, -0.11, 0.24, 0.22);
      g.strokeStyle = '#fff';
      g.lineWidth = 0.0026;
      g.beginPath();
      g.moveTo(-0.084, -0.074);
      g.lineTo(-0.015, 0.064);
      g.stroke();
    },
  }));

  // Retort stand + vertical millimeter rule behind spring
  const stand = S.add(sheet({
    U,
    w: 0.34,
    h: 0.38,
    x: -0.12,
    y: 0.0,
    z: -0.094,
    trans: 0.44,
    glow: 2.1,
    glowCol: L.lightCol,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.12, -0.145, 0.14, 0.016);
      x.fillRect(-0.085, -0.13, 0.01, 0.255);
      x.fillRect(-0.085, 0.095, 0.1, 0.01);
      x.fillRect(0.048, -0.12, 0.018, 0.22);
      x.save();
      x.strokeStyle = '#d4b482';
      x.lineWidth = 0.0012;
      for (let i = 0; i <= 14; i++) {
        const yy = 0.08 - i * 0.013;
        x.beginPath();
        x.moveTo(0.048, yy);
        x.lineTo(0.058 + (i % 2 === 0 ? 0.005 : 0), yy);
        x.stroke();
      }
      x.restore();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.17, -0.19, 0.34, 0.38);
      g.strokeStyle = '#fff';
      g.lineWidth = 0.0012;
      for (let i = 0; i <= 14; i += 2) {
        const yy = 0.08 - i * 0.013;
        g.beginPath();
        g.moveTo(0.048, yy);
        g.lineTo(0.063, yy);
        g.stroke();
      }
    },
  }));

  const springObj = createArticulatedSpring(S, U, -0.11, 0.094, -0.072, L.mid);

  // 3 hanging slotted weights (slide cleanly into place on beat)
  const weights = [0, 1, 2].map(i => {
    const m = S.add(sheet({
      U,
      w: 0.028,
      h: 0.014,
      x: -0.11,
      y: -0.02,
      z: -0.07 + i * 0.0004,
      trans: 0.18,
      draw: x => {
        x.fillStyle = PAPER;
        x.beginPath();
        x.roundRect(-0.013, -0.005, 0.026, 0.01, 0.002);
        x.fill();
      },
    }));
    tint(m, L.near);
    return m;
  });

  const front = S.add(sheet({
    U,
    w: 0.8,
    h: 0.42,
    z: -0.024,
    trans: 0.04,
    shadow: false,
    recv: false,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.4, -0.21, 0.8, 0.136); // bottom bench band up to y = -0.074 for crisp subtitle legibility
      x.fillRect(-0.4, 0.084, 0.8, 0.126);
    },
  }));

  const sHooke = S.add(paperTextStrip({ U, w: 0.165, h: 0.016, x: 0.055, y: 0.068, z: -0.02, badge: 'H', label: "Hooke's Law: F ∝ e", accent: L.accent }));
  const sStiff = S.add(paperTextStrip({ U, w: 0.155, h: 0.0155, x: 0.068, y: -0.056, z: -0.02, badge: 'k', label: 'Steeper Slope = Stiffer', accent: L.accent }));

  tint(graphPanel, L.far);
  tint(graphMask, L.far);
  tint(stiffLines, L.midFar);
  tint(stand, L.mid);
  tint(front, L.front);

  return {
    S,
    strips: [sHooke, sStiff],
    update(t) {
      const fl = lampFlicker(t);
      U.uLit.value = 0.96 * fl;
      animateDust(dust, t);

      // Weight drops at +1.0s, +3.3s, +5.7s
      const w1 = settleDamp(t, shot.t0 + 1.0, 14, 7.5);
      const w2 = settleDamp(t, shot.t0 + 3.3, 14, 7.5);
      const w3 = settleDamp(t, shot.t0 + 5.7, 14, 7.5);
      const ext = 0.022 * w1 + 0.022 * w2 + 0.022 * w3;
      const panY = springObj.setLength(ext);

      weights[0].position.set(-0.11, panY - 0.012 + (1 - clamp(seg(t, shot.t0 + 0.7, shot.t0 + 1.1))) * 0.03, -0.07);
      weights[1].position.set(-0.11, panY - 0.022 + (1 - clamp(seg(t, shot.t0 + 3.0, shot.t0 + 3.4))) * 0.03, -0.0696);
      weights[2].position.set(-0.11, panY - 0.032 + (1 - clamp(seg(t, shot.t0 + 5.4, shot.t0 + 5.8))) * 0.03, -0.0692);
      weights[0].visible = t > shot.t0 + 0.7;
      weights[1].visible = t > shot.t0 + 3.0;
      weights[2].visible = t > shot.t0 + 5.4;

      // Graph mask slides linearly upward-right as extension grows
      const linP = clamp(ext / 0.066);
      graphMask.position.set(lerp(0.11, 0.27, linP), lerp(0.01, 0.14, linP), -0.121);
      stiffLines.material.userData.u.uGlowLit.value = staggerWave(t, shot.t0 + 8.0, 0, 0.35, 0.6) * fl;

      sHooke.userData.reveal(anticipateSlide(seg(t, shot.t0 + 1.6, shot.t0 + 2.5)));
      sStiff.userData.reveal(anticipateSlide(seg(t, shot.t0 + 8.0, shot.t0 + 8.9)));

      const trackP = eio(seg(t, shot.t0, shot.t1));
      const cx = lerp(-0.035, 0.035, trackP);
      const cz = lerp(0.45, 0.42, trackP);
      U.uLight.value.set(cx * 0.3, 0.02, -0.135);
      aim(S.cam, [cx, 0.005, cz, cx * 0.75, 0.0, -0.08], t, { hand: 0.0005 });
      this._f = lerp(cz + 0.072, cz + 0.118, ss(seg(t, shot.t0 + 6.8, shot.t0 + 10.5)));
    },
    post() {
      return { focus: this._f, aper: 8.5, maxCoc: 9, bloom: { strength: 0.34, radius: 0.55, threshold: 1.1 } };
    },
    grade() {
      return { expo: 1.04, vig: 0.36, sat: 1.05, contrast: 0.12 };
    },
  };
}

function buildPhyElasticTurn(spec, shot) {
  const L = spec.ladder;
  const S = stage({
    bg: L.sky,
    light: [0.0, 0.02, -0.135],
    lightR: 0.18,
    lightCol: L.lightCol,
    key: 2.1,
    keyCol: '#ffe8d2',
    amb: 0.38,
    ambCol: '#6f88bd',
    floor: 0.22,
  });
  const { U } = S;

  const sky = S.add(skyPanel({ w: 0.9, h: 0.52, z: -0.145, stops: [[0, '#0c1228'], [0.6, '#233058'], [1, '#394978']], motes: 90 }));

  // Far graph: straight line bending past proportionality & elastic limit + crimson overload curve (opaque pale trace)
  const bendGraph = S.add(sheet({
    U,
    w: 0.32,
    h: 0.28,
    x: 0.08,
    y: 0.015,
    z: -0.118,
    trans: 0.84,
    glow: 2.8,
    glowCol: L.accent,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.16, -0.14, 0.32, 0.28);
      x.save();
      x.strokeStyle = '#d4a69c';
      x.lineCap = 'round';
      x.lineWidth = 0.0016;
      x.beginPath();
      x.moveTo(-0.1, -0.065);
      x.lineTo(-0.1, 0.085);
      x.moveTo(-0.1, -0.065);
      x.lineTo(0.11, -0.065);
      x.stroke();
      x.lineWidth = 0.0028;
      x.beginPath();
      x.moveTo(-0.1, -0.065);
      x.lineTo(-0.02, 0.02);
      x.quadraticCurveTo(0.03, 0.068, 0.095, 0.076);
      x.stroke();
      x.restore();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.16, -0.14, 0.32, 0.28);
      g.strokeStyle = '#fff';
      g.lineCap = 'round';
      g.lineWidth = 0.0028;
      g.beginPath();
      g.moveTo(-0.02, 0.02);
      g.quadraticCurveTo(0.03, 0.068, 0.095, 0.076);
      g.stroke();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(-0.02, 0.02, 0.0045, 0, TAU);
      g.fill();
    },
  }));

  // Rubber band loading/unloading hysteresis loop panel
  const rubberLoop = S.add(sheet({
    U,
    w: 0.32,
    h: 0.28,
    x: 0.08,
    y: 0.015,
    z: -0.114,
    trans: 0.78,
    glow: 2.4,
    glowCol: L.secondaryAccent,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.16, -0.14, 0.32, 0.28);
      x.save();
      x.strokeStyle = '#9cded4';
      x.lineWidth = 0.0026;
      x.beginPath();
      x.moveTo(-0.095, -0.065);
      x.bezierCurveTo(-0.05, 0.04, 0.03, 0.07, 0.085, 0.075);
      x.bezierCurveTo(0.03, 0.01, -0.04, -0.04, -0.095, -0.065);
      x.stroke();
      x.restore();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.16, -0.14, 0.32, 0.28);
      g.strokeStyle = '#fff';
      g.lineWidth = 0.0026;
      g.beginPath();
      g.moveTo(-0.095, -0.065);
      g.bezierCurveTo(-0.05, 0.04, 0.03, 0.07, 0.085, 0.075);
      g.bezierCurveTo(0.03, 0.01, -0.04, -0.04, -0.095, -0.065);
      g.stroke();
    },
  }));

  const springObj = createArticulatedSpring(S, U, -0.11, 0.096, -0.072, L.mid);

  const overloadMass = S.add(sheet({
    U,
    w: 0.042,
    h: 0.028,
    x: -0.11,
    y: 0.02,
    z: -0.069,
    trans: 0.3,
    glow: 2.6,
    glowCol: L.accent,
    draw: x => {
      x.fillStyle = PAPER;
      x.beginPath();
      x.roundRect(-0.018, -0.012, 0.036, 0.024, 0.004);
      x.fill();
      x.save();
      x.fillStyle = '#e0a096';
      x.fillRect(-0.008, -0.003, 0.016, 0.006);
      x.restore();
    },
    glowDraw: g => {
      g.fillStyle = '#000';
      g.fillRect(-0.021, -0.014, 0.042, 0.028);
      g.fillStyle = '#fff';
      g.fillRect(-0.008, -0.003, 0.016, 0.006);
    },
  }));

  // Near-plane curtain halves meeting exactly at x = 0 (`shadow:false, recv:false`)
  const curL = S.add(sheet({
    U, w: 0.45, h: 0.42, x: -0.45, y: 0, z: -0.012, trans: 0.04, shadow: false, recv: false,
    draw: x => { x.fillStyle = PAPER; x.fillRect(-0.225, -0.21, 0.45, 0.42); },
  }));
  const curR = S.add(sheet({
    U, w: 0.45, h: 0.42, x: 0.45, y: 0, z: -0.012, trans: 0.04, shadow: false, recv: false,
    draw: x => { x.fillStyle = PAPER; x.fillRect(-0.225, -0.21, 0.45, 0.42); },
  }));

  const front = S.add(sheet({
    U,
    w: 0.8,
    h: 0.42,
    z: -0.024,
    trans: 0.04,
    shadow: false,
    recv: false,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.4, -0.21, 0.8, 0.136);
      x.fillRect(-0.4, 0.084, 0.8, 0.126);
    },
  }));

  const sLim = S.add(paperTextStrip({ U, w: 0.175, h: 0.0155, x: 0.075, y: 0.068, z: -0.02, badge: '!', label: 'Elastic Limit · Permanent Set', accent: L.accent }));
  const sRub = S.add(paperTextStrip({ U, w: 0.165, h: 0.0155, x: 0.075, y: 0.068, z: -0.019, badge: 'R', label: 'Rubber Band · Hysteresis', accent: L.accent }));

  tint(bendGraph, L.far);
  tint(rubberLoop, L.far);
  tint(overloadMass, L.accent);
  tint(curL, L.front);
  tint(curR, L.front);
  tint(front, L.front);

  return {
    S,
    strips: [sLim, sRub],
    update(t) {
      const fl = lampFlicker(t);
      // Silence #1 dim hold (t0 .. t0+1.4s), then overload hits
      const wake = lerp(0.18, 1.0, ss(seg(t, shot.t0 + 1.2, shot.t0 + 1.7)));
      const drop = settleDamp(t, shot.t0 + 1.5, 12, 5.5);
      const unload = ss(seg(t, shot.t0 + 5.0, shot.t0 + 6.4));
      // Even after unload, spring retains permanent 0.042m gap!
      const ext = lerp(0.068 + 0.045 * drop, 0.042, unload);
      const panY = springObj.setLength(ext);

      overloadMass.position.set(-0.11, panY - 0.018 + (1 - clamp(seg(t, shot.t0 + 1.2, shot.t0 + 1.55))) * 0.028 + unload * 0.045, -0.069);
      overloadMass.visible = unload < 0.85;

      // Color shifts toward vermilion when crossing elastic limit
      const redAmt = ss(seg(t, shot.t0 + 1.6, shot.t0 + 2.5));
      U.uLightCol.value.lerpColors(new THREE.Color(L.lightCol), new THREE.Color('#ff846b'), redAmt * (t < shot.t0 + 7.5 ? 1 : 0));
      U.uLit.value = wake * 0.96 * fl;
      sky.userData.mat.color.setScalar(wake);

      // Curtain wipe closes cleanly at shot.t0 + 7.5..7.85 and opens onto rubberLoop
      const wipeClose = ss(seg(t, shot.t0 + 7.3, shot.t0 + 7.75));
      const wipeOpen = ss(seg(t, shot.t0 + 7.85, shot.t0 + 8.3));
      const closedAmt = wipeClose * (1 - wipeOpen);
      curL.position.x = lerp(-0.45, -0.225, closedAmt);
      curR.position.x = lerp(0.45, 0.225, closedAmt);

      const isRubber = t >= shot.t0 + 7.8;
      bendGraph.visible = !isRubber;
      rubberLoop.visible = isRubber;

      sLim.userData.reveal(isRubber ? 0 : anticipateSlide(seg(t, shot.t0 + 2.0, shot.t0 + 2.9)));
      sRub.userData.reveal(!isRubber ? 0 : anticipateSlide(seg(t, shot.t0 + 7.9, shot.t0 + 8.6)));

      const rack = ss(seg(t, shot.t0 + 2.2, shot.t0 + 4.8));
      const cz = 0.43;
      aim(S.cam, [0, 0.008, cz, 0, 0.008, -0.08], t, { hand: 0.0005 });
      this._f = lerp(cz + 0.072, cz + 0.118, rack);
    },
    post() {
      return { focus: this._f, aper: 8.0, maxCoc: 8, bloom: { strength: 0.36, radius: 0.58, threshold: 1.08 } };
    },
    grade() {
      return { expo: 1.04, vig: 0.38, sat: 1.06, contrast: 0.12 };
    },
  };
}

function buildPhyKeepsakeCompare(spec, shot) {
  const L = spec.ladder;
  const S = stage({
    bg: '#020408',
    light: [0, 0.015, -0.135],
    lightR: 0.17,
    lightCol: L.lightCol,
    key: 1.7,
    keyCol: '#fff0d8',
    amb: 0.36,
    ambCol: '#6f88bd',
    floor: 0.22,
  });
  const { U } = S;
  const box = addShadowBoxAndDesk(S, { spillCol: L.lightCol, notebookTag: 'Physics U1' });

  const sky = S.add(skyPanel({ w: 0.56, h: 0.33, z: -0.145, stops: [[0, L.sky], [0.6, '#233666'], [1, '#405a8f']], motes: 85 }));
  const far = S.add(sheet({
    U,
    w: 0.54,
    h: 0.32,
    z: -0.122,
    trans: 0.85,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.27, -0.16, 0.54, 0.32);
      cut(x, () => {
        x.beginPath();
        x.roundRect(-0.19, -0.075, 0.16, 0.175, 0.012);
        x.fill();
        x.beginPath();
        x.roundRect(0.03, -0.075, 0.16, 0.175, 0.012);
        x.fill();
      });
    },
  }));

  const elasticCoil = createArticulatedSpring(S, U, -0.11, 0.088, -0.078, L.mid);
  const plasticCoil = createArticulatedSpring(S, U, 0.11, 0.088, -0.078, L.accent);
  elasticCoil.setLength(0.008);
  plasticCoil.setLength(0.095);

  const front = S.add(sheet({
    U,
    w: 0.54,
    h: 0.32,
    z: -0.026,
    trans: 0.04,
    shadow: false,
    recv: false,
    draw: x => {
      x.fillStyle = PAPER;
      x.fillRect(-0.27, -0.16, 0.54, 0.038);
      x.fillRect(-0.27, 0.125, 0.54, 0.035);
      x.fillRect(-0.27, -0.16, 0.045, 0.32);
      x.fillRect(0.225, -0.16, 0.045, 0.32);
    },
  }));

  const sEnd = S.add(paperTextStrip({ U, w: 0.22, h: 0.021, x: 0.0, y: -0.105, z: -0.022, badge: 'U1', label: 'Elastic vs. Permanent Set', accent: L.accent }));

  tint(far, L.far);
  tint(front, L.front);
  enableBoxClip(S);

  return {
    S,
    strips: [sEnd],
    update(t) {
      const wake = ss(seg(t, shot.t0 + 0.8, shot.t0 + 1.6));
      const dimEnd = 1 - 0.85 * ss(seg(t, shot.t1 - 2.0, shot.t1 - 0.3));
      const fl = lampFlicker(t);
      U.uLit.value = wake * dimEnd * 0.96 * fl;
      S.key.intensity = S.base.key * wake * dimEnd;
      S.amb.intensity = S.base.amb * wake * dimEnd;
      sky.userData.mat.color.setScalar(wake * dimEnd);
      box.setSpill(wake * dimEnd);
      sEnd.userData.reveal(anticipateSlide(seg(t, shot.t0 + 1.8, shot.t0 + 2.8)));

      const pull = eio(seg(t, shot.t0 + 0.9, shot.t1 - 1.5));
      const cz = lerp(0.92, 1.07, pull);
      aim(S.cam, [0, 0.012, cz, 0, -0.005, -0.06], t, { hand: 0.0005 });
      this._f = cz + 0.07;
    },
    post() {
      return { focus: this._f, aper: 6.0, maxCoc: 8, bloom: { strength: 0.32, radius: 0.55, threshold: 1.12 } };
    },
    grade() {
      return { expo: 1.04, vig: 0.4, sat: 1.04, contrast: 0.12 };
    },
  };
}

export const SCENE_BUILDERS = {
  bio_desk_wake: buildBioDeskWake,
  bio_cell_interior: buildBioCellInterior,
  bio_membrane_enzyme: buildBioMembraneEnzyme,
  bio_desk_keepsake: buildBioDeskKeepsake,
  phy_slit_forces: buildPhySlitForces,
  phy_hookes_linear: buildPhyHookesLinear,
  phy_elastic_turn: buildPhyElasticTurn,
  phy_keepsake_compare: buildPhyKeepsakeCompare,
};
