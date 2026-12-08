// pitch.js — menggambar lapangan kampung saat senja: langit, tribun penonton,
// rumput bergaris, marka putih, dan dua gawang. Tidak ada logika permainan di sini.

// Geometri lapangan (koordinat kanvas 1280x720).
export const PITCH = {
  left: 70, right: 1210, top: 112, bottom: 648,
  goalTop: 312, goalBottom: 448, goalDepth: 30,
};
export const GOAL_MOUTH = { top: PITCH.goalTop, bottom: PITCH.goalBottom };
export const CENTER = { x: (PITCH.left + PITCH.right) / 2, y: (PITCH.top + PITCH.bottom) / 2 };

// Warna langit senja dan tribun, dipakai render.js untuk sorakan penonton.
export function crowdRowY() { return PITCH.top - 34; }

function drawSunsetSky(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.top + 40);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.45, '#7b2d8b');
  sky.addColorStop(0.75, '#e85d3d');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, PITCH.top + 40);
  // Matahari terbenam di balik tribun kiri.
  const sun = ctx.createRadialGradient(210, 88, 4, 210, 88, 64);
  sun.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  sun.addColorStop(0.5, 'rgba(255, 170, 80, 0.55)');
  sun.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(120, 0, 180, 150);
  ctx.fillStyle = '#ffdf8e';
  ctx.beginPath();
  ctx.arc(210, 88, 26, 0, Math.PI * 2);
  ctx.fill();
  // Siluet rumah kampung di kejauhan.
  ctx.fillStyle = '#3a1c4d';
  const roofs = [[420, 96, 70, 22], [510, 100, 56, 18], [1080, 98, 64, 20], [1160, 102, 48, 16]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 4, y);
    ctx.lineTo(x + w / 2, y - 14);
    ctx.lineTo(x + w + 4, y);
    ctx.closePath();
    ctx.fill();
  }
}

// Baris penonton di tribun atas; `excite` 0..1 membuat mereka melompat saat gol.
export function drawCrowd(ctx, time, excite) {
  const y = crowdRowY();
  const palette = ['#f5d76e', '#e74c3c', '#3498db', '#ecf0f1', '#2ecc71', '#e67e22'];
  for (let i = 0; i < 96; i++) {
    const x = 24 + i * 13;
    const jump = excite * Math.abs(Math.sin(time * 9 + i * 0.7)) * 10;
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.arc(x, y - jump, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x - 4, y + 4 - jump, 8, 6);
  }
  ctx.fillStyle = 'rgba(20, 8, 40, 0.85)';
  ctx.fillRect(0, y + 12, 1280, 6);
}

function drawGrass(ctx) {
  const { left, right, top, bottom } = PITCH;
  ctx.fillStyle = '#2e8b3a';
  ctx.fillRect(left, top, right - left, bottom - top);
  // Lajur rumput selang-seling.
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(left + (i * (right - left)) / 8, top, (right - left) / 8, bottom - top);
  }
}

function drawMarkings(ctx) {
  const { left, right, top, bottom } = PITCH;
  const cx = CENTER.x;
  const cy = CENTER.y;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(left, top, right - left, bottom - top);
  // Garis tengah + lingkaran tengah + titik tengah.
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.lineTo(cx, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Kotak penalti dan kotak gawang di kedua sisi.
  for (const side of [1, -1]) {
    const edge = side === 1 ? left : right;
    const w = 150;
    const h = 250;
    const x0 = side === 1 ? edge : edge - w;
    ctx.strokeRect(x0, cy - h / 2, w, h);
    const w2 = 62;
    const h2 = 150;
    const x1 = side === 1 ? edge : edge - w2;
    ctx.strokeRect(x1, cy - h2 / 2, w2, h2);
    // Titik penalti.
    ctx.beginPath();
    ctx.arc(side === 1 ? edge + 104 : edge - 104, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Busur penalti.
    ctx.beginPath();
    ctx.arc(side === 1 ? edge + 104 : edge - 104, cy, 62,
      side === 1 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2,
      side === 1 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const { left, right, goalTop, goalBottom, goalDepth } = PITCH;
  for (const [edge, dir] of [[left, -1], [right, 1]]) {
    const x0 = edge + dir * goalDepth;
    // Jaring: garis-garis tipis.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let gy = goalTop; gy <= goalBottom; gy += 12) {
      ctx.beginPath();
      ctx.moveTo(Math.min(edge, x0), gy);
      ctx.lineTo(Math.max(edge, x0), gy);
      ctx.stroke();
    }
    for (let gx = Math.min(edge, x0); gx <= Math.max(edge, x0); gx += 10) {
      ctx.beginPath();
      ctx.moveTo(gx, goalTop);
      ctx.lineTo(gx, goalBottom);
      ctx.stroke();
    }
    // Tiang dan mistar gawang.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(edge, goalTop);
    ctx.lineTo(x0, goalTop);
    ctx.lineTo(x0, goalBottom);
    ctx.lineTo(edge, goalBottom);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(edge, goalTop, 6, 0, Math.PI * 2);
    ctx.arc(edge, goalBottom, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPitch(ctx, match, time) {
  drawSunsetSky(ctx);
  drawCrowd(ctx, time, match.crowdExcite);
  drawGrass(ctx);
  drawMarkings(ctx);
  drawGoals(ctx);
}
