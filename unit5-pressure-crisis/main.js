// main.js — Unit 5: Pressure Crisis (Sci-Fi Sitcom Toon)
import { clamp, lerp, seg, ss, eo, ei, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, rr, rect, dot, text, screenRect, reset } from './toon.js';
import { margo, pip, baroToaster, PAL } from './chars.js';
import * as Wd from './worlds.js';
import { DUR, q, VO, SHOTS, shotAt, WIPES, TAGS, T, CUES } from './timeline.js';

init(document.getElementById('c'));
const J = async f => { try { const r = await fetch(f); if (r.ok) return await r.json(); } catch (e) { } return null; };
const LINES = (await J('lines.json')) || [];
const DURS = (await J('voices/dur.json')) || {};
const LIPS = (await J('voices/lips.json')) || {};
const LINE = Object.fromEntries(LINES.map(l => [l.id, l]));
const vdur = id => DURS[id] ?? (LINE[id] ? LINE[id].text.length * 0.065 : 2.0);

function talk(who, t) {
  const tq = q(t);
  for (const [id, t0] of Object.entries(VO)) {
    const L = LINE[id]; if (!L || L.who !== who) continue;
    if (tq >= t0 && tq < t0 + vdur(id)) {
      const k = Math.floor((tq - t0) * 24), lp = LIPS[id];
      const o = lp ? (lp.o[k] ?? 0.35) : 0.45 * (1 + Math.sin(tq * 22)) / 2;
      const b = lp ? (lp.b[k] ?? 0.5) : 0.5;
      return { o, w: 0.82 + 0.42 * b - 0.18 * o, talking: true };
    }
  }
  return { o: 0, w: 1, talking: false };
}

const autoBlink = (t, seed) => {
  const k = Math.floor(t * 12);
  return hash(Math.floor(k / 28) * seed) > 0.45 && (k % 28 === 0 || k % 28 === 1);
};
const popOpen = x => x <= 0 ? 0 : back(clamp(x / 0.32), 1.6);
const landSq = (t, tl) => { const u = t - tl; if (u < 0 || u > 0.5) return 1; return 1 - 0.22 * Math.exp(-u * 9) * Math.cos(u * 30); };
const arcPos = (t, t0, t1, a, b, h) => { const u = clamp((t - t0) / (t1 - t0)); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * h]; };

function cam(cx, cy, z, rot = 0, shake = 0, t = 0) {
  reset(); translate(W / 2, H / 2);
  if (shake) {
    const f = Math.floor(t * 24);
    translate((hash(f) - 0.5) * shake * 2, (hash(f + 77) - 0.5) * shake * 2);
  }
  scale(z); if (rot) rotate(rot); translate(-cx, -cy);
}

function M(t, o = {}) {
  const m = talk('MARGO', t), tq = q(t);
  return {
    x: 1180, y: 900, s: 1, face: -1, lid: 0.50, look: [-0.2, 0], t,
    blink: autoBlink(t, 7.1),
    armR: { h: [24, 165], bend: 18 }, armL: { h: [-24, 165], bend: -18 },
    mouth: { o: m.o, w: m.w, sm: -0.35 },
    sq: 1 + 0.008 * Math.sin(tq * 2.2),
    headTilt: 0.05 + (m.talking ? (m.o - 0.3) * 0.06 : 0),
    ...o,
  };
}
function P(t, o = {}) {
  const m = talk('PIP', t), tq = q(t);
  return {
    x: 720, y: 900, s: 1, face: 1, t, nerv: 0.45, look: [0.4, -0.1],
    blink: autoBlink(t, 11.3),
    armR: { h: [20, 72], bend: 14 }, armL: { h: [-20, 72], bend: -14 },
    mouth: { o: m.o * 1.15, w: m.w, sm: -0.5 },
    sq: 1 + 0.012 * Math.sin(tq * 3.1),
    headTilt: m.talking ? (m.o - 0.3) * 0.09 : Math.sin(tq * 1.7) * 0.03,
    ...o,
  };
}
function sucked(ch, t, t0, t1, px, py) {
  const u = ei(seg(t, t0, t1)); if (u <= 0) return ch;
  return { ...ch, x: lerp(ch.x, px, u), y: lerp(ch.y, py + 180, u), s: (ch.s ?? 1) * (1 - u * 0.92), sq: 1 + u * 0.55, lean: (ch.lean || 0) + u * 0.35 };
}
function spit(ch, t, t0, tl, from, h = 150) {
  if (t < t0) return null;
  if (t < tl) {
    const [x, y] = arcPos(t, t0, tl, from, [ch.x, ch.y], h);
    const u = seg(t, t0, tl);
    return { ...ch, x, y, sq: 1.24 - u * 0.24, s: (ch.s ?? 1) * lerp(0.42, 1, eo(u * 2)), armR: { h: [55, -135], bend: 25 }, armL: { h: [-55, -135], bend: -25 } };
  }
  return { ...ch, sq: landSq(t, tl) };
}

// ———— Shots ————
const SH = {};
SH.s1_store = (t, tq) => {
  cam(lerp(920, 960, ss(seg(t, 0, 5.5))), 540, lerp(1.0, 1.12, ss(seg(t, 0, 5.5))));
  Wd.storeroom(t, { duckFall: ss(seg(t, T.duckDrop[0], T.duckDrop[1])) });
  margo(M(t, { x: 1260, holdR: 'toaster', armR: { h: [36, 120], bend: 30 }, look: [-0.4, 0.1] }));
  pip(P(t, { x: 740, nerv: 0.9, sweat: t, holdR: 'cards', armR: { h: [42, 30 + Math.sin(tq * 16) * 14], bend: 24 }, look: [0.5, -0.2] }));
};

SH.s2_toast = (t, tq) => {
  const sh = t >= T.portal1 && t < T.portal1 + 0.4 ? 12 * (1 - seg(t, T.portal1, T.portal1 + 0.4)) : 0;
  cam(lerp(1020, 980, ss(seg(t, 5.5, 7.8))), 540, lerp(1.18, 1.05, ss(seg(t, 5.5, 7.8))), 0, sh, t);
  const wash = seg(t, T.portal1, T.portal1 + 0.25);
  Wd.storeroom(t, { duckFall: 1, wash });
  const op = t < T.portal1 ? 0 : popOpen(t - T.portal1);
  Wd.portal(950, 590, 230, t, { open: op });
  const lev = seg(tq, T.lever - 0.1, T.lever + 0.15);
  margo(M(t, { x: 1280, holdR: 'toaster', lever: lev, glow: wash, needle: 0.2 + wash * 0.75, armR: { h: [64, 70], bend: 36 } }));
  const hop = seg(tq, T.portal1 + 0.05, T.portal1 + 0.45);
  pip(P(t, { x: 640 - Math.sin(hop * Math.PI) * 50, y: 900 - Math.sin(hop * Math.PI) * 65, nerv: 1, sweat: t, look: [0.7, 0] }));
};

SH.s3_rush = (t) => {
  const u = ei(seg(t, 7.8, 8.8));
  cam(950, 590, lerp(1.05, 6.8, u));
  Wd.storeroom(t, { duckFall: 1, wash: 1 });
  Wd.portal(950, 590, 230, t);
  const mp = sucked(M(t, { x: 1280, holdR: 'toaster', glow: 1 }), t, 7.85, 8.35, 950, 590);
  const pp = sucked(P(t, { x: 640, nerv: 1 }), t, 7.8, 8.25, 950, 590);
  if (t < 8.35) margo(mp);
  if (t < 8.25) pip(pp);
};

SH.s4_trenchWide = (t, tq) => {
  cam(lerp(900, 960, ss(seg(t, 8.8, 14.3))), 540, 1.0);
  Wd.trench(t, { manomDiff: 0.7 });
  const sq = Math.abs(Math.sin(t * 3.5)) * seg(t, 10.6, 14.3);
  Wd.pufferSquid(1090, 845, 0.92, t, { squish: sq * 0.6, look: [-0.6, 0] });
  if (t > 10.6) {
    const sy = lerp(520, 770, ss(seg(t, 10.6, 11.4)));
    push(); translate(1090, sy);
    shape([[-48, -56], [42, -56], [30, -24], [10, -22], [5, 0], [-9, 0], [-14, -22], [-56, -24]], { fill: '#e86a68', lw: 6 });
    text('p = F/A (tiny A!)', 0, -86, { font: '400 32px VT323', fill: '#ffe066', outlineW: 6 });
    pop();
  }
  const op = t < 10.0 ? popOpen(t - 8.8) : 1 - ei(seg(t, 10.0, 10.3));
  Wd.portal(220, 320, 145, t, { open: op });
  const vp = spit(M(t, { x: 850, y: 890, face: -1, holdR: 'tea', armR: { h: [42, 110], bend: 34 } }), tq, 8.85, 9.25, [220, 320], 110);
  const pp = spit(P(t, { x: 640, y: 890, nerv: 1, sweat: t }), tq, 9.0, 9.4, [220, 320], 90);
  if (pp) pip(pp);
  if (vp) margo(vp);
};

SH.s5_margoReact = (t) => {
  cam(850, 440, 2.25);
  Wd.trench(t, { manomDiff: 0.7 });
  margo(M(t, { x: 850, y: 890, face: -1, holdR: 'tea', armR: { h: [44, 98], bend: 38 }, lid: 0.54, brow: -0.2, look: [-0.2, 0.05] }));
  text('1 Pa = 1 N/m²', 600, 320, { font: '400 34px VT323', fill: '#9ef0c8', outlineW: 6 });
};

SH.s6_manometer = (t) => {
  const cx = lerp(960, 1300, eo(seg(t, 19.0, 19.6)));
  cam(cx, 560, 1.38);
  Wd.trench(t, { manomDiff: Math.sin(t * 2.4) * 0.9 });
  margo(M(t, { x: 1020, y: 890, face: 1, armR: { h: [90, 20], bend: 14 }, look: [0.7, -0.2] }));
  pip(P(t, { x: 800, y: 890, nerv: 0.7, look: [0.8, -0.2] }));
};

SH.s7_barometer = (t) => {
  cam(1580, 500, 1.95);
  Wd.trench(t, { baroTrapped: true });
  const op = t < T.portal2 ? 0 : popOpen(t - T.portal2);
  Wd.portal(1400, 560, 190, t, { open: op });
  let pp = P(t, { x: 1300, y: 890, nerv: 1, look: [0.6, -0.4], eyeS: 1.15 });
  pp = sucked(pp, t, 26.2, 26.75, 1400, 560);
  if (t < 26.75) pip(pp);
};

SH.s8_plateau = (t, tq) => {
  const cx = lerp(680, 1160, ss(seg(t, 26.8, 32.9)));
  const cy = lerp(520, 410, ss(seg(t, 26.8, 32.9)));
  cam(cx, cy, 0.92);
  Wd.plateau(t, { tempC: 100 });
  Wd.dustSprite(870, 415, t);
  const op = t < 28.0 ? popOpen(t - 26.8) : 1 - ei(seg(t, 28.0, 28.3));
  Wd.portal(420, 420, 140, t, { open: op });
  const pp = spit(P(t, { x: 600, y: 740, nerv: 0.9, sweat: t, look: [0.3, -0.4] }), tq, 26.85, 27.25, [420, 420], 95);
  const vp = spit(M(t, { x: 1120, y: 590, face: -1 }), tq, 26.95, 27.35, [420, 420], 110);
  if (pp) pip(pp);
  if (vp) margo(vp);
};

SH.s9_plateauReact = (t) => {
  if (t < 34.1) {
    cam(760, 490, 2.25);
    Wd.plateau(t, { tempC: 100 });
    pip(P(t, { x: 760, y: 740, nerv: 1.0, sweat: t, look: [0.8, -0.3] }));
  } else {
    const sh = t < 34.4 ? 10 * (1 - seg(t, 34.1, 34.4)) : 0;
    cam(1260, 320, 2.0, 0, sh, t);
    Wd.plateau(t, { tempC: 100 });
    margo(M(t, { x: 1200, y: 590, face: 1, armR: { h: [110, -40], bend: 18 }, lid: 0.55, look: [0.7, -0.2] }));
  }
};

SH.s10_boilPortal = (t) => {
  const u = seg(t, 40.3, 42.4);
  cam(lerp(1280, 1380, u), lerp(440, 360, u), lerp(1.15, 3.6, ei(seg(t, 41.6, 42.4))));
  Wd.plateau(t, { tempC: 100 });
  const op = t < T.portal3 ? 0 : popOpen(t - T.portal3);
  Wd.portal(1380, 360, 210, t, { open: op });
  let mp = M(t, { x: 1160, y: 590, face: 1, holdR: 'toaster', glow: op });
  let pp = P(t, { x: 960, y: 740, nerv: 0.9 });
  mp = sucked(mp, t, 41.4, 42.2, 1380, 360);
  pp = sucked(pp, t, 41.3, 42.1, 1380, 360);
  if (t < 42.2) margo(mp);
  if (t < 42.1) pip(pp);
};

SH.s11_boyle = (t) => {
  cam(960, 520, 1.06);
  const u = ss(seg(t, 42.5, 45.9));
  Wd.pistonWorld(t, { mode: 'boyle', u });
  Wd.cubeFrog(1440, 825, t, u);
  margo(M(t, { x: 420, y: 860, face: 1, armR: { h: [80, 10], bend: 20 }, look: [0.7, -0.2] }));
  pip(P(t, { x: 960, y: 810, s: 0.85, sq: 1 - u * 0.45, nerv: 1, look: [0, -0.3] }));
};

SH.s11_charles = (t) => {
  cam(960, 520, 1.06);
  const u = ss(seg(t, 46.3, 49.2));
  Wd.pistonWorld(t, { mode: 'charles', u });
  Wd.cubeFrog(1440, 825, t, 0.2);
  margo(M(t, { x: 420, y: 860, face: 1, armR: { h: [85, -20], bend: 22 }, look: [0.7, -0.3] }));
  pip(P(t, { x: 960, y: lerp(755, 620, u), s: 0.85, nerv: 1, sweat: t }));
};

SH.s11_pressure = (t) => {
  cam(960, 520, 1.06);
  const u = ss(seg(t, 49.6, 53.2));
  Wd.pistonWorld(t, { mode: 'pressure', u });
  Wd.cubeFrog(1440, 825, t, 0.1);
  margo(M(t, { x: 420, y: 860, face: 1, armR: { h: [85, -30], bend: 16 }, look: [0.7, -0.2] }));
  pip(P(t, { x: 1460, y: 860, face: -1, nerv: 1, sweat: t, look: [-0.7, -0.2] }));
};

SH.s12_kelvin = (t) => {
  const sh = t < 56.1 ? 16 * (1 - seg(t, 53.55, 56.1)) : 0;
  cam(960, 500, lerp(1.18, 1.32, seg(t, 53.5, 56.2)), 0, sh, t);
  Wd.pistonWorld(t, { mode: 'pressure', u: 1 });
  const op = t < T.portal4 ? 0 : popOpen(t - T.portal4);
  Wd.portal(960, 520, 210, t, { open: op });
  let pp = P(t, { x: 960, y: 845, nerv: 1.2, eyeS: 1.25, pupil: 2.5, mouthS: 1.4, armR: { h: [60, -110], bend: 20 }, armL: { h: [-60, -110], bend: -20 } });
  pp = sucked(pp, t, 57.4, 57.95, 960, 520);
  if (t < 57.95) pip(pp);
};

SH.s13_examOTS = (t) => {
  if (t < T.otsSnap) {
    cam(920, 540, 1.04);
    Wd.examWorld(t, { clockSec: 2, showPaper: false });
    margo(M(t, { x: 1180, y: 860, face: -1, look: [-0.6, 0.2] }));
    pip(P(t, { x: 700, y: 860, face: 1, holdR: 'pencil', armR: { h: [42, 60], bend: 22 }, look: [0.3, 0.4] }));
  } else {
    cam(960, 520, 1.15);
    Wd.examWorld(t, { clockSec: 2, showPaper: true, redMark: 0 });
  }
};

SH.s14_verdict = (t) => {
  const silPush = seg(t, T.sil2[0], T.sil2[1]);
  const z = lerp(1.08, 1.32, silPush);
  cam(940, 520, z);
  Wd.examWorld(t, { clockSec: t >= T.bell ? 0 : 2, showPaper: false });
  const toastU = seg(t, T.toastPop, T.toastPop + 0.35);
  margo(M(t, {
    x: 1180, y: 860, face: -1, holdR: 'toaster', toast: toastU,
    armR: { h: [40, 115], bend: 30 }, lid: 0.56, brow: t >= 63.6 ? -0.35 : 0,
    look: [-0.5, 0.1]
  }));
  const dead = t >= 66.0;
  pip(P(t, {
    x: 700, y: 860, face: 1, nerv: dead ? 0 : 0.2,
    look: dead ? [0, 0.3] : [0.7, -0.1],
    mouth: dead ? { o: 0.12, sm: -1, w: 0.5 } : undefined,
    sweat: dead ? t : null
  }));
};

// ———— Screen Layer: Wipe, Tags, Title, Subtitles ————
function wipe(t) {
  for (const [tc, hw] of WIPES) {
    const d = Math.abs(t - tc); if (d > hw) continue;
    const u = 1 - d / hw, R = 1380 * Math.pow(u, 0.6);
    reset(); Wd.portal(960, 540, R, t, { open: 1, sx: 1, spin: 2.2 });
    if (d < 0.03) screenRect('#ebfeff', 0.65);
  }
}

function tag(t) {
  for (const [a, b, id, desc, bg, fg] of TAGS) {
    if (t < a || t >= b) continue;
    const u = t - a, n = Math.floor(u * 46), s1 = id.slice(0, n), s2 = desc.slice(0, Math.max(0, n - id.length));
    reset();
    const pop_ = back(seg(t, a, a + 0.18), 2.1);
    push(); translate(68, 56); scale(pop_);
    g.font = '400 48px VT323'; const wId = g.measureText('▶ ' + id).width;
    g.font = '400 36px VT323'; const wDesc = g.measureText(desc).width;
    const w1 = Math.max(wId, wDesc) + 64;
    shape(rr(0, 0, Math.max(410, w1), 110, 12), { fill: bg, lw: 7 });
    text('▶ ' + s1 + (n < id.length && Math.floor(t * 6) % 2 ? '█' : ''), 24, 36, { font: '400 48px VT323', fill: fg, align: 'left' });
    text(s2, 24, 82, { font: '400 36px VT323', fill: fg, align: 'left' });
    pop();
  }
}

function titleCard(t) {
  const [a, b] = T.title; if (t < a || t >= b) return;
  const u = seg(q(t), a, a + 0.25), s = u < 1 ? back(u, 2.2) : 1, out = 1 - seg(t, b - 0.18, b);
  reset(); translate(960, 108); scale(s * out, s);
  text('UNIT 5: PRESSURE CRISIS', 10, 10, { font: '400 76px Bungee', fill: '#f4b942', outlineW: 20, outlineCol: INK });
  text('UNIT 5: PRESSURE CRISIS', 0, 0, { font: '400 76px Bungee', fill: '#fff7df', outlineW: 20, outlineCol: INK });
}

const WHO_COL = { MARGO: '#9b2c4a', PIP: '#c79a2b' };
const WORLD_CUTS = [8.8, 26.8, 42.4, 56.35, 58.0, 62.0, 69.5];
const VO_LIST = Object.entries(VO).sort((a, b) => a[1] - b[1]);
const SUBS = VO_LIST.map(([id, t0], idx) => {
  const L = LINE[id]; if (!L) return null;
  const txt = L.sub || L.text, d = vdur(id);
  let t1 = t0 + Math.max(d + 0.35, 0.9 + txt.length / 17);
  const cut = WORLD_CUTS.find(c => c > t0 + 0.1);
  if (cut && t1 > cut) t1 = Math.max(cut - 0.02, t0 + d + 0.06);
  const nextVo = VO_LIST[idx + 1]?.[1];
  if (nextVo && t1 > nextVo - 0.04) t1 = Math.max(nextVo - 0.04, t0 + d + 0.02);
  return { id, t0, t1, who: L.who, text: txt };
}).filter(Boolean);

function wrapSub(str) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = '800 48px "Baloo 2"';
  if (g.measureText(str).width < 1280) return [str];
  const mid = str.length / 2; let best = -1;
  for (let i = 0; i < str.length; i++) if (str[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return [str.slice(0, best), str.slice(best + 1)];
}

function subs(t) {
  const act = SUBS.filter(s => t >= s.t0 && t < s.t1).slice(-2);
  let y = H - 88;
  for (let i = act.length - 1; i >= 0; i--) {
    const s = act[i], a = i === act.length - 1 ? 1 : 0.7, lines = wrapSub(s.text);
    const pop_ = back(seg(t, s.t0, s.t0 + 0.12), 2);
    g.setTransform(1, 0, 0, 1, 0, 0); g.font = '800 48px "Baloo 2"';
    const tw = Math.max(...lines.map(l => g.measureText(l).width));
    g.font = '800 26px "Baloo 2"'; const nw = g.measureText(s.who).width + 34;
    const total = nw + 22 + tw, x0 = (W - total) / 2, y0 = y - (lines.length - 1) * 62;
    reset(); g.globalAlpha = a;
    push(); translate(x0 + nw / 2, y0 - 4); scale(pop_); translate(-nw / 2, 0);
    shape(rr(0, -22, nw, 44, 14), { fill: WHO_COL[s.who], lw: 5 });
    text(s.who, nw / 2, 2, { font: '800 26px "Baloo 2"', fill: '#fff' });
    pop();
    lines.forEach((l, k) => text(l, x0 + nw + 22, y0 + k * 62, { font: '800 48px "Baloo 2"', fill: '#fff', align: 'left', outlineW: 11 }));
    g.globalAlpha = 1;
    y = y0 - 80;
  }
}

function modelSheet(t) {
  frame(t);
  screenRect('#ede4cf');
  reset();
  text('MODEL SHEET — UNIT 5: PRESSURE CRISIS', 960, 62, { font: '400 52px Bungee', fill: '#264e58', outlineW: 8, outlineCol: '#fff' });
  margo(M(t, { x: 260, y: 820, face: 1, holdR: 'toaster', lid: 0.5, look: [0.3, 0] }));
  margo(M(t, { x: 560, y: 820, face: -1, holdR: 'tea', lid: 0.62, brow: -0.3, mouth: { o: 0.25, sm: -0.4 }, look: [-0.2, 0] }));
  text('PROF. MARGO (DEADPAN)', 410, 880, { font: '400 36px VT323', fill: INK });
  pip(P(t, { x: 930, y: 820, face: 1, holdR: 'cards', nerv: 0.8, sweat: 0.3, mouth: { o: 0.45, sm: -0.7 } }));
  pip(P(t, { x: 1210, y: 820, face: -1, sq: 0.82, eyeS: 1.2, mouth: { o: 0.8, sm: -0.9 }, armR: { h: [45, -90], bend: 20 } }));
  text('PIP (PANICKY)', 1070, 880, { font: '400 36px VT323', fill: INK });
  Wd.portal(1640, 390, 145, t);
  baroToaster(1640, 740, 0, { lever: 1, glow: 1, needle: 0.85 });
  Wd.pufferSquid(1480, 770, 0.72, t, { squish: 0.2 });
  Wd.dustSprite(1790, 730, t);
  const sw = ['#8fa893', '#2d438a', '#e86a68', '#6d1b4b', '#f27d38', '#3b1f7a', '#f4c430', '#d8cca8', '#38f5ff'];
  sw.forEach((c, i) => shape(rr(120 + i * 190, 940, 150, 70, 10), { fill: c, lw: 6 }));
}

function render(t) {
  const qs = new URLSearchParams(location.search);
  if (qs.get('sheet') === '1') { modelSheet(t); return; }
  frame(t);
  screenRect('#000');
  const [, , name] = shotAt(t), tq = q(t);
  SH[name](t, tq);
  wipe(t);
  if (qs.get('poster') === '1') {
    reset(); translate(960, 108);
    text('UNIT 5: PRESSURE CRISIS', 10, 10, { font: '400 76px Bungee', fill: '#f4b942', outlineW: 20, outlineCol: INK });
    text('UNIT 5: PRESSURE CRISIS', 0, 0, { font: '400 76px Bungee', fill: '#fff7df', outlineW: 20, outlineCol: INK });
    return;
  }
  titleCard(t);
  tag(t);
  subs(t);
}

function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  for (const [id, t0] of Object.entries(VO)) add('vo', t0, { id });
  for (const c of CUES) add('cue', c.t0, c);
  let cur = null;
  for (const [a, b, , w] of SHOTS) {
    if (cur && cur.w === w && Math.abs(cur.b - a) < 0.01) cur.b = b;
    else { if (cur) add('amb', cur.a, { w: cur.w, d: +(cur.b - cur.a).toFixed(3) }); cur = { a, b, w }; }
  }
  add('amb', cur.a, { w: cur.w, d: +(cur.b - cur.a).toFixed(3) });
  add('slam', T.title[0], { v: 0.6 });
  add('plip', 0.85);
  add('click', T.lever);
  add('portalOpen', T.portal1);
  add('portalHum', T.portal1 + 0.1, { d: 8.8 - T.portal1 });
  add('suck', 7.95);
  for (const [tc] of WIPES) add('portalWhoosh', tc - 0.16);
  add('pop', 8.85); add('boing', T.land1); add('squish', T.squish);
  add('blip', 16.5, { v: 0.6 });
  add('portalOpen', T.portal2, { v: 0.7 }); add('suck', 26.25);
  add('pop', 26.85); add('boing', T.land2);
  add('bloop', 29.5); add('bloop', 30.8); add('smack', T.smack);
  add('portalOpen', T.portal3, { v: 0.7 }); add('suck', 41.4);
  add('squish', T.boyleHit + 0.5); add('whoosh', T.charlesHit + 0.4); add('clang', T.pressHit + 0.5);
  add('ding', T.kelvinShake, { v: 0.8 });
  add('portalOpen', T.portal4, { v: 0.65 }); add('suck', 57.45);
  add('scratch', 58.3, { d: 1.5 });
  add('blip', 62.4, { v: 0.5 }); add('blip', 63.1, { v: 0.5 });
  add('bell', T.bell); add('toastPop', T.toastPop);
  return ev.sort((a, b) => a.t - b.t);
}

window.TEXTS = t => {
  const out = [];
  if (t >= T.title[0] && t < T.title[1] - 0.18) {
    out.push({ id: 'title', text: 'UNIT 5: PRESSURE CRISIS', x0: 260, y0: 30, x1: 1660, y1: 190 });
  }
  for (const [a, b, id, desc] of TAGS) {
    if (t >= a + 0.25 && t < b) {
      out.push({ id: `tag_${id}`, text: `${id} ${desc}`, x0: 68, y0: 56, x1: 680, y1: 166 });
    }
  }
  return out;
};

window.render = render;
window.DUR = DUR;
window.EV = events();
window.SUBS = SUBS;

for (const f of ['800 48px "Baloo 2"', '400 50px VT323', '400 76px Bungee']) await document.fonts.load(f);
render(parseFloat(new URLSearchParams(location.search).get('t') ?? '10.5'));
window.READY = true;
