# Mengirim tautan reset kata sandi

Form lupa kata sandi dan pengaturan keamanan memakai Password Broker Laravel.
Tautan reset dikirim ke alamat email akun yang meminta reset. Kata sandi baru
dimasukkan melalui halaman reset Laravel; tautannya sekali pakai dan memiliki
masa berlaku.

## Pengembangan lokal

`.env.example` memakai `MAIL_MAILER=log`, sehingga email tidak dikirim. Isi
email dan tautan reset ditulis ke log aplikasi, biasanya
`storage/logs/laravel.log`. Jangan membagikan tautan reset dari log.

## Mengirim email lewat Brevo

1. Buat akun Brevo dan aktifkan pengiriman email transaksional.
2. Verifikasi alamat pengirim atau domain yang akan dipakai.
3. Dari pengaturan SMTP Brevo, salin SMTP login dan buat/salin SMTP key.
   Gunakan SMTP key, bukan kata sandi akun Brevo.
4. Isi konfigurasi berikut di `.env` lokal:

```dotenv
MAIL_MAILER=smtp
MAIL_SCHEME=smtp
MAIL_HOST=smtp-relay.brevo.com
MAIL_PORT=587
MAIL_USERNAME=SMTP_LOGIN_BREVO
MAIL_PASSWORD=SMTP_KEY_BREVO
MAIL_FROM_ADDRESS=ALAMAT_PENGIRIM_YANG_SUDAH_DIVERIFIKASI
MAIL_FROM_NAME="${APP_NAME}"
```

Ganti seluruh nilai contoh dengan nilai dari akun Brevo. Simpan SMTP login dan
key hanya di `.env` lokal atau secret manager; jangan tempel di chat atau
commit ke Git. Alamat pengirim harus sudah diverifikasi di Brevo. Semua user
berbagi konfigurasi pengirim yang sama; Laravel mengirimkan setiap tautan ke
email akun masing-masing.

Setelah menyimpan konfigurasi, jalankan:

```sh
php artisan config:clear
```

Jika email belum masuk, periksa folder Spam, status verifikasi pengirim, dan
aktivitas/pembatasan pengiriman di akun Brevo. Untuk produksi, gunakan domain
yang kamu kendalikan dan siapkan autentikasi pengirim domain sesuai instruksi
Brevo.
