import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { adaAngka, angka, rp } from '../angka';
import { addCashExpense, closeShift, getReportSummary, getShiftSummary, openShift } from '../db/database';
import { ChartColumn, ChevronRight, Clock, FileText, NotebookPen, Plus, Printer, ReceiptText, Share2, Table, Wallet } from '../ikon';
import { pesanGalat, useBaca, useKasir } from '../keadaan';
import { Layar } from '../layar';
import { exportReportCsv, exportReportPdf, printFinancialReport, printShiftSummary } from '../services/printerService';
import type { ReportPeriod, ShiftLabel, ShiftSummary } from '../types/models';
import { Baris, Daftar, Isian, J, Ket, Kosong, Lembar, Pasangan, Pesan, Pil, R, s, T, Tautan, Tombol, W } from '../ui';
import { formatDateTimeId, formatTimeId, formatWeight } from '../utils/format';

const waktu = (iso: string) => formatDateTimeId(iso).replace(' · ', ', ');
const teksSelisih = (n: number) => (n === 0 ? 'Uang laci pas' : n > 0 ? `Uang laci lebih ${rp(n)}` : `Uang laci kurang ${rp(-n)}`);

function Pengeluaran({ buka, tutup, selesai }: { buka: boolean; tutup: () => void; selesai: () => void }) {
  const { shift, toko, beriKabar } = useKasir(), [ket, aturKet] = useState(''), [jumlah, aturJumlah] = useState(''), [salah, aturSalah] = useState<'' | 'ket' | 'jumlah'>(''), [sibuk, aturSibuk] = useState(false);
  const simpan = async () => {
    if (!ket.trim()) { aturSalah('ket'); return; }
    if (!angka(jumlah)) { aturSalah('jumlah'); return; }
    aturSibuk(true);
    try { await addCashExpense(toko.shiftEnabled ? shift?.id ?? null : null, ket, angka(jumlah)); aturKet(''); aturJumlah(''); tutup(); selesai(); beriKabar('Pengeluaran dicatat'); }
    catch { beriKabar('Belum tersimpan. Coba lagi.', 'bahaya'); } finally { aturSibuk(false); }
  };
  return (
    <Lembar buka={buka} tutup={tutup} judul="Catat pengeluaran">
      <Isian fokus label="Untuk apa" nilai={ket} ubah={(v) => { aturKet(v); aturSalah(''); }} contoh="Plastik" maks={28} salah={salah === 'ket' ? 'Isi untuk apa.' : ''} />
      <Isian uang label="Jumlah" nilai={jumlah} ubah={(v) => { aturJumlah(v); aturSalah(''); }} contoh="20.000" ket="Uangnya diambil dari laci." salah={salah === 'jumlah' ? 'Isi jumlahnya.' : ''} />
      <Tombol mati={sibuk} teks="Simpan pengeluaran" onPress={simpan} />
    </Lembar>
  );
}

export function Laporan() {
  const { toko, kasir, shift, daftarShift, nota, produk, buka, keTab, beriKabar } = useKasir();
  const [rentang, aturRentang] = useState<ReportPeriod>('today'), [nama, aturNama] = useState<string | null>(null), [keluar, aturKeluar] = useState(false), [kirim, aturKirim] = useState(false);
  const { isi: r, gagal, ulang } = useBaca(useCallback(() => { void nota; void produk; return getReportSummary(rentang, nama); }, [rentang, nama, nota, produk]));
  const kirimKe = (f: () => Promise<void>, baik: string, buruk: string) => { aturKirim(false); f().then(() => { if (baik) beriKabar(baik); }, (e) => beriKabar(pesanGalat(e, buruk), 'bahaya')); };
  const putih = W.teksPadaAksi, kasbon = nota.filter((n) => n.status === 'kasbon').length, terbanyak = r?.topProducts[0]?.totalRevenue || 1;
  const atas = <>
    <View style={g.pils}>{([['today', 'Hari ini'], ['week', '7 hari'], ['month', 'Bulan ini']] as const).map(([k, t]) => <Pil key={k} teks={t} pilih={k === rentang} onPress={() => aturRentang(k)} />)}</View>
    {toko.shiftEnabled && kasir.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={g.gulir} contentContainerStyle={g.pilsGulir}>
      <Pil teks="Semua kasir" pilih={nama === null} onPress={() => aturNama(null)} />{kasir.map((k) => <Pil key={k.id} teks={k.name} pilih={nama === k.name} onPress={() => aturNama(k.name)} />)}
    </ScrollView>}
  </>;
  return (
    <Layar tab judul="Laporan" atas={atas}>
      {gagal ? <><Pesan>Laporan belum terbaca.</Pesan><Tombol jenis="garis" teks="Coba lagi" onPress={ulang} /></> : null}
      {!r ? (gagal ? null : <View style={[g.panel, g.kerangka]} accessibilityLabel="Memuat laporan" />) : r.txCount === 0 && !r.expenses && !r.wasteLoss ? (
        <Kosong Ikon={ChartColumn} judul="Belum ada penjualan" ket="Hasil jualan muncul di sini setelah nota pertama."><Tombol teks="Mulai jualan" onPress={() => keTab('jualan')} /></Kosong>
      ) : (
        <View style={g.panel}>
          <T warna={putih}>Penjualan</T>
          <T gaya="angka" warna={putih} adjustsFontSizeToFit numberOfLines={1}>{rp(r.omzet)}</T>
          <View style={g.garis} />
          {[['Terjual', `${r.txCount} nota`], ['Tunai', rp(r.byPayment.tunai)], ['QRIS', rp(r.byPayment.qris)], ['Transfer', rp(r.byPayment.transfer)], ['Kasbon', rp(r.byPayment.kasbon)]].map(([a, b]) => <Pasangan key={a} kiri={a} kanan={b} warna={putih} />)}
          <View style={g.garis} />
          {[['Modal buah', rp(r.hpp)], ['Buah busuk', rp(r.wasteLoss)], ['Pengeluaran', rp(r.expenses)]].map(([a, b]) => <Pasangan key={a} kiri={a} kanan={b} warna={putih} />)}
          <Pasangan kiri={r.netProfit < 0 ? 'Kira-kira rugi' : 'Kira-kira untung'} kanan={rp(Math.abs(r.netProfit))} warna={putih} tebal={800} />
        </View>
      )}
      {toko.shiftEnabled && <Tombol jenis={shift ? 'utama' : 'garis'} teks={shift ? `Tutup shift ${shift.label}` : 'Buka shift'} onPress={() => buka({ nama: 'shift' })} />}
      <Daftar>
        <Baris atas kiri={<Wallet color={W.teksKedua} />} judul="Catat pengeluaran" ket="Plastik, parkir, ongkos angkut" kanan={<Plus color={W.teksKedua} />} onPress={() => aturKeluar(true)} />
        <Baris kiri={<ReceiptText color={W.teksKedua} />} judul="Semua nota" kanan={<ChevronRight color={W.teksKedua} />} onPress={() => buka({ nama: 'riwayat' })} />
        <Baris kiri={<NotebookPen color={W.teksKedua} />} judul="Kasbon pelanggan" ket={kasbon ? `${kasbon} belum dibayar` : undefined} kanan={<ChevronRight color={W.teksKedua} />} onPress={() => buka({ nama: 'riwayat', saring: 'kasbon' })} />
        {r && r.txCount > 0 ? <Baris kiri={<Share2 color={W.teksKedua} />} judul="Bagikan laporan" kanan={<ChevronRight color={W.teksKedua} />} onPress={() => aturKirim(true)} /> : null}
      </Daftar>
      {r && r.topProducts.length > 0 && <><T gaya="subjudul" style={g.bagian}>Paling laku</T>
        <View style={s.kartu}>{r.topProducts.map((p) => <View key={p.productName + p.unit} style={g.laku}><Pasangan kiri={`${p.productName}, ${formatWeight(p.totalQty, p.unit)}`} kanan={rp(p.totalRevenue)} /><View style={g.rel}><View style={[g.batang, { width: `${Math.max(2, (p.totalRevenue / terbanyak) * 100)}%` }]} /></View></View>)}</View></>}
      {toko.shiftEnabled && daftarShift.length > 0 && <><T gaya="subjudul" style={g.bagian}>Shift terakhir</T>
        <Daftar>{daftarShift.slice(0, 10).map((x, i) => <Baris key={x.id} atas={i === 0} kiri={<Clock color={W.teksKedua} />} judul={`${x.label}, ${x.cashierName}`}
          ket={`${waktu(x.openedAt)} - ${x.closedAt ? formatTimeId(x.closedAt) : 'masih buka'}${x.variance === null ? '' : `\n${teksSelisih(x.variance)}`}`}
          kanan={<Printer color={W.teksKedua} size={20} />} onPress={() => kirimKe(async () => printShiftSummary(await getShiftSummary(x.id), toko), 'Rekap dikirim ke printer', 'Rekap belum tercetak.')} />)}</Daftar>
        <Ket>Ketuk shift untuk mencetak rekapnya.</Ket></>}
      <Pengeluaran buka={keluar} tutup={() => aturKeluar(false)} selesai={ulang} />
      <Lembar buka={kirim && r !== null} tutup={() => aturKirim(false)} judul="Bagikan laporan">
        <Tombol Ikon={FileText} teks="PDF" onPress={() => r && kirimKe(() => exportReportPdf(r, toko), '', 'PDF belum dibuat. Coba lagi.')} />
        <Tombol jenis="garis" Ikon={Table} teks="Tabel (CSV)" onPress={() => r && kirimKe(() => exportReportCsv(r, toko), '', 'Tabel belum dibuat. Coba lagi.')} />
        <Tombol jenis="garis" Ikon={Printer} teks="Cetak di printer" onPress={() => r && kirimKe(() => printFinancialReport(r, toko), 'Laporan dikirim ke printer', 'Laporan belum tercetak.')} />
      </Lembar>
    </Layar>
  );
}

const LABEL: ShiftLabel[] = ['Pagi', 'Siang', 'Sore', 'Malam'];
const labelSekarang = (): ShiftLabel => { const j = new Date().getHours(); return j < 11 ? 'Pagi' : j < 15 ? 'Siang' : j < 19 ? 'Sore' : 'Malam'; };

export function ShiftLayar() {
  const { toko, kasir, shift, segarkan, aturToko, beriKabar, kembali, buka } = useKasir();
  const aktif = kasir.filter((k) => k.isActive);
  const [nama, aturNama] = useState(aktif.find((k) => k.name === toko.activeCashierName)?.name ?? aktif[0]?.name ?? 'Admin'), [label, aturLabel] = useState(labelSekarang), [modal, aturModal] = useState('');
  const [r, aturR] = useState<ShiftSummary | null>(null), [hasil, aturHasil] = useState<ShiftSummary | null>(null), [uang, aturUang] = useState(''), [salah, aturSalah] = useState('');
  const [keluar, aturKeluar] = useState(false), [yakin, aturYakin] = useState(false), [sibuk, aturSibuk] = useState(false), [gagal, aturGagal] = useState(false);
  const id = shift?.id;
  const baca = useCallback(() => { if (id) getShiftSummary(id).then((x) => { aturR(x); aturGagal(false); }, () => aturGagal(true)); }, [id]);
  useEffect(baca, [baca]);

  const mulai = async () => {
    aturSibuk(true);
    try { await openShift({ cashierName: nama, label, openingCash: angka(modal) }); await aturToko({ activeCashierName: nama }); await segarkan(); beriKabar(`Shift ${label} dibuka`); kembali(); }
    catch { beriKabar('Shift belum dibuka. Coba lagi.', 'bahaya'); aturSibuk(false); }
  };
  const akhiri = async () => {
    if (!id) return;
    aturSibuk(true);
    try { aturHasil(await closeShift(id, angka(uang))); aturYakin(false); await segarkan(); } catch { aturYakin(false); beriKabar('Shift belum ditutup. Coba lagi.', 'bahaya'); } finally { aturSibuk(false); }
  };
  const cetak = (x: ShiftSummary) => { printShiftSummary(x, toko).then(() => beriKabar('Rekap dikirim ke printer'), (e) => beriKabar(pesanGalat(e, 'Rekap belum tercetak.'), 'bahaya')); };

  if (hasil) {
    const v = hasil.shift.variance ?? 0;
    return (
      <Layar judul="Shift ditutup" bawah={<><Tombol besar teks="Selesai" onPress={kembali} /><Tombol jenis="garis" Ikon={Printer} teks="Cetak rekap" onPress={() => cetak(hasil)} /></>}>
        <Pesan jenis={v === 0 ? 'berhasil' : 'awas'}>{teksSelisih(v)}</Pesan>
        <Rincian r={hasil} /><View style={s.kartu}><Pasangan kiri="Uang di laci" kanan={rp(hasil.shift.actualCash ?? 0)} /></View>
      </Layar>
    );
  }
  if (!shift) return (
    <Layar kembali judul="Buka shift" bawah={<Tombol besar mati={sibuk} teks={`Buka shift ${label}`} onPress={mulai} />}>
      <T gaya="subjudul">Siapa kasirnya</T>
      <View style={g.pils}>{aktif.map((k) => <Pil key={k.id} teks={k.name} pilih={k.name === nama} onPress={() => aturNama(k.name)} />)}</View>
      <View style={g.kiri}><Tautan teks="Atur nama kasir" onPress={() => buka({ nama: 'kasir' })} /></View>
      <T gaya="subjudul">Shift</T>
      <View style={g.pils}>{LABEL.map((l) => <Pil key={l} teks={l} pilih={l === label} onPress={() => aturLabel(l)} />)}</View>
      <Isian uang label="Uang awal di laci" nilai={modal} ubah={aturModal} contoh="200.000" ket="Uang kembalian sebelum mulai jualan. Boleh kosong." />
    </Layar>
  );
  const selisih = r && adaAngka(uang) ? angka(uang) - r.expectedCash : null;
  return (
    <Layar kembali judul={`Shift ${shift.label}`} bawah={<Tombol besar mati={!r || sibuk} teks="Tutup shift" onPress={() => { if (!adaAngka(uang)) aturSalah('Hitung uang di laci dulu, lalu isi di sini.'); else aturYakin(true); }} />}>
      <Ket>{shift.cashierName}, buka sejak {waktu(shift.openedAt)}</Ket>
      {gagal && <><Pesan>Rekap shift belum terbaca.</Pesan><Tombol jenis="garis" teks="Coba lagi" onPress={baca} /></>}
      {r && <><Rincian r={r} />
        <Daftar><Baris atas kiri={<Wallet color={W.teksKedua} />} judul="Catat pengeluaran" ket="Plastik, parkir, ongkos angkut" kanan={<Plus color={W.teksKedua} />} onPress={() => aturKeluar(true)} /></Daftar>
        <Isian uang label="Uang di laci sekarang" nilai={uang} ubah={(v) => { aturUang(v); aturSalah(''); }} contoh="0" salah={salah} ket="Hitung semua uang tunai sebelum menutup shift." />
        {selisih !== null && <Pesan jenis={selisih === 0 ? 'berhasil' : 'awas'}>{teksSelisih(selisih)}</Pesan>}
        {r.expenses.length > 0 && <><T gaya="subjudul" style={g.bagian}>Pengeluaran</T><Daftar>{r.expenses.map((e, i) => <Baris key={e.id} atas={i === 0} judul={e.title} ket={formatTimeId(e.createdAt)} kanan={<T tebal={700}>{rp(e.amount)}</T>} />)}</Daftar></>}</>}
      <Pengeluaran buka={keluar} tutup={() => aturKeluar(false)} selesai={baca} />
      <Lembar buka={yakin} tutup={() => aturYakin(false)} judul={`Tutup shift ${shift.label}?`}>
        <T>{selisih === null ? '' : `${teksSelisih(selisih)}. `}Shift yang sudah ditutup tidak bisa dibuka lagi.</T>
        <Tombol mati={sibuk} teks="Tutup shift" onPress={akhiri} /><Tombol jenis="garis" teks="Kembali" onPress={() => aturYakin(false)} />
      </Lembar>
    </Layar>
  );
}

const Rincian = ({ r }: { r: ShiftSummary }) => (
  <View style={s.kartu}>
    <Pasangan kiri="Penjualan" kanan={`${rp(r.totalSales)}`} tebal={700} /><Ket>{r.txCount} nota. QRIS {rp(r.qrisSales)}, transfer {rp(r.transferSales)}, kasbon {rp(r.kasbonSales)}.</Ket>
    <View style={g.garisGelap} />
    <Pasangan kiri="Uang awal" kanan={rp(r.shift.openingCash)} /><Pasangan kiri="Penjualan tunai" kanan={rp(r.cashSales)} /><Pasangan kiri="Pengeluaran" kanan={r.totalExpenses ? `-${rp(r.totalExpenses)}` : rp(0)} />
    <View style={g.garisGelap} /><Pasangan kiri="Seharusnya di laci" kanan={rp(r.expectedCash)} tebal={700} />
  </View>
);

const g = StyleSheet.create({
  pils: { flexDirection: 'row', flexWrap: 'wrap', gap: J[2] }, gulir: { marginHorizontal: -J[4], flexGrow: 0 }, pilsGulir: { gap: J[2], paddingHorizontal: J[4] },
  panel: { backgroundColor: W.aksi, borderRadius: R.l, padding: J[4], gap: 6 }, kerangka: { height: 340, backgroundColor: W.permukaanTekan },
  garis: { height: 1, backgroundColor: 'rgba(255,255,255,0.33)', marginVertical: J[1] }, garisGelap: { height: 1, backgroundColor: W.garis },
  bagian: { marginTop: J[3] }, laku: { gap: J[1], marginBottom: J[1] }, kiri: { alignItems: 'flex-start', marginTop: -J[2] },
  rel: { height: 8, borderRadius: 4, backgroundColor: W.permukaanTekan, overflow: 'hidden' }, batang: { height: 8, borderRadius: 4, backgroundColor: W.aksi },
});
