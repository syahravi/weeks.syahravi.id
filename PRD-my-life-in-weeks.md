# PRD — My Life in Weeks (v1)

**Tanggal:** 08/12/2026 (WIB)  
**Status:** Final v1 — siap eksekusi  
**Pemilik:** Ravi (`weeks.syahravi.id`)  
**Lingkup dokumen:** Spesifikasi produk & teknis v1 sebelum penulisan kode.

---

## 1. Inti Produk

**My Life in Weeks** adalah aplikasi web statis tanpa login dan tanpa database yang mengubah tanggal lahir dan target usia menjadi visualisasi mingguan hidup (*life calendar*), lalu merender dan mengunduhnya sebagai **wallpaper beresolusi tinggi dengan variasi tampilan** untuk **lockscreen HP** dan **layar desktop**.

Semua perhitungan, penyimpanan preferensi, pemuatan font, dan pembuatan gambar berjalan 100% di peramban perangkat pengguna (`localStorage` + HTML5 Canvas + font self-hosted).

---

## 2. Masalah, Tujuan, dan Batasan

### Masalah
1. **Tidak ada pengingat langsung di layar sehari-hari:** Konsep *Life in Weeks* biasanya hanya dibuka sekali di situs web, lalu dilupakan karena tidak hadir di perangkat yang paling sering dilihat (lockscreen HP dan desktop).
2. **Wallpaper hasil screenshot atau template generik tidak pas:** Gambar dari internet sering terpotong atau tertutup jam/widget lockscreen HP maupun ikon desktop, dan tampilannya monoton.
3. **Hambatan privasi & friksi akun:** Pengguna yang hanya ingin membuat wallpaper reflektif enggan membuat akun atau menitipkan tanggal lahir ke server/database pihak ketiga.

### Tujuan & Ukuran Keberhasilan
| Aspek | Target v1 |
|---|---|
| Kecepatan hingga unduh | Pengunjung baru mengisi tanggal lahir, melihat pratinjau, dan mengunduh wallpaper PNG pertama dalam **< 45 detik** |
| Presisi perangkat | Hasil PNG tajam (tidak blur), 100% WYSIWYG dengan pratinjau, dan grid tidak tertutup jam lockscreen HP (iOS/Android) berkat *safe zone* |
| Variasi bermakna | Tersedia kombinasi tema (terang & gelap/OLED), bentuk sel, tata letak HP/desktop, milestone, dan tingkat teks yang tetap terbaca rapi |
| Privasi mutlak | Nol request API untuk data pengguna, nol request font pihak ketiga (self-hosted), nol cookie pelacak (selain opsional analytics tanpa PII bila disetujui), nol login/database |

### Non-Tujuan (di luar lingkup v1)
- Login, sinkronisasi cloud, akun pengguna, atau database server.
- Ekspor format **SVG** (ditunda ke v1.1 agar v1 fokus penuh pada ekspor PNG beresolusi tinggi).
- Menyimpan atau membagikan `dob` melalui parameter URL (`?dob=...`), agar pengguna tidak tidak sengaja membocorkan tanggal lahir saat membagikan tautan.
- Jurnal mingguan panjang per kotak atau pengingat email/push notification berkala.
- Integrasi otomatis ke iOS Shortcuts / wallpaper auto-updater harian (dapat dipertimbangkan di v2).
- Pembuatan gambar kolase foto di dalam sel minggu.

---

## 3. Pengguna dan Cerita Pengguna

**Pengguna utama:** Seseorang yang ingin memaknai hidup — individu reflektif (usia ~18–45 tahun) yang ingin pengingat visual harian bahwa hidup sekaligus **panjang** (ribuan minggu untuk bertumbuh) dan **singkat** (setiap minggu berharga).

| ID | Sebagai pengguna, saya ingin | Supaya |
|---|---|---|
| U1 | memasukkan tanggal lahir dan target usia | langsung melihat berapa minggu hidup saya sudah berlalu dan tersisa |
| U2 | memilih format **HP (lockscreen)** atau **Desktop** beserta pratinjau nyata (termasuk simulasi jam lockscreen) | yakin kotak minggu tidak tertutup jam, tanggal, atau ikon desktop sebelum diunduh |
| U3 | memilih berbagai variasi tema (terang kertas hingga gelap OLED), bentuk sel (kotak/titik/garis), dan tata letak | wallpaper cocok dengan selera visual dan kenyamanan layar perangkat saya |
| U4 | mengatur tampilan teks (polos tanpa teks, statistik angka saja, atau dengan kalimat singkat/judul pribadi) | wallpaper terasa personal tanpa terasa penuh atau menggurui |
| U5 | menandai beberapa momen penting hidup (*milestone* lokal, opsional) dengan warna aksen | dapat melihat perjalanan hidup secara lebih bermakna, bukan sekadar hitungan usia |
| U6 | mengunduh gambar PNG tajam sekali klik dan menyimpan setelan otomatis di browser | bisa langsung memasang wallpaper dan mengubahnya lagi nanti tanpa mengisi ulang |

---

## 4. Input & Model Data Lokal

Seluruh state disimpan di `localStorage` perangkat di bawah satu kunci berversi: `life-in-weeks-v1`. Tidak ada data pribadi yang dikirim keluar perangkat.

### 4.1 Parameter Input Pengguna

| Grup | Field | Tipe | Default | Aturan & Validasi |
|---|---|---|---|---|
| **Waktu Hidup** | Tanggal lahir (`dob`) | `date` (`YYYY-MM-DD`) | `1999-01-01` (contoh awal di preview) | Wajib format `YYYY-MM-DD` valid dan dalam rentang `1900-01-01 <= dob <= today`; selama input parsial/invalid, pertahankan preview valid terakhir dan tampilkan pesan validasi ringan |
| **Waktu Hidup** | Target rentang usia (`targetYears`) | Pilihan cepat + angka kustom | `80` tahun | Preset: `70`, `80`, `90`, `100`; kustom `40–120` tahun (integer) |
| **Perangkat** | Target layar (`devicePreset`) | Pilihan preset | `phone-modern` | Lihat tabel preset resolusi di §6.1 |
| **Tampilan** | Tema warna (`theme`) | 5 preset | `manifesto-warm` | `manifesto-warm` (Kertas Hangat), `oled-night` (Malam OLED), `charcoal-gold` (Arang & Emas), `blueprint-navy` (Blueprint Malam), `mono-paper` (Monokrom Tajam) |
| **Tampilan** | Bentuk sel (`cellShape`) | Pilihan | `rounded` | `square` (kotak tajam), `rounded` (kotak membulat), `circle` (titik), `line` (garis vertikal/ticks) |
| **Tampilan** | Struktur grid (`gridGrouping`) | Pilihan | `decade` | `continuous` (rapat seragam), `half-decade` (jeda tiap 5 tahun), `decade` (jeda tiap 10 tahun) |
| **Tampilan** | Label usia dekade (`showAgeLabels`) | Boolean | `true` | Menampilkan angka usia monospace (`0`, `10`, `20`, ...) di sisi kiri grid saat `gridGrouping === 'decade'` |
| **Tampilan** | Tata letak desktop (`desktopAlign`) | Pilihan (hanya mode Desktop) | `center` | `center` (grid terpusat) atau `right` (ruang kosong di sisi kiri untuk ikon desktop) |
| **Konten** | Mode teks (`captionMode`) | Pilihan | `stats` | `none` (murni grid — menyembunyikan statistik, kalimat, judul, dan legenda), `stats` (angka minggu & %), `quote` (angka + kalimat singkat) |
| **Konten** | Kalimat kustom (`customQuote`) | Teks pendek | *"Panjang untuk disyukuri, singkat untuk disia-siakan."* | Maks 70 karakter; opsional, tampil jika `captionMode === 'quote'` |
| **Konten** | Label judul (`titleLabel`) | Teks pendek | Kosong | Maks 32 karakter (mis. nama panggilan atau `"MY LIFE IN WEEKS"`); tampil di atas grid bila `captionMode !== 'none'` |
| **Refleksi** | Penanda minggu ini (`highlightCurrent`) | Boolean | `true` | Menyorot sel minggu berjalan dengan warna aksen + outline/cincin |
| **Refleksi** | Penanda fase / milestone (`milestones`) | Array maks 8 item (opsional) | `[]` | Tiap item: `{ id, date, label (maks 24 char), colorRole }` dengan `colorRole`: `'accent' \| 'sky' \| 'emerald' \| 'amber'` dan `date >= dob` |
| **Refleksi** | Legenda milestone (`showMilestoneLegend`) | Boolean | `true` | Menampilkan legenda ringkas milestone di bawah grid bila `milestones.length > 0` dan `captionMode !== 'none'` |

### 4.2 Aksi & Kasus Tepi Data Lokal & Milestone
- **State awal saat kunjungan pertama:** Gunakan tanggal default pratinjau (`1999-01-01` dengan banner ringan *"Ini contoh tampilan — masukkan tanggal lahirmu"*), agar pengunjung langsung melihat bentuk hasil dalam 1 detik pertama tanpa layar kosong.
- **Tabrakan milestone & minggu berjalan:**
  - Jika beberapa milestone jatuh pada indeks minggu yang sama, warna sel mengikuti milestone yang lebih atas/baru di daftar, sedangkan legenda tetap menampilkan semua item.
  - Jika milestone jatuh pada minggu berjalan (`i === passedWeeks`) dan `highlightCurrent === true`, warna dasar sel mengikuti milestone dan indikator outline/cincin minggu berjalan tetap digambar di atasnya.
  - Milestone di masa depan (`i > passedWeeks` dan `i < totalWeeks`) diizinkan dan tetap diwarnai pada sel targetnya.
- **Reset ke default:** Tombol *"Reset setelan"* (dengan konfirmasi inline 1-klik) menghapus kunci `life-in-weeks-v1` di `localStorage`.
- **Ketahanan storage:** Jika `localStorage` diblokir/penuh atau JSON rusak/skema lama, aplikasi tetap berjalan normal memakai state memori dengan fallback aman ke nilai default.
- **Hydration (SSR/Static):** Render awal memakai state deterministik; pembacaan `localStorage` dan tanggal hari ini dijalankan setelah mount di klien agar bebas *hydration mismatch*.

---

## 5. Rumus Perhitungan Minggu & Vektor Uji

Untuk menjaga agar setiap baris grid selalu mewakili **tepat 1 tahun usia** (52 kolom, bukan bergeser akibat tahun kabisat setiap 4 tahun), perhitungan memakai model **52 minggu per tahun usia** yang dijangkarkan pada ulang tahun terakhir.

### 5.1 Definisi Rumus (berbasis tanggal kalender murni tanpa jam)
Seluruh parsing string `YYYY-MM-DD` dan perhitungan selisih hari wajib memakai aritmetika tanggal kalender murni (mis. `Date.UTC(year, month - 1, day) / 86_400_000`) agar tidak terpengaruh offset zona waktu atau DST perangkat.

Misal `dob = (Y0, M0, D0)` dan `today = (Yt, Mt, Dt)`:
1. **Total sel grid (`totalWeeks`)** = `targetYears × 52`.
2. **Aturan ulang tahun di tahun `Y` (`birthdayInYear(dob, Y)`)**:
   - Umumnya `(Y, M0, D0)`.
   - Kasus kabisat `29 Feb`: jika `M0 === 2 && D0 === 29` dan `Y` **bukan** tahun kabisat, ulang tahun di tahun `Y` jatuh pada `(Y, 2, 28)`. Jika `Y` adalah tahun kabisat, tetap jatuh pada `(Y, 2, 29)`.
3. **Usia penuh saat ini (`completedYears`)**:
   - `Yt - Y0`, dikurangi `1` jika `today < birthdayInYear(dob, Yt)`.
4. **Tanggal ulang tahun terakhir (`lastBirthday`)**: `birthdayInYear(dob, Y0 + completedYears)`.
5. **Hari sejak ulang tahun terakhir (`daysSinceBirthday`)**: selisih hari kalender antara `today` dan `lastBirthday` (`0 <= daysSinceBirthday <= 365`).
6. **Indeks minggu dalam tahun berjalan (`weekInYear`)**:
   - `min(51, floor(daysSinceBirthday / 7))` (rentang `0..51`).
   - *Catatan:* hari ke-364, 365, dan 366 (kabisat) tetap masuk minggu indeks `51` (kolom ke-52) sehingga baris selalu genap 52 kolom.
7. **Minggu yang sudah selesai (`passedWeeks`)**:
   - `min(totalWeeks, completedYears × 52 + weekInYear)` (rentang `0..totalWeeks`).
8. **Nomor minggu berjalan untuk tampilan UI (`currentWeekNumber`)**:
   - `passedWeeks < totalWeeks ? passedWeeks + 1 : totalWeeks` (1-indexed, sehingga di hari lahir tetap tampil `"Minggu ke-1"`).
9. **Status tiap sel indeks `i` (`0 .. totalWeeks - 1`)**:
   - `i < passedWeeks` → **berlalu** (*past*).
   - `i === passedWeeks` (jika `passedWeeks < totalWeeks`) → **minggu ini** (*current*).
   - `i > passedWeeks` → **mendatang** (*future*).
10. **Sisa minggu setelah minggu berjalan (`remainingWeeks`)**:
    - `max(0, totalWeeks - passedWeeks - 1)` — sehingga ketika `passedWeeks < totalWeeks`, berlaku `passedWeeks + 1 + remainingWeeks === totalWeeks`.
11. **Persentase berlalu (`percentPassed`)**:
    - `min(100, (passedWeeks / totalWeeks) × 100)`, dibulatkan 1 desimal standar (`Math.round(pct * 10) / 10`) dan diformat dengan `Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })` (mis. `"35,6%"`).
12. **Pemetaan milestone tanggal `mDate`**: menggunakan fungsi yang sama `dateToWeekIndex(dob, mDate)`; jika hasil di `[0, totalWeeks - 1]`, sel pada indeks tersebut diberi penanda milestone.

### 5.2 Vektor Uji Wajib (Vitest)

| # | `dob` | `today` | `targetYears` | `completedYears` | `weekInYear` | `passedWeeks` | `currentWeekNumber` | `remainingWeeks` | `totalWeeks` | `percentPassed` |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `2000-01-01` | `2000-01-01` | 80 | 0 | 0 | 0 | 1 | 4.159 | 4.160 | `0,0%` |
| 2 | `2000-01-01` | `2000-01-08` | 80 | 0 | 1 | 1 | 2 | 4.158 | 4.160 | `0,0%` |
| 3 | `2000-01-01` | `2000-12-31` | 80 | 0 | 51 | 51 | 52 | 4.108 | 4.160 | `1,2%` |
| 4 | `2000-01-01` | `2001-01-01` | 80 | 1 | 0 | 52 | 53 | 4.107 | 4.160 | `1,3%` |
| 5 | `1996-01-01` | `2026-01-01` | 80 | 30 | 0 | 1.560 | 1.561 | 2.599 | 4.160 | `37,5%` |
| 6 | `2000-02-29` | `2001-02-28` | 80 | 1 | 0 | 52 | 53 | 4.107 | 4.160 | `1,3%` |
| 7 | `2000-02-29` | `2004-02-28` | 80 | 3 | 51 | 207 | 208 | 3.952 | 4.160 | `5,0%` |
| 8 | `1940-01-01` | `2026-01-01` | 80 | 86 | 0 | 4.160 (cap) | 4.160 | 0 | 4.160 | `100,0%` |

*Catatan kasus #8:* Jika usia user melebihi `targetYears`, tampilkan pesan lembut di UI (*"Kamu sudah melampaui target N tahun — tingkatkan target usia agar grid tetap terbuka"*) dan seluruh sel di wallpaper berstatus berlalu tanpa error.

---

## 6. Spesifikasi Variasi Tampilan & Generator Wallpaper

Ini inti pembeda produk. Semua variasi harus tetap menjaga **keterbacaan** dan **proporsi aman** saat dipasang di perangkat nyata.

### 6.1 Preset Resolusi & Safe Zone Perangkat

| Preset ID | Label UI | Dimensi PNG (px) | Rasio | Safe Zone Wajib (relatif dimensi kanvas) | Orientasi & Skala Grid |
|---|---|---|---|---|---|
| `phone-modern` *(default)* | HP Modern (iPhone / Android 19.5:9) | `1290 × 2796` | ~9:19.5 | Atas **27%** (jam & widget lockscreen), Bawah **10%** (senter/kamera & home bar), Kiri/Kanan **7%** | `52 kolom × N baris` di area aman tengah |
| `phone-16-9` | HP Klasik (16:9) | `1080 × 1920` | 9:16 | Atas **22%**, Bawah **8%**, Kiri/Kanan **7%** | `52 kolom × N baris` di area aman tengah |
| `desktop-4k` | Desktop 4K / Monitor (16:9) | `3840 × 2160` | 16:9 | Atas **8%**, Bawah **8%**, Kiri/Kanan **6%** (jika `desktopAlign === 'right'`, area kiri **36%** dibiarkan kosong untuk ikon) | `52 kolom × N baris` konsisten (1 baris = 1 tahun) |
| `desktop-fhd` | Desktop FHD (16:9) | `1920 × 1080` | 16:9 | Sama dengan `desktop-4k` | Sama dengan `desktop-4k` |
| `laptop-16-10` | Laptop / MacBook (16:10) | `2880 × 1800` | 16:10 | Atas **8%**, Bawah **9%** (ruang dock/taskbar), Kiri/Kanan **6%** (jika `desktopAlign === 'right'`, kiri **36%** kosong) | Sama dengan `desktop-4k` |

**Aturan tata letak adaptif area aman:**
- Ukuran sel dan jarak antar-baris (`pitch`) dihitung dari `min(availWidth / 52, availHeightAfterCaptions / effectiveRows)`, dengan ruang judul/statistik/kalimat/legenda dialokasikan terlebih dahulu agar **tidak pernah** terpotong atau melampaui safe zone meski `targetYears = 120` di `desktop-fhd` atau `phone-16-9`.
- Jika `showAgeLabels` aktif, ruang margin kiri label usia (`~3.2 × ukuran font`) dihitung di dalam area aman (bukan menembus batas safe zone kiri).

### 6.2 Lima Tema Warna Wallpaper & Palet Milestone

*(Catatan brand: Web app UI mengikuti mode terang `Brand pribadi` (`tokens.css` di Notion `syahravi.id`), sedangkan **output wallpaper** menyediakan pilihan tema terang maupun gelap/OLED untuk kenyamanan lockscreen HP dan desktop.)*

| ID Tema | Nama Tampil | Latar (`bg`) | Sel Berlalu (`past`) | Sel Mendatang (`future`) | Minggu Ini (`current`) | Teks Utama / Sekunder |
|---|---|---|---|---|---|---|
| `manifesto-warm` | **Kertas Hangat** | `#FBF3F0` | `#19120F` | `#E6DDD8` (outline halus `#CFC3BC`) | `#D63C00` | `#19120F` / `#6E6560` |
| `oled-night` | **Malam OLED** | `#000000` | `#E4E4E7` | `#1F1F23` | `#D63C00` | `#FAFAFA` / `#71717A` |
| `charcoal-gold` | **Arang & Emas** | `#16161A` | `#D4CFC7` | `#28282E` | `#C4933F` | `#F4F1EA` / `#8A867E` |
| `blueprint-navy` | **Blueprint Malam** | `#14213A` | `#F8F6F3` | `#233557` | `#C4933F` | `#F8F6F3` / `#8BA0C4` |
| `mono-paper` | **Monokrom Tajam** | `#FFFFFF` | `#111111` | `#E5E5E5` | `#111111` (indikator ganda) | `#111111` / `#666666` |

- **Detail indikator ganda pada `mono-paper`:**
  - `circle`: lingkaran isi di tengah + cincin luar tipis.
  - `square` / `rounded`: bentuk isi lebih kecil di dalam + bingkai outline luar tipis.
  - `line`: batang utama + garis bingkai/halo tipis di sekelilingnya.
- **Palet warna `colorRole` milestone (kontras aman di semua tema):**
  - Latar terang (`manifesto-warm`, `mono-paper`): `accent` `#D63C00` (atau `#111111` aksen tegas di `mono-paper` / `#B45309`), `sky` `#0369A1`, `emerald` `#15803D`, `amber` `#B45309`.
  - Latar gelap (`oled-night`, `charcoal-gold`, `blueprint-navy`): `accent` `#F97316` / `#E05A2B`, `sky` `#38BDF8`, `emerald` `#4ADE80`, `amber` `#FBBF24`.

### 6.3 Variasi Geometri & Pengelompokan
- **4 Bentuk sel (`cellShape`):**
  1. `square`: persegi tajam.
  2. `rounded`: persegi membulat (`radius = 25%` sisi sel).
  3. `circle`: lingkaran penuh.
  4. `line`: batang tipis vertikal (tinggi `100%` sel, lebar `45%` sel, membulat ujungnya — memberi nuansa kalender garis modern).
- **3 Pengelompokan (`gridGrouping`):**
  1. `continuous`: jarak baris & kolom seragam.
  2. `half-decade`: jarak vertikal ekstra sedikit tiap 5 baris (5 tahun).
  3. `decade`: jarak vertikal ekstra tiap 10 baris + label angka usia kecil (`0`, `10`, `20`, ...) dalam font monospace di sisi kiri grid (dikendalikan oleh `showAgeLabels`).
- **Kepadatan Teks di Wallpaper (`captionMode`):**
  1. `none`: murni grid (tanpa judul, statistik, kalimat, maupun legenda).
  2. `stats`: grid + ringkasan satu baris di bawah area grid, mis. `MINGGU 1.482 / 4.160 · 35,6% BERLALU · 2.678 TERSISA` (untuk `passedWeeks = 1.481`, `currentWeekNumber = 1.482`, `remainingWeeks = 2.678`).
  3. `quote`: grid + ringkasan + kalimat reflektif singkat (font serif italic lembut) di bawah grid.

---

## 7. Antarmuka Web & Alur Pengguna

### 7.1 Tata Letak Halaman
1. **Header ringkas:** Wordmark `SYAHRAVI` (atau judul `My Life in Weeks` dengan titik aksen ember `.` sesuai pola hero `Brand pribadi`) + 1 baris subjudul: *"Lihat hidupmu dalam minggu, lalu unduh jadi pengingat harian di layar HP atau desktop."*
2. **Area Kerja Utama (2 kolom di desktop `>= 60rem`, 1 kolom di HP):**
   - **Kolom Kiri — Panel Pengaturan (3 tab rapi agar tidak memanjang):**
     - **Tab 1 — Waktu & Hidup:** Tanggal lahir, Target usia (`70` / `80` / `90` / `100` / kustom), dan *Milestone* opsional (tambah/hapus maks 8 momen dengan pilihan `colorRole` dan toggle legenda).
     - **Tab 2 — Perangkat & Gaya:** Preset HP/Desktop, 5 Tema warna (swatch klik langsung), Bentuk sel (4 ikon), Pengelompokan grid + toggle label usia dekade (`showAgeLabels`), Penanda minggu ini (`highlightCurrent`), dan Tata letak desktop (jika mode Desktop dipilih).
     - **Tab 3 — Teks Wallpaper:** Mode teks (`Polos`, `Statistik`, `Statistik + Kalimat`), input judul opsional, input kalimat reflektif dengan beberapa pilihan cepat non-klise.
   - **Kolom Kanan — Pratinjau Langsung (Live Preview) & Tombol Unduh:**
     - **Bingkai perangkat realistis** yang merender `<canvas>` langsung dari engine `renderer.ts` (100% WYSIWYG dengan hasil ekspor).
     - Toggle cepat di atas preview: **`Tampilkan simulasi jam & widget`** (menampilkan overlay jam/tanggal + area widget lockscreen semitransparan di HP atau simulasi taskbar/ikon di Desktop — overlay ini **hanya untuk simulasi preview**, tidak ikut ter-render ke file PNG hasil unduhan).
     - Kartu ringkasan angka di bawah preview: *"Kamu berada di minggu ke-X dari Y (Z% berlalu)."*
     - **CTA Utama:** Tombol penuh **`Unduh Wallpaper PNG`** (beserta info resolusi aktif, mis. `1290 × 2796 px`) dengan nama file `life-in-weeks-{devicePreset}-{theme}.png` (**tanpa `dob`** di nama file). Di mobile browser yang mendukung `navigator.share({ files })`, sediakan juga fallback/opsi simpan langsung atau instruksi singkat bila iOS Safari membatasi auto-download.
3. **Footer (pola Ft2):** `"© {tahun} syahravi.id · Semua hitungan & gambar diproses lokal di perangkatmu"`.

### 7.2 Aturan Register Bahasa & Copy UI
- Bahasa UI default: **Indonesia santai-hangat** (`kamu`), **tanpa emoji** di UI web (mengikuti `Bahasa & tone` & `Prinsip desain` Notion `Brand pribadi`).
- Istilah teknis/konsep umum yang lebih natural tetap asli (*wallpaper*, *lockscreen*, *OLED*, *milestone*, *PNG*).
- Kalimat preset non-klise (contoh untuk dipilih user, tanpa klaim berlebihan):
  - *"Panjang untuk disyukuri, singkat untuk disia-siakan."*
  - *"Minggu ini tidak datang dua kali."*
  - *"Satu kotak lagi sudah selesai. Gunakan minggu berikutnya dengan sadar."*
  - *"Cukup panjang untuk belajar ulang; cukup singkat untuk berhenti menunda."*

---

## 8. Arsitektur Teknis & Kualitas Kode

Mengikuti konvensi `Brand pribadi`, `Stack default`, `Prinsip desain`, dan `Deploy Cloudflare`:

| Lapisan | Pilihan | Catatan |
|---|---|---|
| **Framework** | **Astro (output statis) + `@astrojs/react` (React 19)** | Halaman statis dengan island interaktif utama |
| **Bahasa** | TypeScript `strict` (`extends astro/tsconfigs/strict`) | Logika hitung dan kalkulasi layout terpisah murni dari React & DOM Canvas |
| **Styling & UI** | Tailwind CSS v4 (`@tailwindcss/vite`) + **shadcn/ui (Base UI)** | Token warna/font UI web diselaraskan dengan `Brand pribadi` (`tokens.css`) |
| **Tipografi Lokal** | **Self-hosted `.woff2` / `@fontsource`** | Nol request jaringan pihak ketiga; deterministik saat `await document.fonts.ready` dan tetap bekerja offline |
| **Rendering Gambar** | HTML5 `<canvas>` bersama (`renderer.ts`) | Fungsi layout & gambar dipakai bersama oleh Live Preview (skala container × DPR) dan ekspor PNG resolusi penuh (`canvas.toBlob('image/png')`) |
| **State & Penyimpanan** | React state + hook `useLocalStorage` berversi (`life-in-weeks-v1`) | Nol server, nol database, nol API |
| **Testing** | **Vitest** untuk fungsi murni (`weeks.ts`, `layout.ts`) | Menguji seluruh 8 vektor uji §5.2 dan kalkulasi kotak koordinat safe zone untuk seluruh preset |
| **Deploy** | Cloudflare Workers static assets (`wrangler.jsonc`, `not_found_handling: "404-page"`) | Domain `weeks.syahravi.id`, menyertakan `src/pages/404.astro` dan favicon set standar |

### Struktur File Usulan
```text
weeks.syahravi.id/
  public/
    fonts/                     # Font self-hosted (.woff2) bila tidak via @fontsource
    favicon*                   # Favicon set standar
  src/
    pages/
      index.astro
      404.astro
    components/
      LifeInWeeksApp.tsx       # Island utama
      ControlsPanel.tsx        # Tab Waktu & Hidup, Perangkat & Gaya, Teks Wallpaper
      DevicePreview.tsx        # Preview Canvas + toggle overlay jam lockscreen/taskbar
      MilestoneList.tsx        # CRUD lokal maks 8 milestone + colorRole
    lib/
      weeks.ts                 # Fungsi murni hitung minggu kalender & milestone
      presets.ts               # Resolusi perangkat, safe zone, 5 tema & palet milestone
      layout.ts                # Kalkulasi murni koordinat grid, label usia, teks & safe zone
      renderer.ts              # Engine gambar Canvas 2D (dipakai preview & ekspor PNG)
      storage.ts               # Baca/tulis localStorage aman + validasi skema versi
    lib/__tests__/
      weeks.test.ts            # 8 vektor uji + kasus tepi milestone & validasi tanggal
      layout.test.ts           # Uji koordinat grid & teks tidak melanggar safe zone
    styles/
      global.css               # Token Brand pribadi & @theme Tailwind v4
  wrangler.jsonc
  README.md
```

---

## 9. Persyaratan Non-Fungsional

1. **Privasi & Jaringan:** Karena aset dan font di-self-host, setelah halaman dimuat terdapat **0 request jaringan eksternal** saat pratinjau maupun unduh PNG (berfungsi penuh secara offline).
2. **Performa:**
   - Preview di layar merender cepat (< 16 ms per perubahan input, debounced ringan hanya saat mengetik teks).
   - Render export PNG 4K (`3840 × 2160` dengan hingga 6.240 sel untuk 120 tahun) selesai < 500 ms di perangkat modern tanpa membekukan tab.
3. **Aksesibilitas:** Kontras UI minimal 4.5:1, semua kontrol form dapat diakses via keyboard (`Tab`, `Arrow`, `Enter`), target sentuh minimal `44×44 px` di mobile, serta menghormati `prefers-reduced-motion`.
4. **Kompatibilitas Peramban:** Chrome, Safari (iOS & macOS — ekspor `canvas.toBlob` dengan fallback buka gambar di tab baru / `navigator.share` bila iOS membatasi auto-download), dan Firefox terkini.

---

## 10. Kriteria Penerimaan (Acceptance Criteria)

1. Semua 8 vektor uji di §5.2 lolos di Vitest, termasuk kasus tahun kabisat `29 Feb` (tahun non-kabisat maupun kabisat berikutnya), `currentWeekNumber`, `remainingWeeks`, dan usia melebihi target.
2. Tidak ada login, API route, database, maupun request font eksternal; aplikasi berfungsi penuh saat tab *Network* diputus setelah halaman dimuat.
3. Setiap preset di §6.1 menghasilkan file PNG dengan dimensi piksel persis sesuai spesifikasi (`1290×2796`, `1080×1920`, `3840×2160`, `1920×1080`, `2880×1800`) dan nama file tidak mengandung `dob`.
4. Hasil gambar (termasuk `targetYears = 120` di `desktop-fhd` dan `phone-16-9`) menempatkan baris pertama grid, label usia, teks caption, dan legenda milestone seluruhnya di dalam batas safe zone masing-masing preset (diverifikasi oleh `layout.test.ts`).
5. Toggle simulasi jam lockscreen tampil di pratinjau UI web, namun **tidak ikut tercetak** pada file PNG hasil unduhan.
6. Kelima tema warna, keempat bentuk sel, ketiga pengelompokan grid, dan ketiga mode kepadatan teks ter-render bersih (WYSIWYG antara preview dan PNG).
7. Penambahan/penghapusan milestone (maks 8) beserta `colorRole` menandai sel yang tepat pada grid dan tersimpan di `localStorage`; reload browser memulihkan semua setelan.
8. Tombol *"Unduh Wallpaper PNG"* terverifikasi bekerja di desktop Chrome/Firefox dan mobile Safari iOS.
9. `tsc --noEmit`, `vitest run`, dan `astro build` selesai tanpa error.

---

## 11. Keputusan Terbuka & Terkunci

### Keputusan Terkunci (08/12/2026)
1. **Alamat situs:** Subdomain mandiri **`weeks.syahravi.id`**.
2. **Integrasi visual:** UI web merujuk `Brand pribadi` (`tokens.css` `syahravi.id`) + tema wallpaper default `Kertas Hangat`, sementara 4 tema lain sebagai variasi wallpaper.
3. **Model `remainingWeeks`:** Eksklusif minggu berjalan (`passedWeeks + 1 + remainingWeeks === totalWeeks`), dengan `currentWeekNumber` 1-indexed di UI.
4. **Tipografi:** Self-hosted lokal (`.woff2` / `@fontsource`) untuk menjamin nol request pihak ketiga dan dukungan offline.
5. **Ruang lingkup ekspor:** v1 hanya mengekspor **PNG**; ekspor SVG ditunda ke v1.1.

### Keputusan Opsional yang Masih Terbuka
| # | Pertanyaan | Rekomendasi Default | Catatan |
|---|---|---|---|
| 1 | **Bahasa UI** | Bahasa Indonesia saja (sapaan `kamu`) untuk v1 | Lebih cepat rilis; toggle `ID / EN` dapat ditambah di v1.1 bila dibagikan ke audiens global |
| 2 | **Entri Notion (`Teknis` & `Projects`)** | Catat ringkasan PRD & status proyek di Notion sesuai `Alur proyek` | Dilakukan hanya setelah konfirmasi Ravi sebelum/sesudah rilis |

---

## 12. Asumsi

- Seluruh PRD ini disusun tanpa login/database sesuai batasan eksplisit Ravi.
- Penentuan persentase safe zone lockscreen (`27%` atas / `10%` bawah pada rasio `1290×2796`) adalah estimasi standar tata letak jam & widget iOS 16+ / Android terkini; akurasi di berbagai tipe HP perlu diverifikasi visual saat uji perangkat nyata.
- Token warna & font spesifik dari `Brand pribadi` (`tokens.css`) akan disinkronkan saat inisialisasi proyek Astro sebelum implementasi UI.
