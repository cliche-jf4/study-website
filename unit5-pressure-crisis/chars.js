// chars.js — original cast & props for Unit 5: Pressure Crisis
// Origin at feet, y down; face=1 faces right (3/4 view), -1 mirrors
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { INK, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text } from './toon.js';

export const PAL = {
  // Prof. Margo (deadpan veteran)
  skinM: '#eac6ab', skinMs: '#c99f83',
  hairM: '#d46b34', hairMs: '#a54c1e',
  neckM: '#7a233a', neckMs: '#521527',
  pantM: '#264e58', pantMs: '#19373f',
  bootM: '#4c1c28',
  gogF: '#c99c33', gogL: '#f2c95d',

  // Pip (panicky apprentice)
  skinP: '#c48e63', skinPs: '#9d6d48',
  hairP: '#36213e',
  vestP: '#6e7a38', vestPs: '#4e5825',
  stripeA: '#5c498a', stripeB: '#efe6d2',
  pantP: '#b88b32', pantPs: '#8e6920',
  shoeP: '#b83a3a',
  frameP: '#2a2230', lensP: '#dff4f8',

  // Shared face
  mouthIn: '#4a1829', tongue: '#e8687e', white: '#fffdf7',
  chrome: '#b8c2cc', chromeS: '#8894a1', cyan: '#38f5ff',
};

export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 4.5, skin = PAL.skinM, closed = false, lw = 6, jitter = 0, lower = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .15, rx * .8, ry * .45, Math.PI * .1, Math.PI * .9, 14), lw); return; }
  const E = ell(cx, cy, rx, ry, 36);
  shape(E, {
    fill: PAL.white, lw, shade: () => {
      const px = cx + look[0] * rx * .55 + jitter, py = cy + look[1] * ry * .5;
      dot(px, py, pupil);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], lw);
      }
      if (lower > 0) {
        const yb = cy + ry - lower * 2 * ry;
        fillOnly([[cx - rx * 1.3, yb], [cx + rx * 1.3, yb], [cx + rx * 1.3, cy + ry * 1.4], [cx - rx * 1.3, cy + ry * 1.4]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yb], [cx + rx * 1.2, yb]], lw * .8);
      }
    }
  });
}

export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, skew = 0, lw = 6, teeth = true, tongue = true } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k + skew * k], rc = [cx + hw, cy - sm * k - skew * k];
  if (o < .07) {
    stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw);
    stroke([[lc[0] - 4, lc[1] - 5 * Math.sign(sm || 1)], [lc[0] + 3, lc[1] + 3]], lw * .7);
    return;
  }
  const h = o * mw * .62;
  const up = quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), dn = quad(rc, [cx, cy + h + sm * k * .6], lc, 14);
  shape([...up, ...dn], {
    fill: PAL.mouthIn, lw, shade: () => {
      if (teeth && o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + (cy - Math.min(lc[1], rc[1])) * .2 + 6), PAL.white, { boil: .3 });
      if (tongue) fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), PAL.tongue, { boil: .3 });
    }
  });
}

export function hand(x, y, ang, r = 20, col = PAL.skinM, { fist = false, lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  const pts = fist
    ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  shape(pts, { fill: col, lw });
  stroke([[r * .2, -r * .15], [r * .75, -r * .45]], lw * .6);
  pop();
}

export const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: '#bfe9ff', lw: 5 });

// —— Hardware-as-junk: The Baro-Toaster ——
export function baroToaster(x, y, a = 0, { lever = 0, glow = 0, needle = .2, toast = 0 } = {}) {
  push(); translate(x, y); rotate(a);
  if (toast > 0) {
    const ty = -46 - toast * 48;
    for (const tx_ of [-18, 12]) {
      shape(rr(tx_ - 16, ty, 34, 42, 7), { fill: '#2a1d17', lw: 5, shade: () => fillOnly(rr(tx_ - 11, ty + 6, 24, 30, 4), '#402c22', { boil: .3 }) });
    }
  }
  // Toaster body
  shape(rr(-48, -42, 96, 68, 14), {
    fill: PAL.chrome, lw: 6,
    shade: () => {
      fillOnly(rect(16, -44, 36, 76), PAL.chromeS, { boil: .3 });
      fillOnly(rr(-34, -36, 62, 10, 4), glow ? PAL.cyan : '#29303b', { boil: .3 });
    }
  });
  // Lever slot + plunger
  stroke([[48, -22], [48, 14]], 6);
  shape(rr(40, -18 + lever * 22, 22, 14, 5), { fill: '#e84a3c', lw: 5 });
  // Taped-on Bourdon gauge on the side
  shape(rr(-22, -16, 44, 14, 3), { fill: '#f2df74', lw: 4 });
  shape(ell(-18, -6, 22, 22, 24), { fill: '#fffdf7', lw: 5 });
  const ang = lerp(-2.3, 0.7, clamp(needle, 0, 1));
  stroke([[-18, -6], [-18 + Math.cos(ang) * 15, -6 + Math.sin(ang) * 15]], 3.5, { line: '#d93829' });
  dot(-18, -6, 4);
  if (glow > 0) {
    fillOnly(ell(0, -42, 46 * glow, 14 * glow, 20), 'rgba(56,245,255,0.45)', { boil: .4 });
  }
  pop();
}

export function teaCup(x, y, a = 0, t = 0) {
  push(); translate(x, y); rotate(a);
  shape(spline([[22, -14], [42, -12], [44, 10], [22, 14]], false).concat([[22, 7], [35, 5], [35, -7], [22, -7]]), { fill: '#fff8eb', lw: 5 });
  shape(rr(-24, -26, 48, 50, 8), { fill: '#fff8eb', lw: 6, shade: () => fillOnly(rect(8, -28, 20, 56), '#ddd3be', { boil: .3 }) });
  text('TEA', 0, 2, { font: '800 13px "Baloo 2"', fill: '#7a233a' });
  shape(ell(0, -26, 24, 6, 18), { fill: '#7a4b2a', lw: 4 });
  for (let k = 0; k < 2; k++) {
    const ph = (t * 1.3 + k * .5) % 1;
    stroke(spline([[-8 + k * 16, -34 - ph * 22], [-3 + k * 16, -46 - ph * 22], [-10 + k * 16, -58 - ph * 22]], false), 3.5, { line: `rgba(255,255,255,${.7 * (1 - ph)})` });
  }
  pop();
}

export function flashcards(x, y, a = 0) {
  push(); translate(x, y); rotate(a);
  shape(rr(-28, -36, 54, 68, 6), { fill: '#fff6d6', lw: 5 });
  push(); translate(6, -4); rotate(.14);
  shape(rr(-28, -36, 54, 68, 6), { fill: '#ffffff', lw: 5 });
  text('p=F/A', 0, -10, { font: '400 20px VT323', fill: '#7a233a' });
  text('PV=C', 0, 12, { font: '400 20px VT323', fill: '#264e58' });
  pop();
  pop();
}

// —— Prof. Margo ——
export function margo(P) {
  const f = P.face ?? 1;
  push(); translate(P.x, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1));
  const lean = P.lean ?? .06;
  const legL = P.legL || [0, 0], legR = P.legR || [0, 0];
  for (const [sx, lg] of [[-1, legL], [1, legR]]) {
    const hip = [sx * 20, -170], ank = [sx * 24 + lg[0], -22 + lg[1]];
    shape(noodle(hip, ank, sx * -4, 34, 28), { fill: PAL.pantM, lw: 7, shade: () => fillOnly(rect(hip[0] - 4, -180, 40, 175), PAL.pantMs, { boil: .3 }) });
    shape(spline([[ank[0] - 24, ank[1] + 22], [ank[0] - 20, ank[1]], [ank[0] + 12, ank[1] - 2], [ank[0] + 44, ank[1] + 10], [ank[0] + 38, ank[1] + 24]]), { fill: PAL.bootM, lw: 7 });
  }
  push(); rotate(lean);
  const shB = [-50, -342], shF = [46, -338];
  const armB = P.armL || { h: [-18, 170], bend: -16 }, armF = P.armR || { h: [26, 165], bend: 18 };
  const drawArm = (sh, arm, holding) => {
    const hp = [sh[0] + arm.h[0], sh[1] + arm.h[1]];
    shape(noodle(sh, hp, arm.bend ?? 0, 38, 30), { fill: PAL.neckM, lw: 7 });
    const ang = Math.atan2(hp[1] - sh[1], hp[0] - sh[0]);
    if (holding === 'toaster') {
      hand(hp[0], hp[1], ang, 19, PAL.skinM, { fist: true });
      baroToaster(hp[0] + 20, hp[1] - 6, -lean + (arm.ra || 0), { lever: P.lever || 0, glow: P.glow || 0, needle: P.needle ?? .2, toast: P.toast || 0 });
      return;
    } else if (holding === 'tea') {
      hand(hp[0], hp[1], ang, 19, PAL.skinM, { fist: true });
      teaCup(hp[0] + 24, hp[1] - 8, -lean, P.t || 0);
      return;
    } else if (holding === 'pen') {
      hand(hp[0], hp[1], ang, 19, PAL.skinM, { fist: true });
      push(); translate(hp[0] + 14, hp[1] - 12); rotate(-.6);
      shape(rr(-4, -26, 8, 52, 3), { fill: '#e63946', lw: 4 });
      pop();
      return;
    }
    hand(hp[0], hp[1], ang, 19, PAL.skinM, { fist: !!holding });
  };
  drawArm(shB, armB, P.holdL);

  // Oversized burgundy turtleneck torso
  const torso = spline([[-28, -384], [-68, -356], [-80, -240], [-74, -145], [0, -138], [76, -145], [80, -245], [64, -352], [28, -384]]);
  shape(torso, {
    fill: PAL.neckM, lw: 7,
    shade: () => {
      fillOnly(spline([[-90, -390], [-28, -370], [-42, -240], [-36, -130], [-95, -130]]), PAL.neckMs, { boil: .4 });
      for (let k = 0; k < 5; k++) stroke([[-75, -172 + k * 6], [75, -172 + k * 6]], 3, { line: PAL.neckMs });
    }
  });
  // Chunky ribbed turtleneck collar
  shape(rr(-34, -412, 68, 42, 16), {
    fill: PAL.neckM, lw: 7,
    shade: () => { stroke([[-28, -392], [28, -392]], 4, { line: PAL.neckMs }); }
  });

  // Head
  push(); translate(26, -490); rotate(P.headTilt ?? .06);
  head_margo(P);
  pop();

  drawArm(shF, armF, P.holdR);
  pop();
  if (P.sweat) sweat(135, -520 + (P.sweat % 1) * 20, 1.1);
  pop();
}

function head_margo(P) {
  // Back beehive bun
  shape(ell(-18, -124, 54, 62, 32), {
    fill: PAL.hairM, lw: 7,
    shade: () => {
      fillOnly(ell(-34, -128, 36, 52, 24), PAL.hairMs, { boil: .4 });
      stroke(arc(-10, -126, 38, 22, .2, 2.7, 12), 5);
    }
  });
  // Ear
  shape(ell(-68, 8, 15, 22, 16), { fill: PAL.skinM, lw: 6, shade: () => fillOnly(ell(-65, 10, 6, 11, 10), PAL.skinMs, { boil: .3 }) });
  // Head contour
  const HD = spline([[-14, -104], [48, -98], [76, -54], [80, 14], [72, 74], [42, 104], [-4, 106], [-48, 88], [-72, 36], [-74, -36], [-50, -86]]);
  shape(HD, {
    fill: PAL.skinM, lw: 7,
    shade: () => {
      fillOnly(spline([[-80, -30], [-48, -108], [-90, -110]]), PAL.skinMs, { boil: .3 });
      // Hairline fringe
      fillOnly(spline([[-84, -74], [-22, -62], [38, -86], [78, -94], [60, -130], [-74, -130]]), PAL.hairM, { boil: .4 });
      fillOnly(rect(-110, -98, 230, 15), '#3c3442', { boil: .4 });
    }
  });
  stroke(spline([[-68, -72], [-18, -62], [36, -82]], false), 6);
  // Brass welding goggles pushed up on hair
  for (const [gx, gr] of [[6, 21], [52, 18]]) {
    shape(ell(gx, -92, gr, gr * .86, 22), {
      fill: PAL.gogF, lw: 6,
      shade: () => {
        fillOnly(ell(gx, -92, gr * .66, gr * .56, 18), PAL.gogL, { boil: .3 });
        fillOnly(ell(gx - gr * .22, -97, gr * .2, gr * .14, 10), '#fff8de', { boil: 0 });
      }
    });
  }
  // Eyes (touching in 3/4 view, heavy deadpan lids + eye bags)
  const lid = P.blink ? 1 : clamp(P.lid ?? .5, 0, 1), look = P.look || [0, 0];
  const tw = P.twitch ? (Math.floor(P.twitch * 12) % 2 ? .2 : 0) : 0;
  eye(8, -10, 30, 34, { lid: P.closed ? 0 : clamp(lid + tw, 0, 1), look, closed: P.closed, pupil: 4.5, skin: PAL.skinM });
  eye(56, -12, 24, 29, { lid: P.closed ? 0 : lid, look, closed: P.closed, pupil: 4, skin: PAL.skinM });
  for (const [ex, rx] of [[8, 24], [56, 19]]) {
    stroke(arc(ex, 26, rx, 8, Math.PI * .15, Math.PI * .85, 10), 4);
  }
  // Brows
  const br = P.brow ?? 0;
  stroke([[-22, -46 + br * 6], [28, -50 - br * 4]], 6);
  stroke([[36, -50 - br * 4], [78, -46 + br * 6]], 6);
  // Nose
  shape(spline([[30, -8], [44, 18], [64, 34], [58, 48], [34, 44], [26, 30]]), { fill: PAL.skinM, lw: 6 });
  // Mouth
  const m = P.mouth || {};
  mouth(36 + (m.skew || 0) * 6, 74, 58, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? -.35, skew: m.skew || 0, lw: 6 });
}

// —— Pip ——
export function pip(P) {
  const f = P.face ?? 1, ner = P.nerv ?? 0;
  const jit = ner ? (hash(Math.floor((P.t || 0) * 12) * 3.3) - .5) * 6 * ner : 0;
  push(); translate(P.x + jit, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1));
  const legL = P.legL || [0, 0], legR = P.legR || [0, 0];
  for (const [sx, lg] of [[-1, legL], [1, legR]]) {
    const hip = [sx * 24, -84], ank = [sx * 26 + lg[0], -18 + lg[1]];
    shape(noodle(hip, ank, 0, 28, 25), { fill: PAL.pantP, lw: 6, shade: () => fillOnly(rect(hip[0], -90, 30, 80), PAL.pantPs, { boil: .3 }) });
    shape(spline([[ank[0] - 24, ank[1] + 18], [ank[0] - 20, ank[1] - 4], [ank[0] + 10, ank[1] - 6], [ank[0] + 42, ank[1] + 8], [ank[0] + 38, ank[1] + 20]]), { fill: PAL.shoeP, lw: 6, shade: () => fillOnly(rect(ank[0] - 40, ank[1] + 12, 100, 18), PAL.stripeB, { boil: .3 }) });
  }
  push(); rotate(P.lean ?? 0);
  const shB = [-58, -196], shF = [56, -196];
  const armB = P.armL || { h: [-10, 90], bend: -16 }, armF = P.armR || { h: [10, 90], bend: 16 };
  const drawArm = (sh, arm, holding) => {
    const hp = [sh[0] + arm.h[0], sh[1] + arm.h[1]];
    shape(noodle(sh, hp, arm.bend ?? 0, 30, 24), {
      fill: PAL.stripeA, lw: 6,
      shade: () => {
        for (let k = -260; k < -60; k += 24) fillOnly(rect(-150, k, 300, 10), PAL.stripeB, { boil: .2 });
      }
    });
    const ang = Math.atan2(hp[1] - sh[1], hp[0] - sh[0]);
    if (holding === 'cards') { flashcards(hp[0] + 18, hp[1] - 12, - (P.lean ?? 0)); }
    else if (holding === 'pencil') {
      push(); translate(hp[0] + 12, hp[1] - 10); rotate(.5);
      shape(rr(-4, -24, 8, 48, 3), { fill: '#f4c430', lw: 4 });
      pop();
    }
    hand(hp[0], hp[1], ang, 16, PAL.skinP, { fist: !!holding || arm.fist });
  };
  drawArm(shB, armB, P.holdL);

  // Bulky olive safety life-vest over striped shirt
  const body = spline([[0, -234], [62, -216], [84, -148], [72, -88], [0, -78], [-72, -88], [-84, -148], [-62, -216]]);
  shape(body, {
    fill: PAL.vestP, lw: 7,
    shade: () => {
      fillOnly(spline([[20, -240], [88, -220], [100, -148], [84, -76], [38, -76], [62, -148]]), PAL.vestPs, { boil: .4 });
      fillOnly([[-22, -236], [22, -236], [0, -178]], PAL.stripeA, { boil: .3 });
      for (let k = 0; k < 3; k++) stroke([[-78, -182 + k * 34], [78, -182 + k * 34]], 4, { line: PAL.vestPs });
    }
  });
  stroke([[0, -178], [0, -82]], 5);
  shape(rr(-16, -142, 32, 16, 4), { fill: '#3a3442', lw: 4 });   // safety buckle

  // Head
  push(); translate(0, -304); rotate(P.headTilt ?? 0);
  head_pip(P, ner);
  pop();

  drawArm(shF, armF, P.holdR);
  pop();
  if (P.sweat != null) {
    const u = P.sweat % 1;
    sweat(-72, -384 + u * 40, 1);
    sweat(80, -364 + ((u + .5) % 1) * 40, .8);
  }
  pop();
}

function head_pip(P, ner) {
  for (const sx of [-1, 1]) shape(ell(sx * 86, 6, 16, 22, 16), { fill: PAL.skinP, lw: 6 });
  shape(ell(0, 0, 88, 86, 60), { fill: PAL.skinP, lw: 7, shade: () => fillOnly(ell(46, 30, 58, 66, 30), PAL.skinPs, { boil: .3 }) });
  // Dark-plum curly hair tuft
  shape(spline([[-74, -46], [-80, -78], [-54, -104], [-22, -116], [8, -108], [38, -118], [66, -100], [82, -70], [72, -44], [38, -62], [0, -56], [-40, -64]]), { fill: PAL.hairP, lw: 7 });
  // Eyebrows (worried by default)
  const br = P.brow ?? 1;
  stroke([[-66, -28 + br * 2], [-26, -38 - br * 8]], 7);
  stroke([[66, -28 + br * 2], [26, -38 - br * 8]], 7);
  // Oversized round spectacles + eyes
  const look = P.look || [0, 0], shake = ner ? (hash(Math.floor((P.t || 0) * 24) * 1.7) - .5) * 3 * ner : 0;
  for (const ex of [-38, 38]) {
    shape(ell(ex, 14, 38, 38, 36), { fill: PAL.lensP, lw: 8, line: PAL.frameP });
    eye(ex, 14, 28 * (P.eyeS ?? 1), 28 * (P.eyeS ?? 1), { lid: P.blink ? 1 : (P.lid ?? 0), look, pupil: P.pupil ?? 3.6, skin: PAL.lensP, jitter: shake, lw: 5 });
    shape(ell(ex, 14, 38, 38, 36), { line: PAL.frameP, lw: 8, stroke: true });
    stroke(arc(ex - 11, 2, 16, 16, Math.PI * 1.1, Math.PI * 1.45, 6), 4, { line: '#ffffff' });
  }
  stroke([[-2, 10], [2, 10]], 7, { line: PAL.frameP });
  // Nose + mouth
  shape(ell(0, 48, 10, 8, 12), { fill: PAL.skinPs, lw: 5 });
  const m = P.mouth || {};
  mouth(0, 68 + ((P.mouthS ?? 1) - 1) * 8, 42 * (P.mouthS ?? 1), { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? -.5, skew: m.skew || 0, lw: 5, teeth: true });
}
