# Database dan XAMPP

## Persiapan XAMPP

Arahkan `.env` Laravel ke database MySQL XAMPP yang sudah berisi tabel `users`,
lalu jalankan:

```sh
php artisan config:clear
php artisan migrate
```

Jangan impor `database/mysql/ldr-room.sql` untuk fitur LDR aplikasi. Itu adalah
schema prototipe lama yang tidak dipakai oleh model atau route saat ini.
Beberapa database lokal mungkin sudah memiliki tabel `ldr_rooms` dengan
struktur prototipe tersebut; migrasi fitur baru sengaja memakai nama
`fotoskuy_ldr_*` agar tabel dan data lama tidak ditimpa.

## Room LDR

Migrasi Laravel membuat tabel `fotoskuy_ldr_rooms`,
`fotoskuy_ldr_room_members`, `fotoskuy_ldr_room_photos`, dan
`fotoskuy_ldr_room_signals`.

- Room privat berisi maksimal dua akun login, menggunakan kode undangan acak,
  dan berakhir setelah 24 jam.
- Foto JPEG/PNG/WebP (maksimal 10 MB per foto dan 30 foto per room) berada di
  disk privat Laravel. File hanya disajikan kepada anggota room.
- Panggilan audio/video memakai WebRTC. Sinyal offer/answer disimpan sementara
  di tabel privat room; polling room berlangsung sekitar tiap 3 detik dan
  polling sinyal sekitar tiap 1,2 detik, tanpa layanan WebSocket terpisah.
- Kamera memerlukan localhost atau HTTPS. Untuk teman di jaringan lain, STUN
  mungkin cukup, tetapi jaringan tertentu memerlukan TURN agar koneksi berhasil.
  Shutter kedua kamera belum disinkronkan.
- Route pembuatan/join diberi pembatasan laju dan akses room diperiksa di
  server. Kode yang tidak valid, room penuh, dan kegagalan simpan ditampilkan
  sebagai error, bukan dianggap berhasil.

## Galeri akun

Galeri foto akun memakai tabel `gallery_photos`, dibuat oleh migration Laravel.
Jalankan `php artisan migrate` setelah menerima perubahan ini; jangan membuat
tabel galeri atau memasukkan data fotonya secara manual di phpMyAdmin.

Hasil final berbingkai PNG/GIF disimpan pada disk privat Laravel di
`storage/app/private/gallery/`. Route galeri mewajibkan login dan hanya
menampilkan file milik akun yang sedang masuk. Setiap akun dibatasi maksimal
100 foto; gunakan tombol hapus pada galeri untuk mengosongkan ruang.
