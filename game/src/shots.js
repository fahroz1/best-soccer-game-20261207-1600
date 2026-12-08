// shots.js — state deterministik untuk screenshot (?shot=cover|play|goal|end&seed=N).
// Tiap shot menata skor, jam, dan posisi pemain/bola yang sama untuk seed yang sama,
// supaya screenshot bisa diulang byte-per-byte secara visual.

import { CENTER } from './pitch.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Acak kecil posisi pemain di sekitar formasi, deterministik dari seed.
function scatter(match, rng, amount) {
  for (const p of match.players) {
    p.x += (rng() - 0.5) * amount;
    p.y += (rng() - 0.5) * amount;
    p.runPhase = rng() * Math.PI * 2;
  }
}

export function applyShot(match, shot, seed) {
  const rng = mulberry32(seed);
  if (shot === 'cover') {
    match.phase = 'menu';
    match.scoreHome = 0;
    match.scoreAway = 0;
    match.clock = 120;
    match.crowdExcite = 0;
    return;
  }
  if (shot === 'play') {
    match.phase = 'play';
    match.scoreHome = 1;
    match.scoreAway = 0;
    match.clock = 83;
    match.ball.x = CENTER.x + 130;
    match.ball.y = CENTER.y - 40;
    match.ball.vx = 210;
    match.ball.vy = 60;
    scatter(match, rng, 90);
    // Penyerang yang dikontrol sedang menggiring ke arah gawang kanan.
    const me = match.players.find((p) => p.controlled);
    me.x = match.ball.x - 26;
    me.y = match.ball.y + 8;
    me.vx = 180;
    me.vy = 0;
    me.stamina = 72;
    const chaser = match.players.find((p) => p.team === 'away' && p.role === 'forward' && p.number === 9);
    chaser.x = match.ball.x + 60;
    chaser.y = match.ball.y - 50;
    return;
  }
  if (shot === 'goal') {
    match.phase = 'goal';
    match.scoreHome = 2;
    match.scoreAway = 0;
    match.clock = 41;
    match.celebration = 1.1;
    match.goalMessage = 'Garuda Senja 2 - 0 Elang Malam';
    match.crowdExcite = 1;
    match.ball.x = 1224;
    match.ball.y = CENTER.y + 10;
    match.ball.vx = 0;
    match.ball.vy = 0;
    scatter(match, rng, 110);
    const me = match.players.find((p) => p.controlled);
    me.x = 1080;
    me.y = CENTER.y - 30;
    me.vx = 0;
    me.vy = 0;
    return;
  }
  if (shot === 'end') {
    match.phase = 'end';
    match.scoreHome = 3;
    match.scoreAway = 1;
    match.clock = 0;
    match.crowdExcite = 0.2;
    scatter(match, rng, 70);
    return;
  }
}
