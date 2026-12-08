// render.js — semua gambar di canvas: pemain, bola, papan skor, jam,
// menu awal, perayaan gol, dan layar akhir. Tidak ada logika permainan.

import { PITCH, CENTER, drawPitch } from './pitch.js';
import { BALL_RADIUS } from './ball.js';
import { PLAYER_RADIUS } from './players.js';

export const START_BUTTON = { x: 490, y: 520, w: 300, h: 64 };
export const AGAIN_BUTTON = { x: 490, y: 540, w: 300, h: 64 };

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `0${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPlayer(ctx, p) {
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_RADIUS + 2, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const moving = Math.hypot(p.vx, p.vy) > 30;
  const swing = moving ? Math.sin(p.runPhase) * 7 : 0;
  // Kaki (ayunan lari sederhana).
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - 3, p.y + 8);
  ctx.lineTo(p.x - 3 + swing, p.y + 17);
  ctx.moveTo(p.x + 3, p.y + 8);
  ctx.lineTo(p.x + 3 - swing, p.y + 17);
  ctx.stroke();
  // Badan (kaus) + lengan.
  ctx.fillStyle = p.kit.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 2, PLAYER_RADIUS - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.kit.sleeve;
  ctx.beginPath();
  ctx.arc(p.x - 11, p.y + 2, 4, 0, Math.PI * 2);
  ctx.arc(p.x + 11, p.y + 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Celana pendek.
  ctx.fillStyle = p.kit.shorts;
  ctx.fillRect(p.x - 7, p.y + 8, 14, 6);
  // Kepala.
  ctx.fillStyle = p.kit.skin;
  ctx.beginPath();
  ctx.arc(p.x, p.y - PLAYER_RADIUS - 2, 8, 0, Math.PI * 2);
  ctx.fill();
  // Nomor punggung.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 2);
  // Penanda pemain yang dikontrol.
  if (p.controlled) {
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_RADIUS - 18);
    ctx.lineTo(p.x - 7, p.y - PLAYER_RADIUS - 28);
    ctx.lineTo(p.x + 7, p.y - PLAYER_RADIUS - 28);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_RADIUS + 2, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Pola pentagon yang berputar supaya bola terbaca saat bergerak.
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = ball.spin + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 6.5, ball.y + Math.sin(a) * 6.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  ctx.fillStyle = 'rgba(12, 6, 32, 0.88)';
  roundRect(ctx, 400, 8, 480, 56, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('GARUDA', 480, 28);
  ctx.fillStyle = '#7fa8ff';
  ctx.fillText('ELANG', 800, 28);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${match.scoreHome}  -  ${match.scoreAway}`, 640, 28);
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(formatClock(match.clock), 640, 52);
}

function drawStamina(ctx, match) {
  const me = match.players.find((p) => p.controlled);
  if (!me) return;
  const x = 84;
  const y = 668;
  ctx.fillStyle = 'rgba(12, 6, 32, 0.75)';
  roundRect(ctx, x - 8, y - 8, 220, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STAMINA', x, y + 9);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, x + 76, y, 120, 12, 6);
  ctx.fill();
  ctx.fillStyle = me.stamina > 30 ? '#2ecc71' : '#e74c3c';
  const w = Math.max(0, (me.stamina / 100) * 120);
  if (w > 2) { roundRect(ctx, x + 76, y, w, 12, 6); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '12px sans-serif';
  ctx.fillText('WASD gerak · Spasi tendang · Shift sprint', 330, y + 9);
}

function drawMenu(ctx, match) {
  ctx.fillStyle = 'rgba(16, 6, 36, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('SENJA DI LAPANGAN', 640, 190);
  ctx.fillStyle = '#fff';
  ctx.font = '26px sans-serif';
  ctx.fillText('Sepak bola 5 lawan 5 di lapangan kampung saat senja', 640, 240);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ff6b6b';
  ctx.fillText('GARUDA SENJA', 520, 300);
  ctx.fillStyle = '#fff';
  ctx.fillText('  vs  ', 640, 300);
  ctx.fillStyle = '#7fa8ff';
  ctx.fillText('ELANG MALAM', 760, 300);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '19px sans-serif';
  ctx.fillText('WASD / panah — gerak   ·   Spasi — umpan / tembak   ·   Shift — sprint (pakai stamina)', 640, 360);
  ctx.fillText('Kamu mengontrol penyerang nomor 10 (tanda panah kuning). Pertandingan 2 menit.', 640, 392);
  ctx.fillText('Cetak gol sebanyak-banyaknya sebelum peluit akhir!', 640, 424);
  // Tombol mulai.
  const b = START_BUTTON;
  ctx.fillStyle = '#e85d3d';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('▶  MULAI BERTANDING', 640, b.y + b.h / 2 + 1);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('atau tekan Enter', 640, b.y + b.h + 28);
}

function drawGoalBanner(ctx, match) {
  const t = match.celebration;
  const pop = t < 0.25 ? t / 0.25 : 1;
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(16, 6, 36, 0.78)';
  roundRect(ctx, -330, -70, 660, 140, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffe14d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GOOOL!', 0, -6);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(match.goalMessage, 0, 40);
  ctx.restore();
}

function drawEndScreen(ctx, match) {
  ctx.fillStyle = 'rgba(16, 6, 36, 0.80)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('PELUIT AKHIR', 640, 170);
  const home = match.scoreHome;
  const away = match.scoreAway;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`GARUDA SENJA  ${home}  -  ${away}  ELANG MALAM`, 640, 250);
  const winner = home > away ? 'GARUDA SENJA MENANG!' : home < away ? 'ELANG MALAM MENANG!' : 'HASIL IMBANG!';
  ctx.fillStyle = home >= away ? '#ffe14d' : '#7fa8ff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(winner, 640, 320);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '20px sans-serif';
  ctx.fillText(home > away
    ? 'Sorakan penonton menggema di bawah langit senja. Kampung menang malam ini!'
    : home < away
      ? 'Elang Malam terbang membawa kemenangan. Balas dendam di laga berikutnya!'
      : 'Dua tim sama kuat di bawah senja. Laga ulang menanti!', 640, 370);
  ctx.font = '18px sans-serif';
  ctx.fillText(`Total gol: ${home + away}  ·  Pertandingan 2 menit  ·  Senja di Lapangan`, 640, 410);
  const b = AGAIN_BUTTON;
  ctx.fillStyle = '#e85d3d';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('↻  MAIN LAGI', 640, b.y + b.h / 2 + 1);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('atau tekan Enter', 640, b.y + b.h + 28);
}

export function drawScene(ctx, match, time) {
  drawPitch(ctx, match, time);
  for (const p of match.players) drawPlayer(ctx, p);
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match);
  drawStamina(ctx, match);
  if (match.phase === 'menu') drawMenu(ctx, match);
  if (match.phase === 'goal') drawGoalBanner(ctx, match);
  if (match.phase === 'end') drawEndScreen(ctx, match);
  void CENTER;
  void PITCH;
}
