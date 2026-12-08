[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/fahroz1/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/fahroz1/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Senja di Lapangan

Sepak bola arcade **5 lawan 5** di lapangan kampung saat senja. **Garuda Senja** (merah-putih)
melawan **Elang Malam** (biru gelap) dalam pertandingan 2 menit di bawah langit oranye, dengan
penonton kampung yang melompat sorak setiap kali gol tercipta.

Kamu mengontrol penyerang nomor 10 (tanda panah kuning). Umpan ke rekan, tekan lawan,
tembak ke sudut jauh gawang — dan jaga stamina: sprint menguras tenaga, jalan memulihkannya.

## Cara main

| Kontrol | Aksi |
| --- | --- |
| WASD / tombol panah | Gerak |
| Spasi | Umpan (jauh dari gawang) / tembak (dekat gawang) |
| Shift | Sprint (menguras stamina) |
| Klik / Enter | Mulai / main lagi |

- **Gol** tercatat saat bola melewati garis gawang di dalam mulut gawang; setelah perayaan
  singkat, laga dimulai lagi dari kickoff.
- **Kiper AI** menjaga gawang mengikuti arah bola; **lawan AI** mengejar dan menekan;
  **rekan AI** bergerak mendukung dan siap menerima umpan.
- **Fisika bola**: gesekan membuat bola melambat, pantulan di tiang gawang dan pagar lapangan.
- **Jam pertandingan** mundur dari 02:00; peluit akhir menampilkan skor, pemenang, dan tombol
  main lagi.
- **Suara** disintesis WebAudio (tendangan, peluit, sorakan gol) — tanpa aset eksternal.

## Screenshot deterministik

Buka game dengan query berikut untuk state yang sama setiap kali (dipakai untuk screenshot):

- `?shot=cover&seed=1` — menu awal + lapangan penuh
- `?shot=play&seed=1` — laga berjalan, skor 1-0, jam 01:23
- `?shot=goal&seed=1` — perayaan gol, skor 2-0
- `?shot=end&seed=1` — layar akhir, skor 3-1

Self-test headless: `?selftest=1` menjalankan simulasi skrip di dalam game (tendang ke
gawang, kickoff ulang, jam habis) dan menulis hasilnya ke `document.title` dan `#selftest`.

## Struktur kode

Semua file statis di `game/`, tanpa build step dan tanpa request jaringan:

- `game/index.html` — halaman game (canvas 1280×720)
- `game/src/main.js` — loop permainan + mesin state (menu / play / goal / end)
- `game/src/pitch.js` — gambar langit senja, tribun, lapangan, dan gawang
- `game/src/players.js` — dua tim 5v5, AI lawan dan rekan, stamina, tabrakan bola
- `game/src/ball.js` — fisika bola, pantulan, deteksi gol, umpan/tembakan
- `game/src/input.js` — keyboard dan klik mouse
- `game/src/audio.js` — efek suara WebAudio
- `game/src/render.js` — gambar pemain, bola, papan skor, menu, dan layar akhir
- `game/src/shots.js` — state deterministik untuk screenshot

Jalankan lokal: `node serve.ts`, lalu buka http://localhost:8080.
