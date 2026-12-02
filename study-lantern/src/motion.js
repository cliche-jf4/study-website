// Deterministic Disney animation principles adapted strictly to rigid cut-paper physics
// (slides, pivot rotations, anticipation pullbacks, layer wave stagger, follow-through settle, micro-drift;
// zero squash-and-stretch, morphing, or mesh bending).
import { clamp, lerp, seg, ss, eio, eo, ei } from 'lemo-lib';

export { clamp, lerp, seg, ss, eio, eo, ei };
export const TAU = Math.PI * 2;

export function mulberry(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function vnoise(x) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u);
}

// Principle 2 + 6 + 9: Anticipation pullback followed by slow-in/slow-out slide to target.
// Returns signed displacement factor: 0 -> -pull -> 1 (settles without rubbery bounce).
export function anticipateSlide(p, pull = 0.08, split = 0.22) {
  p = clamp(p);
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (p < split) {
    const u = ss(p / split);
    return -pull * Math.sin(u * Math.PI * 0.5);
  }
  const u = (p - split) / (1 - split);
  return lerp(-pull, 1, eio(u));
}

// Principle 5 + 7: Articulated cut-paper limb/prop rotation along a circular arc about its pin joint,
// with crisp mechanical follow-through settle (never deforming the card).
export function pivotArc(p, fromRad, toRad, followThroughRad = 0.04) {
  p = clamp(p);
  if (p <= 0) return fromRad;
  if (p >= 1) return toRad;
  if (p < 0.78) {
    const u = eo(p / 0.78);
    return lerp(fromRad, toRad + followThroughRad, u);
  }
  const u = ss((p - 0.78) / 0.22);
  return lerp(toRad + followThroughRad, toRad, u);
}

// Principle 5 + Staggered light/paper entrance: returns 0..1 progress for layer `idx`.
export function staggerWave(t, tStart, idx, step = 0.36, dur = 0.45) {
  return ss(seg(t, tStart + idx * step, tStart + idx * step + dur));
}

// Principle 9: Soft damped mechanical settle for hanging weights / card tabs (no squash).
export function settleDamp(t, tDrop, freq = 14, damp = 6.5) {
  if (t <= tDrop) return 0;
  const dt = t - tDrop;
  return 1 - Math.exp(-damp * dt) * Math.cos(freq * dt);
}

// Lightbox lamp warm micro-flicker (STYLE.md §5).
export function lampFlicker(t) {
  return 1 + 0.055 * Math.sin(7.3 * t) * Math.sin(3.1 * t);
}
