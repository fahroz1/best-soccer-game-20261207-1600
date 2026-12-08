// main.ts — "Senja di Lapangan" (Node 22, stdlib saja).
//
// Program penyerahan untuk lomba best-soccer-game-20261207-1600: menyalin game/ dan
// screenshots/ dari samping file ini ke direktori keluaran, lalu menulis
// dossier.json di sana dengan buildDossier dari vendor/makefun-game.ts (salinan kit,
// tidak diubah). Di luar kontainer grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Dua kali jalan harus menulis byte yang sama: tidak ada stempel waktu, tidak ada
// urutan acak — semua daftar file diurutkan namanya sebelum disalin.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// Batas yang sama dengan yang dipakai penilai (RULES.txt): teks dossier dibatasi
// 160 KiB, maksimal 4 screenshot @ 256 KiB, game/ maksimal 993 entri / 48 MiB,
// dan tiap path di bawah game/ maksimal 1000 byte.
const ENTRY_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  const names = readdirSync(sourceDir).sort();
  for (const name of names) {
    const from = join(sourceDir, name);
    const to = join(targetDir, name);
    const info = statSync(from);
    if (info.isDirectory()) copyTree(from, to);
    else if (info.isFile()) cpSync(from, to);
  }
}

function handIn(): void {
  mkdirSync(destination, { recursive: true });
  // Bersihkan hasil jalan sebelumnya supaya file yang sudah dihapus dari repo
  // tidak tertinggal di keluaran (jalan kedua harus identik dengan yang pertama).
  for (const child of ['game', 'screenshots', 'dossier.json']) {
    rmSync(join(destination, child), { recursive: true, force: true });
  }
  copyTree(join(repoRoot, 'game'), join(destination, 'game'));
  copyTree(join(repoRoot, 'screenshots'), join(destination, 'screenshots'));
  try {
    writeFileSync(join(destination, 'dossier.json'), buildDossier(destination, ENTRY_CAPS));
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    console.error(describeDossierRefusal(destination, ENTRY_CAPS, error));
    process.exitCode = 1;
  }
}

handIn();

// ---- Penjelasan penolakan dossier (dipakai saat buildDossier menolak) ----

// Memeriksa ulang isi direktori keluaran dengan batas yang sama dan mengumpulkan
// semua masalah yang ditemukan, supaya satu jalan sudah menyebut semuanya —
// buildDossier sendiri berhenti di penolakan pertama yang ditemuinya.
function scanEntryForDossierIssues(outDir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const pretty = (n: number): string => n.toLocaleString('en-US');

  // game/: hitung entri + byte, catat path yang terlalu panjang dan file yang aneh.
  const gameDir = join(outDir, 'game');
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    problems.push('dossier: game/ hilang atau bukan direktori (game/ berisi file statis, index.html di akarnya)');
  } else {
    let entries = 0;
    let totalBytes = 0;
    let indexBytes = -1;
    const walk = (dir: string, rel: string): void => {
      for (const name of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const relPath = rel === '' ? name.name : `${rel}/${name.name}`;
        if (Buffer.byteLength(relPath) > (caps.game_path_max_bytes ?? 1000)) {
          problems.push(`dossier cap: game/${relPath} panjangnya ${pretty(Buffer.byteLength(relPath))} byte (maks ${pretty(caps.game_path_max_bytes ?? 1000)})`);
        }
        entries += 1;
        const full = join(dir, name.name);
        if (name.isDirectory()) walk(full, relPath);
        else if (name.isFile()) {
          const size = statSync(full).size;
          totalBytes += size;
          if (relPath === 'index.html') indexBytes = size;
        } else {
          problems.push(`dossier: game/${relPath} bukan file biasa (game/ hanya berisi file dan direktori biasa)`);
        }
      }
    };
    walk(gameDir, '');
    if (entries > (caps.game_max_files ?? 993)) {
      problems.push(`dossier cap: game/ berisi ${pretty(entries)} entri (maks ${pretty(caps.game_max_files ?? 993)})`);
    }
    if (totalBytes > (caps.game_max_bytes ?? 50331648)) {
      problems.push(`dossier cap: file game/ berjumlah ${pretty(totalBytes)} byte (maks ${pretty(caps.game_max_bytes ?? 50331648)})`);
    }
    if (indexBytes === -1) problems.push('dossier: game/index.html hilang (halaman yang dibuka browser, di akar game/)');
    else if (indexBytes > 1048576) problems.push(`dossier cap: game/index.html ${pretty(indexBytes)} byte (maks 1.048.576)`);
  }

  // screenshots/: nama yang sah, jumlah dan ukuran, dan kepala file PNG/JPEG.
  const shotsDir = join(outDir, 'screenshots');
  const maxShots = caps.screenshots?.max ?? 4;
  const maxShotBytes = caps.screenshots?.max_bytes ?? 262144;
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    problems.push('dossier: screenshots/ hilang atau bukan direktori (berisi gambar game, yang pertama menurut nama adalah sampul)');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ tidak berisi gambar');
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ berisi ${shots.length} file (maks ${maxShots}): ${shots.join(', ')}`);
    for (const name of shots) {
      const full = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: nama hanya huruf, angka, dan . _ -, 1-128 karakter, tidak diawali . atau -`);
      }
      if (!statSync(full).isFile()) continue;
      const size = statSync(full).size;
      if (size > maxShotBytes) problems.push(`dossier cap: screenshots/${name} ${pretty(size)} byte (maks ${pretty(maxShotBytes)})`);
    }
  }
  return problems;
}

// Pesan yang dicetak ke stderr saat buildDossier menolak entri ini.
function describeDossierRefusal(outDir: string, caps: DossierCaps, error: Error): string {
  let found: string[] = [];
  try {
    found = scanEntryForDossierIssues(outDir, caps);
  } catch {
    // Direktori berubah di tengah pemeriksaan: kata-kata buildDossier di bawah
    // tetap menyebut apa yang ditolaknya.
  }
  const head = 'main.ts: dossier.json tidak ditulis: buildDossier menolak entri ini';
  if (found.length === 0) return `${head}: ${error.message}`;
  return [
    `${head} (${found.length} ${found.length === 1 ? 'alasan' : 'alasan'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier berhenti di yang pertama ditemuinya: ${error.message})`,
  ].join('\n');
}
