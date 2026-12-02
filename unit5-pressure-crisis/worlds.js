// worlds.js — parallel worlds, physics apparatus, non-verbal creatures, and Electric Cyan portal
import { clamp, lerp, hash, vnoise, TAU, ss } from '/core/lib.js';
import { INK, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text, bands } from './toon.js';
import { eye, mouth, PAL } from './chars.js';

const X0 = -1400, X1 = 3400;

// —— Portal (exclusively Electric Cyan #38f5ff) ——
export function portal(cx, cy, r, t, { open = 1, sx = .74, spin = 1 } = {}) {
  if (open <= .001) return;
  const R = r * open;
  push(); translate(cx, cy); scale(sx, 1);
  fillOnly(ell(0, 0, R * 1.52, R * 1.42, 48), 'rgba(56,245,255,.14)', { boil: .6 });
  fillOnly(ell(0, 0, R * 1.24, R * 1.18, 48), 'rgba(56,245,255,.20)', { boil: .6 });
  const rim = []; const N = 22;
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU;
    const k = 1 + .08 * (vnoise(i * 1.7 + t * 3) - .5) * 2 + .05 * Math.sin(a * 5 + t * 6);
    rim.push([Math.cos(a) * R * k, Math.sin(a) * R * k]);
  }
  shape(spline(rim), {
    fill: '#18b8cf', lw: 8,
    shade: () => {
      fillOnly(ell(0, 0, R * .9, R * .9, 40), '#38f5ff', { boil: .3 });
      const arms = 5;
      for (let k = 0; k < arms; k++) {
        const pts = [], pts2 = [];
        for (let j = 0; j <= 22; j++) {
          const u = j / 22, rr_ = R * (1 - u) * .95, a = k / arms * TAU + u * 3.6 + t * 2.6 * spin;
          pts.push([Math.cos(a) * rr_, Math.sin(a) * rr_]);
          const a2 = a + .55 * (1 - u * .7);
          pts2.push([Math.cos(a2) * rr_, Math.sin(a2) * rr_]);
        }
        fillOnly([...pts, ...pts2.reverse()], k % 2 ? '#94fbff' : '#0e8da3', { boil: .4 });
      }
      fillOnly(ell(0, 0, R * .3, R * .3, 24), '#ebfeff', { boil: .5 });
      fillOnly(ell(0, 0, R * .14, R * .14, 16), '#ffffff', { boil: .5 });
    }
  });
  for (let i = 0; i < 12; i++) {
    const a = hash(i) * TAU + t * (1.5 + hash(i + 4) * 2);
    const d = R * (1.06 + .25 * ((t * .8 + hash(i + 9)) % 1));
    dot(Math.cos(a) * d, Math.sin(a) * d, 5 + hash(i + 2) * 4, i % 3 ? '#94fbff' : '#ffffff');
  }
  if (open > .6) for (let i = 0; i < 3; i++) {
    const u = (t * .9 + i / 3) % 1, x = (-.4 + i * .4) * R, y0 = R * .92;
    shape(spline([[x - 10, y0], [x + 10, y0], [x + 7, y0 + 20 + u * 40], [x, y0 + 32 + u * 50], [x - 7, y0 + 20 + u * 40]]), { fill: '#18b8cf', lw: 6 });
  }
  pop();
}

// —— 0. Storeroom (Sage & Plum, 01:58 countdown + density displacement) ——
export function storeroom(t, { duckFall = 0, wash = 0 } = {}) {
  fillOnly(rect(X0, -1200, X1 - X0, 2100), '#8fa893', { boil: 0 });
  for (let x = -1200; x < 3400; x += 280) stroke([[x, -1200], [x, 860]], 4, { line: '#718a76' });
  fillOnly(rect(X0, -1200, X1 - X0, 160), '#7a9480', { boil: 0 });
  // Floor
  shape(rect(X0, 860, X1 - X0, 900), { fill: '#2f4850', lw: 6 });
  shape(rect(X0, 830, X1 - X0, 32), { fill: '#5b352c', lw: 6 });
  // Chalkboard
  shape(rr(640, 250, 560, 320, 10), {
    fill: '#263a35', lw: 8,
    shade: () => {
      text('UNIT 5 CRAM', 920, 308, { font: '400 44px VT323', fill: '#ede4cf' });
      text('ρ = m / V    p = F / A', 920, 372, { font: '400 36px VT323', fill: '#ffd875' });
      text('T(K) = °C + 273 !!', 920, 442, { font: '400 38px VT323', fill: '#ff8a7a' });
    }
  });
  // Digital countdown wall clock: 01:58 -> 01:51 (positioned clear of top title band)
  const sec = Math.max(50, 58 - Math.floor(t));
  shape(rr(1360, 200, 260, 110, 12), {
    fill: '#1d2228', lw: 7,
    shade: () => {
      fillOnly(rr(1376, 216, 228, 78, 8), '#2c1518', { boil: .3 });
      text(`01:${String(sec).padStart(2, '0')}`, 1490, 258, { font: '400 66px VT323', fill: '#ff5247' });
    }
  });
  // Lab workbench + measuring cylinder + brass duck displacement
  shape(rr(180, 620, 390, 240, 10), { fill: '#5b352c', lw: 7, shade: () => fillOnly(rect(460, 620, 110, 240), '#44241d', { boil: .3 }) });
  shape(rr(160, 600, 430, 32, 6), { fill: '#7c4c3e', lw: 7 });
  // Electronic balance
  shape(rr(210, 566, 130, 34, 6), { fill: '#d6d0c0', lw: 6 });
  shape(rr(235, 574, 80, 20, 3), { fill: '#22332c', lw: 4 });
  text('140g', 275, 585, { font: '400 20px VT323', fill: '#9ef0c8' });
  // Measuring cylinder (water rises from V1 to V2 when duck drops in)
  const lvl = clamp(duckFall, 0, 1);
  const wTop = lerp(490, 430, lvl);
  shape(rr(400, 370, 96, 230, 8), {
    fill: '#d9f0f4', lw: 7,
    shade: () => {
      fillOnly(rect(395, wTop, 110, 610 - wTop), '#4db6cc', { boil: .4 });
      for (let k = 0; k < 5; k++) stroke([[406, 410 + k * 38], [432, 410 + k * 38]], 4);
    }
  });
  text('V₂−V₁', 448, 346, { font: '400 28px VT323', fill: '#ede4cf', outlineW: 6 });
  // Brass duck (falls in around t=0.5..1.0)
  const dy = lerp(330, 545, clamp(duckFall, 0, 1));
  push(); translate(448, dy);
  shape(ell(0, 0, 24, 18, 20), { fill: '#e8b638', lw: 5 });
  shape(ell(14, -14, 12, 11, 16), { fill: '#e8b638', lw: 5 });
  shape([[24, -16], [36, -12], [24, -8]], { fill: '#d96b27', lw: 4 });
  pop();
  if (wash > 0) fillOnly(rect(X0, -1200, X1 - X0, 2400), `rgba(56,245,255,${.16 * wash})`, { boil: 0 });
}

// —— 1. World 1: Abyssal Pressure Trench (Indigo, Cobalt, Coral, Seafoam) ——
export function trench(t, { manomDiff = 1, baroTrapped = true } = {}) {
  bands(['#101533', '#171d42', '#1e2859', '#253573'], -800, 900);
  // Distant coral arches
  shape(spline([[120, 890], [180, 460], [340, 380], [490, 520], [520, 890]]), { fill: '#22316b', lw: 5 });
  shape(spline([[1350, 890], [1420, 410], [1640, 330], [1820, 540], [1860, 890]]), { fill: '#22316b', lw: 5 });
  // Seabed
  shape(spline([[X0, 890], [300, 868], [960, 882], [1620, 864], [X1, 888], [X1, 1500], [X0, 1500]]), {
    fill: '#2d438a', lw: 7,
    shade: () => fillOnly(rect(X0, 945, X1 - X0, 600), '#1f3068', { boil: .3 })
  });
  // Seafoam kelp
  for (const kx of [140, 1740, 1810]) {
    const sw = Math.sin(t * 2.2 + kx) * 20;
    shape(spline([[kx - 14, 880], [kx + sw, 720], [kx - sw * .6, 560], [kx + 12, 430], [kx + 32, 560], [kx + 18, 880]]), { fill: '#9ef0c8', lw: 6 });
  }
  // Spouting Cylinder (left: x=170..300 so jets arc clearly in open space)
  shape(rr(170, 380, 130, 490, 14), {
    fill: '#5cc4b8', lw: 7,
    shade: () => {
      fillOnly(rect(250, 380, 60, 490), '#3b9b92', { boil: .3 });
      fillOnly(ell(235, 390, 65, 16, 20), '#9ef0c8', { boil: .3 });
    }
  });
  // 3 holes + 3 parabolic water jets (bottom shoots furthest!)
  for (const [hy, reach] of [[490, 85], [630, 195], [770, 330]]) {
    dot(300, hy, 7);
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      pts.push([300 + u * reach, hy + u * u * (875 - hy) + Math.sin(t * 14 + i) * 3]);
    }
    stroke(pts, 10, { line: '#9ef0c8' });
    stroke(pts, 5, { line: '#ffffff' });
  }
  text('p = hρg', 235, 345, { font: '400 40px VT323', fill: '#9ef0c8', outlineW: 7 });

  // U-Tube Manometer (x=1320) & Mercury Barometer with trapped gas (x=1600)
  manometer(1320, 870, manomDiff);
  barometer(1600, 870, baroTrapped, t);
}

export function manometer(cx, baseY, diff = 1) {
  push(); translate(cx, baseY);
  // Stand
  shape(rr(-110, -390, 220, 390, 12), { fill: '#263673', lw: 6 });
  // U-tube glass outline
  const U = [[-70, -340], [-70, -110], [-36, -60], [36, -60], [70, -110], [70, -340]];
  stroke(U, 34, { line: INK });
  stroke(U, 22, { line: '#dbefff' });
  // Liquid column inside U-tube (left lower when P_gas > P_atm; right lower when P_gas < P_atm)
  const lh = -190 + diff * 55, rh = -190 - diff * 55;
  stroke([[-70, lh], [-70, -110], [-36, -60], [36, -60], [70, -110], [70, rh]], 18, { line: '#e86a68' });
  stroke([[-84, lh], [84, lh]], 3, { line: '#ffe066' });
  text('Δp = hρg', 0, -420, { font: '400 36px VT323', fill: '#ffe066', outlineW: 7 });
  pop();
}

export function barometer(cx, baseY, trapped = true, t = 0) {
  push(); translate(cx, baseY);
  // Open reservoir
  shape(rr(-75, -90, 150, 90, 8), {
    fill: '#dbefff', lw: 6,
    shade: () => fillOnly(rect(-80, -52, 160, 60), '#e86a68', { boil: .3 })
  });
  // Long vertical tube
  shape(rr(-22, -430, 44, 380, 18), {
    fill: '#dbefff', lw: 6,
    shade: () => {
      fillOnly(rect(-24, -310, 48, 270), '#e86a68', { boil: .3 });
      if (trapped) {
        fillOnly(ell(-4, -365 + Math.sin(t * 4) * 4, 9, 9, 14), '#9ef0c8', { boil: .3 });
        fillOnly(ell(6, -390 + Math.cos(t * 3.5) * 4, 6, 6, 12), '#9ef0c8', { boil: .3 });
      }
    }
  });
  text('P_trap!', 0, -460, { font: '400 34px VT323', fill: '#ff8a7a', outlineW: 7 });
  pop();
}

export function pufferSquid(x, y, s = 1, t = 0, { squish = 0, look = [0, 0] } = {}) {
  push(); translate(x, y); scale(s * (1 + squish * .35), s * (1 - squish * .35));
  for (let i = -2; i <= 2; i++) {
    shape(noodle([i * 22, 10], [i * 28 + Math.sin(t * 7 + i) * 10, 56], i * 6, 16, 10), { fill: '#e86a68', lw: 5 });
  }
  shape(ell(0, -34, 68, 56, 36), {
    fill: '#e86a68', lw: 7,
    shade: () => fillOnly(ell(24, -18, 42, 42, 24), '#c44d4b', { boil: .4 })
  });
  for (const ex of [-26, 0, 26]) {
    eye(ex, -42, 15, 17, { look, pupil: 3.5, lw: 5, skin: '#e86a68' });
  }
  mouth(0, -8, 30, { o: .35 + squish * .4, sm: -.6, lw: 5, teeth: false });
  pop();
}

// —— 2. World 2: Phase-Change Steam Plateau (Magenta, Tangerine, Lemon Steam) ——
export function plateau(t, { tempC = 100 } = {}) {
  bands(['#4e1236', '#6d1b4b', '#8e2761', '#a8557a'], -800, 900);
  // Giant Heating Curve mountain silhouette!
  // Slope (ice) -> flat 0°C shelf -> slope (water) -> long flat 100°C boiling plateau -> steam slope
  const curve = [
    [X0, 880], [220, 880], [480, 740], [820, 740], [1080, 590], [1660, 590], [1940, 410], [X1, 410],
    [X1, 1500], [X0, 1500]
  ];
  shape(curve, {
    fill: '#f27d38', lw: 8,
    shade: () => {
      fillOnly(rect(470, 740, 360, 44), '#a6e3ff', { boil: .3 });   // 0°C ice-water shelf
      fillOnly(rect(1080, 590, 580, 54), '#ffd466', { boil: .3 });  // 100°C boiling pool
    }
  });
  // Rising bubbles in 100°C boiling pool
  for (let i = 0; i < 9; i++) {
    const u = (t * .8 + i * .13) % 1;
    const bx = 1140 + i * 58 + Math.sin(t * 5 + i) * 8;
    const by = 635 - u * 110;
    shape(ell(bx, by, 10 + (i % 3) * 4, 10 + (i % 3) * 4, 16), { fill: '#ffe680', lw: 4 });
  }
  text('0°C MELT', 650, 795, { font: '400 34px VT323', fill: '#fff', outlineW: 6 });
  text('100°C BOIL (CONST E_k)', 1370, 660, { font: '400 36px VT323', fill: '#fff', outlineW: 6 });

  // Giant thermometer standing on plateau
  push(); translate(1620, 590);
  shape(rr(-22, -260, 44, 240, 22), {
    fill: '#fffdf7', lw: 7,
    shade: () => fillOnly(rect(-12, -160, 24, 150), '#ff4757', { boil: .3 })
  });
  shape(ell(0, -18, 34, 34, 24), { fill: '#ff4757', lw: 7 });
  text(`${tempC}°C`, 0, -292, { font: '400 40px VT323', fill: '#ffe680', outlineW: 7 });
  pop();
}

export function dustSprite(x, y, t) {
  // Zig-zag Brownian motion offset
  const jx = Math.sin(t * 17) * 18 + Math.cos(t * 29) * 10;
  const jy = Math.cos(t * 19) * 14 + Math.sin(t * 23) * 9;
  push(); translate(x + jx, y + jy);
  // Invisible air-molecule bump arrows
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + i * 2.1, r = 56 + ((t * 3 + i) % 1) * 14;
    dot(Math.cos(a) * r, Math.sin(a) * r, 5, '#ffe680');
  }
  shape(ell(0, 0, 36, 34, 24), { fill: '#331c2e', lw: 6 });
  eye(-13, -4, 12, 14, { look: [Math.sin(t * 8), Math.cos(t * 7)], pupil: 3, lw: 4, skin: '#331c2e' });
  eye(13, -4, 12, 14, { look: [Math.sin(t * 8), Math.cos(t * 7)], pupil: 3, lw: 4, skin: '#331c2e' });
  pop();
}

// —— 3. World 3: The Piston Chamber (Ultraviolet, Gold, Mint) ——
export function pistonWorld(t, { mode = 'boyle', u = .5 } = {}) {
  bands(['#231447', '#321b69', '#3b1f7a'], -800, 900);
  shape(rect(X0, 860, X1 - X0, 900), { fill: '#231b38', lw: 7 });
  // Chamber frame (symmetrical centered at x=960)
  const cx = 960, cy = 540;
  shape(rr(cx - 340, 180, 680, 680, 24), {
    fill: '#1b1236', lw: 8,
    shade: () => fillOnly(rect(cx + 220, 180, 130, 680), '#140c29', { boil: .2 })
  });

  if (mode === 'boyle') {
    const py = lerp(280, 560, u);
    // Compressed chamber interior
    shape(rr(cx - 260, py, 520, 820 - py, 10), { fill: '#68d8a6', lw: 7 });
    // Plunger
    shape(rect(cx - 268, py - 50, 536, 52), { fill: '#f4c430', lw: 7 });
    shape(rect(cx - 34, 120, 68, py - 168), { fill: '#b8c2cc', lw: 7 });
    // Fast colliding particles
    drawParticles(cx - 230, py + 24, 460, 790 - py, 16, t * 2.2);
    text('BOYLE: P₁V₁ = P₂V₂ (CONST T)', cx, 230, { font: '400 44px VT323', fill: '#f4c430', outlineW: 7 });
  } else if (mode === 'charles') {
    const py = lerp(520, 270, u);
    shape(rr(cx - 260, py, 520, 760 - py, 10), { fill: '#68d8a6', lw: 7 });
    shape(rect(cx - 268, py - 46, 536, 48), { fill: '#f4c430', lw: 7 });
    // Bunsen flame underneath
    for (let k = -1; k <= 1; k++) {
      shape(spline([[cx + k * 70 - 24, 850], [cx + k * 70, 765 - Math.sin(t * 20 + k) * 12], [cx + k * 70 + 24, 850]]), { fill: '#ff7b29', lw: 5 });
    }
    drawParticles(cx - 230, py + 24, 460, 730 - py, 14, t * (1.2 + u * 1.4));
    text('CHARLES: V₁/T₁ = V₂/T₂ (CONST P)', cx, 230, { font: '400 44px VT323', fill: '#f4c430', outlineW: 7 });
  } else {
    // Pressure Law: rigid round flask + Bourdon gauge spiking!
    shape(ell(cx, 560, 200, 190, 36), { fill: '#68d8a6', lw: 8 });
    shape(rect(cx - 48, 300, 96, 100), { fill: '#68d8a6', lw: 7 });
    // Giant Bourdon pressure gauge
    push(); translate(cx + 250, 380);
    shape(ell(0, 0, 74, 74, 30), { fill: '#fffdf7', lw: 7 });
    const ang = lerp(-2.2, 0.9, u);
    stroke([[0, 0], [Math.cos(ang) * 52, Math.sin(ang) * 52]], 6, { line: '#e63946' });
    dot(0, 0, 9);
    pop();
    for (let k = -1; k <= 1; k++) {
      shape(spline([[cx + k * 60 - 20, 850], [cx + k * 60, 760 - Math.sin(t * 24 + k) * 14], [cx + k * 60 + 20, 850]]), { fill: '#ff5247', lw: 5 });
    }
    drawParticles(cx - 140, 430, 280, 260, 16, t * (1.6 + u * 1.8));
    text('PRESSURE LAW: P₁/T₁ = P₂/T₂ (CONST V)', cx, 230, { font: '400 42px VT323', fill: '#f4c430', outlineW: 7 });
  }
}

function drawParticles(x, y, w, h, count, t) {
  for (let i = 0; i < count; i++) {
    const px = x + ((hash(i * 3.1) * w + t * (140 + hash(i * 5.7) * 160)) % w);
    const py = y + Math.abs(((hash(i * 9.3) * h + t * (120 + hash(i * 2.3) * 140)) % (2 * h)) - h);
    dot(px, py, 7, '#140d1c');
    dot(px, py, 4, '#fffdf7');
  }
}

export function cubeFrog(x, y, t, squish = 0) {
  push(); translate(x, y); scale(1 + squish * .25, 1 - squish * .3);
  shape(rr(-44, -40, 88, 74, 16), { fill: '#7ee081', lw: 6, shade: () => fillOnly(rect(12, -40, 36, 74), '#57b85a', { boil: .3 }) });
  eye(-22, -42, 16, 18, { look: [0, .2], pupil: 4, lw: 5, skin: '#7ee081' });
  eye(22, -42, 16, 18, { look: [0, .2], pupil: 4, lw: 5, skin: '#7ee081' });
  mouth(0, -6, 36, { o: .15, sm: -.4, lw: 5, teeth: false });
  pop();
}

// —— 4. World 4: Suspiciously Normal Beige Exam Hall ——
export function examWorld(t, { clockSec = 2, showPaper = false, redMark = 0 } = {}) {
  fillOnly(rect(X0, -1200, X1 - X0, 2100), '#d8cca8', { boil: 0 });
  fillOnly(rect(X0, 860, X1 - X0, 900), '#b4a57c', { boil: 0 });
  shape(rect(X0, 830, X1 - X0, 32), { fill: '#948660', lw: 6 });
  // Fluorescent lights
  shape(rr(660, 20, 600, 44, 10), { fill: '#f7f4ea', lw: 6 });
  // Drab chalkboard
  shape(rr(560, 210, 800, 320, 8), {
    fill: '#4a493e', lw: 7,
    shade: () => {
      text('IGCSE PHYSICS — UNIT 5', 960, 285, { font: '400 44px VT323', fill: '#e8e2cc' });
      text('SILENCE IN THE EXAM HALL', 960, 355, { font: '400 38px VT323', fill: '#d8cca8' });
    }
  });
  // Clock 00:02
  shape(rr(1440, 140, 220, 96, 10), {
    fill: '#3c392f', lw: 6,
    shade: () => text(`00:${String(clockSec).padStart(2, '0')}`, 1550, 190, { font: '400 62px VT323', fill: '#efe6c8' })
  });
  // Exam desk
  shape(rr(520, 710, 420, 28, 6), { fill: '#7d7754', lw: 6 });
  shape(rect(560, 738, 28, 122), { fill: '#5f5a3e', lw: 6 });
  shape(rect(872, 738, 28, 122), { fill: '#5f5a3e', lw: 6 });

  if (showPaper) {
    // OTS foreground shoulder corner + ruled exam paper + Pip's pencil hand
    shape(spline([[120, 1080], [220, 740], [420, 680], [500, 1080]]), { fill: '#6e7a38', lw: 8 });
    shape(rr(560, 210, 800, 640, 14), {
      fill: '#fcf8eb', lw: 8,
      shade: () => {
        for (let ry = 270; ry < 800; ry += 52) stroke([[590, ry], [1330, ry]], 2, { line: '#d5deeb' });
        stroke([[650, 220], [650, 840]], 3, { line: '#f0b8b8' });
        text('Q4. V₁ = 200 cm³ at 27°C -> 177°C', 960, 310, { font: '800 34px "Baloo 2"', fill: '#3c392f' });
        text('V₂ = 200 × (177 / 27)', 960, 420, { font: '800 48px "Baloo 2"', fill: '#2c3e50' });
        text('= 1311 cm³  ✓', 960, 524, { font: '800 52px "Baloo 2"', fill: '#2c3e50' });
        if (redMark > 0) {
          stroke(arc(1105, 420, 48, 36, 0, TAU * clamp(redMark, 0, 1), 24), 7, { line: '#e63946' });
          text('NEED KELVIN (+273)!', 960, 650, { font: '800 44px "Baloo 2"', fill: '#e63946' });
        }
      }
    });
    // Pip's yellow pencil resting on bottom right of sheet
    push(); translate(1210, 595); rotate(-0.45);
    shape(rr(-10, -90, 20, 160, 4), { fill: '#f4c430', lw: 5 });
    shape([[-10, -90], [0, -118], [10, -90]], { fill: '#eac6ab', lw: 5 });
    pop();
  }
}
