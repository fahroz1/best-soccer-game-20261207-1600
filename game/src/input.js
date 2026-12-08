// input.js — keyboard (WASD / panah, Spasi, Shift) dan klik mouse untuk menu.
// Satu-satunya modul yang menyentuh DOM event; modul lain hanya membaca state-nya.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'kick', ShiftLeft: 'sprint', ShiftRight: 'sprint',
    Enter: 'start',
  };

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) pressed.add(action);
    held.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) held.delete(action);
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    });
  });

  return {
    held,
    pressed,
    clicks,
    // Arah gerak ternormalisasi dari tombol yang sedang ditekan.
    moveVector() {
      let x = 0;
      let y = 0;
      if (held.has('left')) x -= 1;
      if (held.has('right')) x += 1;
      if (held.has('up')) y -= 1;
      if (held.has('down')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    // Konsumsi sekali tekan (dipakai menu / tendangan) supaya tidak berulang.
    wasPressed(action) {
      if (pressed.has(action)) { pressed.delete(action); return true; }
      return false;
    },
    // Ambil klik yang belum diproses, lalu kosongkan antrean.
    drainClicks() {
      const out = clicks.splice(0, clicks.length);
      return out;
    },
    // Bersihkan tombol sekali-tekan di akhir frame.
    endFrame() { pressed.clear(); },
  };
}
