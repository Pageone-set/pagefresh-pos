import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { rp } from '../angka';
import { deleteHoldTransaction, listTransactions, settleKasbon, voidTransaction } from '../db/database';
import { Check, ChevronRight, FileText, Printer, ReceiptText, Share2 } from '../ikon';
import { pesanGalat, useBaca, useKasir, type SaringNota } from '../keadaan';
import { Layar } from '../layar';
import { exportReceiptPdf, printTransactionReceipt, shareReceiptText } from '../services/printerService';
import type { PaperSize, Transaction } from '../types/models';
import { Baris, Daftar, J, Ket, Kosong, Lembar, Pesan, Pil, R, s, T, Tombol, W } from '../ui';
import { buildReceiptText } from '../utils/escpos';
import { formatDateTimeId } from '../utils/format';

const CARA = { tunai: 'Tunai', qris: 'QRIS', transfer: 'Transfer', kasbon: 'Kasbon' } as const;

// Mencetak dan membagikan, dipakai di layar Selesai dan layar Nota.
function useStruk(nota: Transaction, kertas?: PaperSize) {
  const { toko, beriKabar, buka } = useKasir(), [mencetak, aturMencetak] = useState(false);
  const atur = { ...toko, paperSize: kertas ?? toko.paperSize };
  const coba = (f: () => Promise<void>, gagal: string) => { f().catch((e) => beriKabar(pesanGalat(e, gagal), 'bahaya')); };
  return {
    mencetak,
    cetak: async () => {
      if (!toko.printerAddress) { beriKabar('Pilih printer dulu', 'awas'); buka({ nama: 'printer' }); return; }
      aturMencetak(true);
      try { await printTransactionReceipt(nota, atur); beriKabar('Struk dikirim ke printer'); } catch (e) { beriKabar(pesanGalat(e, 'Struk belum tercetak. Cek printernya.'), 'bahaya'); } finally { aturMencetak(false); }
    },
    bagikan: () => coba(() => shareReceiptText(nota, atur), 'Struk belum dibagikan. Coba lagi.'),
    pdf: () => coba(() => exportReceiptPdf(nota, atur), 'PDF belum dibuat. Coba lagi.'),
  };
}

export function Selesai({ nota, cetak }: { nota: Transaction; cetak?: string }) {
  const { kembali, buka } = useKasir(), struk = useStruk(nota), putih = W.teksPadaAksi;
  const tunai = nota.paymentMethod === 'tunai', kasbon = nota.status === 'kasbon';
  return (
    <Layar penuhWarna bawah={<>
      <Tombol besar jenis="sorot" teks="Jualan lagi" onPress={kembali} />
      <View style={s.dua}>
        <Tombol jenis="garisPutih" Ikon={Printer} mati={struk.mencetak} teks={struk.mencetak ? 'Mencetak' : 'Cetak'} onPress={struk.cetak} style={s.penuh} />
        <Tombol jenis="garisPutih" Ikon={ReceiptText} teks="Struk" onPress={() => buka({ nama: 'nota', nota })} style={s.penuh} />
      </View>
    </>}>
      <View style={g.selesai} accessibilityLiveRegion="polite">
        <View style={g.cek}><Check color={W.teksPadaSorot} size={32} strokeWidth={3} /></View>
        <T gaya="subjudul" warna={putih} tengah>{kasbon ? `Kasbon ${nota.customerName}` : tunai ? 'Kembalian' : `${CARA[nota.paymentMethod]} diterima`}</T>
        <T gaya="raksasa" warna={putih} tengah numberOfLines={1} adjustsFontSizeToFit>{rp(tunai && !kasbon ? nota.changeAmount : nota.totalAmount)}</T>
        {tunai && !kasbon ? <T warna={putih} tengah>Total {rp(nota.totalAmount)}, diterima {rp(nota.paidAmount)}</T> : null}
        <T gaya="kecil" warna={putih} tengah>Nota {nota.invoiceNo}</T>
        {cetak ? <T gaya="kecil" warna={putih} tengah>{cetak}</T> : null}
      </View>
    </Layar>
  );
}

export function Nota({ nota: awal }: { nota: Transaction }) {
  const { toko, nota: semua, segarkan, beriKabar } = useKasir();
  const nota = semua.find((n) => n.id === awal.id) ?? awal;
  const [kertas, aturKertas] = useState<PaperSize>(toko.paperSize), [batal, aturBatal] = useState(false), [sibuk, aturSibuk] = useState(false), struk = useStruk(nota, kertas);
  const jalankan = async (f: () => Promise<void>, kabar: string) => {
    aturSibuk(true);
    try { await f(); await segarkan(); aturBatal(false); beriKabar(kabar); } catch { beriKabar('Belum tersimpan. Coba lagi.', 'bahaya'); } finally { aturSibuk(false); }
  };
  return (
    <Layar kembali judul={`Nota ${nota.invoiceNo.slice(-3)}`} bawah={<>
      <Tombol Ikon={Printer} mati={struk.mencetak} teks={struk.mencetak ? 'Mencetak' : 'Cetak struk'} onPress={struk.cetak} />
      <View style={s.dua}><Tombol jenis="garis" Ikon={Share2} teks="Bagikan" onPress={struk.bagikan} style={s.penuh} /><Tombol jenis="garis" Ikon={FileText} teks="PDF" onPress={struk.pdf} style={s.penuh} /></View>
    </>}>
      {nota.status === 'void' && <Pesan>Nota ini dibatalkan. Stoknya sudah dikembalikan.</Pesan>}
      {nota.status === 'kasbon' && <><Pesan jenis="awas">{`${nota.customerName || 'Pelanggan'} belum membayar ${rp(nota.totalAmount)}.`}</Pesan>
        <Tombol jenis="sorot" mati={sibuk} teks="Sudah dibayar lunas" onPress={() => jalankan(() => settleKasbon(nota.id), 'Kasbon lunas')} /></>}
      <View style={g.kertas}><T style={g.struk} maxFontSizeMultiplier={1}>{buildReceiptText(nota, { ...toko, paperSize: kertas }, kertas)}</T></View>
      <View style={s.dua}>{([58, 80] as PaperSize[]).map((k) => <Pil key={k} teks={`Kertas ${k} mm`} pilih={k === kertas} onPress={() => aturKertas(k)} />)}</View>
      {nota.status !== 'void' && nota.status !== 'hold' && <Tombol jenis="bahaya" teks="Batalkan nota" onPress={() => aturBatal(true)} />}
      <Lembar buka={batal} tutup={() => aturBatal(false)} judul={`Batalkan nota ${nota.invoiceNo.slice(-3)}?`}>
        <T>{rp(nota.totalAmount)} keluar dari laporan dan stok buahnya dikembalikan. Nota yang dibatalkan tidak bisa dipulihkan.</T>
        <Tombol jenis="bahaya" mati={sibuk} teks="Batalkan nota" onPress={() => jalankan(() => voidTransaction(nota.id), 'Nota dibatalkan')} />
        <Tombol jenis="garis" teks="Jangan batalkan" onPress={() => aturBatal(false)} />
      </Lembar>
    </Layar>
  );
}

export function Riwayat({ saring: awal = 'semua' }: { saring?: SaringNota }) {
  const { nota, buka, lanjutkan, segarkan, beriKabar } = useKasir(), [saring, aturSaring] = useState<SaringNota>(awal), [pilih, aturPilih] = useState<Transaction | null>(null);
  // Kasbon dan parkir dibaca khusus supaya yang lama tetap terlihat. "nota" membuatnya dibaca ulang setiap ada perubahan.
  const { isi } = useBaca(useCallback(async () => { void nota; return { kasbon: await listTransactions('kasbon', 500), parkir: await listTransactions('hold', 100) }; }, [nota]));
  const tampil = saring === 'semua' ? nota.filter((n) => n.status !== 'hold') : isi?.[saring] ?? [];
  const hapus = async (n: Transaction) => {
    aturPilih(null);
    try { await deleteHoldTransaction(n.id); await segarkan(); beriKabar('Pesanan parkir dihapus'); } catch { beriKabar('Belum terhapus. Coba lagi.', 'bahaya'); }
  };
  const KOSONG = { semua: ['Belum ada nota', 'Nota muncul di sini setelah penjualan pertama.'], parkir: ['Tidak ada pesanan parkir', 'Ketuk Parkir dulu di layar Bayar untuk menyimpan pesanan.'], kasbon: ['Tidak ada kasbon', 'Semua pelanggan sudah membayar.'] }[saring];
  const jumlahKasbon = (isi?.kasbon ?? []).reduce((t, n) => t + n.totalAmount, 0);
  return (
    <Layar kembali judul="Nota" atas={<View style={s.dua}>{([['semua', 'Semua'], ['kasbon', 'Kasbon'], ['parkir', 'Parkir']] as const).map(([k, t]) => <Pil key={k} teks={t} pilih={k === saring} onPress={() => aturSaring(k)} />)}</View>}>
      {saring === 'kasbon' && tampil.length > 0 && <Pesan jenis="awas">{`Belum dibayar: ${rp(jumlahKasbon)}`}</Pesan>}
      {tampil.length ? <Daftar>{tampil.map((n, i) => (
        <Baris key={n.id} atas={i === 0} coret={n.status === 'void'} judul={n.customerName || n.items.map((x) => x.productName).join(', ') || `Nota ${n.invoiceNo.slice(-3)}`}
          ket={[formatDateTimeId(n.createdAt).replace(' · ', ', '), n.status === 'void' ? 'dibatalkan' : n.status === 'kasbon' ? 'belum dibayar' : n.status === 'hold' ? 'diparkir' : CARA[n.paymentMethod]].join('\n')}
          kanan={<View style={g.kanan}><T tebal={800}>{rp(n.totalAmount)}</T><ChevronRight color={W.teksKedua} size={20} /></View>}
          onPress={() => (n.status === 'hold' ? aturPilih(n) : buka({ nama: 'nota', nota: n }))} />
      ))}</Daftar> : saring !== 'semua' && !isi ? null : <Kosong Ikon={ReceiptText} judul={KOSONG[0]} ket={KOSONG[1]} />}
      {tampil.length >= 60 && <Ket tengah>Menampilkan 60 nota terakhir.</Ket>}
      <Lembar buka={pilih !== null} tutup={() => aturPilih(null)} judul={pilih?.customerName || 'Pesanan parkir'}>
        <T>{pilih?.items.map((i) => i.productName).join(', ')}</T>
        <Tombol teks="Lanjutkan pesanan" teksKanan={rp(pilih?.totalAmount ?? 0)} onPress={() => { const n = pilih; aturPilih(null); if (n) lanjutkan(n).catch(() => beriKabar('Belum terbuka. Coba lagi.', 'bahaya')); }} />
        <Tombol jenis="bahaya" teks="Hapus pesanan" onPress={() => pilih && hapus(pilih)} />
      </Lembar>
    </Layar>
  );
}

const g = StyleSheet.create({
  selesai: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: J[2] },
  cek: { width: 64, height: 64, borderRadius: 32, marginBottom: J[3], alignItems: 'center', justifyContent: 'center', backgroundColor: W.sorot },
  kertas: { alignSelf: 'stretch', alignItems: 'center', padding: J[4], borderRadius: R.s, borderWidth: 1, borderColor: W.garis, backgroundColor: '#FFFFFF' },
  struk: { fontFamily: 'JetBrainsMono_400Regular', fontSize: 12, lineHeight: 17, color: '#111111' },
  kanan: { flexDirection: 'row', alignItems: 'center', gap: J[1] },
});
