// Adegan screenshot ?shot=start|play|daring|end. Tiap adegan memainkan aturan
// asli maju dari dunia baru dengan autopilot sederhana (kejar orb terdekat,
// menjauh dari bayangan dalam jarak 170), jadi framenya adalah game sungguhan
// dan seed yang sama selalu memberi frame yang sama.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const DARING_SECONDS = 34;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

function nearestOrb(state) {
  let best = null;
  let bestDist = Infinity;
  for (const orb of state.orbs) {
    const d = Math.hypot(orb.x - state.player.x, orb.y - state.player.y);
    if (d < bestDist) { bestDist = d; best = orb; }
  }
  return best;
}

function nearestWisp(state) {
  let best = null;
  let bestDist = Infinity;
  for (const wisp of state.wisps) {
    const d = Math.hypot(wisp.x - state.player.x, wisp.y - state.player.y);
    if (d < bestDist) { bestDist = d; best = wisp; }
  }
  return { wisp: best, dist: bestDist };
}

// Autopilot: lari dari bayangan dekat, kalau tidak kejar orb terdekat.
export function autopilot(world) {
  const state = world.state;
  const player = state.player;
  const { wisp, dist } = nearestWisp(state);
  if (wisp && dist < 170) {
    const dx = player.x - wisp.x;
    const dy = player.y - wisp.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len, target: null };
  }
  const orb = nearestOrb(state);
  if (!orb) return { x: 0, y: 0, target: null };
  const dx = orb.x - player.x;
  const dy = orb.y - player.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len, target: null };
}

// Autopilot pemberani: kejar orb EMAS walau dekat bayangan (untuk shot daring),
// tapi tetap lari bila bayangan sudah sangat dekat — supaya adegannya hidup.
function daringPilot(world) {
  const state = world.state;
  const player = state.player;
  const { wisp, dist } = nearestWisp(state);
  if (wisp && dist < 110) {
    const dx = player.x - wisp.x;
    const dy = player.y - wisp.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len, target: null };
  }
  let gold = null;
  for (const orb of state.orbs) {
    if (orb.daring) { gold = orb; break; }
  }
  const target = gold || nearestOrb(state);
  if (!target) return { x: 0, y: 0, target: null };
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len, target: null };
}

// Autopilot ceroboh untuk shot akhir: horizon pendek, sering tertangkap.
function carelessPilot(world) {
  const state = world.state;
  const player = state.player;
  const { wisp, dist } = nearestWisp(state);
  if (wisp && dist < 90) {
    const dx = player.x - wisp.x;
    const dy = player.y - wisp.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len, target: null };
  }
  const orb = nearestOrb(state);
  if (!orb) return { x: 0, y: 0, target: null };
  const dx = orb.x - player.x;
  const dy = orb.y - player.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len, target: null };
}

export function stageShot(name, world) {
  world.startGame();
  if (name !== 'play' && name !== 'daring' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0, target: null }, null);
    // Judul harus tampil utuh: kembalikan nyawa penuh bila sempat kena
    // bayangan selama pemanasan, lalu kunci layarnya di judul.
    world.state.lives = 3;
    world.state.combo = 1;
    world.state.deathReason = '';
    world.state.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'end' ? END_LIMIT_SECONDS : name === 'daring' ? DARING_SECONDS : PLAY_SECONDS;
  const pilot = name === 'end' ? carelessPilot : name === 'daring' ? daringPilot : autopilot;
  for (let i = 0; i < seconds / STEP; i += 1) {
    world.step(STEP, pilot(world), null);
    if (world.state.screen === SCREEN_OVER) break;
  }
  if (name === 'end' && world.state.screen !== SCREEN_OVER) {
    // Cadangan: shot akhir WAJIB game over — bila pilot ceroboh selamat
    // sampai batas, tutup gamenya di sini dengan skor apa adanya.
    world.state.lives = 0;
    world.state.deathReason = 'Bayangan menangkapmu!';
    world.state.screen = SCREEN_OVER;
  }
  const over = world.state.screen === SCREEN_OVER;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
