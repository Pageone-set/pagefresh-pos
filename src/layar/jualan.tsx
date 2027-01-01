import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rp } from '../angka';
import { GambarBuah } from '../buah';
import { Denyut, Tekan } from '../gerak';
import { Package, ShoppingBasket, Trash2 } from '../ikon';
import { useKasir } from '../keadaan';
import { Layar, useSamping } from '../layar';
import { lebarKartu, tablet } from '../tata';
import type { CartItem, Product } from '../types/models';
import { Cari, J, Ket, Kosong, Lembar, Pil, R, s, T, Tautan, Tombol, W } from '../ui';
import { calcCartItemTotal, formatWeight, toProductQty } from '../utils/format';

function Kartu({ p, jumlah, lebar, gambar }: { p: Product; jumlah: number; lebar: number; gambar: number }) {
  const { buka } = useKasir();
  const habis = p.stock <= 0, tipis = !habis && p.stock <= p.lowStockThreshold;
  const ketStok = habis ? 'Stok habis' : tipis ? `Sisa ${formatWeight(p.stock, p.unit)}` : '';
  return (
    <Tekan onPress={() => buka({ nama: 'timbang', produk: p })} accessibilityRole="button"
      accessibilityLabel={`${p.name}, ${rp(p.priceRetail)} per ${p.unit}${ketStok ? `, ${ketStok}` : ''}${jumlah ? `, ${formatWeight(jumlah, p.unit)} dipilih` : ''}`}
      style={(ditekan) => [g.kartu, { width: lebar }, jumlah > 0 && g.pilih, ditekan && { backgroundColor: W.permukaanTekan }]}>
      <View style={g.gambar}><GambarBuah nama={p.name} warna={p.accentColor} foto={p.photoUri} ukuran={gambar} pudar={habis} /></View>
      <T tebal={700} numberOfLines={2}>{p.name}</T>
      <View style={g.harga}>
        <T tebal={800}>{rp(p.priceRetail)}<Ket>/{p.unit}</Ket></T>
        {ketStok ? <T gaya="kecil" tebal={700} warna={habis ? W.bahaya : W.awas}>{ketStok}</T> : null}
      </View>
      {jumlah > 0 && <Denyut nilai={jumlah} muncul dari={1.2} style={g.lencana}><T gaya="kecil" tebal={800} warna={W.teksPadaAksi}>{formatWeight(jumlah, p.unit)}</T></Denyut>}
    </Tekan>
  );
}

// Ketuk baris untuk mengubah, ketuk ikon untuk menghapus.
function Pesanan({ item, setelah }: { item: CartItem[]; setelah?: () => void }) {
  const { buka, hapusItem } = useKasir();
  return (
    <View>
      {item.map((i, n) => (
        <View key={i.key} style={[g.pesan, n > 0 && g.batas]}>
          <Tekan kecil={0.98} style={g.ubah} accessibilityRole="button" accessibilityLabel={`Ubah ${i.product.name}, ${formatWeight(i.qty, i.unit)}, ${rp(calcCartItemTotal(i))}`}
            onPress={() => { setelah?.(); buka({ nama: 'timbang', produk: i.product, item: i }); }}>
            <GambarBuah nama={i.product.name} warna={i.product.accentColor} foto={i.product.photoUri} ukuran={36} />
            <View style={s.penuh}>
              <T tebal={700} numberOfLines={2}>{i.product.name}</T>
              <Ket>{formatWeight(i.qty, i.unit)}{i.isWholesale ? ', grosir' : ''}{i.discountAmount ? `, diskon ${rp(i.discountAmount)}` : ''}</Ket>
              <T tebal={800}>{rp(calcCartItemTotal(i))}</T>
            </View>
          </Tekan>
          <Tekan kecil={0.85} onPress={() => hapusItem(i.key)} accessibilityRole="button" accessibilityLabel={`Hapus ${i.product.name}`} style={g.hapus}><Trash2 color={W.teksKedua} size={20} /></Tekan>
        </View>
      ))}
    </View>
  );
}

export function Jualan() {
  const { toko, shift, kategori, produk, keranjang, nota, buka } = useKasir();
  const [kata, aturKata] = useState(''), [pilihan, aturPilihan] = useState<number | null>(null), [lihat, aturLihat] = useState(false);
  const { width, height } = useWindowDimensions(), tepi = useSafeAreaInsets(), samping = useSamping();
  const lebar = lebarKartu(width, height, tepi), gambar = samping && height < 520 ? 48 : tablet(width, height) ? 88 : 72;
  const cari = kata.trim().toLowerCase();
  const tampil = produk.filter((p) => (pilihan === null || p.categoryId === pilihan) && p.name.toLowerCase().includes(cari))
    .sort((a, b) => Number(b.isPopular) - Number(a.isPopular));
  const total = keranjang.reduce((t, i) => t + calcCartItemTotal(i), 0), n = keranjang.length;
  const jumlah = (id: number) => keranjang.reduce((t, i) => (i.product.id === id ? t + toProductQty(i.qty, i.unit, i.product.unit) : t), 0);
  const parkir = nota.filter((t) => t.status === 'hold').length;
  const dipakai = kategori.filter((k) => produk.some((p) => p.categoryId === k.id));
  const bayar = () => buka({ nama: 'bayar' });
  const ketShift = toko.shiftEnabled ? (
    <Tekan kecil={0.98} onPress={() => buka({ nama: 'shift' })} accessibilityRole="button" style={[g.shift, !shift && g.shiftTutup]}>
      <T gaya="kecil" tebal={700} warna={shift ? W.teksKedua : W.awas} style={s.penuh}>{shift ? `Shift ${shift.label}, kasir ${shift.cashierName}` : 'Shift belum dibuka'}</T>
      <T gaya="kecil" tebal={700} warna={W.tautan}>{shift ? 'Kelola' : 'Buka shift'}</T>
    </Tekan>
  ) : null;

  return (
    <Layar tab lebar judul={samping ? undefined : toko.tenantName}
      atas={<>
        {samping ? null : ketShift}
        <View style={s.dua}><View style={s.penuh}><Cari label="Cari buah" nilai={kata} ubah={aturKata} /></View>{parkir > 0 && <Pil teks={`${parkir} parkir`} onPress={() => buka({ nama: 'riwayat', saring: 'parkir' })} />}</View>
        {dipakai.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={g.gulir} contentContainerStyle={g.pils}>
            <Pil teks="Semua" pilih={pilihan === null} onPress={() => aturPilihan(null)} />
            {dipakai.map((k) => <Pil key={k.id} teks={k.name} pilih={pilihan === k.id} onPress={() => aturPilihan(pilihan === k.id ? null : k.id)} />)}
          </ScrollView>
        )}
      </>}
      panel={<><T gaya="subjudul" tebal={800} numberOfLines={2} accessibilityRole="header">{toko.tenantName}</T>{ketShift}
        {n ? <Pesanan item={keranjang} /> : <View style={g.panelKosong}><ShoppingBasket color={W.teksKedua} size={32} /><Ket tengah>Ketuk buah untuk mulai.</Ket></View>}</>}
      bawah={samping ? <>
        <View style={g.total}><Ket style={s.penuh}>Total</Ket><Denyut nilai={total} dari={1.1}><T gaya="judul">{rp(total)}</T></Denyut></View>
        <Tombol jenis="sorot" mati={!n} teks="Bayar" onPress={bayar} />
      </> : n ? (
        <View style={s.dua}>
          <Tekan onPress={() => aturLihat(true)} accessibilityRole="button" accessibilityLabel={`Lihat pesanan, ${n} barang`} style={g.keranjang}>
            <ShoppingBasket color={W.aksi} size={22} /><Denyut nilai={n} dari={1.3}><T gaya="subjudul" tebal={800} warna={W.aksi}>{n}</T></Denyut>
          </Tekan>
          <Tombol besar jenis="sorot" teks="Bayar" teksKanan={rp(total)} onPress={bayar} style={s.penuh} />
        </View>
      ) : undefined}>
      {tampil.length ? <View style={g.rak}>{tampil.map((p) => <Kartu key={p.id} p={p} jumlah={jumlah(p.id)} lebar={lebar} gambar={gambar} />)}</View>
        : produk.length ? <Kosong Ikon={ShoppingBasket} judul="Buah tidak ditemukan" ket={cari ? `Tidak ada buah bernama “${kata.trim()}”.` : 'Belum ada buah di kategori ini.'}><Tautan teks="Lihat semua buah" onPress={() => { aturKata(''); aturPilihan(null); }} /></Kosong>
          : <Kosong Ikon={Package} judul="Belum ada produk" ket="Tambahkan buah pertama untuk mulai jualan."><Tombol teks="Tambah produk" onPress={() => buka({ nama: 'ubah' })} /></Kosong>}
      <Lembar buka={lihat && n > 0} tutup={() => aturLihat(false)} judul="Pesanan">
        <Pesanan item={keranjang} setelah={() => aturLihat(false)} />
        <Tombol besar jenis="sorot" teks="Bayar" teksKanan={rp(total)} onPress={() => { aturLihat(false); bayar(); }} />
      </Lembar>
    </Layar>
  );
}

const g = StyleSheet.create({
  rak: { flexDirection: 'row', flexWrap: 'wrap', gap: J[3] }, gulir: { marginHorizontal: -J[4], flexGrow: 0 }, pils: { gap: J[2], paddingHorizontal: J[4] },
  kartu: { padding: J[3], gap: J[1], borderRadius: R.l, borderWidth: 2, borderColor: W.permukaan, backgroundColor: W.permukaan },
  pilih: { borderColor: W.aksi, backgroundColor: W.terpilih }, gambar: { paddingTop: J[1], paddingBottom: J[1] },
  harga: { flexGrow: 1, justifyContent: 'flex-end' },
  lencana: { position: 'absolute', right: J[2], top: J[2], paddingHorizontal: 10, paddingVertical: J[1], borderRadius: 99, backgroundColor: W.aksi },
  shift: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: J[2] }, shiftTutup: { paddingHorizontal: J[3], borderRadius: R.s, backgroundColor: W.awasLatar },
  keranjang: { minWidth: 76, minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: R.m, borderWidth: 2, borderColor: W.aksi, backgroundColor: W.latar },
  pesan: { flexDirection: 'row', alignItems: 'center' }, batas: { borderTopWidth: 1, borderTopColor: W.garis },
  ubah: { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: J[3], paddingVertical: J[2] }, hapus: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  panelKosong: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: J[2], minHeight: 90 }, total: { flexDirection: 'row', alignItems: 'center' },
});
