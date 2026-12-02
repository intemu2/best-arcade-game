# LENTERA — Panen Cahaya

![Best Arcade Game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/intemu2/best-arcade-game/rank.svg)
![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/intemu2/best-arcade-game/reward.svg)

Game arcade original untuk [Best Arcade Game di make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000).

## Cara main

Gerakkan lentera dengan **WASD / panah / mouse**. Kumpulkan cahaya hijau
(+10). Orb **emas** yang muncul di dekat bayangan membayar **3x (+30)** —
ambil risikonya! Bayangan menerjang setelah berdenyut merah. Kena 3x = game
over. Wave naik tiap 20 detik: bayangan bertambah dan makin cepat. Combo
naik tiap cahaya yang diambil tanpa jeda (maks x5).

- **Spasi / Enter / R / klik** — mulai & ulang instan
- **P / Esc** — jeda
- **M** — bisu

## Jalankan lokal

```sh
node serve.ts
# buka http://localhost:8080
```

Game murni static files di `game/` (HTML5 Canvas + vanilla JS, tanpa build
step, tanpa network). SFX sintetis WebAudio, tanpa file suara.

## Struktur

- `game/src/config.js` — semua angka penyeimbang
- `game/src/random.js` — RNG ber-seed (screenshot deterministik)
- `game/src/audio.js` — SFX sintetis WebAudio
- `game/src/input.js` — keyboard + mouse
- `game/src/world.js` — state, spawn, langkah, tabrakan, skor, wave
- `game/src/render.js` — gambar canvas + HUD + layar judul/jeda/akhir
- `game/src/shots.js` — autopilot adegan screenshot
- `game/src/main.js` — loop fixed-step 1/60 dtk
