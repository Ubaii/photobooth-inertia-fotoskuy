# Anti-Slop Engineering Rules

## Jangan lakukan

- Jangan menambah placeholder, tombol mati, flag `isPro`, badge premium, harga,
  atau copy promosi yang membatasi bingkai.
- Jangan mengklaim room LDR, sinkronisasi, penyimpanan cloud, atau fitur kamera
  lintas perangkat sudah bekerja hanya karena halaman atau tabel tersedia.
- Jangan membuat endpoint auth, provider, tabel user, atau login kedua ketika
  Fortify sudah menjadi sumber autentikasi.
- Jangan menyalin file di atas file berbeda tanpa membaca dan membandingkan
  keduanya.
- Jangan mengubah pipeline foto/efek untuk memperbaiki masalah yang tidak
  berhubungan.
- Jangan menelan exception, mengganti error dengan sukses palsu, atau memakai
  `any` untuk melewati pemeriksaan tipe.
- Jangan menambah dependency, abstraksi, konfigurasi, atau dokumen tanpa alasan
  yang langsung mendukung kebutuhan produk.

## Standar implementasi

- Satu sumber kebenaran untuk route, auth, dan state room.
- Validasi dan otorisasi terjadi di server; kode undangan bukan bukti identitas.
- Gunakan transaksi, unique key, foreign key, expiry, serta sequence untuk
  state yang dibagikan.
- Simpan file media di filesystem/object storage; jangan menaruh blob besar di
  database.
- Tampilkan state loading, error, dan status backend secara jujur.
- Buat test yang gagal sebelum perbaikan dan memeriksa perilaku, bukan hanya
  konstanta atau detail implementasi.

## Laporan

Laporkan perubahan yang benar-benar dibuat, perintah yang benar-benar
dijalankan, hasilnya, serta batas yang belum selesai. Jangan menyebut warning
sebagai error atau test yang tidak dijalankan sebagai lulus.
