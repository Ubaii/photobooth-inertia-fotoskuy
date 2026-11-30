# PRD — Fotoskuy Photobooth

## Ringkasan

Fotoskuy adalah photobooth web untuk membuat strip foto dari browser. Pengguna
memilih bingkai, mengambil foto, mengatur efek, meninjau hasil, lalu
menyimpannya. LDR Room direncanakan untuk sesi foto jarak jauh.

## Tujuan

- Membuat sesi photobooth mudah dipakai di desktop dan perangkat mobile.
- Menyediakan semua bingkai tanpa pembatasan akun atau pembayaran.
- Mempertahankan autentikasi Laravel dan memberi pengguna galeri foto privat.
- Menyiapkan fondasi yang jelas untuk LDR tanpa mengklaim fitur realtime
  sebelum backend tersedia.

## Pengguna

- Pengunjung yang ingin membuat strip foto sendiri atau bersama orang di
  perangkat yang sama.
- Pengguna terdaftar yang mengambil foto dan menyimpan hasil final ke galeri
  akun.
- Pasangan jarak jauh yang nantinya membuat atau bergabung ke room setelah
  login.

## Kebutuhan fungsional

### Photobooth

- Pengunjung dapat melihat, mencari, dan memilih setiap bingkai secara gratis.
- Pengunjung dapat memilih jumlah foto dan meneruskan sesi.
- Kamera, filter, efek, preview, retake, dan ekspor memakai implementasi
  frontend yang ada.
- Akses route `/camera`, `/preview`, `/ldr`, dan `/gallery` mengikuti middleware
  auth Laravel.
- Login/daftar kembali ke beranda Fotoskuy secara default; jika pengguna sedang
  menuju route privat, Laravel dapat meneruskan ke tujuan tersebut.
- Pada Preview, pengguna dapat menyimpan hasil final berbingkai ke galeri.
- Galeri menyimpan maksimal 100 file PNG/GIF per akun pada disk privat Laravel;
  hanya pemilik foto yang dapat melihat, mengunduh, atau menghapusnya.

### LDR

- Route LDR hanya dapat dibuka setelah login; tampilan room saat ini masih
  pratinjau dan tombolnya nonaktif.
- Produk yang dituju: host membuat room, membagikan kode, pengguna terdaftar
  bergabung, keduanya menyetujui kamera, lalu mengambil foto dengan countdown
  yang disinkronkan.
- Server memvalidasi room, peserta, masa berlaku, dan status sesi.
- File gambar/video disimpan melalui Laravel filesystem; database hanya
  menyimpan path dan metadata.

## Kebutuhan nonfungsional

- Gunakan session Laravel/Fortify untuk autentikasi akun.
- Token peserta room harus acak, tidak dapat ditebak, dan disimpan sebagai hash.
- Foto galeri akun tidak boleh disajikan dari storage publik atau dibagikan
  lintas akun.
- Kode room memiliki masa berlaku dan batas peserta.
- Jangan menyimpan foto mentah dalam kolom database atau membocorkan token
  melalui event realtime/log.
- Antarmuka harus menyampaikan dengan jujur jika fitur masih pratinjau.

## Di luar cakupan saat ini

- Pembayaran, paket, paywall, atau penandaan bingkai premium.
- Backend room/realtime LDR. Halaman saat ini masih preview dan tombol room
  nonaktif.
- Penyimpanan foto LDR di database sebagai blob; room API dan sinkronisasi
  realtime belum ada.

## Kriteria penerimaan

- Tidak ada bingkai yang memerlukan login atau status berbayar untuk dipilih.
- `/camera` dan `/preview` tetap hanya dapat dibuka setelah autentikasi.
- `/ldr` dan `/gallery` menolak pengguna yang belum login.
- Hasil yang disimpan pada galeri hanya dapat diakses akun pemilik.
- Pendaftaran tidak menahan pengguna pada halaman verifikasi email.
- UI tidak memberi kesan room aktif sebelum endpoint, storage, dan realtime
  benar-benar dibuat.
- Lint, TypeScript, build, dan test Laravel lulus untuk perubahan yang relevan.
