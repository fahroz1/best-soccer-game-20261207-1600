// ball.js — fisika bola: gesekan, pantulan di batas lapangan dan tiang gawang,
// deteksi gol, serta tendangan (umpan / tembakan) dari pemain.

import { PITCH, GOAL_MOUTH, CENTER } from './pitch.js';

export const BALL_RADIUS = 9;
const RESTITUTION = 0.62; // seberapa kenyal pantulan di pagar lapangan
const MAX_SPEED = 950;

export function createBall() {
  return { x: CENTER.x, y: CENTER.y, vx: 0, vy: 0, spin: 0 };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

function clampSpeed(ball) {
  const s = ballSpeed(ball);
  if (s > MAX_SPEED) { ball.vx *= MAX_SPEED / s; ball.vy *= MAX_SPEED / s; }
}

// Satu langkah fisika. Mengembalikan 'home' / 'away' saat bola melewati garis
// gawang di dalam mulut gawang, selain itu null.
export function updateBall(ball, dt) {
  // Gesekan: bola kehilangan kecepatan tetap tiap detik sampai berhenti.
  const s = ballSpeed(ball);
  if (s > 0) {
    const ns = Math.max(0, s - 150 * dt);
    ball.vx *= ns / s;
    ball.vy *= ns / s;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += (ball.vx * 0.02 + ball.vy * 0.01) * dt * 8;
  clampSpeed(ball);

  const { left, right, top, bottom } = PITCH;
  // Pantul atas/bawah lapangan.
  if (ball.y < top + BALL_RADIUS) { ball.y = top + BALL_RADIUS; ball.vy = Math.abs(ball.vy) * RESTITUTION; }
  if (ball.y > bottom - BALL_RADIUS) { ball.y = bottom - BALL_RADIUS; ball.vy = -Math.abs(ball.vy) * RESTITUTION; }
  // Pantul kiri/kanan, kecuali di dalam mulut gawang (bola boleh masuk gawang).
  const inMouth = ball.y > GOAL_MOUTH.top && ball.y < GOAL_MOUTH.bottom;
  if (ball.x < left + BALL_RADIUS) {
    if (!inMouth) { ball.x = left + BALL_RADIUS; ball.vx = Math.abs(ball.vx) * RESTITUTION; }
    else if (ball.x < left - 16) return 'away'; // gol tim tamu (Elang Malam)
  }
  if (ball.x > right - BALL_RADIUS) {
    if (!inMouth) { ball.x = right - BALL_RADIUS; ball.vx = -Math.abs(ball.vx) * RESTITUTION; }
    else if (ball.x > right + 16) return 'home'; // gol tim tuan rumah (Garuda Senja)
  }
  // Pantul di tiang gawang (dua titik di tiap sisi).
  for (const edge of [left, right]) {
    for (const py of [GOAL_MOUTH.top, GOAL_MOUTH.bottom]) {
      const dx = ball.x - edge;
      const dy = ball.y - py;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < BALL_RADIUS + 5) {
        const nx = dx / d;
        const ny = dy / d;
        ball.x = edge + nx * (BALL_RADIUS + 5);
        ball.y = py + ny * (BALL_RADIUS + 5);
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * nx * 0.9;
          ball.vy -= 2 * dot * ny * 0.9;
        }
      }
    }
  }
  return null;
}

// Tendangan: tembakan ke gawang bila dekat, umpan ke rekan bila jauh.
// `aimY` memberi sedikit variasi arah vertikal dari input pemain.
export function kickBall(match, kicker, aimY) {
  const ball = match.ball;
  const attackingRight = kicker.team === 'home';
  const goalX = attackingRight ? PITCH.right : PITCH.left;
  const distToGoal = Math.abs(goalX - ball.x);
  const teammates = match.players.filter((p) => p.team === kicker.team && p !== kicker);

  if (distToGoal > 380 && teammates.length > 0) {
    // Umpan: pilih rekan paling maju ke arah serangan.
    let best = null;
    let bestScore = -Infinity;
    for (const mate of teammates) {
      const forward = attackingRight ? mate.x - kicker.x : kicker.x - mate.x;
      const d = Math.hypot(mate.x - ball.x, mate.y - ball.y);
      const score = forward * 2 - d;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    if (best && bestScore > -60) {
      const dx = best.x - ball.x;
      const dy = best.y - ball.y;
      const d = Math.hypot(dx, dy) || 1;
      const power = Math.min(560, 260 + d * 0.9);
      ball.vx = (dx / d) * power;
      ball.vy = (dy / d) * power;
      return 'pass';
    }
  }
  // Tembakan: arahkan ke sudut gawang yang jauh dari kiper.
  const keeper = match.players.find((p) => p.team !== kicker.team && p.role === 'keeper');
  const farCorner = keeper && keeper.y < CENTER.y ? GOAL_MOUTH.bottom - 18 : GOAL_MOUTH.top + 18;
  const targetY = (farCorner + aimY * 40 + CENTER.y) / 2;
  const dx = goalX - ball.x;
  const dy = targetY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const power = 620 + Math.min(220, distToGoal * 0.35);
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  return 'shoot';
}
