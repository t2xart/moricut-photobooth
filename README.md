# MoriCut — Dual-City Multi-Theme 2026 Photobooth Platform

MoriCut adalah platform photobooth web full-stack terinspirasi tren viral *"4 POSES · 1 SONG · 2 CITIES"* untuk pasangan dan teman jarak jauh (LDR), dipadukan dengan **7 tema visual tren 2026**, pemrosesan kamera **WebGL2**, dithering struk thermal **Floyd-Steinberg 384 px**, sinkronisasi lagu & lirik **Web Audio LRC**, serta editor stiker dan coretan ala **Purikura**.

## Fitur Utama

1. **Alur Viral Dua Kota (`/?b=<code>`)**:
   - **Partner A**: Mengambil 4 pose kolom kiri (`2×4`) yang tersinkron dengan lirik lagu real-time, lalu memperoleh tautan token acak (`YOUR HALF IS READY` → `/?b=<code>`).
   - **Partner B**: Membuka tautan dari kota lain (`YOUR HALF IS WAITING`), melihat 4 pose Partner A di sisi kiri berdampingan langsung dengan viewfinder kamera live-nya, lalu mencetak strip bersama.
2. **Animasi Mesin Dispenser & Ekspor Resolusi Cetak**:
   - Strip keluar secara mekanis dari mesin dispenser (disesuaikan per tema dan patuh `prefers-reduced-motion`).
   - Ekspor **PNG 2400×3600 px** (atau **384 px 1-bit dither** pada tema struk thermal) serta **WebM video recap**.
3. **7 Tema Tren 2026**:
   - `other-half` — Editorial Monochrome Alabaster
   - `life4cuts` — Seoul Four-Cut / Harufilm Pastel
   - `y2k-ccd` — Digicam 2003 Flash + Stempel Tanggal Oranye
   - `thermal-zine` — Struk Thermal 58 mm Floyd-Steinberg + QR Code
   - `analog-film` — Portra 400 Disposable 35 mm + Sprocket + Light Leak
   - `purikura-deco` — Arcade Lighting + Stiker & Pena Neon Interaktif
   - `cyber-chrome` — HUD Metalik Gelap 2026
4. **Live Room WebSocket (`Socket.IO`) & Dual Bahasa (`EN / ID`)**:
   - Mode **Live Room** (`?room=<code>`) untuk hitung mundur serentak secara real-time, serta mode **Solo** tanpa unggah ke server.
   - Dilengkapi **Studio Demo Portrait** dan **Upload Photo** sehingga tetap dapat digunakan tanpa webcam fisik.

## Tech Stack

- **Frontend**: React 19, TypeScript 5, Vite 6, Tailwind CSS 4, Lucide React, QRCode, Socket.IO Client
- **Client Media & Audio**: WebGL2 GLSL shaders, HTML5 2D Canvas, Web Audio API + `requestAnimationFrame` LRC engine, MediaPipe Tasks Vision (opsional dengan fallback aman)
- **Backend**: Node.js 22+, Express 5, Socket.IO, SQLite WAL (`node:sqlite`), Zod, Helmet, Express Rate Limit, NanoID
- **Testing**: Vitest, Testing Library, Supertest, Playwright, ESLint

## Struktur Proyek

```text
moricut-photobooth/
├── .archify/                 # Diagram interaktif HTML (Architecture, Sequence, ERD)
├── docs/                     # Riset tren, ADR arsitektur, dan kontrak API
├── public/                   # Aset landing page, favicon, share image
├── server/                   # Express 5 API, SQLite WAL vault, security, Socket.IO hub
├── spec/                     # Spesifikasi V1 & capability map
├── src/
│   ├── shared/               # Kontrak tipe, katalog 7 tema, i18n, parser LRC & trek audio
│   └── studio/               # Aplikasi React Photobooth Studio, WebGL2, dither & audio engine
├── tasks/                    # Rencana implementasi & daftar tugas
├── tests/                    # Unit test, integration test (API/WS), dan Playwright E2E
├── index.html                # Landing showcase (/) + router ?b=<code> / ?room=<code>
├── booth.html                # Entry point Photobooth Studio (/booth)
└── package.json
```

## Menjalankan Proyek

```bash
# 1. Install dependensi
npm install

# 2. Mode development (API Express + Socket.IO :3001 dan Vite :5173)
npm run dev

# 3. Build produksi & jalankan server terpadu (:3001)
npm run build
npm start
```

### Variabel Lingkungan (Opsional)

| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `3001` | Port HTTP/WebSocket untuk server Express |
| `MORICUT_DATA_DIR` | `./data` | Direktori penyimpanan database SQLite WAL dan frame sementara |

## Verifikasi & Pengujian

```bash
npm run typecheck   # Cek tipe TypeScript (client & server)
npm run lint        # ESLint pada src, server, dan tests
npm test            # Unit & integration test (Vitest + Supertest)
npm run test:e2e    # End-to-end test browser (Playwright)
```

## Dokumentasi & Diagram Arsitektur

- Riset & Analisis Tren: [docs/RESEARCH_2026_PHOTOBOOTH_TRENDS.md](docs/RESEARCH_2026_PHOTOBOOTH_TRENDS.md)
- Kontrak API & Socket.IO: [docs/API_CONTRACTS.md](docs/API_CONTRACTS.md)
- Spesifikasi & Capability Map: [spec/SPEC-photobooth-v1.md](spec/SPEC-photobooth-v1.md), [spec/capability-map.md](spec/capability-map.md)
- Architecture Decision Records: [ADR-001](docs/ADR-001-system-architecture.md), [ADR-002](docs/ADR-002-ldr-sync-and-audio-engine.md), [ADR-003](docs/ADR-003-design-taste-frontend-dual-surface.md)
- Diagram Interaktif (`.archify/`):
  - [Architecture](.archify/architecture-photobooth-platform-20261208-105500/photobooth-platform.html)
  - [Sequence LDR Dual-City](.archify/sequence-ldr-dual-city-session-20261208-105500/ldr-dual-city-session.html)
  - [ERD Schema](.archify/erd-photobooth-schema-20261208-105500/photobooth-schema.html)
