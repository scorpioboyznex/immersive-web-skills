# DESIGN.md — THE NINE-THREAD LOOM

Rombak total 25 Des 2026 atas perintah Dony: logo + gambar 3D diganti,
tanpa ekor/kalajengking dalam bentuk apa pun. Riset + konsep:
`~/workspace/proactivity/rombak-immersive-2026-12-25/RESEARCH.md`
(bedah Igloo/Messenger/Lusion/Oryzo/Bruno/Lando/Active Theory, metode
clean-room REA/Craft Anything: spec dari perilaku terlihat, builder tidak
membuka source referensi, auditor terpisah, builder dilarang skor final).

## Konsep satu kalimat (swap-test)

Sebuah alat tenun monumental di ruang gelap menenun selembar website di
udara — sembilan benang, sembilan kartu pola berlubang, satu benang biru
menyala — dan setiap guliran menjalankan satu lintasan shuttle yang
menenun satu skill ke dalam kain, sampai kain selesai, terpotong bebas,
dan labelnya adalah install command.

Kartu pola Jacquard adalah program pertama: pola yang bisa dijalankan
mesin mana pun = skill yang bisa dijalankan AI mana pun. Kain melipat,
tidak pecah = responsive. Kalimat ini tidak bisa mendeskripsikan produk
lain tanpa berubah total.

## Keputusan berani

Website-nya tidak ditampilkan di layar — ia ditenun sebagai kain dan
keluar dari mesin menuju penonton. Tidak ada mockup browser, tidak ada
screenshot produk di hero, tidak ada mascot.

## Tiga hal yang sengaja TIDAK dilakukan

1. Tidak ada hewan/mascot/siluet organik. Brand Scorpio hidup di nama +
   biru, bukan zoologi.
2. Tidak ada panel/card/feature-grid/pill. Sembilan skill hanya ada
   sebagai lintasan tenun + rail kartu pola; teks duduk langsung di
   ruang gelap (desktop) atau label kain bone full-bleed (mobile).
3. Tidak ada glow sebagai cat. Biru hanya: satu benang, lubang tengah
   mark, band aktif, label finale, focus ring, konfirmasi copy. ≤10%
   permukaan. Tanpa partikel dekoratif/bintang/grid neon/chrome mirror.

## Logo mark

Sembilan lubang kartu pola 3×3, satu benang menembus baris tengah dan
keluar melewati tepi kanan; lubang tengah biru `#2E7CF6`, delapan lainnya
bone (di ground gelap) / ink (di bone). Terbaca di 16px. Mark yang sama
hidup di favicon (`app/icon.svg`), header, kartu pola raksasa di scene,
label finale, README banner, OG image. Wordmark `immersive-web-skills`
huruf kecil, tanpa badge/pill.

## Tipografi

- Display: **Bricolage Grotesque** (variable, SIL OFL) via `next/font`
  self-host subset Latin. Grotesk berkarakter ink-trap; signage
  monumental, tracking −0.03em, leading 0.92.
- Aksen: **Fraunces** italic (OFL) — satu kata per headline
  ("space.", "free.") supaya display punya huruf yang diingat.
- Body: **Archivo** (OFL, sumbu wdth) — tenang, kontras display.
- Data saja: **IBM Plex Mono** — install command, nomor, readout.
  Tidak pernah eyebrow dekoratif.
- Skala ekstrem: hero `clamp(3.4rem, 10.5vw, 9.5rem)`; nomor station
  outline ~12.5vw utuh di dalam frame sebagai grafis; nama skill `clamp(2.6rem, 5vw, 4.5rem)`;
  body 17px/1.6 maks 56ch; label data 12px. Hampir tanpa ukuran tengah.

## Palet (5 inti + 1 aksen)

| Token | Hex | Peran |
|---|---|---|
| `--ink` | `#070B12` | ground ruang gelap |
| `--graphite` | `#131B28` | frame loom, permukaan solid |
| `--bone` | `#EDE8DC` | kain, kartu pola, label, teks utama |
| `--silver` | `#9AA7B8` | benang non-aktif, teks sekunder, hairline |
| `--steel` | `#5B6B82` | label data di gelap (kontras ≥4.5:1 di ink) |
| `--thread` | `#2E7CF6` | satu benang biru + momen aksen |

Ketegangan hangat-bone vs dingin-biru menggantikan "cyan di hitam":
biru menang karena dikelilingi kehangatan.

## Bentuk & material

- Satu bahasa radius: **2px** (tepi kartu pola). Tidak ada pill.
- Frame loom baja hitam matte (roughness ~0.42, metalness ~0.85),
  pelat samping kaca asap (opacity murah, tanpa transmission di mobile),
  roller beralur, baut hex instanced, sisir reed instanced.
- Kain: shader anyaman prosedural (plain/twill/satin dari matematika,
  sheen semu dari fresnel) — nol tekstur foto, nol model, nol HDRI.
- Benang warp instanced perak-bone; satu weft biru emisif.
- Kartu pola bone, lubang disc instanced + rim; tepi tegas.
- Cahaya: satu key hangat-putih (shadow desktop), satu rim biru lemah,
  ambient rendah. ACES sekali. Fog ink tipis.
- Dilarang: kayu/rustic, chrome mirror, partikel, bintang.

## Motion score

| Momen | Gerak | Aturan |
|---|---|---|
| Scroll | kamera rute spline hero→9 lintasan→finale, damped λ≈3.2; berhenti scroll = scene berhenti | scroll-scrubbed |
| Shuttle | melintasi warp mengikuti fraksi station, band teranyam di belakangnya | terikat progres |
| Hero copy | naik 16px + fade stagger per baris, 700ms `cubic-bezier(.22,1,.36,1)` | sekali |
| Pointer desktop | benang biru + shuttle menoleh halus mengikuti pointer | mati di touch |
| Explode (drag/02) | lapisan loom memisah sumbu z/x, spring kembali | damp λ≈7 |
| Band aktif | tint biru pindah ke band station aktif | 240ms |
| Finale | kain terpotong, melayang menghadap penonton, label menyala | scroll-scrubbed |
| Pause/reduced | idle+glide mati, kamera snap, nilai akhir ditulis | seketika |

Satu gerbang `motionAllowed({reduced, paused, hidden, inView})`
(`lib/motion.ts`), tombol Pause/Resume header, persist localStorage.
Drag horizontal saja (`touch-action: pan-y`). Sound-off adalah desain
utama; tidak ada autoplay audio.

## Demo station (pertunjukan = bukti, bench dipertahankan)

01 pattern plain/twill/satin · 02 explode lapisan loom · 03 pause nyata
· 04 shader kontur/iridescence di band aktif · 05 tier T0–T4 material
seluruh loom + FPS/DPR terukur live (software renderer tidak mengklaim
FPS) · 06 frame 375px nyata · 07 rubrik 40/30/20/10 sebagai benang
tegangan · 08 token palet + specimen nyata halaman ini · 09 checklist
ship sebagai lubang kartu terisi. Install command di hero + header +
label kain finale; "Copied" hanya setelah clipboard menerima.

## Teknis & budget

- Satu canvas fixed, satu scene prosedural R3F, nol file model/HDRI/PBR.
  Instancing: benang, lubang, baut, gigi reed. Target draw call <60
  desktop / <40 mobile; segitiga <180k / <90k. Target, wajib diukur.
- Tanpa post-processing chain: glow dipalsukan emisif + sprite aditif
  murah (mobile dan desktop sama) — budget menang atas bloom.
- GPU gate sebelum chunk three.js: software renderer tidak memuat chunk;
  `?gl=0` kill-switch elevasi SVG terdesain; `?gl=1` paksa QA.
- DPR cap 1.75 desktop / 1.5 mobile, turun adaptif bila FPS rendah.
  Frameloop demand; canvas tidur saat hidden/pause diam.
- Budget landing ≤2.5MB, LCP <2.0s, CLS <0.05, INP <100ms (target SOP;
  HTML + elevasi SVG adalah LCP, canvas menyusul).
- Mobile 375 portrait terdesain: loom vertikal mengisi lebar, headline
  di atas frame, teks station label kain bone full-bleed bawah maks
  ~54svh, rail kartu pola zona jempol, target ≥44px, satu aksi/layar.
- llms.txt + robots.txt sadar-AI + JSON-LD SoftwareSourceCode.
- Lisensi jujur: starter MIT; GSAP (skill 03, tidak dipakai di starter)
  GreenSock Standard License, bukan MIT. Font OFL via next/font.
