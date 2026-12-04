# EXPORTARA

Exportara membantu UMKM Indonesia memeriksa kesiapan ekspor, menghitung harga FOB, mencari pembeli, dan mengirim penawaran. Pembeli internasional dapat menyampaikan kebutuhan produk, membandingkan pemasok, dan membalas penawaran.

Aplikasi ini dibangun dengan Next.js, TypeScript, dan Tailwind CSS. Beranda dan halaman Tentang tersedia dalam bahasa Indonesia dan Inggris. Ruang kerja UMKM menggunakan bahasa Indonesia, sedangkan portal pembeli menggunakan bahasa Inggris.

## Menjalankan proyek secara lokal

### Persyaratan

- Git
- Node.js 24 atau lebih baru beserta npm. Versi 24.x disarankan.
- Koneksi internet untuk mengunduh dependensi.

SQLite digunakan secara otomatis. PostgreSQL dan Ollama bersifat opsional.

### Instalasi

Untuk menyiapkan salinan baru, jalankan di Git Bash atau terminal:

```bash
git clone https://github.com/muhammadfariddd/Exportara.git
cd Exportara
node -v
```

Jika proyek sudah tersedia di komputer, buka folder yang berisi `package.json` dan `package-lock.json`, lalu periksa versi Node.js dengan `node -v`.

Setelah memastikan versi Node.js sesuai, jalankan:

```bash
npm ci
npm run dev
```

Buka alamat yang ditampilkan di terminal, biasanya http://127.0.0.1:3000. Tekan `Ctrl+C` untuk menghentikan server.

Jalankan kembali `npm ci` setelah menarik perubahan yang memperbarui `package-lock.json`.

### Perintah proyek

Jalankan semua perintah dari folder utama repositori.

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan server pengembangan |
| `npm test` | Menjalankan tes paket `matching` |
| `npm run build` | Membuat build produksi |
| `npm start` | Menjalankan hasil build secara lokal |

## Mencoba kedua peran

1. Di beranda pilih Masuk lalu Demo UMKM. Untuk mencoba sektor lain, pilih foto sektornya lalu Demo UMKM.
2. Isi Kesiapan & FOB. Pada Pembeli, pilih akun demo Sakura Imports, lalu Ajukan penawaran. Harga, jumlah dan spesifikasi yang dikirim disimpan sebagai salinan saat pengajuan.
3. Di header pilih Demo Buyer. Buka Incoming proposals, pilih Sample requested, tulis catatan, lalu Send response.
4. Kembali melalui Demo UMKM dan buka Penawaran. Buka dokumen untuk melihat spec sheet atau draf proforma invoice. Untuk mengunduh PDF, gunakan Cetak / Simpan PDF dan pilih tujuan Simpan sebagai PDF.

Sesi demo berpasangan per browser dan sektor, terpisah dari akun terdaftar. Demo buyer dapat dibuka langsung melalui halaman masuk. Satu akun memiliki satu profil produk atau brief aktif. Gunakan dua profil browser jika ingin masuk sebagai dua akun sekaligus. Saat revisi, kirim penawaran baru. Histori sebelumnya tetap tersedia sampai akun terkait dihapus.

## Penyimpanan

Secara default SQLite menyimpan data di `%LOCALAPPDATA%\EXPORTARA\workspace.sqlite` pada Windows atau `~/EXPORTARA/workspace.sqlite` di Linux. Tabel dibuat otomatis. Menyalin proyek tidak menyalin akun atau pesan. Hentikan server sebelum mencadangkan direktori data.

Untuk PostgreSQL, buat `apps/web/.env.local` berisi `DATABASE_URL` dengan koneksi PostgreSQL khusus aplikasi, lalu jalankan ulang server. Akses pembuatan tabel diperlukan saat inisialisasi. Kedua backend memakai skema yang sama. Mengganti koneksi tidak memigrasikan data. Tiga tabel menyimpan akun dan profil, sesi, serta penawaran. Spesifikasi dan profil disimpan sebagai JSON. Server lokal mendengarkan pada 127.0.0.1.

## Sumber dan batas fitur

- `data/seed/markets/exports.json` berisi lima tujuan ekspor terbesar untuk delapan kode HS dari UN Comtrade 2024. URL kueri dan tanggal pemeriksaan tercantum per kode. Angka adalah nilai ekspor tahunan Indonesia dalam USD. Data tarif dan persyaratan hukum tiap negara belum disertakan.
- Demo menampilkan 32 profil referensi sintetis, empat per sektor. Data nyata berasal dari pendaftaran mandiri atau CSV kurasi. Tidak ada klaim kemitraan. Hanya akun penerima yang dapat membalas penawaran.
- Isi `data/seed/buyers/profiles.csv` dengan profil bersumber yang boleh digunakan. Gunakan ID sektor dari `data/seed/sectors.json`, kode HS enam digit, satuan kg/pcs/m/L, jumlah minimum bulat, rentang FOB dalam USD, tautan HTTPS, dan tanggal YYYY-MM-DD. Pisahkan sertifikat dengan titik koma. Biarkan berkas berisi header saja bila belum ada data. Data referensi hanya untuk pembandingan.
- Skor kesiapan menghitung proporsi langkah yang dicentang sendiri. Daftar ini merupakan panduan persiapan. Skor pencocokan memakai bobot HS 30, deskripsi 20, kapasitas 20, sertifikasi 20 dan harga 10. Perbandingan satuan berbeda memberi nol poin harga dan kapasitas. Deskripsi menggunakan TF-IDF, sehingga disarankan memakai bahasa Inggris pada kedua sisi.
- Draf pesan dan dokumen menggunakan templat. Panduan lokal mengambil jawaban dari `data/seed/corpus/guide.json`. Opsional, isi `OLLAMA_MODEL` dengan nama model yang sudah dipasang pada Ollama lokal untuk memilih topik ketika lebih dari satu topik cocok. Model tidak menentukan skor. Jawaban yang ditampilkan tetap berasal dari panduan.
- `npm test` mencakup 10 skenario pencocokan sintetis. Rata-rata precision@3 pada data kecil ini 0,500 dengan satu atau dua kandidat relevan per skenario. Pengukuran ini hanya untuk uji internal.

## Struktur

| Lokasi | Isi |
|---|---|
| apps/web/src/app | Beranda, login, rute dashboard dan buyer, API workspace dan panduan |
| apps/web/src/components | Formulir, hasil pencocokan, penawaran, dokumen, pasar |
| apps/web/src/server | Koneksi database, profil demo dan pembaca CSV |
| apps/web/src/styles | Palet biru dan kuning, tata letak responsif, animasi dan cetak |
| apps/web/public/images | 13 ilustrasi WebP dan simbol SVG |
| packages/matching | Rumus kesiapan, harga, skor lima komponen, evaluasi dan tes |
| data/seed | Sektor, panduan, data pasar dan CSV pembeli |
| docs/design | Panduan desain landing page V6 |

Versi ini disiapkan untuk pengembangan dan demo lokal. Verifikasi akun dan sertifikasi, pemulihan kata sandi, serta pengoperasian sebagai layanan publik belum termasuk.
