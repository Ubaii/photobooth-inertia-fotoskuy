# Flow Aplikasi

## Photobooth

### Flow saat ini

1. Pengunjung membuka beranda atau langsung ke `/booth`.
2. Pengunjung memilih jumlah foto dan salah satu bingkai. Semua bingkai dapat
   dipilih tanpa login atau status berbayar.
3. Tombol lanjut menyimpan pilihan sesi di browser lalu menuju `/camera`.
4. `/camera` memerlukan autentikasi. Laravel menyimpan URL tujuan saat
   pengunjung belum login; setelah login Fortify mengembalikan pengunjung ke
   halaman yang diminta.
5. Setelah autentikasi, pengguna mengambil foto dan memilih efek. Data sesi
   sementara dipulihkan melalui mekanisme penyimpanan browser yang tersedia.
6. `/preview` memerlukan autentikasi. Pengguna meninjau, mengedit, mengunduh,
   atau menyimpan hasil final berbingkai ke galeri akunnya.
7. `/gallery` memerlukan autentikasi. Pengguna hanya dapat melihat, membuka,
   dan menghapus foto miliknya sendiri; maksimal 100 hasil final PNG/GIF.
   File berada pada disk privat Laravel, bukan di folder publik.

## LDR Room

### Yang tersedia sekarang

- Route `/ldr` memerlukan autentikasi.
- Halaman menampilkan rancangan membuat room dan bergabung memakai kode.
- Tombol buat dan gabung room tetap nonaktif karena endpoint room dan layanan
  realtime belum ada.
- Schema MySQL awal tersedia di
  [`database/mysql/ldr-room.sql`](database/mysql/ldr-room.sql).

Mengimpor SQL hanya menyiapkan tabel. Itu tidak dengan sendirinya membuat kode,
memvalidasi peserta, menyimpan foto, atau menyinkronkan kamera.

### Flow produk yang dituju

1. Host dan pasangan login sebelum membuka `/ldr`. Setelah backend tersedia,
   host dapat membuat room dan `owner_user_id` dihubungkan ke akunnya.
2. Server membuat kode unik, room berstatus `waiting`, peserta host, dan token
   peserta acak. Server hanya menyimpan hash token.
3. Host membagikan kode. Tamu memasukkan nama panggilan dan kode; server
   memvalidasi masa berlaku dan batas dua peserta lalu mencatat peserta tamu.
4. Kedua peserta memberi izin kamera dan menandai diri siap.
5. Server memberi nomor urut untuk hitung mundur dan event capture agar dua
   perangkat memulai pada waktu yang disepakati.
6. File foto disimpan di Laravel filesystem, bukan sebagai blob di database.
   Database menyimpan path dan metadata.
7. Peserta melihat hasil, mengakhiri sesi, atau keluar. Room kedaluwarsa sesuai
   kebijakan retensi.

### Endpoint dan realtime yang masih harus dibuat

Rancangan endpoint: `POST /ldr/rooms`, `POST /ldr/rooms/{code}/participants`,
`GET /ldr/rooms/{code}`, serta endpoint terautentikasi token untuk ready,
capture, dan leave. Perubahan state perlu memakai transaksi dan sequence
monotonik. Broadcasting Laravel atau layanan WebSocket yang dipilih harus
mengirim event ke peserta room yang benar; jangan mengirim token atau foto
mentah sebagai payload event.

## Login dan bingkai

Login/register/logout dikelola Fortify; verifikasi email dimatikan. Login atau
pendaftaran berhasil kembali ke beranda Fotoskuy secara default, atau ke route
terproteksi yang memang sedang diminta. Bingkai bukan sumber hak akses.
`/camera`, `/preview`, `/ldr`, dan `/gallery` dilindungi middleware `auth`.
`/profile` tetap dapat dibuka publik, tetapi hanya galeri privat yang memerlukan
login.
