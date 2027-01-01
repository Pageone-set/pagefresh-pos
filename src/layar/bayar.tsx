import { useRef, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { adaAngka, angka, ribu, rp } from '../angka';
import { Tekan } from '../gerak';
import { ChevronRight, Landmark, NotebookPen, Percent, QrCode } from '../ikon';
import { useKasir, type Bayar as Isi } from '../keadaan';
import { BarisSakelar, Layar } from '../layar';
import { Baris, Daftar, Isian, J, Ket, Lembar, Pesan, R, s, T, Tombol, W } from '../ui';
import { calcCartItemTotal, calcRounding, cashSuggestions, formatWeight } from '../utils/format';

type Buka = 'lain' | 'qris' | 'transfer' | 'kasbon' | 'parkir' | 'diskon' | null;

export function Bayar() {
  const { toko, keranjang, bayar, buka: pindah } = useKasir();
  const [buka, aturBuka] = useState<Buka>(null), [uang, aturUang] = useState(''), [nama, aturNama] = useState(''), [salah, aturSalah] = useState('');
  const [diskon, aturDiskon] = useState(''), [bulat, aturBulat] = useState(toko.roundingEnabled), [catatan, aturCatatan] = useState('');
  const [sibuk, aturSibuk] = useState(false), [gagal, aturGagal] = useState(false);
  const jalan = useRef(false), { height } = useWindowDimensions();

  const kotor = keranjang.reduce((t, i) => t + calcCartItemTotal(i), 0), potong = Math.min(angka(diskon), kotor);
  const { roundedTotal: total, roundingDelta } = calcRounding(kotor - potong, bulat, toko.roundingStep);
  const rincian = [potong ? `diskon ${rp(potong)}` : '', roundingDelta ? `pembulatan ${rp(roundingDelta)}` : ''].filter(Boolean).join(', ');

  const catat = async (b: Pick<Isi, 'paymentMethod' | 'parkir'>, diterima: number) => {
    if (jalan.current) return; // ketukan ganda tidak membuat dua nota
    jalan.current = true; aturSibuk(true); aturGagal(false);
    try {
      await bayar({ ...b, paidAmount: diterima, discountAmount: potong, roundingAmount: roundingDelta, customerName: nama.trim(), notes: catatan.trim() });
    } catch { aturBuka(null); aturGagal(true); aturSibuk(false); jalan.current = false; }
  };
  const tampil = (b: Buka) => { aturSalah(''); aturUang(''); aturBuka(b); };
  const tutup = () => aturBuka(null);
  const hitungLain = () => { const n = angka(uang); if (!adaAngka(uang) || n < total) aturSalah(`Kurang ${rp(total - n)} dari total.`); else void catat({ paymentMethod: 'tunai' }, n); };
  const kasbon = () => { if (!nama.trim()) aturSalah('Isi nama supaya kasbonnya bisa ditagih.'); else void catat({ paymentMethod: 'kasbon' }, 0); };
  const ubahNama = (v: string) => { aturNama(v); aturSalah(''); };

  return (
    <Layar kembali judul="Bayar" bawah={<Tombol jenis="garis" mati={sibuk} teks="Parkir dulu" onPress={() => tampil('parkir')} />}>
      <View>
        <T gaya="raksasa" adjustsFontSizeToFit numberOfLines={1}>{rp(total)}</T>
        <Ket>{keranjang.map((i) => `${formatWeight(i.qty, i.unit)} ${i.product.name}`).join(', ')}</Ket>
        {rincian ? <Ket>Termasuk {rincian}</Ket> : null}
      </View>
      {gagal && <Pesan>Nota belum tersimpan. Coba lagi.</Pesan>}
      <T gaya="subjudul" style={g.bagian}>Uang yang diterima</T>
      <Tombol besar jenis="sorot" mati={sibuk} teks="Uang pas" onPress={() => catat({ paymentMethod: 'tunai' }, total)} />
      <View style={g.grid}>
        {cashSuggestions(total).map((n) => <Tombol key={n} besar jenis="garis" mati={sibuk} teks={rp(n)} onPress={() => catat({ paymentMethod: 'tunai' }, n)} style={g.sel} />)}
        <Tombol besar jenis="garis" mati={sibuk} teks="Jumlah lain" onPress={() => tampil('lain')} style={g.sel} />
      </View>
      <T gaya="subjudul" style={g.bagian}>Cara lain</T>
      <View style={s.dua}>{([['qris', 'QRIS', QrCode], ['transfer', 'Transfer', Landmark], ['kasbon', 'Kasbon', NotebookPen]] as const).map(([k, t, Ikon]) => (
        <Tekan key={k} disabled={sibuk} onPress={() => tampil(k)} accessibilityRole="button" accessibilityLabel={t} style={(d) => [g.cara, d && { backgroundColor: W.permukaanTekan }]}><Ikon color={W.aksi} size={24} /><T gaya="kecil" tebal={700}>{t}</T></Tekan>
      ))}</View>
      <Daftar><Baris atas kiri={<Percent color={W.teksKedua} />} judul="Diskon dan catatan nota" ket={rincian || catatan ? [rincian, catatan].filter(Boolean).join(', ') : undefined} kanan={<ChevronRight color={W.teksKedua} />} onPress={() => tampil('diskon')} /></Daftar>

      <Lembar buka={buka === 'lain'} tutup={tutup} judul="Uang yang diterima">
        <Isian uang fokus label="Jumlah" nilai={uang} ubah={(v) => { aturUang(v); aturSalah(''); }} contoh={ribu(total)} salah={salah} ket={`Total ${rp(total)}`} />
        <Tombol mati={sibuk} teks="Hitung kembalian" onPress={hitungLain} />
      </Lembar>
      <Lembar buka={buka === 'qris'} tutup={tutup} judul={rp(total)}>
        {toko.qrisImageUri ? <Image source={{ uri: toko.qrisImageUri }} accessibilityLabel="QRIS toko" resizeMode="contain" style={[g.qris, { height: Math.min(340, height * 0.5) }]} />
          : <><Pesan jenis="awas">Gambar QRIS belum ada.</Pesan><Tombol jenis="garis" teks="Tambah gambar QRIS" onPress={() => { tutup(); pindah({ nama: 'qris' }); }} /></>}
        <Ket>Cek dulu uangnya sudah masuk di aplikasi bank atau dompet digital.</Ket>
        <Tombol mati={sibuk} teks="Uang sudah masuk" onPress={() => catat({ paymentMethod: 'qris' }, total)} />
      </Lembar>
      <Lembar buka={buka === 'transfer'} tutup={tutup} judul={`Transfer ${rp(total)}`}>
        <Isian label="Nama pengirim" nilai={nama} ubah={ubahNama} contoh="Bu Rina" ket="Boleh kosong. Cek dulu uangnya sudah masuk." />
        <Tombol mati={sibuk} teks="Uang sudah masuk" onPress={() => catat({ paymentMethod: 'transfer' }, total)} />
      </Lembar>
      <Lembar buka={buka === 'kasbon'} tutup={tutup} judul={`Kasbon ${rp(total)}`}>
        <Isian fokus label="Nama pelanggan" nilai={nama} ubah={ubahNama} contoh="Bu Rina" salah={salah} />
        <Tombol mati={sibuk} teks="Catat kasbon" onPress={kasbon} />
      </Lembar>
      <Lembar buka={buka === 'parkir'} tutup={tutup} judul="Parkir pesanan">
        <Ket>Pesanan disimpan supaya kamu bisa melayani pembeli lain. Stok belum berkurang.</Ket>
        <Isian label="Nama pembeli" nilai={nama} ubah={ubahNama} contoh="Bapak topi merah" ket="Boleh kosong." />
        <Tombol mati={sibuk} teks="Parkir pesanan" onPress={() => catat({ paymentMethod: 'tunai', parkir: true }, 0)} />
      </Lembar>
      <Lembar buka={buka === 'diskon'} tutup={tutup} judul="Diskon dan catatan nota">
        <Isian uang label="Diskon nota" nilai={diskon} ubah={aturDiskon} contoh="0" />
        <Isian label="Catatan" nilai={catatan} ubah={aturCatatan} contoh="Diantar sore" ket="Boleh kosong." />
        <Daftar><BarisSakelar atas judul={`Bulatkan ke ${rp(toko.roundingStep)}`} nilai={bulat} ubah={aturBulat} /></Daftar>
        <Tombol teks="Pakai" onPress={tutup} />
      </Lembar>
    </Layar>
  );
}

const g = StyleSheet.create({
  bagian: { marginTop: J[2] }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: J[2] }, sel: { flexGrow: 1, flexBasis: '45%' },
  cara: { flex: 1, minHeight: 76, alignItems: 'center', justifyContent: 'center', gap: J[1], borderRadius: R.m, backgroundColor: W.permukaan },
  qris: { width: '100%', borderRadius: R.s, backgroundColor: '#FFFFFF' },
});
