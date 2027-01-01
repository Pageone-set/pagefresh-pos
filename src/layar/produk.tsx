import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { angka, ribu, rp } from '../angka';
import { GambarBuah } from '../buah';
import { listStockMovements, recordStockMovement, saveProduct } from '../db/database';
import { pilihFoto, simpanFoto } from '../foto';
import { Camera, ChevronRight, History, Images, Package, PackagePlus, Pencil, Plus, Trash2 } from '../ikon';
import { pesanGalat, useBaca, useKasir } from '../keadaan';
import { BarisSakelar, Layar } from '../layar';
import type { Product, StockMovement, UnitType } from '../types/models';
import { Baris, Cari, Daftar, Isian, J, Ket, Kosong, Lembar, Pesan, Pil, s, T, Tautan, Tombol, W } from '../ui';
import { formatDateTimeId, formatNumberId, formatWeight, parseDecimalInput } from '../utils/format';

const SATUAN: UnitType[] = ['kg', 'ons', 'pcs', 'ikat', 'pak', 'dus'];
const WARNA = ['#F5A81C', '#D0342C', '#F58220', '#4E8B3A', '#5B2E83', '#B9803F'];

export function Produk() {
  const { produk, buka, segarkan, beriKabar } = useKasir();
  const [kata, aturKata] = useState(''), [pilih, aturPilih] = useState<Product | null>(null), [jenis, aturJenis] = useState<'restock' | 'waste' | null>(null);
  const [jumlah, aturJumlah] = useState(''), [ket, aturKet] = useState(''), [salah, aturSalah] = useState(''), [sibuk, aturSibuk] = useState(false);
  const cari = kata.trim().toLowerCase(), tampil = produk.filter((p) => p.name.toLowerCase().includes(cari));
  const tipis = produk.filter((p) => p.stock <= p.lowStockThreshold);
  const tutup = () => { aturPilih(null); aturJenis(null); aturJumlah(''); aturKet(''); aturSalah(''); };
  const simpan = async () => {
    const n = parseDecimalInput(jumlah);
    if (!pilih || !jenis) return;
    if (n <= 0) { aturSalah('Isi jumlahnya.'); return; }
    if (jenis === 'waste' && n > pilih.stock) { aturSalah(`Stok tercatat hanya ${formatWeight(pilih.stock, pilih.unit)}.`); return; }
    aturSibuk(true);
    try {
      await recordStockMovement({ productId: pilih.id, type: jenis, qty: n, costValue: Math.round(n * pilih.costPrice), note: ket.trim() || (jenis === 'waste' ? 'Buah busuk' : 'Stok masuk') });
      await segarkan(); tutup(); beriKabar(jenis === 'waste' ? 'Buah busuk dicatat' : 'Stok ditambah');
    } catch { aturSalah('Belum tersimpan. Coba lagi.'); } finally { aturSibuk(false); }
  };
  const baru = <Pil teks="Tambah" pilih onPress={() => buka({ nama: 'ubah' })} />;
  if (!produk.length) return <Layar tab judul="Produk"><Kosong Ikon={Package} judul="Belum ada produk" ket="Tambahkan buah pertama untuk mulai jualan."><Tombol Ikon={Plus} teks="Tambah produk" onPress={() => buka({ nama: 'ubah' })} /></Kosong></Layar>;
  return (
    <Layar tab judul="Produk" kanan={baru} atas={<Cari label="Cari buah" nilai={kata} ubah={aturKata} />}>
      {tipis.length > 0 && !cari && <Pesan jenis="awas">{`Stok menipis: ${tipis.slice(0, 3).map((p) => `${p.name} ${formatWeight(p.stock, p.unit)}`).join(', ')}${tipis.length > 3 ? `, dan ${tipis.length - 3} lainnya` : ''}`}</Pesan>}
      {tampil.length ? <Daftar>{tampil.map((p, i) => (
        <Baris key={p.id} atas={i === 0} onPress={() => aturPilih(p)} kiri={<GambarBuah nama={p.name} warna={p.accentColor} foto={p.photoUri} ukuran={44} />}
          judul={p.name} ket={`${rp(p.priceRetail)}/${p.unit}\nStok ${formatWeight(p.stock, p.unit)}${p.stock <= 0 ? ', habis' : p.stock <= p.lowStockThreshold ? ', menipis' : ''}`} kanan={<ChevronRight color={W.teksKedua} />} />
      ))}</Daftar> : <Kosong judul="Buah tidak ditemukan" ket={`Tidak ada buah bernama “${kata.trim()}”.`}><Tautan teks="Lihat semua buah" onPress={() => aturKata('')} /></Kosong>}
      {!cari && <Daftar><Baris atas kiri={<History color={W.teksKedua} />} judul="Riwayat stok" kanan={<ChevronRight color={W.teksKedua} />} onPress={() => buka({ nama: 'mutasi' })} /></Daftar>}
      <Lembar buka={pilih !== null} tutup={tutup} judul={jenis === 'restock' ? 'Stok masuk' : jenis === 'waste' ? 'Catat buah busuk' : pilih?.name ?? ''}>
        {pilih && !jenis && <>
          <Ket>Stok {formatWeight(pilih.stock, pilih.unit)}. Modal {rp(pilih.costPrice)}/{pilih.unit}.</Ket>
          <Tombol Ikon={PackagePlus} teks="Stok masuk" onPress={() => aturJenis('restock')} />
          <Tombol jenis="garis" Ikon={Trash2} teks="Buah busuk" onPress={() => aturJenis('waste')} />
          <Tombol jenis="garis" Ikon={Pencil} teks="Ubah produk" onPress={() => { const p = pilih; tutup(); buka({ nama: 'ubah', produk: p }); }} />
        </>}
        {pilih && jenis && <>
          <Ket>{pilih.name}, stok sekarang {formatWeight(pilih.stock, pilih.unit)}.</Ket>
          <IsianJumlah fokus label={`Jumlah (${pilih.unit})`} nilai={jumlah} ubah={(v) => { aturJumlah(v); aturSalah(''); }} contoh="2,5" salah={salah} />
          <Isian label="Catatan" nilai={ket} ubah={aturKet} contoh={jenis === 'waste' ? 'Terlalu matang' : 'Dari Pasar Induk'} ket="Boleh kosong." />
          <Tombol mati={sibuk} teks={jenis === 'waste' ? 'Catat buah busuk' : 'Tambah stok'} onPress={simpan} />
        </>}
      </Lembar>
    </Layar>
  );
}

// Angka dengan koma, misalnya 2,5.
const IsianJumlah = ({ ubah, ...p }: { label: string; nilai: string; ubah: (v: string) => void; contoh?: string; ket?: string; salah?: string; fokus?: boolean }) => (
  <Isian {...p} desimal maks={9} ubah={(v) => ubah(v.replace(/\./g, ',').replace(/[^\d,]/g, '').replace(/(,.*),/g, '$1'))} />
);

const ARTI: Record<StockMovement['type'], string> = { restock: 'Stok masuk', waste: 'Buah busuk', sale: 'Terjual', void_restore: 'Nota dibatalkan', adjustment: 'Diubah' };
export function Mutasi() {
  const { produk } = useKasir();
  const { isi, gagal, ulang } = useBaca(useCallback(() => listStockMovements(100), []));
  return (
    <Layar kembali judul="Riwayat stok">
      {gagal ? <><Pesan>Riwayat belum terbaca.</Pesan><Tombol jenis="garis" teks="Coba lagi" onPress={ulang} /></> : !isi ? null : isi.length ? (
        <Daftar>{isi.map((m, i) => <Baris key={m.id} atas={i === 0} judul={m.productName ?? 'Produk dihapus'} ket={`${ARTI[m.type]}, ${formatDateTimeId(m.createdAt).replace(' · ', ', ')}${m.note && m.note !== ARTI[m.type] && m.type !== 'sale' && m.type !== 'void_restore' ? `\n${m.note}` : ''}`}
          kanan={<T tebal={800} warna={m.qtyDelta < 0 ? W.bahaya : W.berhasil}>{m.qtyDelta > 0 ? '+' : ''}{formatWeight(m.qtyDelta, m.unit ?? produk.find((p) => p.id === m.productId)?.unit ?? 'kg')}</T>} />)}</Daftar>
      ) : <Kosong Ikon={History} judul="Belum ada perubahan stok" ket="Stok masuk, penjualan, dan buah busuk tercatat di sini." />}
    </Layar>
  );
}

export function Ubah({ produk: p }: { produk?: Product }) {
  const { kategori, segarkan, kembali, beriKabar } = useKasir();
  const des = (n?: number) => (n ? formatNumberId(n, 3) : '');
  const [nama, aturNama] = useState(p?.name ?? ''), [kat, aturKat] = useState(p?.categoryId ?? kategori[0]?.id ?? 1), [satuan, aturSatuan] = useState<UnitType>(p?.unit ?? 'kg');
  const [harga, aturHarga] = useState(p ? ribu(p.priceRetail) : ''), [modal, aturModal] = useState(p?.costPrice ? ribu(p.costPrice) : ''), [grosir, aturGrosir] = useState(p?.priceWholesale ? ribu(p.priceWholesale) : ''), [minimal, aturMinimal] = useState(des(p?.wholesaleMinQty));
  const [stok, aturStok] = useState(des(p?.stock)), [batas, aturBatas] = useState(p ? des(p.lowStockThreshold) : '3'), [foto, aturFoto] = useState<string | null>(p?.photoUri ?? null), [atas, aturAtas] = useState(p?.isPopular ?? false);
  const [salah, aturSalah] = useState<{ nama?: string; harga?: string; grosir?: string }>({}), [sibuk, aturSibuk] = useState(false);
  const ambil = (dari: 'kamera' | 'galeri') => { pilihFoto(dari).then((u) => { if (u) aturFoto(u); }, (e) => beriKabar(pesanGalat(e, 'Foto belum terbuka.'), 'bahaya')); };
  const simpan = async () => {
    const galat = { nama: nama.trim() ? undefined : 'Isi nama buahnya.', harga: angka(harga) ? undefined : 'Isi harga jualnya.', grosir: angka(grosir) && angka(grosir) > angka(harga) ? 'Harga grosir lebih mahal dari harga jual.' : undefined };
    aturSalah(galat);
    if (galat.nama || galat.harga || galat.grosir) { beriKabar(galat.nama ?? galat.harga ?? galat.grosir ?? '', 'bahaya'); return; }
    aturSibuk(true);
    try {
      await saveProduct({
        id: p?.id, categoryId: kat, name: nama, unit: satuan, priceRetail: angka(harga), costPrice: angka(modal), priceWholesale: angka(grosir), wholesaleMinQty: parseDecimalInput(minimal), stock: parseDecimalInput(stok),
        lowStockThreshold: parseDecimalInput(batas), photoUri: await simpanFoto(foto), accentColor: p?.accentColor ?? WARNA[nama.length % WARNA.length], isPopular: atas, isActive: true,
      });
      await segarkan(); beriKabar(p ? 'Produk diubah' : 'Produk ditambah'); kembali();
    } catch { beriKabar('Produk belum tersimpan. Coba lagi.', 'bahaya'); aturSibuk(false); }
  };
  return (
    <Layar kembali judul={p ? 'Ubah produk' : 'Tambah produk'} bawah={<Tombol besar mati={sibuk} teks="Simpan produk" onPress={simpan} />}>
      <View style={g.foto}><GambarBuah nama={nama} warna={p?.accentColor ?? WARNA[0]} foto={foto} ukuran={72} />
        <View style={[g.pils, s.penuh]}><Tombol jenis="garis" Ikon={Camera} teks="Foto" onPress={() => ambil('kamera')} style={g.ambil} /><Tombol jenis="garis" Ikon={Images} teks="Galeri" onPress={() => ambil('galeri')} style={g.ambil} />{foto ? <Tautan teks="Hapus foto" onPress={() => aturFoto(null)} /> : null}</View></View>
      <Isian label="Nama buah" nilai={nama} ubah={(v) => { aturNama(v); aturSalah({ ...salah, nama: undefined }); }} contoh="Mangga Harum Manis" salah={salah.nama} ket={foto ? undefined : 'Gambarnya mengikuti nama buah.'} />
      <T tebal={700}>Dijual per</T><View style={g.pils}>{SATUAN.map((u) => <Pil key={u} teks={u} pilih={u === satuan} onPress={() => aturSatuan(u)} />)}</View>
      <Isian uang label={`Harga jual per ${satuan}`} nilai={harga} ubah={(v) => { aturHarga(v); aturSalah({ ...salah, harga: undefined, grosir: undefined }); }} contoh="28.000" salah={salah.harga} />
      <Isian uang label={`Harga modal per ${satuan}`} nilai={modal} ubah={aturModal} contoh="19.000" ket="Dipakai untuk menghitung untung." />
      <IsianJumlah label={`Stok sekarang (${satuan})`} nilai={stok} ubah={aturStok} contoh="10" />
      <IsianJumlah label={`Beri tahu saat stok tinggal (${satuan})`} nilai={batas} ubah={aturBatas} contoh="3" />
      <T tebal={700}>Kategori</T><View style={g.pils}>{kategori.map((k) => <Pil key={k.id} teks={k.name} pilih={k.id === kat} onPress={() => aturKat(k.id)} />)}</View>
      <T gaya="subjudul" style={{ marginTop: J[3] }}>Harga grosir</T>
      <Isian uang label={`Harga grosir per ${satuan}`} nilai={grosir} ubah={(v) => { aturGrosir(v); aturSalah({ ...salah, grosir: undefined }); }} contoh="24.000" salah={salah.grosir} ket="Boleh kosong." />
      {angka(grosir) > 0 && <IsianJumlah label={`Mulai dari (${satuan})`} nilai={minimal} ubah={aturMinimal} contoh="5" ket="Harga grosir dipakai otomatis mulai jumlah ini." />}
      <Daftar><BarisSakelar atas judul="Tampilkan paling atas" ket="Untuk buah yang paling sering dijual." nilai={atas} ubah={aturAtas} /></Daftar>
    </Layar>
  );
}

const g = StyleSheet.create({ pils: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: J[2] }, foto: { ...s.dua, alignItems: 'center', gap: J[3] }, ambil: { flexGrow: 1, paddingHorizontal: J[3] } });
