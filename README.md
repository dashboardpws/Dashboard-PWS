# Dashboard-PWS

Dipakai petugas untuk mencatat kunjungan rumah dan kegiatan Posyandu, dan mencetak laporan.

## Progressive Web App

Dashboard dapat dipasang ke layar utama melalui browser yang mendukung PWA.
Service worker dipakai untuk Web Push, tetapi belum menyimpan halaman atau data
untuk penggunaan offline. Koneksi internet tetap diperlukan untuk memakai fitur
aplikasi.

## Getting started

```bash
pnpm install
cp .env.example .env
pnpm dev
```

## Environment variables

| Variabel                                                 | Wajib          | Keterangan                                                                   |
| -------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------- |
| `DATABASE_URL`                                           | ya             | Koneksi Postgres. Server-only.                                               |
| `SECRET_KEY`                                             | ya             | Base64, dipakai `jose` untuk menandatangani session JWT. Server-only.        |
| `CRON_SECRET`                                            | ya di produksi | Bearer untuk `/cron/notifikasi`. Tanpa nilai ini endpoint selalu 401.        |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | tidak          | Kunci Web Push. Buat dengan `npx web-push generate-vapid-keys`. Server-only. |
| `VITE_VAPID_PUBLIC_KEY`                                  | tidak          | Salinan publik `VAPID_PUBLIC_KEY`, ikut ter-bundle ke browser.               |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`              | tidak          | Upload foto dan signed URL. Bucket `foto` wajib privat. Server-only.         |

Uji cron manual:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/cron/notifikasi
```

Hanya header Bearer yang diterima; `?secret=` tidak didukung karena URL bocor ke
access log. Panggilan ulang pada hari yang sama dengan daftar peringatan yang
sama tidak mengirim push dua kali (lihat tabel `cron_notifikasi_terkirim`).

## Route

| Route                  | Halaman                                                           |
| ---------------------- | ----------------------------------------------------------------- |
| `/login`               | Login email dan kata sandi. Redirect ke `/` kalau sesi sudah ada. |
| `/`                    | Dashboard: statistik dan tren kegiatan.                           |
| `/sasaran`             | Daftar warga sasaran, dengan filter dan ekspor CSV.               |
| `/sasaran/$ref`        | Detail sasaran per ref publik (bukan NIK).                        |
| `/kunjungan-rumah`     | Formulir kunjungan rumah baru.                                    |
| `/kunjungan-rumah/$id` | Buka/ubah kunjungan rumah yang tersimpan.                         |
| `/kegiatan`            | Wizard kegiatan Posyandu.                                         |
| `/laporan`             | Laporan: kunjungan rumah, kegiatan, rekap, riwayat submit.        |
| `/kelola`              | Khusus admin: Form Builder, akun kader, prioritas, faskes.        |
| `/form`                | Daftar form.                                                      |
| `/isi/$formVersionId`  | Isi form hasil Form Builder.                                      |

| Fitur             | Komponen                      | Logika dan server                                                                                                             |
| ----------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `survey`          | `components/survey/`          | Formulir dinamis dari Form Builder, termasuk kegiatan Posyandu. `lib/server/survey/` (`form-runtime`, `kegiatan`).            |
| `kunjungan-rumah` | `components/kunjungan-rumah/` | Formulir kunjungan rumah generasi-1: seksi, reducer, selector, validasi, progres, foto.                                       |
| `form-builder`    | `components/kelola/builder/`  | Definisi form: versi, section, field, sumber opsi, validasi, audit (`lib/service/form-builder/`, `lib/server/form-builder/`). |
| `kelola`          | `components/kelola/`          | Halaman admin: Form Builder workspace, manajemen petugas.                                                                     |
| `petugas`         | `hooks/petugas/`              | Data kader dan petugas: tabel users, opsi petugas, daftar aktif (`lib/petugas/`, `lib/server/petugas/`).                      |
| `laporan`         | `components/laporan/`         | Cetak surat laporan dan rekap kunjungan rumah (`lib/laporan/`).                                                               |
| `dashboard`       | `components/dashboard/`       | Widget dashboard: tren kegiatan.                                                                                              |

Setiap fitur dipecah per lapisan di `src/`: `components/<fitur>/`, `hooks/<fitur>/`, `lib/<fitur>/`, `lib/service/<fitur>/`, dan `lib/server/<fitur>/`.

Struktur lengkap setiap folder dan file yang harus diubah per tugas ada di [CONTRIBUTING.md](CONTRIBUTING.md).

## Database dan migrasi akun

Untuk migrasi skema (terutama saat beralih dari PIN global ke akun per-pengguna), jalankan `pnpm db:migrate`, **bukan** `pnpm db:push`, agar pembersihan sesi lama di file migrasi ikut tereksekusi:

```bash
pnpm db:migrate
pnpm db:seed
pnpm make-admin admin@puskesmas.id --create --nama "Admin Puskesmas"
```

Urutan cutover produksi dari login PIN lama:

1. Jalankan `pnpm db:migrate` (menambah kolom akun, membuang `pin_attempts`, dan mengosongkan `valid_session` lama).
2. Deploy versi aplikasi baru (variabel `PIN` di `.env` sudah tidak dipakai).
3. Buat akun admin pertama lewat `pnpm make-admin <email> --create --nama "<Nama>"` (kata sandi diminta tersembunyi di terminal agar tidak masuk riwayat shell).
4. Masuk lewat `/login`, buka `/kelola` tab Kader, lalu atur email dan kata sandi untuk akun kader.

Untuk promosi atau pencabutan admin setelahnya:

```bash
pnpm make-admin user@puskesmas.id
pnpm make-admin user@puskesmas.id --revoke
```

## Dokumentasi teknis

- [TanStack Start](https://tanstack.com/start)
- [TanStack Router](https://tanstack.com/router)
- [Drizzle ORM](https://orm.drizzle.team)
- [Tailwind CSS v4](https://tailwindcss.com)
