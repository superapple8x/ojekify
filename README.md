# PilihJek 🛺 — Bandingkan Harga Ojek & Jasa Kampus dalam Sekali Klik

> **Versi uji coba.** Tarif poster berasal dari arsip Kuy Jek, bukan konfirmasi tarif terkini. Penyedia lain, harga berbasis jarak, rating, waktu respons dan tarif cetak masih simulasi. Gambar di bawah mendokumentasikan antarmuka lama. [Menjalankan aplikasi dan server PDF](#menjalankan-aplikasi-dan-server-pdf).

> **"Bandingkan, kirim, selesai."**

Capek buka banyak story Instagram cuma buat ngecek ongkir ojek kampus? Takut kena biaya tambahan mendadak pas hujan atau salah format chat WhatsApp?

**PilihJek** adalah aplikasi web gratis untuk **mahasiswa di sekitar kampus** (khususnya area Indralaya, UNSRI) yang membantu kamu:

- 💰 **Bandingkan harga total** dari berbagai jasa ojek & antar lokal sekaligus — langsung terlihat mana yang paling murah.
- 🧾 **Tahu semua biaya tambahan ("cas") di awal** — hujan, malam, non-tunai, sampai kelipatan porsi, semua dihitung otomatis tanpa tebak-tebakan.
- 💬 **Order via WhatsApp tanpa salah format** — pesan sudah disusun otomatis sesuai aturan masing-masing jasa, tinggal klik kirim.

Gratis, **nyaman dibuka di HP**, tanpa perlu bikin akun, dan mendukung **mode gelap** 🌙.

![Tampilan Beranda PilihJek](docs/screenshots/01-home.png)

---

## Daftar Isi

- [Kenapa PilihJek?](#kenapa-pilihjek)
- [Fitur Utama](#fitur-utama)
- [Cara Pakai](#cara-pakai)
- [Contoh Hitungan Nyata](#contoh-hitungan-nyata)
- [Pertanyaan yang Sering Ditanyakan (FAQ)](#pertanyaan-yang-sering-ditanyakan-faq)
- [Catatan Versi Uji Coba](#catatan-versi-uji-coba)

---

## Kenapa PilihJek?

Jasa ojek dan antar lokal di sekitar kampus (seperti **Kuy Jek** dan sejenisnya) biasanya beroperasi lewat WhatsApp dengan daftar harga berupa gambar yang tersebar di Instagram. Akibatnya:

- **Harga asli baru ketahuan belakangan** setelah admin membalas chat.
- **Banyak biaya tambahan ("cas") yang bikin kaget** — mulai dari cas hujan, jam malam, bayar non-tunai, banyak porsi, mampir ke toko lain, sampai top-up.
- **Format chat tiap jasa beda-beda dan kaku** — salah urutan format saja bisa bikin pesan harus diulang atau bahkan kena **denda 50%**.
- **Susah tahu mana jasa yang amanah** — tidak ada gambaran apakah adminnya fast respon atau sering menghilang (*ghosting*).

<details>
<summary>Lihat contoh daftar harga asli jasa lokal kampus (dengan berbagai aturan cas)</summary>

![Daftar harga dan aturan cas jasa lokal](concept_and_design/price%20reference%20and%20location/policy_and_price.jpg)

![Daftar rute dan tarif jasa lokal](concept_and_design/price%20reference%20and%20location/locations_and_price.jpg)

</details>

**PilihJek bukan layanan ojek baru.** Kami mengumpulkan daftar harga dari jasa-jasa lokal yang sudah ada, menghitungkan total biayanya secara transparan, lalu menyiapkan pesan WhatsApp yang rapi agar kamu bisa langsung order.

| Sebelum pakai PilihJek | Pakai PilihJek |
|---|---|
| Buka 3–5 akun IG, cocokkan tarif, lalu nebak sendiri biaya tambahannya | Pilih layanan, rute, dan kondisi → **semua jasa langsung terhitung & terurut dari yang termurah** |
| Ketik pesan WA manual, deg-degan salah format kena denda 50% | Pesan **otomatis disusun sesuai format masing-masing jasa**, tinggal kirim |
| Tebak-tebakan jasa ini fast respon atau sering telat | Cek **rating, ulasan, dan label karakter jasa** sebelum order |

---

## Fitur Utama

### 1. Bandingkan Semua Jasa Sekaligus 💰

Pilih layanan dan dua titik berbeda di Beranda. Estimasi langsung berubah saat kamu mengubah rute, kondisi, atau detail pesanan.

- Pilih **zona populer**, cari alamat, geser pin di peta, atau pakai **GPS**. Filter **Tarif poster** hanya menampilkan rute yang cocok dengan daftar tarif. Geser A dan B di peta untuk mengubah jemputan dan tujuan. Jarak dan durasi rute mobil tidak memperhitungkan lalu lintas langsung.
- Hasil langsung diurutkan dari yang **termurah**, lengkap dengan estimasi waktu respon admin, rating, dan label (*Termurah*, *Respon Tercepat*, *Tanpa Biaya Tersembunyi*).

| Pilih Layanan | Pilih Rute Jemput & Antar |
|---|---|
| ![Pilih layanan](docs/screenshots/03-compare-service.png) | ![Pilih rute](docs/screenshots/04-compare-route.png) |

| Kondisi (Hujan, Non-Tunai, Malam) | Detail Tambahan (Porsi/Item) |
|---|---|
| ![Kondisi](docs/screenshots/05-compare-conditions.png) | ![Detail tambahan](docs/screenshots/06-compare-extras.png) |

![Hasil perbandingan harga semua jasa](docs/screenshots/07-compare-results.png)

---

### 2. Rincian Biaya Transparan 🧾

Ketuk harga mana saja untuk melihat **rincian biaya lengkapnya**: tarif dasar ditambah setiap biaya tambahan (hujan, non-tunai, malam, kelipatan porsi, dll.).

Rincian ini **ikut tertulis di pesan WhatsApp**, jadi kamu dan admin sudah sepakat soal harga sejak awal — tidak ada biaya dadakan.

![Rincian biaya transparan](docs/screenshots/08-receipt.png)

---

### 3. Pesan WhatsApp Otomatis Sesuai Format 💬

Setiap jasa punya aturan format chat sendiri (ada yang pakai tanda `-`, ada yang pakai `|`, ada yang wajib mencantumkan nama). PilihJek otomatis menyusun pesan sesuai format jasa yang kamu pilih, lengkap dengan **link Google Maps** lokasi jemput/antar dan ringkasan harga.

Isi detail sesuai layanan: jadwal jemput (WIB), menu dan jumlah porsi, penerima paket, daftar belanja, galon, gas atau top-up. Harga menu bersifat opsional; subtotal makanan dihitung jika semua harga terisi. Jadwal adalah permintaan yang harus dikonfirmasi admin.

Cuaca kampus menggunakan estimasi Open-Meteo di titik tetap UNSRI Indralaya. Tekan **Terapkan cuaca kampus** untuk memperbarui simulasi atau atur hujan sendiri. Untuk jemputan terjadwal, gunakan pengaturan manual.

Periksa dan edit pesan, tekan **Buka WhatsApp**, lalu pilih kontak bila nomor belum dikonfigurasi. Kembali ke aplikasi setelah mengirim untuk menyimpan pesanan. Edit teks tidak mengubah perhitungan. Draf di tab bisa memuat kontak penerima; pilih **Atur ulang** untuk membersihkannya. Riwayat dapat menyimpan menu, tetapi harga makanan, nomor tujuan dan jadwal perlu diisi ulang.

![Pratinjau pesan WhatsApp otomatis](docs/screenshots/09-wa-preview.png)

---

### 4. Cetak & Antar Dokumen 🖨️

Butuh nge-print tugas atau skripsi tanpa keluar kost? Gunakan fitur **Cetak & Antar**:

- **Upload hingga 5 PDF** — pratinjau di perangkat lalu unggah untuk menghitung halaman otomatis (maksimal 10 MB, 1–500 halaman per file, tanpa kata sandi). Pilih halaman per PDF (contoh `1-3, 5`), 1–50 salinan dan satu sisi atau bolak-balik. Tarif per sisi tercetak, jilid per dokumen per salinan.
- Pilih **warna** (hitam putih, full warna, atau campuran), **ukuran kertas** (A4/F4/A3), dan **jilid** (staples, lakban, spiral).
- Rincian biaya **cetak, jilid, ongkir, dan cas tunggu** ditampilkan terpisah lalu dijumlahkan dengan jelas.
- Dokumen diunggah ke server. Siapa pun yang memiliki tautan dapat mengunduh selama 24 jam sejak unggahan.

| Upload PDF | Pengaturan Cetak | Ringkasan Biaya |
|---|---|---|
| ![Upload PDF](docs/screenshots/11-print-upload.png) | ![Pengaturan cetak](docs/screenshots/12-print-settings.png) | ![Ringkasan cetak](docs/screenshots/13-print-summary.png) |

---

### 5. Kenali Jasa Sebelum Order 🏆

Sebelum memilih, kamu bisa melihat profil tiap jasa di halaman **Provider**:

- **Rating per aspek**: kecepatan, keamanan barang, dan kejujuran tarif.
- **Label khas mahasiswa**: mulai dari yang positif (*Penyelamat Skripsi*, *Admin Fast Respon*, *Anti-Nyasar*) sampai peringatan (*Suka Minta Tambahan*, *Admin Jutek*).
- **Wall of Fame** mingguan untuk melihat jasa paling dipercaya di kampus.
- **Tombol lapor masalah**: kalau admin *ghosting* atau driver tidak datang, kamu bisa langsung lapor dari halaman pesanan — skor jasa akan disesuaikan dan PilihJek langsung merekomendasikan alternatif lain.

| Direktori Jasa | Profil & Ulasan |
|---|---|
| ![Direktori jasa](docs/screenshots/14-providers.png) | ![Profil jasa](docs/screenshots/15-provider-profile.png) |

---

### 6. Riwayat Pesanan & Lokasi Tersimpan 📍

Setelah mengirim pesan, simpan pesanan di perangkat. **Bandingkan lagi** memakai rute dan detail sebelumnya dengan tarif saat ini. Untuk mencetak lagi, unggah PDF baru. Pesanan lama yang tidak menyimpan lokasi lengkap mungkin tidak mendukung pemesanan ulang.

Di **Profil**, simpan nama, fakultas, kos, lokasi, metode pembayaran, layanan dan catatan pengantaran. Ketuk ikon hati untuk menyimpan jasa favorit. Di halaman jasa, buka Ringkasan, Tarif, Ulasan atau Informasi untuk memeriksa detailnya.

| Riwayat Pesanan | Profil & Lokasi Tersimpan |
|---|---|
| ![Riwayat pesanan](docs/screenshots/10-orders.png) | ![Profil dan lokasi tersimpan](docs/screenshots/16-profile.png) |

---

### 7. Nyaman di HP & Mendukung Mode Gelap 📱🌙

Dirancang agar enak dipakai langsung dari layar HP dengan satu tangan, lengkap dengan **mode gelap** yang bisa mengikuti pengaturan perangkatmu.

| Tampilan HP | Mode Gelap |
|---|---|
| ![Tampilan mobile](docs/screenshots/17-home-mobile.png) | ![Mode gelap](docs/screenshots/02-home-dark.png) |

---

## Cara Pakai

### Bandingkan Harga & Order
1. Buka **Bandingkan** (atau pilih langsung ikon layanan di Beranda).
2. Pilih layanan yang kamu butuhkan: **Ride 🛵**, **Food Delivery 🍜**, **Send Item 📦**, **Print & Antar 🖨️**, atau **Jasa ⚙️** (galon, gas, top-up, belanja).
3. Tentukan **lokasi jemput & antar** lewat zona populer, pencarian, peta, atau GPS.
4. Aktifkan **kondisi** yang sedang terjadi (hujan 🌧️, bayar non-tunai; jam malam terdeteksi otomatis).
5. Isi **detail tambahan** jika ada (jumlah porsi, jumlah toko mampir, atau nominal top-up).
6. Pilih **Siapkan pesan**, cek rincian biayanya, lalu klik **Buka WhatsApp**. Setelah mengirim, pilih **Saya sudah kirim** untuk menyimpan pesanan di perangkat.

### Cetak & Antar Dokumen
1. Buka menu **Cetak & Antar**, lalu unggah file **PDF** kamu.
2. Pilih pengaturan warna, jenis kertas, dan jilid.
3. Tentukan lokasi pengantaran, cek total biayanya, lalu klik **Buka WhatsApp** — tautan unduh ikut disiapkan dalam pesan.

---

## Contoh Hitungan Nyata

**Skenario:** Pesan makanan dari **Fakultas Teknik → Asrama** pada siang hari, sedang **hujan**, bayar **non-tunai**, sebanyak **6 porsi**. Estimasi memakai batas bawah biaya hujan.

| Komponen Biaya | Kuy Jek |
|---|---:|
| Tarif dasar | Rp 6.000 |
| Cas Hujan | + Rp 1.000 |
| Cas Non-Tunai | + Rp 1.000 |
| Cas Kelipatan Item (6 porsi) | + Rp 1.000 |
| **Estimasi** | **Rp 9.000** |

### Biaya Tambahan ("Cas") yang Dihitung Otomatis

| Jenis Cas | Kapan Berlaku |
|---|---|
| **Cas Hujan** | Saat pemesanan dilakukan ketika hujan |
| **Cas Non-Tunai** | Saat pembayaran dilakukan via transfer atau e-wallet |
| **Cas Luar Jam (Malam)** | Saat order di luar jam operasional normal (misalnya ≥ 22.00) |
| **Cas Kelipatan Item** | Saat memesan makanan/barang dalam jumlah banyak |
| **Cas Mampir** | Saat belanja atau ambil barang di lebih dari satu tempat |
| **Cas Top-Up** | Berdasarkan nominal top-up e-wallet |
| **Cas Print** | Biaya tunggu driver di tempat fotokopi untuk layanan Cetak & Antar |

> Besaran setiap cas mengikuti aturan masing-masing jasa — ada yang tidak mengenakan cas hujan, ada pula yang lebih hemat di malam hari. Semua langsung terlihat di hasil perbandingan.

---

## Pertanyaan yang Sering Ditanyakan (FAQ)

**Apakah PilihJek itu layanan ojek sendiri?**
Bukan. PilihJek menghubungkan kamu dengan jasa ojek dan antar lokal yang sudah ada di sekitar kampus (seperti Kuy Jek, JekNgebut, KampusJek, PrintKuy, Bunda Jek, Mitra Jek, dan lainnya). Pemesanan tetap berlangsung langsung lewat WhatsApp jasa pilihanmu.

**Apakah harga di PilihJek pasti sama dengan yang dibayar?**
PilihJek menghitung berdasarkan daftar harga tiap jasa, dan **rincian biayanya ikut dikirim ke WhatsApp admin** agar transparan sejak awal. Meski begitu, tarif tetap mengikuti kebijakan masing-masing jasa jika sewaktu-waktu ada pembaruan. Jika terjadi selisih yang tidak wajar, kamu bisa melaporkannya dan memberi ulasan untuk membantu mahasiswa lain.

**Apakah saya harus membuat akun? Bagaimana dengan keamanan data saya?**
Tidak perlu akun. Profil, favorit, riwayat pesanan dan koordinat untuk pesan ulang tersimpan di perangkat. Riwayat pencarian terbaru hanya berlaku selama sesi tab. Pencarian alamat menggunakan Photon; koordinat rute dikirim ke OSRM untuk menghitung jarak dan waktu. Untuk cetak, PDF diunggah ke server dan tautan unduh berlaku 24 jam. Bagikan hanya kepada penerima yang dituju.

**Kenapa cetak dokumen harus dalam format PDF?**
Supaya tata letak, font, dan margin dokumenmu tidak berantakan saat dibuka di komputer fotokopian (masalah yang sering terjadi pada file Word atau PowerPoint).

**Apakah PilihJek bisa dipakai di luar area kampus?**
Saat ini zona yang didukung mencakup area kampus dan sekitarnya (seperti Pasar Pagi, Griya Sejahtera, Kost Mutiara Indah, Alun-Alun, dll.). Jika lokasimu berada di luar jangkauan zona, aplikasi akan memberi tahu agar tidak terjadi salah hitung tarif.

**Bagaimana kalau admin tidak membalas (*ghosting*) atau driver tidak datang?**
Laporan dari halaman **Pesanan** disimpan di perangkat ini dan tidak mengubah reputasi publik.

---

## Pasang di perangkat

Pada build produksi melalui HTTPS atau localhost, buka sekali saat online. Gunakan **Pasang PilihJek** bila tersedia atau menu browser → Tambahkan ke Layar Utama. Setelah aplikasi tersimpan, zona kampus, perbandingan tarif garis lurus dan riwayat lokal tersedia luring. Peta, rute jalan, cuaca, PDF dan WhatsApp memerlukan koneksi. Service worker hanya menyimpan aset aplikasi, bukan respons API atau dokumen.

## Menjalankan aplikasi dan server PDF

Gunakan Node.js 24 dan jalankan dari direktori `app`:

```sh
npm ci
npm run dev
```

Pengujian dan server produksi:

```sh
npm test
npm run lint
npm run build
npm start
```

- `npm start` melayani `dist` dan `/api/print` pada `PORT` (default 3000). Gunakan satu server Node dengan volume persisten, di balik HTTPS publik agar tautan bisa dibuka penerima. Tautan `localhost` hanya bekerja di perangkat server.
- `PRINT_DIR` menentukan direktori SQLite privat di luar folder web (default `~/.local/share/pilihjek`). Batas total PDF 1.000 MiB. Unduhan ditolak saat kedaluwarsa; pembersihan berjalan saat startup dan tiap menit selama server hidup.
- `VITE_KUY_JEK_PHONE` dan `VITE_PRINT_PHONE` opsional saat build. Isi dengan nomor publik terverifikasi berformat `62...`. Tanpa nomor, WhatsApp membuka pemilih kontak.
- `VITE_OSRM_URL` mengatur URL dasar layanan OSRM tanpa garis miring akhir. Default `https://router.project-osrm.org` untuk uji coba. Gunakan layanan sendiri untuk trafik produksi.
- Rute antarfakultas, asrama–fakultas, kampus–Griya Sejahtera dan kampus–Pasar Pagi memakai [poster](concept_and_design/price%20reference%20and%20location/locations_and_price.jpg) bila kedua titik berjarak maksimal 150 m dari patokan. Rute lainnya memakai simulasi jarak jalan, atau garis lurus bila rute jalan tidak tersedia. Batas 8 item dan Rp100.000 tumpang tindih di [poster cas](concept_and_design/price%20reference%20and%20location/policy_and_price_2.jpg); aplikasi menampilkan batas atas disertai catatan.

## Deploy frontend statis ke Vercel

1. Push repositori beserta perubahan aplikasi ke penyedia Git yang terhubung ke Vercel.
2. Impor repositori sebagai proyek baru di Vercel dan atur **Root Directory** ke `app`.
3. Gunakan preset **Vite**, perintah build `npm run build`, dan output directory `dist`. Pilih Node.js 22 atau lebih baru di pengaturan proyek.
4. Deploy, lalu buka langsung dan muat ulang halaman seperti `/provider/kuy-jek` untuk memeriksa routing. Konfigurasi `app/vercel.json` mengarahkan rute aplikasi ke `index.html`.

Deploy statis saja tidak menjalankan server PDF. Gunakan server Node di atas untuk alur cetak atau teruskan `/api/print` beserta subjalurnya ke server tersebut sebelum aturan SPA.

## Catatan Versi Uji Coba

Saat ini PilihJek masih berada dalam **tahap uji coba (preview)**, sehingga sebagian daftar harga, ulasan, dan profil jasa yang tampil masih menggunakan data simulasi agar kamu bisa mencoba seluruh alur pemesanan. Ke depannya, kami berencana menggandeng langsung jasa-jasa lokal kampus agar daftar harga selalu terbaru dan akurat setiap saat.

---

*Dibuat dengan ❤️ untuk memudahkan kehidupan kampus — 2026.*
