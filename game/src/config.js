// LENTERA — Panen Cahaya: semua angka penyeimbang game di satu tempat.
// Satu aturan 10 detik: kumpulkan cahaya, jauhi bayangan. Orb emas di dekat
// bayangan membayar 3x — skor membayar risiko.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const PLAYER = {
  radius: 22,
  speed: 340,
  startX: 640,
  startY: 560,
  invulnerableSeconds: 1.6,
};
export const ORB = {
  radius: 11,
  basePoints: 10,
  daringPoints: 30,
  daringNearWisp: 150,
  targetCount: 7,
  drift: 26,
  orbRespawnDelay: 0.4,
  comboWindow: 4,
  comboMax: 5,
};
export const WISP = {
  radius: 20,
  baseCount: 2,
  maxCount: 7,
  driftSpeed: 55,
  chaseSpeed: 120,
  dashSpeed: 330,
  dashTelegraph: 0.55,
  dashCooldown: 2.6,
  aggroRange: 260,
};
export const GAME = {
  lives: 3,
  waveSeconds: 20,
  maxWave: 12,
  orbRespawnDelay: 0.4,
};
export const COLORS = {
  nightTop: '#0b1030',
  nightBottom: '#1a1440',
  grass: '#122b1e',
  lanternGlow: '#ffd76a',
  lanternBody: '#ff9d2e',
  orb: '#aef7c1',
  orbDaring: '#ffd23f',
  wisp: '#3b2d5e',
  wispTelegraph: '#ff4d6d',
  hudText: '#fff7d6',
  hudDim: '#b9c2e8',
};
