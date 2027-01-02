# Aturan Proyek Budidaya Cabai 2.0

Aturan ini berlaku untuk setiap perubahan halaman, komponen, dan materi aplikasi.

## Desain dan implementasi
- Semua halaman wajib memakai design system aplikasi dari `/assets/css/main.css`.
- Jangan menambahkan kumpulan CSS global atau tema visual mandiri di halaman. CSS khusus halaman harus ditambahkan secara terukur ke stylesheet bersama dan di-scope dengan `body[data-page="..."]`.
- Gunakan header, brand, navigasi bawah, ikon, warna, tipografi, tombol, form, panel/kartu, radius, jarak, dan state interaksi yang sudah digunakan aplikasi.
- Jangan membuat variasi ikon atau navigasi sendiri jika komponen bersama sudah tersedia.
- Letakkan JavaScript bersama di `/src/` dan aset bersama di folder `/assets/`; hindari duplikasi kode lintas halaman.
- Jaga halaman responsif untuk Android, aman terhadap safe-area, mudah disentuh, dan siap dikemas sebagai PWA/Capacitor.

## Aturan penambahan referensi materi
- Saat menambahkan referensi dari buku, dokumen, situs, video, atau sumber lain, ambil hanya substansi materinya: fakta, langkah, dosis, tabel, jadwal, istilah, dan informasi yang relevan.
- Jangan menyalin atau meniru tampilan sumber: jangan mengambil CSS, HTML, layout, warna, tipografi, ikon, ilustrasi, komponen, atau identitas visual sumber.
- Sajikan ulang materi menggunakan struktur, bahasa, komponen, ikon, dan style orisinal milik Budidaya Cabai 2.0.
- Pertahankan atribusi/sumber materi secara jelas. Pisahkan isi SOP asli dari evaluasi atau rekomendasi tambahan; jangan mengubah resep sumber tanpa penjelasan.
- Jika ada konflik atau ketidakpastian dalam sumber, tampilkan sebagai catatan verifikasi, bukan menyatukan atau mengarang jawaban.

## Pemeriksaan sebelum commit
- Periksa tidak ada CSS inline/duplikat yang menimpa design system tanpa alasan.
- Pastikan navigasi aktif sesuai halaman, tautan lokal benar, dan seluruh ID yang dipakai JavaScript tetap tersedia.
- Jalankan build/test yang tersedia dan periksa hasil GitHub Actions sebelum menyatakan perubahan selesai.
