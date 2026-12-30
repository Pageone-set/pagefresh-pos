# PageFresh — Spesifikasi Design System v2.1 (Product-First Borderless Bento)

Aplikasi Point of Sale (POS) Android **offline-first** untuk pedagang & toko buah di Indonesia.
**Tema:** *Gallery Pure White · Borderless Studio Bento · Professional Harmony (`#1A73E8`, `#F8F9FA`, `#34A853`, `#202124`) · Typographic Fruit (`pf`) Logo · Floating Navigation · Portrait & Tablet Landscape*
**Application ID:** `com.pagefresh.pos`

> Token single-source-of-truth: [tokens.json](./tokens.json) (`v2.1.0`) & [tokens.ts](../../src/theme/tokens.ts).
> Pratinjau HTML interaktif: [preview.html](./preview.html).

---

## 1. Prinsip Utama v2.1 — *Product-First Clean Minimalis*

Diadaptasi langsung dari 2 referensi wireframe pilihan Anda:
1. **Kanvas Putih Bersih (`#FFFFFF`):** Foto buah menjadi bintang utama layar tanpa distraksi border atau dekorasi berlebihan.
2. **Borderless Studio Bento (`#F8F9FA`, `borderWidth: 0`, radius `24px`):** Pemisahan antar ubin mengandalkan kontras nada lembut (*tonal surface*), bukan garis bingkai kaku.
3. **Kartu Buah Super Ringkas:** Setiap kartu hanya menampilkan **foto buah besar di tengah**, **nama buah** (`15sp` SemiBold), dan **harga tabular** (`Rp 28.000/kg`). Maksimal **1 titik/badge kecil** di pojok (mis. titik segar `#34A853` atau jumlah item `#1A73E8`).
4. **Ruang Napas Lega (`20–24dp`):** Judul sapaan tegas di atas, grid lapang, dan kontrol sentuh minimal `48dp`.

---

## 2. Palet Warna — Professional Harmony

| Token | Hex | Peran Visual |
|-------|-----|--------------|
| `background` | `#FFFFFF` | Kanvas utama bersih (mode galeri produk) |
| `studioTile` / `orderRail` | `#F8F9FA` | Ubin Bento borderless & panel kanan `"Pesanan"` Tablet |
| `primary` / `featuredTile` | `#1A73E8` | CTA utama, kategori unggulan aktif, kapsul nav aktif (**4,54:1 AA**) |
| `primaryPressed` | `#1557B0` | State tekan tombol biru (**6,79:1 AA**) |
| `fresh` / `stepperPlus` | `#34A853` | Daun logo `pf`, tombol `+` di rail pesanan, titik buah segar, pertumbuhan laba (**5,05:1** di `#202124`) |
| `freshText` / `freshSoft` | `#137333` / `#E6F4EA` | Badge sukses / stok aman (**5,35:1 AA**) |
| `textPrimary` / `navDockBg` | `#202124` | Teks utama, sapaan bold, floating pill dock & rail kiri (**16,10:1 AAA**) |
| `textSecondary` | `#5F6368` | Subjudul & metadata (**6,03:1 AA**) |
| `warning` / `danger` | `#F9AB00` / `#D93025` | Stok menipis & buah busuk/penyusutan |

---

## 3. Logo Tipografi Membentuk Buah (`pf`)

- **`assets/brand/pagefresh-logo-mark.svg`** — Huruf kecil geometris `p` (`#202124`) + `f` (`#1A73E8`) saling bertautan membentuk buah bulat + daun `#34A853`.
- **`assets/brand/pagefresh-logo-horizontal.svg`** — Mark `pf` + wordmark `"PageFresh"`.
- **`assets/brand/pagefresh-logo-mono.svg`** — Versi `#000000` murni khusus cetak struk thermal 58mm/80mm.
- **`assets/brand/pagefresh-logo-typo-fruit.jpg`** — Eksplorasi alternatif berbasis AI.

---

## 4. Tipografi

- **UI:** `Plus Jakarta Sans` (400, 500, 600, 700)
- **Struk Thermal:** `JetBrains Mono` (400, 500, 600)
- **Aturan Wajib:** `tabular-nums` pada seluruh harga (`Rp 28.000`), berat (`1,25 kg`), stok, dan laporan. Ukuran minimum teks `12sp`.

---

## 5. Navigasi Modern & Orientasi Fleksibel (`orientation: "default"`)

### A. HP Android Portrait (`< 768dp` — Gaya Katalog Produk Bersih)
- **Floating Pill Dock (`#202124`):** Melayang `12dp` di atas safe area bawah, radius `9999`, kapsul aktif `#1A73E8` (ikon + label), tab lain berupa ikon `#9AA0A6` bersih.
- **Layar 1 — Katalog Buah Minimalis:** Top bar `pf` + nama tenant & ikon sync/keranjang. Seksi horizontal **"Buah Segar Hari Ini"** (2 kartu studio `#F8F9FA` besar + 1 titik segar `#34A853`), dilanjutkan grid 2 kolom **"Semua Buah"** tanpa border.
- **Layar 2 — Atur Berat & Satuan Visual:** Header `< Atur Berat Mangga`, foto buah besar bersih di tengah-bawah, pil berat melayang (`0,25`, `0,5`, `1`, `2 kg`), pil satuan (`kg`, `pcs`, `ikat`, `dus`), dan CTA `#1A73E8` **`Tambah · Rp 35.000`**.
- **Layar 3 — Struk Siap:** Header `< Kembali ke Kasir`, judul tegas **`TRANSAKSI SELESAI`**, kartu struk thermal `58mm`/`80mm` sebagai bintang tengah, CTA penuh `#1A73E8` **`CETAK STRUK · Rp 77.000`**, link sekunder **`Bagikan WA · Backup GDrive >`**.
- **Layar 4 — Laporan & Cloud Bento:** Dark hero `#202124` untuk Omzet & Laba (`#34A853`), ubin `HPP`, `Penyusutan`, `Top 3 Buah`, dan ubin soft-blue `#E8F0FE` untuk **Backup Google Drive**.

### B. Tablet Kasir Landscape (`≥ 768dp` — Kiosk Split-View 3 Zona)
1. **Zona Kiri (`72dp`):** Floating `#202124` Vertical Navigation Rail (radius `24px`, logo `pf` di puncak, pil aktif `#1A73E8`).
2. **Zona Tengah (`#FFFFFF` murni):** Sapaan 2 baris tegas (*"Toko Buah Segar / Pilih buah hari ini"*), Grid Kategori Bento `2×3` borderless `#F8F9FA` radius `24px` (1 kategori unggulan `#1A73E8`), lalu seksi **`Populer`** 3 kolom cutout buah bersih (foto + nama + harga).
3. **Zona Kanan (`320–360dp`, `#F8F9FA` penuh vertikal):** Header **`Pesanan`** (*"Kasir · Tunai"*), daftar item ber-thumbnail mini di tengah dengan stepper **`-  1,25 kg  +`** (tombol `+` hijau `#34A853`), area bawah **`Total`** besar tabular + tombol squircle `24px` `#1A73E8` **`Bayar`**.

---

## 6. Fitur Opsional Shift & Nama Kasir

Dapat diaktifkan/nonaktifkan dari menu **Pengaturan → Shift & Nama Kasir**:
- **Daftar Kasir:** Tambah, ubah, atau nonaktifkan nama kasir (*mis. Admin, Kasir Pagi, Kasir Sore*).
- **Pill Shift Aktif:** Muncul ringkas di header Kasir (mis. `Pagi · Siti`). Ketuk untuk **Buka Shift** (pilih kasir, label shift `Pagi`/`Siang`/`Sore`/`Malam`, modal awal laci), **Catat Pengeluaran Kas Kecil** (plastik, es, parkir), atau **Tutup Shift** (hitung uang fisik vs uang seharusnya + selisih).
- **Struk & Laporan:** Nama kasir dan shift otomatis tercetak di struk thermal `58mm`/`80mm`, **Rekap Shift Thermal**, serta tersedia sebagai filter laporan penjualan.

