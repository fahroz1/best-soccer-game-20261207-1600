// audio.js — efek suara sederhana via WebAudio, tanpa aset eksternal.
// AudioContext baru dibuat saat interaksi pertama (aturan autoplay browser);
// semua bunyi adalah osilator + noise yang disintesis di tempat.

export function makeSoundBoard() {
  let context = null;
  let enabled = true;

  function ensureContext() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freqStart, freqEnd, seconds, kind, gainPeak, when = 0) {
    const ctx = ensureContext();
    if (!ctx || !enabled) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function thump() {
    const ctx = ensureContext();
    if (!ctx || !enabled) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t0);
    osc.frequency.exponentialRampToValueAtTime(45, t0 + 0.12);
    gain.gain.setValueAtTime(0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.16);
  }

  return {
    // Dipanggil dari gesture pertama supaya konteks audio boleh berbunyi.
    unlock() { const ctx = ensureContext(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    setEnabled(on) { enabled = on; },
    kick() { thump(); tone(900, 300, 0.07, 'triangle', 0.12); },
    pass() { thump(); },
    whistle() { tone(2200, 2200, 0.16, 'square', 0.10); tone(2200, 2200, 0.22, 'square', 0.10, 0.22); },
    goalCheer() {
      tone(523, 523, 0.14, 'triangle', 0.16);
      tone(659, 659, 0.14, 'triangle', 0.16, 0.13);
      tone(784, 784, 0.30, 'triangle', 0.18, 0.26);
      tone(1046, 1046, 0.4, 'triangle', 0.14, 0.40);
    },
  };
}
