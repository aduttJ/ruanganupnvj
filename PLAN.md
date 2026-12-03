# SIMPR — Roadmap Produk

SIMPR (Sistem Informasi Manajemen Peminjaman Ruangan, Sarpras & Guest House) adalah aplikasi web internal khusus admin Bagian Sarana & Prasarana. Spesifikasi lengkap ada di [`docs/PRD-SIMPR.pdf`](docs/PRD-SIMPR.pdf).

Prinsip inti: **satu kali input, tersebar ke semua kanal** — database (sumber kebenaran), Spreadsheet 1, Spreadsheet 2, dan kalender.

## Keputusan platform

- **Database:** Netlify Database (Postgres terkelola) dengan Drizzle ORM, dipakai sebagai pengganti Firebase. Model data PRD bersifat relasional (foreign key master, indeks wajib, audit log before/after, deteksi bentrok berbasis rentang), jadi Postgres lebih cocok daripada dokumen Firestore, dan berjalan langsung di platform hosting tanpa layanan tambahan.
- **Login:** username + password khusus admin (tanpa registrasi publik), hash argon2/bcrypt di tabel `users`, sesi lewat cookie `Secure; HttpOnly; SameSite=Lax`, dijalankan di server function TanStack Start.
- **Spreadsheet 1 & 2 + Google Calendar:** ditulis oleh worker sinkronisasi melalui Google Sheets API / Calendar API memakai service account. Spreadsheet adalah proyeksi; kegagalan sinkron tidak pernah menggagalkan penyimpanan.

## Milestone

### 1. Permukaan produk — ✅ selesai
Layar yang bisa diklik dengan data contoh di `src/lib/fixtures.ts`:
- Login admin (akun demo, kunci setelah 5 gagal, auto-logout idle 30 menit)
- Dashboard (4 kartu statistik, agenda hari ini, status Spreadsheet, aktivitas)
- Input Peminjaman 3 tab (Ruangan / Sarpras multi-item / Guest House multi-kamar) dengan cek bentrok & duplikat surat real-time
- Rekap: tampilan Spreadsheet 1 (flat) & Spreadsheet 2 (tab per lokasi + `_INDEX`, section per bulan), detail & pembatalan
- Kalender: Grid per lokasi 07:00–18:00, Agenda per hari, filter rentang & kategori, embed Google Calendar
- Pengaturan: tautan Spreadsheet 1 & 2, URL embed kalender, master data, status sinkron, audit log, ganti password

### 2. Database & model data
- Aktifkan `@netlify/database` + Drizzle; skema di `db/schema.ts`: `users`, `faculties`, `jabatan`, `locations`, `location_aliases`, `bookings`, `booking_ruangan`, `booking_sarpras`, `booking_sarpras_items`, `booking_guesthouse`, `app_config`, `spreadsheet_config`, `audit_logs`, `sync_jobs`
- Indeks wajib: `(type, tgl_acara_mulai)`, `(no_surat)`, `locations(nama)`, `location_aliases(alias)`, `sync_jobs(status)`
- Seed master data dari fixtures
- Ganti `simpr-store.tsx` dengan server functions (loader + mutation); pertahankan bentuk hook `useSimpr()`

### 3. Login & keamanan sungguhan
- Tabel `users` dengan hash password, wajib ganti password default
- Server function login/logout, cookie sesi HttpOnly, idle timeout 30 menit di server
- Rate limit 5 gagal / 15 menit per username + IP
- Guard di semua route `/_app/*` dan semua server function
- Semua aksi tulis masuk `audit_logs` (before/after jsonb)

### 4. Validasi & aturan peminjaman di server
- Deteksi bentrok (lokasi + tanggal + jam; GH: lokasi + kamar + rentang) di dalam transaksi
- Peringatan duplikat no. surat + tgl surat
- Pembatalan = ubah status (tidak ada hard delete); master yang terpakai hanya bisa dinonaktifkan
- CRUD master data + alias lokasi dari layar Pengaturan

### 5. Sinkronisasi Spreadsheet 1 & Spreadsheet 2
- Koneksi Google Sheets lewat service account (kredensial sebagai environment variable)
- Setiap simpan/ubah/batal membuat `sync_jobs` (sheet1, sheet2, calendar)
- Worker: SS1 append/update baris; SS2 tulis ulang tab lokasi utuh (idempoten), section per bulan, tab `_INDEX` dengan hyperlink, tab baru otomatis untuk lokasi baru, peringatan mendekati ~200 tab
- Retry eksponensial maks 5x (scheduled function), tombol coba ulang manual

### 6. Google Calendar per lokasi
- Satu resource calendar per lokasi, event dengan `extendedProperties.private.booking_id`, zona Asia/Jakarta
- Simpan URL embed di `app_config` dengan validasi domain

### 7. Scan PDF surat
- Upload PDF / JPG / PNG (maks 20 MB) ke Netlify Blobs sebagai arsip immutable (SHA-256)
- Ekstraksi teks + OCR multimodal via AI Gateway → JSON terstruktur dengan confidence per field
- Halaman review berdampingan (preview kiri, field kanan), ambang 85% / 70%, tanpa auto-commit
- Resolusi lokasi via alias + fuzzy match; pemilihan penanda tangan Pembina → Ketua → Wakil
- Arsip diakses via signed URL 60 menit

### 8. Penyempurnaan
- Dropdown master yang bisa dicari, ekspor, performa 10.000 baris (<1,5 s), WCAG AA, backup & retensi
