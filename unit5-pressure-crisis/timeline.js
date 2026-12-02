// timeline.js — single source of truth for picture, subtitles, foley, and music cues
export const DUR = 69.5;
export const ANIM_FPS = 12;
export const q = t => Math.floor(t * ANIM_FPS + 1e-6) / ANIM_FPS;
export const BEAT = 60 / 132;   // 132 BPM (~0.4545 s)

export const VO = {
  p1: 0.50,
  m1: 5.75,
  p2: 9.40,
  m2: 14.30,
  m3: 19.05,
  p3: 23.40,
  p4: 27.40,
  m4: 32.90,
  m5: 42.50,
  m6: 46.25,
  m7: 49.55,
  p5: 53.55,
  p6: 59.50,
  m8: 63.70,
};

// [start, end, shotName, universe]
export const SHOTS = [
  [0.0, 5.5, 's1_store', 'storeroom'],
  [5.5, 7.8, 's2_toast', 'storeroom'],
  [7.8, 8.8, 's3_rush', 'storeroom'],
  [8.8, 14.3, 's4_trenchWide', 'trench'],
  [14.3, 19.0, 's5_margoReact', 'trench'],
  [19.0, 23.4, 's6_manometer', 'trench'],
  [23.4, 26.8, 's7_barometer', 'trench'],
  [26.8, 32.9, 's8_plateau', 'plateau'],
  [32.9, 40.3, 's9_plateauReact', 'plateau'],
  [40.3, 42.4, 's10_boilPortal', 'plateau'],
  [42.4, 46.2, 's11_boyle', 'piston'],
  [46.2, 49.5, 's11_charles', 'piston'],
  [49.5, 53.5, 's11_pressure', 'piston'],
  [53.5, 58.0, 's12_kelvin', 'piston'],
  [58.0, 62.0, 's13_examOTS', 'exam'],
  [62.0, 69.5, 's14_verdict', 'exam'],
];
export const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];

// Portal wipes [tc, halfWidth]
export const WIPES = [[8.8, 0.22], [26.8, 0.20], [42.4, 0.20], [58.0, 0.22]];

// Top-left retro terminal tags: [start, end, code, desc, bg, fg]
export const TAGS = [
  [9.1, 14.1, 'WORLD 1 · TRENCH', 'p = hρg  |  p = F/A', '#2d438a', '#9ef0c8'],
  [27.1, 32.7, 'WORLD 2 · PLATEAU', '0°C MELT  |  100°C BOIL', '#6d1b4b', '#ffe680'],
  [42.6, 53.3, 'WORLD 3 · PISTON LAB', 'PV = CONST  |  V/T  |  P/T', '#3b1f7a', '#f4c430'],
  [58.2, 61.9, 'EXAM HALL · ROOM B', 'T(K) = °C + 273', '#7d7754', '#fcf8eb'],
];

export const T = {
  title: [0.5, 4.7],
  duckDrop: [0.4, 1.1],
  lever: 6.4,
  portal1: 6.65,
  land1: 9.25,
  squish: 11.4,
  portal2: 25.6,
  land2: 27.25,
  smack: 34.2,
  portal3: 40.7,
  boyleHit: 42.4,
  charlesHit: 46.2,
  pressHit: 49.5,
  kelvinShake: 53.55,
  sil1: [56.35, 57.05],
  portal4: 56.9,
  otsSnap: 59.0,
  sil2: [62.0, 63.6],
  redPen: 64.0,
  bell: 67.9,
  toastPop: 68.3,
};

export const CUES = [
  { name: 'storeroom', t0: 0.4, t1: 8.2 },
  { name: 'trench', t0: 8.8, t1: 26.8 },
  { name: 'plateau', t0: 26.8, t1: 42.4 },
  { name: 'piston', t0: 42.4, t1: 56.35, hits: [42.4, 46.2, 49.5, 53.5] },
  { name: 'exam', t0: 58.0, t1: 62.0 },
  { name: 'finale', t0: 63.6, t1: DUR },
];

export const CREDITS = [
  'Music & SFX: synthesized in code (numpy) · Voices: Kokoro TTS (Apache-2.0)',
  'Fonts: Baloo 2, Bungee, VT323 — Google Fonts, SIL OFL 1.1',
];
