# Keamanan dan data sensitif

Panduan ini untuk pengembangan Fotoskuy dengan Laravel, Inertia, React, Fortify,
dan MySQL/XAMPP. Ini bukan klaim bahwa aplikasi telah menjalani audit keamanan
menyeluruh.

## Rahasia dan file lokal

- Jangan commit `.env`, file `.env.*`, kredensial database, kunci aplikasi,
  token, atau dump database yang berisi data pengguna.
- `.gitignore` mengabaikan `.env` dan variannya, kecuali `.env.example`.
  `.env.example` hanya boleh berisi nilai contoh kosong atau placeholder.
- Jangan menaruh rahasia pada kode React, variabel `VITE_*`, log, screenshot,
  dokumentasi, atau data seeder. Variabel `VITE_*` dapat dikirim ke browser.
- File SQLite lokal dan dump simpan hanya untuk pengembangan di
  `database/dumps/`; jangan menyimpan data produksi di sana.
- Jika rahasia pernah masuk ke Git atau dibagikan ke tempat yang tidak tepercaya,
  anggap rahasia itu bocor: ganti kredensial terkait. Menghapus file pada commit
  terbaru tidak menghapusnya dari riwayat Git.
- Mengganti `APP_KEY` dapat membuat data terenkripsi lama tidak terbaca dan
  membatalkan sesi. Pastikan dampaknya dan backup yang diperlukan sebelum
  menggantinya.

## Koneksi database

- Akun `root` tanpa password hanya boleh dipakai pada XAMPP lokal yang tidak
  dapat diakses dari jaringan publik.
- Untuk deployment, gunakan akun database khusus aplikasi dengan password kuat
  dan hak minimum pada database aplikasi. Jangan membuka port MySQL ke internet.
- Jangan pernah mengirim kredensial database ke frontend atau memberikan akses
  database langsung kepada browser.
- Backup berisi data pengguna harus disimpan terbatas, dienkripsi, dan tidak
  dimasukkan ke repository. `database/mysql/ldr-room.sql` adalah schema, bukan
  dump data pengguna.

## Auth, room, dan media

- Autentikasi memakai session Laravel/Fortify. Pertahankan perlindungan CSRF dan
  middleware `auth` pada route privat; jangan membuat autentikasi kedua.
- Verifikasi email saat ini sengaja dimatikan agar akun langsung dapat digunakan.
  Artinya, kepemilikan alamat email tidak diperiksa; aktifkan kembali verifikasi
  sebelum aplikasi dipakai untuk layanan yang bergantung pada email terverifikasi.
- Validasi input di server dan gunakan Eloquent atau query berparameter untuk
  mencegah SQL injection. Jangan membangun SQL dari input pengguna.
- Jangan mencatat password, cookie session, token room, atau isi foto ke log.
- Untuk implementasi LDR nanti, buat kode room secara kriptografis, simpan hash
  token peserta (bukan token mentah), batasi percobaan join, periksa izin peserta
  pada setiap aksi, dan terapkan masa kedaluwarsa.
- Validasi tipe dan ukuran upload di server, gunakan nama file acak, dan simpan
  media secara privat. Jangan mempercayai path file yang dikirim browser.
- Galeri akun menyimpan hasil final PNG/GIF di disk privat Laravel dan melayani
  file hanya melalui route yang memeriksa pemiliknya. Batasnya 100 foto per
  akun; jangan memindahkan foto galeri ke `public/` atau membuat symbolic link.
- Halaman LDR saat ini masih pratinjau dan schema SQL belum terhubung ke API,
  upload, atau realtime. Jangan menganggap operasi database tersebut aktif dari
  UI.

## Pengaturan deployment

- Set `APP_DEBUG=false` di production dan sajikan aplikasi melalui HTTPS.
- Simpan rahasia production pada pengelola secret environment deployment, bukan
  di source control.
- Tinjau izin akses database, backup, log, dan file media sebelum merilis.
- Terapkan update keamanan Laravel dan dependency secara berkala.

## Pemeriksaan sebelum push

Jalankan dari root repository:

```bash
git check-ignore -v .env
git check-ignore -v .env.production
git check-ignore -v .env.example
git ls-files --error-unmatch .env
git status --short --ignored
```

`.env` dan `.env.production` harus diabaikan; `.env.example` seharusnya tidak
diabaikan. Perintah `git ls-files --error-unmatch .env` seharusnya gagal karena
`.env` bukan file yang dilacak. Jika berhasil, hentikan push dan tangani sebagai
insiden rahasia sebelum melanjutkan.
