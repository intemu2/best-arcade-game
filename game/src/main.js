// Loop utama: fixed-step 1/60 detik, layar sesuai state, dan staging screenshot.
// ?shot=start|play|daring|end&seed=N menjalankan adegan lalu menaikkan
// window.__shotReady supaya Playwright tahu frame sudah siap difoto.
import { FIELD, STEP } from './config.js';
import { makeWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER, EVENT_OVER } from './world.js';
import { drawWorld } from './render.js';
import { makeInput, KEY_START, KEY_PAUSE, KEY_MUTE } from './input.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7');
const shotName = params.get('shot');

const world = makeWorld(seed);
const input = makeInput(canvas);
const audio = makeAudio();

try {
  const saved = Number(window.localStorage.getItem('lentera-best') || '0');
  if (Number.isFinite(saved) && saved > 0) world.state.best = saved;
} catch {
  // localStorage boleh tidak ada (hosting top 10) — game tetap jalan.
}

function fitCanvas() {
  const scale = window.devicePixelRatio || 1;
  canvas.width = FIELD.width * scale;
  canvas.height = FIELD.height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

let accumulator = 0;
let lastTime = performance.now();
let announced = '';

function announce(text) {
  if (text === announced) return;
  announced = text;
  statusEl.textContent = text;
}

function frame(now) {
  const elapsed = Math.min(0.25, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;

  const pressed = input.takePressed();
  const clicked = input.takeMouseDown();
  const state = world.state;

  if (pressed.has('m')) {
    const muted = audio.toggleMute();
    announce(muted ? 'Suara mati.' : 'Suara hidup.');
  }

  if (state.screen === SCREEN_TITLE) {
    if (clicked || [...pressed].some((key) => KEY_START.includes(key))) {
      audio.unlock();
      world.startGame();
      announce('Bermain. Kumpulkan cahaya, jauhi bayangan.');
    }
  } else if (state.screen === SCREEN_PLAY) {
    if ([...pressed].some((key) => KEY_PAUSE.includes(key))) {
      state.screen = SCREEN_PAUSE;
      announce('Jeda.');
    }
  } else if (state.screen === SCREEN_PAUSE) {
    if ([...pressed].some((key) => KEY_PAUSE.includes(key)) || clicked) {
      state.screen = SCREEN_PLAY;
      announce('Lanjut bermain.');
    }
  } else if (state.screen === SCREEN_OVER) {
    if (clicked || [...pressed].some((key) => KEY_START.includes(key))) {
      audio.unlock();
      world.startGame();
      announce('Bermain lagi.');
    }
  }

  while (accumulator >= STEP) {
    accumulator -= STEP;
    if (world.state.screen === SCREEN_PLAY) {
      const dir = input.direction();
      const target = dir.x === 0 && dir.y === 0 ? input.mouseTarget() : null;
      const events = world.step(STEP, { x: dir.x, y: dir.y, target }, audio);
      if (events & EVENT_OVER) {
        try {
          window.localStorage.setItem('lentera-best', String(world.state.best));
        } catch {
          // Abaikan: skor terbaik hanya bonus.
        }
        announce(`Game over. Skor akhir ${world.state.score}.`);
      }
    }
  }

  drawWorld(ctx, world.state, world.state.time);
  requestAnimationFrame(frame);
}

if (shotName) {
  const staged = stageShot(shotName, world);
  world.state.screen = staged.screen;
  drawWorld(ctx, world.state, world.state.time);
  window.__shotReady = true;
} else {
  window.__shotReady = true;
  requestAnimationFrame(frame);
}
