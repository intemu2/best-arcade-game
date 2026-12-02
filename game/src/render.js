// Render: semua gambar di canvas — taman malam, cahaya, bayangan, lentera,
// HUD lengkap (skor ATAS, nyawa SUDUT, nomor WAVE) dan layar judul/jeda/akhir.
// Tidak ada logika game di sini; hanya membaca state.
import { FIELD, PLAYER, ORB, WISP, COLORS } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowCircle(ctx, x, y, radius, color, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawBackground(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, COLORS.nightTop);
  gradient.addColorStop(1, COLORS.nightBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Bintang-bintang kecil yang berkelip.
  ctx.fillStyle = '#dfe6ff';
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 173 + 41) % FIELD.width;
    const y = ((i * 97 + 23) % 300) + 10;
    const twinkle = 0.35 + 0.35 * Math.sin(time * 2 + i);
    ctx.globalAlpha = twinkle;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Bulan sabit di pojok kanan atas (di bawah HUD wave, jangan tabrakan).
  ctx.fillStyle = '#f5eeda';
  ctx.beginPath();
  ctx.arc(1180, 130, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.nightTop;
  ctx.beginPath();
  ctx.arc(1194, 122, 30, 0, Math.PI * 2);
  ctx.fill();

  // Rumput gelap di dasar taman.
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, FIELD.height - 46, FIELD.width, 46);
  ctx.fillStyle = '#1d4a2e';
  for (let x = 12; x < FIELD.width; x += 46) {
    const sway = Math.sin(time * 1.4 + x) * 3;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.height - 46);
    ctx.lineTo(x + 5 + sway, FIELD.height - 66);
    ctx.lineTo(x + 10, FIELD.height - 46);
    ctx.fill();
  }
}

function drawOrb(ctx, orb) {
  const pulse = 1 + 0.12 * Math.sin(orb.phase);
  const radius = ORB.radius * pulse;
  const color = orb.daring ? COLORS.orbDaring : COLORS.orb;
  glowCircle(ctx, orb.x, orb.y, radius * 3.2, color, orb.daring ? 0.85 : 0.6);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(orb.x - 3, orb.y - 3, radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
  if (orb.daring) {
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7a5b00';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('x3', orb.x, orb.y + 4.5);
  }
}

function drawWisp(ctx, wisp, time) {
  if (wisp.mode === 'telegraph') {
    const pulse = 0.5 + 0.5 * Math.sin(time * 22);
    glowCircle(ctx, wisp.x, wisp.y, WISP.radius * 3, COLORS.wispTelegraph, 0.35 + 0.4 * pulse);
    ctx.strokeStyle = COLORS.wispTelegraph;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, WISP.radius + 10 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Badan asap: tiga lingkaran gelap bertumpuk.
  ctx.fillStyle = COLORS.wisp;
  ctx.beginPath();
  ctx.arc(wisp.x - 10, wisp.y + 6, 14, 0, Math.PI * 2);
  ctx.arc(wisp.x + 10, wisp.y + 6, 14, 0, Math.PI * 2);
  ctx.arc(wisp.x, wisp.y - 8, 17, 0, Math.PI * 2);
  ctx.fill();
  // Mata merah menyala — ancaman paling terbaca di layar.
  const eyeColor = wisp.mode === 'telegraph' ? '#ff2e4d' : '#ff6b81';
  ctx.fillStyle = eyeColor;
  ctx.beginPath();
  ctx.arc(wisp.x - 7, wisp.y - 6, 3.4, 0, Math.PI * 2);
  ctx.arc(wisp.x + 7, wisp.y - 6, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, player, time) {
  const blink = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) return;
  glowCircle(ctx, player.x, player.y, 120, COLORS.lanternGlow, 0.5);
  glowCircle(ctx, player.x, player.y, 60, COLORS.lanternGlow, 0.75);
  // Gagang lentera.
  ctx.strokeStyle = '#8a5a1d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(player.x, player.y - 16, 12, Math.PI, 0);
  ctx.stroke();
  // Badan lentera: oranye tebal dengan panel terang.
  ctx.fillStyle = COLORS.lanternBody;
  roundRect(ctx, player.x - 20, player.y - 18, 40, 42, 9);
  ctx.fill();
  ctx.strokeStyle = '#7a4d12';
  ctx.lineWidth = 3;
  roundRect(ctx, player.x - 20, player.y - 18, 40, 42, 9);
  ctx.stroke();
  // Api di dalam: berdenyut.
  const flame = 9 + 2 * Math.sin(time * 9);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 4, flame * 0.7, flame, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 8, flame * 0.4, flame * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHud(ctx, state) {
  // Skor BESAR di atas tengah.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(String(state.score), FIELD.width / 2, 52);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SKOR', FIELD.width / 2, 72);

  // Nyawa (hati) di sudut kiri atas.
  ctx.textAlign = 'left';
  for (let i = 0; i < 3; i += 1) {
    const x = 36 + i * 36;
    const y = 40;
    ctx.fillStyle = i < state.lives ? '#ff4d6d' : '#4a4560';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 14, x, y - 5);
    ctx.bezierCurveTo(x + 6, y - 14, x + 12, y - 4, x, y + 8);
    ctx.fill();
  }
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('NYAWA', 28, 70);

  // Nomor wave di sudut kanan atas.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 28, 50);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`TERBAIK ${Math.max(state.best, state.score)}`, FIELD.width - 28, 70);

  // Combo: bar di bawah skor, hanya tampil saat combo > 1.
  if (state.combo > 1) {
    const width = 120;
    const x = FIELD.width / 2 - width / 2;
    ctx.fillStyle = '#2c2a4a';
    roundRect(ctx, x, 82, width, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    const frac = Math.max(0, state.comboTimer / 4);
    roundRect(ctx, x, 82, width * frac, 8, 4);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 110);
  }
}

function panel(ctx, title, lines, hint) {
  ctx.fillStyle = 'rgba(8, 10, 28, 0.82)';
  roundRect(ctx, 340, 150, 600, 420, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  roundRect(ctx, 340, 150, 600, 420, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(title, FIELD.width / 2, 230);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  let y = 285;
  for (const line of lines) {
    ctx.fillText(line, FIELD.width / 2, y);
    y += 34;
  }
  if (hint) {
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(hint, FIELD.width / 2, 525);
  }
}

export function drawWorld(ctx, state, time) {
  drawBackground(ctx, time);
  for (const orb of state.orbs) drawOrb(ctx, orb);
  for (const wisp of state.wisps) drawWisp(ctx, wisp, time);
  if (state.screen === SCREEN_PLAY || state.screen === SCREEN_PAUSE) {
    drawPlayer(ctx, state.player, time);
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 20px sans-serif';
    // Jepit x supaya teks tidak terpotong di tepi layar.
    const fx = Math.max(130, Math.min(FIELD.width - 130, f.x));
    ctx.fillText(f.text, fx, f.y);
  }
  ctx.globalAlpha = 1;
  // HUD selalu tampil — termasuk di layar judul (skor 0, 3 nyawa, wave 1),
  // supaya tiap screenshot menunjukkan game arcade yang lengkap.
  drawHud(ctx, state);

  if (state.screen === SCREEN_TITLE) {
    panel(ctx, 'LENTERA', [
      'Panen Cahaya — game arcade original',
      'Gerakkan lentera: WASD / panah / mouse.',
      'Kumpulkan cahaya hijau (+10). Orb EMAS dekat',
      'bayangan membayar 3x (+30) — ambil risikonya!',
      'Bayangan menerjang setelah berdenyut merah.',
      'Kena 3x = game over. Wave naik tiap 20 detik.',
    ], 'Klik / Spasi untuk mulai');
    if (state.best > 0) {
      ctx.fillStyle = COLORS.hudDim;
      ctx.font = '18px sans-serif';
      ctx.fillText(`Skor terbaik: ${state.best}`, FIELD.width / 2, 560);
    }
  }
  if (state.screen === SCREEN_PAUSE) {
    panel(ctx, 'JEDA', ['Istirahat sebentar — cahayanya menunggu.'], 'P / Esc untuk lanjut');
  }
  if (state.screen === SCREEN_OVER) {
    panel(ctx, 'GAME OVER', [
      state.deathReason || 'Lenteranya padam.',
      `Skor akhir: ${state.score}`,
      `Skor terbaik: ${Math.max(state.best, state.score)}`,
      `Wave tercapai: ${state.wave}`,
    ], 'R / Klik = main lagi (instan)');
  }
}

export { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER };
