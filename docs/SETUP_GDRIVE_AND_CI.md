# Panduan Setup Build APK (GitHub Actions) & Backup Google Drive — PageFresh

## 1. Informasi Kunci APK (Di Luar Repo Git)
File keystore tanda tangan release tersimpan di:
`D:\9-router\aplikasi-baru\keystore\pagefresh-release.keystore`
Ringkasan **Alias**, **Password**, **SHA-1**, dan **SHA-256** ada di:
`D:\9-router\aplikasi-baru\keystore\keystore-info.txt`

> **PENTING:** Jangan pernah menyalin atau meng-commit folder `keystore` ke dalam repositori Git/GitHub.

## 2. GitHub Repository Secrets (Untuk Build APK Bertanda Tangan)
Workflow `.github/workflows/build-apk.yml` membaca 4 secret berikut:
- `KEYSTORE_BASE64` — isi file `pagefresh-release.keystore` dalam format Base64 satu baris
- `KEYSTORE_PASSWORD` — password dari `keystore-info.txt`
- `KEY_ALIAS` — `pagefresh`
- `KEY_PASSWORD` — sama dengan `KEYSTORE_PASSWORD`

Hasil APK otomatis tersedia di tab **Actions → Build PageFresh Android APK → Artifacts (`PageFresh-v1.0.0-APK`)**.

## 3. Setup Google Drive Backup (Android OAuth Client ID)
1. Buka **Google Cloud Console** → buat proyek baru (mis. `PageFresh POS`).
2. Aktifkan **Google Drive API** di menu *APIs & Services → Library*.
3. Konfigurasi **OAuth Consent Screen** (External, tambahkan email Anda sebagai *Test User* bila masih mode Testing) dengan scope `https://www.googleapis.com/auth/drive.file`.
4. Di menu *Credentials → Create Credentials → OAuth client ID*:
   - Application type: **Android**
   - Package name: **`com.pagefresh.pos`**
   - SHA-1 certificate fingerprint: salin nilai `SHA-1` dari `D:\9-router\aplikasi-baru\keystore\keystore-info.txt`
5. Salin **Client ID** yang dibuat, lalu tempel di dalam aplikasi PageFresh: **Laporan & Pengaturan → Pengaturan → Backup Google Drive & Lokal → Google OAuth Android Client ID**.

> Selama OAuth Client ID belum diisi, fitur **Ekspor ZIP Lokal** & **Impor ZIP** tetap bisa digunakan 100% offline untuk mencadangkan database SQLite beserta seluruh foto produk.
