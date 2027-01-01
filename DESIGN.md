# Desain PageFresh

PageFresh memakai design system PageDev, sama seperti PageIce. Yang berbeda hanya warnanya: ungu manggis dan kuning mangga.

- Aturan lengkap: `design-system/PANDUAN.md` di folder utama PageDev. Dokumen lama di `docs/design-system/` tidak dipakai lagi.
- Warna, ukuran huruf, dan jarak: `src/tokens.json`, dibuat oleh `design-system/bangun.mjs` dari `tema/pagefresh.json`. Jangan diubah langsung.
- Komponen: `src/ui.tsx`, `src/gerak.tsx`, `src/layar.tsx`. Ikon: `src/ikon.ts` (Lucide, tambah di sini dulu).
- Isi setiap layar: `src/layar/`. Data dan perpindahan layar: `src/keadaan.tsx`.
- Ikon aplikasi: `assets/ikon/`, dibuat oleh `pagefresh-desain/ikon/buat.mjs`. Keranjang buah bercentang; bibir keranjangnya sama dengan tutup gelas PageIce. Logo lama di `assets/brand/` tidak dipakai lagi.

## Aturan singkat

1. Satu tombol utama per layar. Kuning hanya untuk menerima uang dan lanjut jualan.
2. Sasaran sentuh minimal 48, tombol 56, tombol utama 64. Tulisan terkecil 14.
3. Status selalu berupa kalimat, bukan warna saja.
4. Setiap layar data punya keadaan memuat, kosong, dan gagal.
5. Hapus, batal, dan ganti data selalu meminta kepastian dan menyebut akibatnya.
6. Sapaan "kamu", harga ditulis `Rp28.000`, berat ditulis `1,25 kg`.
7. Landscape: menu di kiri, pesanan dan tombol di panel kanan.
