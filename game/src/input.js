// Input keyboard + mouse. Keyboard (WASD/panah) dan mouse sama-sama menggerakkan
// lentera di frame yang sama: mouse memberi target, keyboard memberi arah.
// Spasi/Enter/R = mulai & ulang instan; P/Esc = jeda; M = bisu.
import { FIELD } from './config.js';

export const KEY_START = [' ', 'Enter', 'r', 'R'];
export const KEY_PAUSE = ['p', 'P', 'Escape'];
export const KEY_MUTE = ['m', 'M'];

export function makeInput(canvas) {
  const keys = new Set();
  let mouseX = FIELD.width / 2;
  let mouseY = FIELD.height / 2;
  let mouseActive = false;
  let mouseDown = false;
  const pressed = new Set();

  function keyOf(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyOf(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(keyOf(event)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    mouseY = ((event.clientY - rect.top) / rect.height) * FIELD.height;
    mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    mouseY = ((event.clientY - rect.top) / rect.height) * FIELD.height;
    mouseActive = true;
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });

  function axis(neg, pos) {
    let value = 0;
    if (keys.has(neg)) value -= 1;
    if (keys.has(pos)) value += 1;
    return value;
  }

  return {
    // Arah -1/0/1 per sumbu dari keyboard; nol bila tidak ada tombol.
    direction() {
      const x = axis('arrowleft', 'arrowright') + axis('a', 'd');
      const y = axis('arrowup', 'arrowdown') + axis('w', 's');
      return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
    },
    mouseTarget() {
      return mouseActive ? { x: mouseX, y: mouseY } : null;
    },
    // Sekali-per-tekanan: habis dibaca langsung kosong.
    takePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
    takeMouseDown() {
      const was = mouseDown;
      mouseDown = false;
      return was;
    },
    clearMouse() { mouseActive = false; },
  };
}
