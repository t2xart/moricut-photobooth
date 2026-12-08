# MoriCut — Dual-City Multi-Theme 2026 Photobooth Platform

[![CI](https://github.com/t2xart/moricut-photobooth/actions/workflows/ci.yml/badge.svg)](https://github.com/t2xart/moricut-photobooth/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.5-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

MoriCut adalah platform photobooth web full-stack terinspirasi tren viral *"4 POSES · 1 SONG · 2 CITIES"* untuk pasangan dan teman jarak jauh (LDR). Proyek ini menggabungkan **7 tema visual tren 2026**, shader kamera **WebGL2**, dithering struk thermal **Floyd-Steinberg 384 px**, sinkronisasi lagu dan lirik **Web Audio LRC**, serta sesi kolaboratif **Async Handoff (`/?b=<code>`)** dan **Live Room (`Socket.IO`)**.

---

## Fitur Utama

1. **Alur Viral Dua Kota (`/?b=<code>`)**:
   - **Partner A**: Mengambil 4 pose kolom kiri (`2×4`) yang tersinkron dengan lirik lagu real-time, lalu memperoleh tautan token kapabilitas (`YOUR HALF IS READY` → `/?b=<code>`).
   - **Partner B**: Membuka tautan dari kota lain (`YOUR HALF IS WAITING`), melihat 4 pose Partner A berdampingan langsung dengan viewfinder kamera live-nya, lalu menyelesaikan strip bersama.
2. **Live Sync Room (`Socket.IO`) & Mode Solo**:
   - Mode **Live Room** (`?room=<code>`) menyinkronkan hitung mundur antar kota secara real-time dengan estimasi clock offset.
   - Mode **Solo** berjalan sepenuhnya lokal di browser tanpa unggah ke server.
   - Tersedia **Studio Demo Portrait** dan **Upload Photo** sehingga studio tetap dapat digunakan dan diuji tanpa webcam fisik.
3. **Animasi Dispenser Mekanis & Ekspor Resolusi Cetak**:
   - Strip keluar secara mekanis dari mesin dispenser sesuai tema (patuh `prefers-reduced-motion`).
   - Ekspor **PNG 2400×3600 px** (atau **384 px 1-bit dither** untuk tema struk thermal) serta **WebM video recap**.
4. **7 Tema Visual Tren 2026 + Dual Bahasa (`EN / ID`)**:
   - `other-half` — Editorial Monochrome Alabaster
   - `life4cuts` — Seoul Four-Cut / Harufilm Pastel
   - `y2k-ccd` — Digicam 2003 Flash + Stempel Tanggal Oranye
   - `thermal-zine` — Struk Thermal 58 mm Floyd-Steinberg + QR Code
   - `analog-film` — Portra 400 Disposable 35 mm + Sprocket + Light Leak
   - `purikura-deco` — Arcade Lighting + Stiker & Pena Neon Interaktif
   - `cyber-chrome` — HUD Metalik Gelap 2026

---

## Tech Stack

| Layer | Teknologi |
|---|---|
| **Frontend** | React 19, TypeScript 5, Vite 6, Tailwind CSS 4, Lucide React, QRCode, Socket.IO Client |
| **Media & Audio** | WebGL2 GLSL shaders, HTML5 2D Canvas, Web Audio API + `requestAnimationFrame` LRC clock, MediaPipe Tasks Vision (fallback aman) |
| **Backend** | Node.js 22.5+, Express 5, Socket.IO, SQLite WAL (`node:sqlite`), Zod, Helmet, Express Rate Limit, NanoID |
| **Quality & Testing** | Vitest, Testing Library, Supertest, Playwright, ESLint, GitHub Actions CI |

---

## Prasyarat & Menjalankan Proyek

Pastikan **Node.js `>= 22.5.0`** terpasang (dibutuhkan untuk modul bawaan `node:sqlite`).

```bash
# 1. Clone repository & install dependensi
git clone https://github.com/t2xart/moricut-photobooth.git
cd moricut-photobooth
npm install

# 2. (Opsional) Salin template konfigurasi lingkungan
cp .env.example .env

# 3. Jalankan mode development (API + Socket.IO :3001 dan Vite :5173)
npm run dev

# 4. Build produksi & jalankan server terpadu (:3001)
npm run build
npm start
```

### Variabel Lingkungan

| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `3001` | Port HTTP dan Socket.IO server Express |
| `MORICUT_DATA_DIR` | `./data` | Direktori penyimpanan database SQLite WAL dan frame sementara |

---

## Verifikasi & Pengujian

```bash
npm run typecheck   # Cek tipe TypeScript (client & server)
npm run lint        # ESLint pada src, server, dan tests
npm test            # Unit & integration tests (Vitest + Supertest)
npm run build       # Build client Vite + server TypeScript
npm run verify      # Jalankan typecheck, lint, test, dan build berurutan
npm run test:e2e    # End-to-end tests browser (Playwright)
```

---

## Struktur Proyek

```text
moricut-photobooth/
├── .archify/                 # Diagram interaktif HTML (Architecture, Sequence, ERD)
├── .github/                  # GitHub Actions CI, Dependabot, Issue & PR templates
├── docs/                     # Riset tren, ADR arsitektur, dan kontrak API
├── public/                   # Aset landing page, favicon, share image
├── server/
│   ├── db/                   # Skema SQLite WAL, Blob Vault & 72h TTL reaper
│   ├── middleware/           # Validasi magic-byte, path guard & rate limiter
│   ├── routes/               # Endpoint REST (/api/health, /api/catalog, /api/sessions)
│   └── ws/                   # Socket.IO live dual-city sync hub
├── spec/                     # Spesifikasi V1 & capability map
├── src/
│   ├── shared/               # Kontrak tipe Zod, katalog 7 tema, i18n, LRC & trek audio
│   └── studio/               # Photobooth Studio UI, WebGL2 shaders, dither & audio engine
├── tasks/                    # Implementation plan & checklist
├── tests/                    # Unit, API/Socket integration, dan Playwright E2E tests
├── .env.example              # Template variabel lingkungan
├── CONTRIBUTING.md           # Panduan kontribusi
├── SECURITY.md               # Kebijakan keamanan & arsitektur privasi
├── index.html                # Editorial landing page (/) + router ?b=<code> / ?room=<code>
├── booth.html                # Entry point Photobooth Studio (/booth)
└── package.json
```

---

## Ringkasan API & Keamanan

- `GET /api/health` — Status server, mode SQLite `wal`, jumlah sesi aktif, dan uptime.
- `GET /api/catalog` — Daftar 7 konfigurasi tema dan 4 trek audio bawaan.
- `POST /api/sessions` — Membuat sesi Partner A dengan token kapabilitas NanoID 128-bit dan TTL 72 jam.
- `GET /api/sessions/:code` — Mengambil sesi aktif untuk Partner B (`YOUR HALF IS WAITING`).
- `PATCH /api/sessions/:code/complete` — Menyimpan frame Partner B dan mengunci sesi (`409` jika sudah selesai).

Seluruh stream kamera diproses lokal di browser; hanya snapshot terkompresi yang lolos validasi Zod dan pengecekan *magic bytes* (`WebP`/`PNG`/`JPEG` `<= 2 MB`) yang disimpan sementara selama 72 jam. Detail lengkap tersedia di [SECURITY.md](SECURITY.md) dan [docs/API_CONTRACTS.md](docs/API_CONTRACTS.md).

---

## Dokumentasi & Diagram Arsitektur

- Riset & Analisis Tren: [docs/RESEARCH_2026_PHOTOBOOTH_TRENDS.md](docs/RESEARCH_2026_PHOTOBOOTH_TRENDS.md)
- Kontrak API & Socket.IO: [docs/API_CONTRACTS.md](docs/API_CONTRACTS.md)
- Spesifikasi & Capability Map: [spec/SPEC-photobooth-v1.md](spec/SPEC-photobooth-v1.md), [spec/capability-map.md](spec/capability-map.md)
- Architecture Decision Records: [ADR-001](docs/ADR-001-system-architecture.md), [ADR-002](docs/ADR-002-ldr-sync-and-audio-engine.md), [ADR-003](docs/ADR-003-design-taste-frontend-dual-surface.md)
- Diagram Interaktif (`.archify/`):
  - [Architecture](.archify/architecture-photobooth-platform-20261208-105500/photobooth-platform.html)
  - [Sequence LDR Dual-City](.archify/sequence-ldr-dual-city-session-20261208-105500/ldr-dual-city-session.html)
  - [ERD Schema](.archify/erd-photobooth-schema-20261208-105500/photobooth-schema.html)

---

## Lisensi & Kontribusi

Kontribusi sangat diterima melalui [CONTRIBUTING.md](CONTRIBUTING.md). Dirilis di bawah lisensi [MIT](LICENSE).
