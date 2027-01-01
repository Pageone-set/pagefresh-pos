import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { angka, ribu, rp } from '../angka';
import { GambarBuah } from '../buah';
import { Denyut, Tekan } from '../gerak';
import { Delete } from '../ikon';
import { useKasir } from '../keadaan';
import { Layar } from '../layar';
import type { CartItem, Product, UnitType } from '../types/models';
import { Isian, J, Ket, Lembar, Pesan, Pil, R, s, T, Tombol, W } from '../ui';
import { formatNumberId, formatWeight, parseDecimalInput, resolveUnitPrice, sellUnits, toProductQty, unitFactor } from '../utils/format';

const TIMBANGAN = (u: UnitType) => u === 'kg' || u === 'ons';
const CEPAT: Record<string, [string, string][]> = {
  kg: [['¼', '0,25'], ['½', '0,5'], ['1', '1'], ['2', '2']], ons: [['1', '1'], ['2', '2'], ['5', '5'], ['7', '7']], lain: [['1', '1'], ['2', '2'], ['3', '3'], ['5', '5']],
};
const TUTS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'hapus'];

export function Timbang({ produk: p, item }: { produk: Product; item?: CartItem }) {
  const { simpanItem, kembali, keranjang } = useKasir();
  const [satuan, aturSatuan] = useState<UnitType>(item?.unit ?? p.unit);
  const [teks, aturTeks] = useState(item ? formatNumberId(item.qty, 3) : TIMBANGAN(p.unit) ? '' : '1');
  const [segar, aturSegar] = useState(true); // angka awal diganti oleh ketukan pertama
  const [grosir, aturGrosir] = useState(Boolean(item?.isWholesale && !resolveUnitPrice(p, item.qty, false, item.unit).isWholesale)); // hanya grosir yang dipilih sendiri
  const [diskon, aturDiskon] = useState(item?.discountAmount ? ribu(item.discountAmount) : ''), [catatan, aturCatatan] = useState(item?.note ?? '');
  const [lain, aturLain] = useState(false);

  const jumlah = parseDecimalInput(teks), { unitPrice, isWholesale } = resolveUnitPrice(p, jumlah, grosir, satuan);
  const otomatis = resolveUnitPrice(p, jumlah, false, satuan).isWholesale;
  const kotor = Math.round(jumlah * unitPrice), potong = Math.min(angka(diskon), kotor), faktor = unitFactor(satuan, p.unit);
  const dipesan = keranjang.reduce((t, i) => (i.product.id === p.id && i.key !== item?.key ? t + toProductQty(i.qty, i.unit, p.unit) : t), 0);
  const kurang = jumlah > 0 && toProductQty(jumlah, satuan, p.unit) + dipesan > p.stock;
  const satuanJual = sellUnits(p.unit);

  const ketuk = (t: string) => {
    if (t === 'hapus') { aturTeks(segar ? '' : teks.slice(0, -1)); aturSegar(false); return; }
    const awal = segar ? '' : teks;
    if (t === ',' && (!TIMBANGAN(satuan) || awal.includes(','))) return;
    const baru = t === ',' ? `${awal || '0'},` : awal === '0' ? t : awal + t;
    if (/,\d{4}/.test(baru) || baru.replace(/,.*/, '').length > 4) return;
    aturTeks(baru); aturSegar(false);
  };
  const simpan = () => {
    simpanItem({ product: p, unit: satuan, qty: jumlah, isWholesale, unitPrice, discountAmount: potong, note: catatan.trim() }, item?.key);
    kembali();
  };

  return (
    <Layar kembali judul={p.name} bawah={<>
      <View style={g.tuts}>{TUTS.map((t) => (
        <Tekan key={t} kecil={0.94} onPress={() => ketuk(t)} disabled={t === ',' && !TIMBANGAN(satuan)} accessibilityRole="button" accessibilityLabel={t === 'hapus' ? 'Hapus angka' : t === ',' ? 'Koma' : t}
          style={(d) => [g.tut, d && { backgroundColor: W.garis }, t === ',' && !TIMBANGAN(satuan) && { opacity: 0.35 }]}>
          {t === 'hapus' ? <Delete color={W.teks} size={24} /> : <T gaya="judul" tebal={700}>{t}</T>}
        </Tekan>
      ))}</View>
      <Tombol besar mati={jumlah <= 0} teks={jumlah <= 0 ? (TIMBANGAN(satuan) ? 'Isi beratnya dulu' : 'Isi jumlahnya dulu') : item ? 'Simpan' : 'Tambah'} teksKanan={jumlah > 0 ? rp(kotor - potong) : undefined} onPress={simpan} />
    </>}>
      <View style={g.atas}>
        <GambarBuah nama={p.name} warna={p.accentColor} foto={p.photoUri} ukuran={76} />
        <View style={s.penuh}>
          <View style={g.berat} accessible accessibilityLiveRegion="polite" accessibilityLabel={`${teks || '0'} ${satuan}`}>
            <Denyut nilai={jumlah} dari={1.04}><T gaya="raksasa" warna={teks ? W.teks : W.garisInput} numberOfLines={1} adjustsFontSizeToFit>{teks || '0'}</T></Denyut><T gaya="judul">{satuan}</T>
          </View>
          <Ket>{rp(unitPrice)}/{satuan}{isWholesale ? ', harga grosir' : ''}{potong ? `, diskon ${rp(potong)}` : ''}</Ket>
        </View>
      </View>
      {kurang ? <Pesan jenis="awas">{`Stok tercatat tinggal ${formatWeight(Math.max(0, p.stock - dipesan), p.unit)}. Penjualan tetap bisa dilanjutkan.`}</Pesan> : null}
      <View style={g.cepat}>{(CEPAT[satuan] ?? CEPAT.lain).map(([label, nilai]) => (
        <Tekan key={label} onPress={() => { aturTeks(nilai); aturSegar(true); }} accessibilityRole="button" accessibilityLabel={`${nilai} ${satuan}`} style={[g.pilihan, teks === nilai && g.terpilih]}>
          <T gaya="subjudul" tebal={800} warna={teks === nilai ? W.teksPadaAksi : W.aksi}>{label}</T>
        </Tekan>
      ))}</View>
      <View style={g.pils}>
        {satuanJual.length > 1 && satuanJual.map((u) => <Pil key={u} teks={u} pilih={u === satuan} onPress={() => { if (u !== satuan) { aturSatuan(u); aturTeks(''); aturGrosir(false); } }} />)}
        <Pil teks={potong || catatan ? 'Diskon, catatan ✓' : 'Diskon, catatan'} onPress={() => aturLain(true)} />
      </View>
      {p.priceWholesale > 0 && (otomatis ? <Ket>Harga grosir dipakai otomatis mulai {formatWeight(p.wholesaleMinQty, p.unit)}.</Ket> : <>
        <View style={g.pils}>
          <Pil teks={`Eceran ${rp(p.priceRetail * faktor)}`} pilih={!isWholesale} onPress={() => aturGrosir(false)} />
          <Pil teks={`Grosir ${rp(p.priceWholesale * faktor)}`} pilih={isWholesale} onPress={() => aturGrosir(true)} />
        </View>
        {p.wholesaleMinQty > 0 && <Ket>Mulai {formatWeight(p.wholesaleMinQty, p.unit)} otomatis harga grosir.</Ket>}
      </>)}
      <Lembar buka={lain} tutup={() => aturLain(false)} judul="Diskon dan catatan">
        <Isian uang label="Diskon untuk buah ini" nilai={diskon} ubah={aturDiskon} contoh="0" />
        <Isian label="Catatan" nilai={catatan} ubah={aturCatatan} contoh="Pilih yang matang" ket="Ikut tercetak di struk. Boleh kosong." />
        <Tombol teks="Pakai" onPress={() => aturLain(false)} />
      </Lembar>
    </Layar>
  );
}

const g = StyleSheet.create({
  atas: { flexDirection: 'row', alignItems: 'center', gap: J[4] }, berat: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  cepat: { flexDirection: 'row', gap: J[2] }, pilihan: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: R.m, backgroundColor: W.terpilih }, terpilih: { backgroundColor: W.aksi },
  pils: { flexDirection: 'row', flexWrap: 'wrap', gap: J[2] },
  tuts: { flexDirection: 'row', flexWrap: 'wrap', gap: J[2] }, tut: { flexGrow: 1, flexBasis: '30%', minHeight: 54, alignItems: 'center', justifyContent: 'center', borderRadius: R.m, backgroundColor: W.permukaanTekan },
});
