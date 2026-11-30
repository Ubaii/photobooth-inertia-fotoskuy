# Fotoskuy Photobooth

Aplikasi photobooth berbasis Laravel, Inertia, React, dan TypeScript. Pemilihan
bingkai, kamera, efek, preview, dan ekspor foto berjalan di frontend. Semua
bingkai tersedia tanpa paket berbayar. Autentikasi memakai Laravel Fortify dan
session Laravel yang sudah ada.

## Menjalankan aplikasi

Persyaratan: PHP 8.3+, Composer, Node.js, dan npm.

```powershell
composer install
Copy-Item .env.example .env
php artisan key:generate
npm install
php artisan migrate
```

Jalankan server Laravel dan Vite pada terminal terpisah:

```powershell
php artisan serve
npm run dev
```

## Menggunakan MySQL dari XAMPP

1. Nyalakan MySQL di XAMPP.
2. Buat database `fotoskuy` di phpMyAdmin.
3. Ubah konfigurasi database di `.env`:

   ```dotenv
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=fotoskuy
   DB_USERNAME=root
   DB_PASSWORD=
   ```

4. Jalankan `php artisan config:clear` lalu `php artisan migrate`. Migrasi ini
   membuat tabel aplikasi, termasuk `users` yang dibutuhkan schema LDR.
5. Pilih database `fotoskuy` di phpMyAdmin dan import
   [`database/mysql/ldr-room.sql`](database/mysql/ldr-room.sql).

Schema LDR adalah fondasi database, bukan backend yang sudah aktif. Endpoint
room, validasi kode, penyimpanan foto, dan sinkronisasi realtime belum
diimplementasikan; karena itu tombol buat/gabung room masih memberi status
pratinjau.

## Pemeriksaan

```powershell
npm run lint
npx tsc -b
npm run build
php artisan test
```

Panduan produk dan pengembangan: [`flow.md`](flow.md), [`prd.md`](prd.md),
[`skill.md`](skill.md), [`antislop.md`](antislop.md), dan [`AGENTS.md`](AGENTS.md).
