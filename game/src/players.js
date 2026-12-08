// players.js — dua tim 5v5, AI lawan dan rekan, stamina sprint,
// dan tabrakan pemain-bola (menggiring + merebut).

import { PITCH, CENTER } from './pitch.js';
import { BALL_RADIUS, ballSpeed } from './ball.js';

export const PLAYER_RADIUS = 14;
const WALK_SPEED = 175;
const SPRINT_SPEED = 265;
const AI_SPEED = 195;
const KEEPER_SPEED = 215;
const STAMINA_DRAIN = 34; // per detik saat sprint
const STAMINA_REGEN = 16; // per detik saat tidak sprint
const KICK_RANGE = 30;
const KICK_COOLDOWN = 0.45;

// Formasi 5v5 (koordinat relatif: 0..1 di dalam lapangan, x dari gawang sendiri).
const FORMATION = [
  { role: 'keeper', x: 0.03, y: 0.50, number: 1 },
  { role: 'defender', x: 0.22, y: 0.26, number: 4 },
  { role: 'defender', x: 0.22, y: 0.74, number: 3 },
  { role: 'forward', x: 0.42, y: 0.32, number: 10 },
  { role: 'forward', x: 0.42, y: 0.68, number: 9 },
];

function kitFor(team) {
  return team === 'home'
    ? { shirt: '#d92626', sleeve: '#ffffff', shorts: '#ffffff', socks: '#d92626', skin: '#c98d5f', name: 'Garuda Senja' }
    : { shirt: '#1c2f6e', sleeve: '#7fa8ff', shorts: '#101a3d', socks: '#1c2f6e', skin: '#8a5a3b', name: 'Elang Malam' };
}

export function createTeams() {
  const players = [];
  for (const team of ['home', 'away']) {
    for (const slot of FORMATION) {
      players.push({
        team,
        role: slot.role,
        number: slot.number,
        kit: kitFor(team),
        homeX: slot.x,
        homeY: slot.y,
        x: 0, y: 0, vx: 0, vy: 0,
        stamina: 100,
        sprinting: false,
        runPhase: Math.random() * Math.PI * 2,
        kickTimer: 0,
        controlled: team === 'home' && slot.number === 10,
      });
    }
  }
  return players;
}

// Tempatkan semua pemain ke formasi awal (dipakai kickoff dan awal laga).
export function resetPositions(match) {
  for (const p of match.players) {
    const fx = p.team === 'home' ? p.homeX : 1 - p.homeX;
    p.x = PITCH.left + fx * (PITCH.right - PITCH.left);
    p.y = PITCH.top + p.homeY * (PITCH.bottom - PITCH.top);
    p.vx = 0; p.vy = 0;
    p.kickTimer = 0;
    p.stamina = Math.max(p.stamina, 60);
  }
  match.ball.x = CENTER.x;
  match.ball.y = CENTER.y;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.spin = 0;
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx = 0; p.vy = 0; return; }
  const step = Math.min(speed, d / dt);
  p.vx = (dx / d) * step;
  p.vy = (dy / d) * step;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.runPhase += (step / 26) * dt * 2;
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.left + 12, Math.min(PITCH.right - 12, p.x));
  p.y = Math.max(PITCH.top + 12, Math.min(PITCH.bottom - 12, p.y));
}

// AI satu pemain: kejar bola, jaga gawang, atau dukung dari posisi formasi.
function aiTarget(match, p) {
  const ball = match.ball;
  const ownGoalX = p.team === 'home' ? PITCH.left : PITCH.right;
  const attackDir = p.team === 'home' ? 1 : -1;
  const ballInOwnHalf = (ball.x - CENTER.x) * attackDir < 0;

  if (p.role === 'keeper') {
    // Kiper: berdiri di depan gawang, mengikuti arah vertikal bola.
    const guardY = CENTER.y + (ball.y - CENTER.y) * 0.55;
    return {
      x: ownGoalX + (p.team === 'home' ? 26 : -26),
      y: Math.max(PITCH.goalTop + 16, Math.min(PITCH.goalBottom - 16, guardY)),
      speed: KEEPER_SPEED,
    };
  }

  // Pemain lapangan terdekat dari timnya mengejar bola.
  const mates = match.players.filter((q) => q.team === p.team && q.role !== 'keeper' && !q.controlled);
  const chaser = mates.reduce((best, q) =>
    Math.hypot(q.x - ball.x, q.y - ball.y) < Math.hypot(best.x - ball.x, best.y - ball.y) ? q : best, mates[0]);
  const ballLoose = ballSpeed(ball) < 120 || ballInOwnHalf;
  if (p === chaser && ballLoose) {
    return { x: ball.x, y: ball.y, speed: AI_SPEED };
  }
  // Dukung: geser dari posisi formasi ke arah bola, siap menerima umpan.
  const fx = p.team === 'home' ? p.homeX : 1 - p.homeX;
  const baseX = PITCH.left + fx * (PITCH.right - PITCH.left);
  const baseY = PITCH.top + p.homeY * (PITCH.bottom - PITCH.top);
  const shift = Math.max(-90, Math.min(90, (ball.x - CENTER.x) * 0.28));
  return {
    x: baseX + shift * attackDir,
    y: baseY + (ball.y - CENTER.y) * 0.22,
    speed: AI_SPEED * 0.85,
  };
}

// Tabrakan pemain-bola: dorong bola keluar dan beri kecepatan pemain.
// Bola yang pelan dan disentuh pemain yang dikontrol ikut menggiring.
export function collidePlayersWithBall(match, dt) {
  const ball = match.ball;
  for (const p of match.players) {
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const d = Math.hypot(dx, dy);
    const minDist = PLAYER_RADIUS + BALL_RADIUS - 2;
    if (d >= minDist || d === 0) continue;
    const nx = dx / d;
    const ny = dy / d;
    ball.x = p.x + nx * minDist;
    ball.y = p.y + ny * minDist;
    const push = Math.hypot(p.vx, p.vy);
    ball.vx += nx * (40 + push * 0.55);
    ball.vy += ny * (40 + push * 0.55);
    // Giring: bola pelan menempel di depan pemain yang bergerak pelan.
    if (p.controlled && ballSpeed(ball) < 240 && push < 200) {
      ball.vx = p.vx * 0.9 + nx * 30;
      ball.vy = p.vy * 0.9 + ny * 30;
    }
  }
  void dt;
}

export function updatePlayers(match, input, dt) {
  const ball = match.ball;
  for (const p of match.players) {
    if (p.kickTimer > 0) p.kickTimer -= dt;
    if (p.controlled) {
      const dir = input.moveVector();
      const wantSprint = input.held.has('sprint') && (dir.x !== 0 || dir.y !== 0) && p.stamina > 1;
      p.sprinting = wantSprint;
      const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
      p.vx = dir.x * speed;
      p.vy = dir.y * speed;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (dir.x !== 0 || dir.y !== 0) p.runPhase += (speed / 26) * dt * 2;
      p.stamina = Math.max(0, Math.min(100, p.stamina + (wantSprint ? -STAMINA_DRAIN : STAMINA_REGEN) * dt));
    } else {
      const target = aiTarget(match, p);
      moveToward(p, target.x, target.y, target.speed, dt);
    }
    clampToPitch(p);
  }
  // Tendangan pemain yang dikontrol (Spasi) saat bola dalam jangkauan.
  const me = match.players.find((p) => p.controlled);
  if (me && input.wasPressed('kick') && me.kickTimer <= 0) {
    const d = Math.hypot(ball.x - me.x, ball.y - me.y);
    if (d < KICK_RANGE + BALL_RADIUS + 6) {
      const dir = input.moveVector();
      const kind = match.kickFrom(me, dir.y);
      me.kickTimer = KICK_COOLDOWN;
      match.onKick(kind);
    }
  }
  // AI lawan menendang saat menguasai bola dekat gawang kita, dan sesekali
  // mengumpan saat jauh — cukup dengan tendangan acak berarah ke gawang.
  for (const p of match.players) {
    if (p.controlled || p.kickTimer > 0) continue;
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < KICK_RANGE && ballSpeed(ball) < 260) {
      const goalX = p.team === 'home' ? PITCH.right : PITCH.left;
      const distGoal = Math.abs(goalX - ball.x);
      if (distGoal < 420 || Math.random() < 0.25) {
        match.kickFrom(p, (Math.random() - 0.5) * 1.6);
        p.kickTimer = KICK_COOLDOWN + 0.4;
      }
    }
  }
  collidePlayersWithBall(match, dt);
}
