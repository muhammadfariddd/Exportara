# EXPORTARA — Panduan desain beranda dan halaman Tentang V6

## Identitas

Nama proyek tetap **EXPORTARA**. Nama pada tampilan ditulis **Exportara**, mengikuti ejaan pada logo yang diberikan. Huruf E besar diikuti huruf kecil. Penulisan ExporTara akan memberi kesan ada dua bagian nama, sementara dokumen proyek belum menetapkan makna terpisah untuk masing-masing bagian.

Simbol E memakai SVG dari V5. Tulisan di sebelah atau di bawahnya memakai font situs. Diagram di halaman Tentang menunjukkan garis atas, lengkung bawah, dan celah di antara kedua bidang. Uraiannya adalah interpretasi visual yang bisa ditinjau tim saat menetapkan filosofi merek.

## Tipografi

| Elemen | Font dan pengaturan |
|---|---|
| Nama besar di hero | Plus Jakarta Sans Variable 580. Ukuran desktop `min(19.5vw, 29vh)`, ponsel `20.5vw`. Jarak huruf −0,057 em dengan penyesuaian pada pasangan E–x dan r–t. |
| Judul di hero, langkah, dan halaman Tentang | Plus Jakarta Sans Variable, berturut-turut 500, 480, dan 490 |
| Navigasi, tombol, isi | Plus Jakarta Sans Variable. Kontrol utama 600. |
| Judul pengantar, sektor, FAQ, pengantar logo, dan ajakan bagi pembeli | Newsreader Variable 425 |

## Palet

| Warna | Kode | Pemakaian |
|---|---|---|
| Navy | `#16324F` | Teks utama, simbol pada latar terang |
| Navy gelap | `#091C2D` | Bidang langkah, gradasi foto, footer |
| Biru muda | `#D7E6EE` | Latar hero |
| Kuning keemasan | `#FFC16B` | Tombol utama, tahap aktif, titik pada diagram |
| Putih hangat | `#FAF9F5` | Latar beranda dan Tentang, judul di atas foto |
| Putih | `#FFFFFF` | Ikon dan garis transparan di latar gelap |
| Biru abu-abu | `#485E6B` | Teks pendukung |
| Biru abu-abu terang | `#CBD6E0` | Garis pemisah |

## Navigasi

Pola hero dan urutan foto mengacu pada [ReVessel](https://revessel-ten.vercel.app/). Simbol di kiri atas bergulir bersama hero. Di desktop, **Masuk** dan **Menu** menetap di kanan atas. Pada lebar hingga 900 px, keduanya di tengah bawah, 14 px di atas area aman perangkat.

Submenu terbuka 10 px di bawah navigasi desktop atau 10 px di atas navigasi ponsel. Panel dapat digulir pada layar pendek. Kedua tombol utama tetap aktif. Pengunjung bisa menutup panel lewat Menu, Escape, memilih tautan, mengklik di luar, atau memindahkan fokus ke luar. Pilihan bahasa berlaku untuk kedua halaman.

| Tujuan | Alamat |
|---|---|
| Tentang Exportara | `/tentang` |
| Lihat makna logo | `/tentang#filosofi-logo` |
| Langkah ekspor | `/#steps` |
| Sektor produk | `/#sectors` |
| Pertanyaan umum | `/#faq` |

## Tata letak dan gerak

- Hero menampilkan satu tombol **Cek kesiapan**. Tautan **Tentang Exportara** tersedia di pengantar, submenu, dan footer.
- Langkah ekspor memakai satu bidang selebar layar. Foto kopi, batik, dan keramik bergantian. Pada desktop, judul di kiri, foto di kanan, dan indikator 01–03 di bawah. Di ponsel, foto dominan di atas dan teks di bawah. Kartu simulasi dihilangkan dari beranda.
- Pada lebar mulai 901 px, jika isi dan ruang tepi 192 px muat di layar, adegan menetap saat halaman digulir. Garis indikator mengikuti posisi guliran. Pada ponsel atau layar pendek, ketuk nomor langkah atau geser mendatar. Tombol dapat dipilih dengan keyboard.
- Opasitas foto berubah selama 550 ms, bukaan samping 750 ms, dan skala 1,1 detik. Judul naik 42 px selama 820 ms. Keterangan menyusul setelah 90 ms. Gerak mengikuti preferensi perangkat. Jika gerakan minimal aktif, tahap tetap dapat dipilih tanpa animasi.
- Bagian **Di balik huruf E** mengarah ke diagram bernomor. Halaman [Tentang ReVessel](https://revessel-ten.vercel.app/tentang/) menjadi acuan susunan foto dan diagram. Foto perajin keramik dipakai ulang agar tidak menambah aset.
- Footer mengikuti komposisi [Daylight](https://daylightcomputer.com/) dengan foto kapal, tombol **Create a buyer brief**, identitas, dan kolom navigasi. Fitur demo tetap ada pada halaman masuk dan ruang kerja. Tautan demo dan pengaturan animasi dihapus dari navigasi serta beranda.

## Pemasangan pada V5

Cadangkan proyek. Ekstrak paket pembaruan langsung ke folder `exportara` yang berisi `package.json`. Jika tim telah mengedit berkas yang sama, gabungkan perubahan terlebih dahulu. Tidak ada dependensi baru atau video.

| Berkas | Isi |
|---|---|
| `apps/web/src/app/(public)/page.tsx` | Beranda |
| `apps/web/src/app/(public)/tentang/page.tsx` | Halaman Tentang dan diagram |
| `apps/web/src/components/ui/PublicNav.tsx` | Navigasi dan pilihan bahasa pada kedua halaman |
| `apps/web/src/styles/site.css` | Gaya bersama, tata letak dan animasi |
| `apps/web/public/images/exportara-mark.svg` | Simbol dari V5 |
| `docs/design/README.md` | Panduan ini |

Jalankan `npm.cmd run dev`. Untuk versi produksi, jalankan `npm.cmd run build` lalu `npm.cmd start`. Pratinjau HTML terpisah bisa dibuka tanpa instalasi. Fitur akun dan pengiriman penawaran memerlukan aplikasi.
