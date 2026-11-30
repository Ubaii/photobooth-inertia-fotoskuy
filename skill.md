# Skill: Mengubah Fotoskuy dengan Aman

Gunakan prosedur ini untuk implementasi dan perbaikan di repository.

## 1. Pahami konteks

- Baca manifest, route, middleware, controller, komponen, dan test yang
  langsung terkait.
- Cari pemanggil dan pola yang sudah digunakan sebelum menambah helper.
- Bedakan fitur aktif, UI preview, dan rancangan masa depan.

## 2. Tetapkan batas perubahan

- Pertahankan Laravel Fortify untuk autentikasi.
- Pertahankan akses gratis ke seluruh bingkai.
- Jangan mengubah kamera, efek, sesi foto, atau ekspor saat tidak relevan.
- Untuk LDR, schema database bukan pengganti API, otorisasi peserta, storage,
  dan transport realtime.

## 3. Implementasikan

- Ubah sesedikit mungkin file dan pertahankan konvensi folder/nama proyek.
- Validasi input di server; jangan percaya kode room atau token dari browser.
- Simpan hash token dan metadata saja; simpan file foto pada filesystem.
- Gunakan transaksi untuk pembuatan room, peserta, dan sequence event.
- Sediakan state loading, sukses, dan error yang dapat dipahami pengguna.

## 4. Verifikasi dan laporkan

- Jalankan lint, type-check, build, dan test yang relevan.
- Tambahkan test untuk akses publik/terproteksi, validasi, serta edge case baru.
- Jangan menyatakan operasi realtime, keamanan, atau persistence berhasil
  tanpa test yang membuktikannya.
- Sebutkan pekerjaan yang masih belum tersedia, terutama jika backend belum
  tersambung.
