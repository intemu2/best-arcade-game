// Dunia game: state, spawn, langkah simulasi, tabrakan, skor, wave, nyawa.
// Satu tugas saja — tidak menggambar, tidak membaca input mentah.
import { FIELD, STEP, PLAYER, ORB, WISP, GAME } from './config.js';
import { makeRandom, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE = 4;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function makeWorld(seed) {
  const random = makeRandom(seed);
  const state = freshState();

  function freshState() {
    return {
      screen: SCREEN_TITLE,
      time: 0,
      score: 0,
      best: 0,
      combo: 1,
      comboTimer: 0,
      lives: GAME.lives,
      wave: 1,
      waveTimer: 0,
      player: { x: PLAYER.startX, y: PLAYER.startY, invulnerable: 0 },
      orbs: [],
      wisps: [],
      particles: [],
      floaters: [],
      deathReason: '',
      orbTimer: 0,
    };
  }

  function spawnOrb(daring) {
    let x = range(random, 60, FIELD.width - 60);
    let y = range(random, 90, FIELD.height - 90);
    if (daring && state.wisps.length > 0) {
      const wisp = state.wisps[Math.floor(random() * state.wisps.length)];
      const angle = random() * Math.PI * 2;
      const dist = range(random, 70, ORB.daringNearWisp);
      x = clamp(wisp.x + Math.cos(angle) * dist, 50, FIELD.width - 50);
      y = clamp(wisp.y + Math.sin(angle) * dist, 80, FIELD.height - 50);
    }
    state.orbs.push({
      x, y,
      vx: range(random, -ORB.drift, ORB.drift),
      vy: range(random, -ORB.drift, ORB.drift),
      daring: Boolean(daring),
      phase: random() * Math.PI * 2,
    });
  }

  function spawnWisp() {
    const edge = Math.floor(random() * 4);
    let x = 80;
    let y = 120;
    if (edge === 0) { x = range(random, 80, FIELD.width - 80); y = 90; }
    if (edge === 1) { x = range(random, 80, FIELD.width - 80); y = FIELD.height - 80; }
    if (edge === 2) { x = 70; y = range(random, 120, FIELD.height - 120); }
    if (edge === 3) { x = FIELD.width - 70; y = range(random, 120, FIELD.height - 120); }
    state.wisps.push({
      x, y,
      vx: range(random, -WISP.driftSpeed, WISP.driftSpeed),
      vy: range(random, -WISP.driftSpeed, WISP.driftSpeed),
      mode: 'drift',
      timer: range(random, 0.5, 1.5),
      cooldown: range(random, 1, 2),
      dashX: 0,
      dashY: 0,
    });
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const speed = range(random, 40, 180);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: range(random, 0.3, 0.7),
        maxLife: 0.7,
        color,
        size: range(random, 2, 5),
      });
    }
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1.4 });
  }

  function reset() {
    const best = state.best;
    Object.assign(state, freshState());
    state.best = best;
    state.screen = SCREEN_TITLE;
    for (let i = 0; i < ORB.targetCount; i += 1) spawnOrb(false);
    for (let i = 0; i < WISP.baseCount; i += 1) spawnWisp();
  }

  function startGame() {
    reset();
    state.screen = SCREEN_PLAY;
  }

  function step(dt, move, audio) {
    if (state.screen !== SCREEN_PLAY) return EVENT_NONE;
    let events = EVENT_NONE;
    state.time += dt;

    // Wave naik tiap GAME.waveSeconds: tambah bayangan, tambah cepat.
    state.waveTimer += dt;
    if (state.waveTimer >= GAME.waveSeconds && state.wave < GAME.maxWave) {
      state.waveTimer = 0;
      state.wave += 1;
      if (state.wisps.length < WISP.maxCount) spawnWisp();
      addFloater(FIELD.width / 2, 200, `WAVE ${state.wave} — bayangan bertambah!`, '#ffd23f');
      if (audio) audio.wave();
      events |= EVENT_WAVE;
    }

    // Gerak lentera: keyboard langsung, mouse mengejar target.
    const player = state.player;
    if (move.x !== 0 || move.y !== 0) {
      const len = Math.hypot(move.x, move.y);
      player.x += (move.x / len) * PLAYER.speed * dt;
      player.y += (move.y / len) * PLAYER.speed * dt;
    } else if (move.target) {
      const dx = move.target.x - player.x;
      const dy = move.target.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        const stepLen = Math.min(dist, PLAYER.speed * dt);
        player.x += (dx / dist) * stepLen;
        player.y += (dy / dist) * stepLen;
      }
    }
    player.x = clamp(player.x, PLAYER.radius, FIELD.width - PLAYER.radius);
    player.y = clamp(player.y, 70 + PLAYER.radius, FIELD.height - PLAYER.radius);
    if (player.invulnerable > 0) player.invulnerable -= dt;

    // Combo layu kalau 4 detik tidak mengambil cahaya.
    if (state.combo > 1) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    // Orb melayang pelan dan memantul di tepi taman.
    for (const orb of state.orbs) {
      orb.phase += dt * 3;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      if (orb.x < 40 || orb.x > FIELD.width - 40) orb.vx *= -1;
      if (orb.y < 80 || orb.y > FIELD.height - 40) orb.vy *= -1;
    }

    // Isi ulang orb sampai target; 1 dari 4 yang baru itu orb berani (emas, dekat bayangan).
    state.orbTimer -= dt;
    if (state.orbs.length < ORB.targetCount && state.orbTimer <= 0) {
      spawnOrb(random() < 0.25);
      state.orbTimer = ORB.orbRespawnDelay;
    }

    // Bayangan: melayang, lalu telegraph (berdenyut merah) lalu menerjang.
    const speedScale = 1 + (state.wave - 1) * 0.07;
    for (const wisp of state.wisps) {
      wisp.cooldown -= dt;
      if (wisp.mode === 'drift') {
        wisp.x += wisp.vx * dt * speedScale;
        wisp.y += wisp.vy * dt * speedScale;
        if (wisp.x < 40 || wisp.x > FIELD.width - 40) wisp.vx *= -1;
        if (wisp.y < 80 || wisp.y > FIELD.height - 40) wisp.vy *= -1;
        wisp.timer -= dt;
        const dist = distance(wisp.x, wisp.y, player.x, player.y);
        if (wisp.cooldown <= 0 && dist < WISP.aggroRange && wisp.timer <= 0) {
          wisp.mode = 'telegraph';
          wisp.timer = WISP.dashTelegraph;
        }
      } else if (wisp.mode === 'telegraph') {
        wisp.timer -= dt;
        if (wisp.timer <= 0) {
          const dx = player.x - wisp.x;
          const dy = player.y - wisp.y;
          const len = Math.hypot(dx, dy) || 1;
          wisp.dashX = (dx / len) * WISP.dashSpeed * speedScale;
          wisp.dashY = (dy / len) * WISP.dashSpeed * speedScale;
          wisp.mode = 'dash';
          wisp.timer = 0.45;
        }
      } else {
        wisp.x += wisp.dashX * dt;
        wisp.y += wisp.dashY * dt;
        wisp.timer -= dt;
        if (wisp.timer <= 0 || wisp.x < 30 || wisp.x > FIELD.width - 30 || wisp.y < 70 || wisp.y > FIELD.height - 30) {
          wisp.mode = 'drift';
          wisp.cooldown = WISP.dashCooldown;
          wisp.timer = range(random, 0.4, 1.2);
          wisp.vx = range(random, -WISP.driftSpeed, WISP.driftSpeed);
          wisp.vy = range(random, -WISP.driftSpeed, WISP.driftSpeed);
        }
      }
    }

    // Ambil cahaya: skor = nilai x combo, combo naik, timer combo segar.
    for (let i = state.orbs.length - 1; i >= 0; i -= 1) {
      const orb = state.orbs[i];
      if (distance(orb.x, orb.y, player.x, player.y) < PLAYER.radius + ORB.radius + 4) {
        const base = orb.daring ? ORB.daringPoints : ORB.basePoints;
        const gained = base * state.combo;
        state.score += gained;
        addFloater(orb.x, orb.y - 18, `+${gained}`, orb.daring ? '#ffd23f' : '#aef7c1');
        burst(orb.x, orb.y, orb.daring ? '#ffd23f' : '#aef7c1', orb.daring ? 14 : 8);
        if (audio) {
          if (orb.daring) audio.daring();
          else audio.collect(state.combo);
        }
        state.combo = Math.min(state.combo + 1, ORB.comboMax);
        state.comboTimer = ORB.comboWindow;
        state.orbs.splice(i, 1);
      }
    }

    // Kena bayangan: nyawa -1, combo reset, kebal sesaat, alasan kematian jelas.
    if (player.invulnerable <= 0) {
      for (const wisp of state.wisps) {
        if (distance(wisp.x, wisp.y, player.x, player.y) < PLAYER.radius + WISP.radius - 6) {
          state.lives -= 1;
          state.combo = 1;
          state.comboTimer = 0;
          player.invulnerable = PLAYER.invulnerableSeconds;
          const dx = player.x - wisp.x;
          const dy = player.y - wisp.y;
          const len = Math.hypot(dx, dy) || 1;
          player.x = clamp(player.x + (dx / len) * 60, PLAYER.radius, FIELD.width - PLAYER.radius);
          player.y = clamp(player.y + (dy / len) * 60, 70 + PLAYER.radius, FIELD.height - PLAYER.radius);
          burst(player.x, player.y, '#ff4d6d', 18);
          state.deathReason = 'Bayangan menangkapmu!';
          addFloater(player.x, player.y - 34, 'Bayangan menangkapmu!', '#ff8fa3');
          if (audio) audio.hit();
          events |= EVENT_HIT;
          if (state.lives <= 0) {
            state.screen = SCREEN_OVER;
            if (state.score > state.best) state.best = state.score;
            if (audio) audio.over();
            events |= EVENT_OVER;
          }
          break;
        }
      }
    }

    // Partikel & teks melayang menua.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
    return events;
  }

  reset();
  return { state, reset, startGame, step };
}
