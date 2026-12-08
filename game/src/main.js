// main.js — loop permainan + mesin state "Senja di Lapangan".
// Fase: menu -> play -> (goal: perayaan singkat) -> play ... -> end.
// Juga menangani ?shot= (screenshot deterministik) dan ?selftest=1 (uji headless).

import { createInput } from './input.js';
import { makeSoundBoard } from './audio.js';
import { createBall, updateBall, kickBall } from './ball.js';
import { createTeams, resetPositions, updatePlayers } from './players.js';
import { drawScene, START_BUTTON, AGAIN_BUTTON } from './render.js';
import { applyShot } from './shots.js';

const MATCH_SECONDS = 120;
const GOAL_PAUSE = 2.6;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const selftestBox = document.getElementById('selftest');
const input = createInput(canvas);
const sounds = makeSoundBoard();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;
const selftest = params.get('selftest') === '1';

const match = {
  phase: 'menu',
  clock: MATCH_SECONDS,
  scoreHome: 0,
  scoreAway: 0,
  celebration: 0,
  goalMessage: '',
  crowdExcite: 0,
  players: createTeams(),
  ball: createBall(),
  // Tendangan dari pemain mana pun (pemain / AI) lewat satu jalur yang sama.
  kickFrom(player, aimY) {
    const kind = kickBall(match, player, aimY);
    if (kind === 'shoot') sounds.kick();
    else sounds.pass();
    return kind;
  },
  onKick() {},
};

resetPositions(match);
if (shotName) applyShot(match, shotName, seed);

function startMatch() {
  match.phase = 'play';
  match.clock = MATCH_SECONDS;
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.crowdExcite = 0;
  resetPositions(match);
  sounds.unlock();
  sounds.whistle();
  announce('Pertandingan dimulai. Garuda Senja 0, Elang Malam 0.');
}

function celebrateGoal(scorer) {
  if (scorer === 'home') {
    match.scoreHome += 1;
    match.goalMessage = `Garuda Senja ${match.scoreHome} - ${match.scoreAway} Elang Malam`;
  } else {
    match.scoreAway += 1;
    match.goalMessage = `Garuda Senja ${match.scoreHome} - ${match.scoreAway} Elang Malam`;
  }
  match.phase = 'goal';
  match.celebration = 0;
  match.crowdExcite = 1;
  match.ball.vx = 0;
  match.ball.vy = 0;
  sounds.goalCheer();
  announce(`Gol! ${match.goalMessage}`);
}

function finishMatch() {
  match.phase = 'end';
  match.clock = 0;
  match.crowdExcite = 0.2;
  sounds.whistle();
  const result = match.scoreHome > match.scoreAway ? 'Garuda Senja menang'
    : match.scoreHome < match.scoreAway ? 'Elang Malam menang' : 'hasil imbang';
  announce(`Pertandingan selesai. Garuda Senja ${match.scoreHome}, Elang Malam ${match.scoreAway}. ${result}.`);
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function inside(point, box) {
  return point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
}

function stepGame(dt) {
  if (match.phase === 'play') {
    match.clock -= dt;
    updatePlayers(match, input, dt);
    const scorer = updateBall(match.ball, dt);
    if (scorer) {
      celebrateGoal(scorer);
    } else if (match.clock <= 0) {
      finishMatch();
    }
  } else if (match.phase === 'goal') {
    match.celebration += dt;
    match.crowdExcite = Math.max(0, 1 - match.celebration / GOAL_PAUSE);
    // Bola di dalam gawang tetap bergoyang pelan selama perayaan.
    updateBall(match.ball, dt);
    if (match.celebration >= GOAL_PAUSE) {
      if (match.clock <= 0) finishMatch();
      else {
        match.phase = 'play';
        match.crowdExcite = 0;
        resetPositions(match);
        sounds.whistle();
      }
    }
  }
  // Fase menu / end: pemain diam, bola diam; hanya klik yang mengubah fase.
}

function handleMenus() {
  const clicks = input.drainClicks();
  if (match.phase === 'menu') {
    if (input.wasPressed('start')) { startMatch(); return; }
    for (const c of clicks) if (inside(c, START_BUTTON)) { startMatch(); return; }
  } else if (match.phase === 'end') {
    if (input.wasPressed('start')) { startMatch(); return; }
    for (const c of clicks) if (inside(c, AGAIN_BUTTON)) { startMatch(); return; }
  } else {
    if (input.wasPressed('start')) sounds.unlock();
  }
}

// ---- self-test (?selftest=1): simulasi skrip di dalam game, tanpa input user ----
// 1) Tembak bola ke gawang kanan, pastikan gol Garuda tercatat.
// 2) Majukan jam ke 0, pastikan layar akhir muncul.
// 3) Pastikan kickoff ulang menaruh bola di tengah setelah gol.
// Hasil ditulis ke document.title dan #selftest agar bisa dibaca --dump-dom.
function runSelfTest() {
  const results = {};
  // Uji 1: gol.
  startMatch();
  match.ball.x = 1000;
  match.ball.y = 380;
  match.ball.vx = 0;
  match.ball.vy = 0;
  const striker = match.players.find((p) => p.controlled);
  striker.x = 975;
  striker.y = 380;
  match.kickFrom(striker, 0);
  let goalSeen = false;
  for (let i = 0; i < 600 && !goalSeen; i++) {
    const scorer = updateBall(match.ball, 1 / 60);
    if (scorer === 'home') { goalSeen = true; celebrateGoal(scorer); }
  }
  results.goal = goalSeen && match.scoreHome === 1 && match.phase === 'goal';
  // Uji 2: kickoff ulang setelah perayaan (periksa tepat saat fase kembali play).
  let kickedOff = false;
  for (let i = 0; i < 400 && !kickedOff; i++) {
    stepGame(1 / 60);
    if (match.phase === 'play') {
      kickedOff = Math.abs(match.ball.x - 640) < 1 && Math.abs(match.ball.y - 380) < 1;
      break;
    }
  }
  results.kickoff = kickedOff;
  // Uji 3: jam habis -> layar akhir.
  match.clock = 0.5;
  for (let i = 0; i < 120 && match.phase !== 'end'; i++) stepGame(1 / 60);
  results.matchEnd = match.phase === 'end' && match.clock === 0;
  results.passed = results.goal && results.kickoff && results.matchEnd;
  const text = JSON.stringify(results);
  document.title = results.passed ? `SELFTEST PASS ${text}` : `SELFTEST FAIL ${text}`;
  if (selftestBox) {
    selftestBox.style.display = 'block';
    selftestBox.textContent = text;
  }
  return results;
}

let lastTime = performance.now();
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;
  handleMenus();
  if (!shotName) stepGame(dt);
  drawScene(ctx, match, elapsed);
  input.endFrame();
  requestAnimationFrame(frame);
}

if (selftest) {
  const results = runSelfTest();
  // Setelah uji, tampilkan layar akhir sebagai bukti visual.
  drawScene(ctx, match, 0);
  if (results.passed) announce('Self-test lolos: gol, kickoff ulang, dan akhir pertandingan bekerja.');
} else {
  // Gambar satu frame langsung supaya screenshot headless tidak kosong.
  drawScene(ctx, match, 0);
  requestAnimationFrame(frame);
}
