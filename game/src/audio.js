// SFX sintetis WebAudio — tanpa file suara, tanpa network.
// Setiap aksi utama punya bunyinya sendiri: ambil, ambil-berani, kena, wave, kalah.
export function makeAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freqStart, freqEnd, seconds, type, gainValue) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds);
  }

  function thud() {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.25);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    collect(combo) {
      const base = 520 + Math.min(combo, 5) * 70;
      tone(base, base * 1.6, 0.12, 'sine', 0.16);
    },
    daring() {
      tone(660, 990, 0.1, 'triangle', 0.18);
      setTimeout(() => tone(990, 1320, 0.14, 'triangle', 0.16), 70);
    },
    hit() { thud(); tone(220, 55, 0.3, 'sawtooth', 0.14); },
    wave() {
      tone(440, 440, 0.09, 'triangle', 0.14);
      setTimeout(() => tone(554, 554, 0.09, 'triangle', 0.14), 90);
      setTimeout(() => tone(659, 659, 0.14, 'triangle', 0.14), 180);
    },
    over() {
      tone(392, 392, 0.18, 'triangle', 0.16);
      setTimeout(() => tone(311, 311, 0.18, 'triangle', 0.16), 170);
      setTimeout(() => tone(233, 180, 0.4, 'triangle', 0.16), 340);
    },
  };
}
