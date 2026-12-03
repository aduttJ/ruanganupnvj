# SIMPR — Peminjaman Ruangan, Sarpras & Guest House

Aplikasi web internal untuk Bagian Sarana & Prasarana: mencatat, merekap, dan memantau peminjaman **Ruangan**, **Sarana Prasarana**, dan **Guest House** dalam satu tempat. Setiap peminjaman diinput sekali, lalu tercermin ke database, **Spreadsheet 1** (rekap flat), **Spreadsheet 2** (satu tab per lokasi), dan kalender ketersediaan. Hanya admin yang bisa masuk.

## Layar yang tersedia

| URL | Layar |
| --- | --- |
| `/` | Login admin (demo: `admin` / `sarpras2026`) |
| `/dashboard` | Statistik hari ini, agenda, status Spreadsheet, aktivitas |
| `/peminjaman` | Input peminjaman 3 tab dengan cek bentrok real-time |
| `/rekap` | Tampilan Spreadsheet 1 & Spreadsheet 2, detail, pembatalan |
| `/kalender` | Grid per lokasi, agenda per hari, embed Google Calendar |
| `/pengaturan` | Tautan Spreadsheet 1 & 2, embed kalender, master data, sinkron, audit log, akun |

Saat ini layar memakai data contoh dari `src/lib/fixtures.ts`; peminjaman baru tersimpan selama sesi browser, dan tautan Spreadsheet disimpan di browser.

## Teknologi

- TanStack Start (React 19, TanStack Router) di Netlify
- Tailwind CSS 4 + komponen shadcn/ui (Radix)
- TypeScript strict
- Rencana: Netlify Database (Postgres) + Drizzle, Google Sheets & Calendar API, Netlify Blobs untuk arsip PDF

## Menjalankan secara lokal

```bash
pnpm install
netlify dev        # atau: pnpm dev (Vite di port 3000)
```

## Roadmap

Lihat [PLAN.md](PLAN.md). Berikutnya: database & model data, login sungguhan dengan password ter-hash, validasi bentrok di server, sinkronisasi otomatis ke Spreadsheet 1 & 2, Google Calendar per lokasi, dan scan PDF surat.

Spesifikasi produk: [docs/PRD-SIMPR.pdf](docs/PRD-SIMPR.pdf).
