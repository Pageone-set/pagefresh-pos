// Satu tempat untuk data toko, keranjang, dan perpindahan layar.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler } from 'react-native';
import {
  createTransaction, DEFAULT_SETTINGS, deleteHoldTransaction, getActiveShift, listCashiers, listCategories, listProducts,
  listShifts, listTransactions, loadSettings, saveSettings,
} from './db/database';
import { printTransactionReceipt } from './services/printerService';
import type { AppSettings, CartItem, Cashier, Category, PaymentMethod, Product, Shift, Transaction } from './types/models';

export type Tab = 'jualan' | 'laporan' | 'produk' | 'toko';
export type Halaman =
  | { nama: 'timbang'; produk: Product; item?: CartItem }
  | { nama: 'bayar' } | { nama: 'selesai'; nota: Transaction; cetak?: string } | { nama: 'nota'; nota: Transaction }
  | { nama: 'riwayat'; saring?: SaringNota } | { nama: 'shift' } | { nama: 'ubah'; produk?: Product } | { nama: 'mutasi' }
  | { nama: 'profil' } | { nama: 'qris' } | { nama: 'kasir' } | { nama: 'printer' } | { nama: 'backup' };
export type SaringNota = 'semua' | 'parkir' | 'kasbon';
type Kabar = { teks: string; jenis: 'berhasil' | 'awas' | 'bahaya'; no: number };
export type Bayar = { paymentMethod: PaymentMethod; parkir?: boolean; discountAmount: number; roundingAmount: number; paidAmount: number; customerName: string; notes: string };
type Data = { toko: AppSettings; kasir: Cashier[]; shift: Shift | null; daftarShift: Shift[]; kategori: Category[]; produk: Product[]; nota: Transaction[] };

const AWAL: Data = { toko: DEFAULT_SETTINGS, kasir: [], shift: null, daftarShift: [], kategori: [], produk: [], nota: [] };
export const pesanGalat = (e: unknown, cadangan: string) => (e instanceof Error && e.message ? e.message : cadangan);

function useIsi() {
  const [data, aturData] = useState<Data>(AWAL), [siap, aturSiap] = useState(false), [gagal, aturGagal] = useState(false);
  const [keranjang, aturKeranjang] = useState<CartItem[]>([]);
  const [tab, aturTab] = useState<Tab>('jualan'), [tumpukan, aturTumpukan] = useState<Halaman[]>([]);
  const [kabar, aturKabar] = useState<Kabar | null>(null);
  const noKabar = useRef(0), noItem = useRef(0);

  const segarkan = useCallback(async () => {
    const [toko, kasir, shift, daftarShift, kategori, produk, nota] = await Promise.all([
      loadSettings(), listCashiers(), getActiveShift(), listShifts(), listCategories(), listProducts(), listTransactions(),
    ]);
    aturData({ toko, kasir, shift, daftarShift, kategori, produk, nota });
  }, []);
  const muat = useCallback(() => { aturGagal(false); segarkan().then(() => aturSiap(true), () => aturGagal(true)); }, [segarkan]);
  useEffect(muat, [muat]);

  const beriKabar = useCallback((teks: string, jenis: Kabar['jenis'] = 'berhasil') => aturKabar({ teks, jenis, no: ++noKabar.current }), []);
  useEffect(() => {
    if (!kabar) return;
    const t = setTimeout(() => aturKabar(null), kabar.jenis === 'berhasil' ? 2600 : 5000);
    return () => clearTimeout(t);
  }, [kabar]);

  const buka = useCallback((h: Halaman) => aturTumpukan((t) => [...t, h]), []);
  const kembali = useCallback(() => aturTumpukan((t) => t.slice(0, -1)), []);
  const keTab = useCallback((t: Tab) => { aturTumpukan([]); aturTab(t); }, []);
  useEffect(() => {
    const b = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tumpukan.length) { kembali(); return true; }
      if (tab !== 'jualan') { aturTab('jualan'); return true; }
      return false;
    });
    return () => b.remove();
  }, [tumpukan.length, tab, kembali]);

  const aturToko = useCallback(async (ubahan: Partial<AppSettings>) => {
    const baru = { ...(await loadSettings()), ...ubahan };
    await saveSettings(baru);
    aturData((d) => ({ ...d, toko: baru }));
  }, []);

  const simpanItem = useCallback((item: Omit<CartItem, 'key'>, key?: string) => aturKeranjang((k) =>
    key ? k.map((i) => (i.key === key ? { ...item, key } : i)) : [...k, { ...item, key: `i${++noItem.current}` }]), []);
  const hapusItem = useCallback((key: string) => aturKeranjang((k) => k.filter((i) => i.key !== key)), []);

  const bayar = async (b: Bayar) => {
    const { toko, shift } = data;
    const nota = await createTransaction({
      items: keranjang, paymentMethod: b.paymentMethod, status: b.parkir ? 'hold' : b.paymentMethod === 'kasbon' ? 'kasbon' : 'paid',
      discountAmount: b.discountAmount, roundingAmount: b.roundingAmount, paidAmount: b.paidAmount, customerName: b.customerName, notes: b.notes,
      shift: toko.shiftEnabled ? shift : null, cashierName: toko.shiftEnabled ? shift?.cashierName ?? toko.activeCashierName : null,
    });
    // Nota sudah tersimpan. Kosongkan dulu supaya tidak terjual dua kali bila langkah berikutnya gagal.
    aturKeranjang([]);
    if (b.parkir) { aturTumpukan([]); beriKabar('Pesanan diparkir'); } else aturTumpukan([{ nama: 'selesai', nota }]);
    await segarkan().catch(() => {});
    if (!b.parkir && toko.autoPrint && toko.printerAddress) {
      const hasil = await printTransactionReceipt(nota, toko).then(() => 'Struk dicetak.', (e) => `Struk belum tercetak. ${pesanGalat(e, '')}`.trim());
      aturTumpukan((t) => t.map((h) => (h.nama === 'selesai' && h.nota.id === nota.id ? { ...h, cetak: hasil } : h)));
    }
  };

  const lanjutkan = async (nota: Transaction) => {
    if (keranjang.length) { beriKabar('Bayar atau parkir dulu pesanan yang sekarang', 'awas'); return; }
    const semua = await listProducts(true), isi: CartItem[] = [];
    for (const i of nota.items) {
      const product = semua.find((p) => p.id === i.productId);
      if (product) isi.push({ key: `i${++noItem.current}`, product, unit: i.unit, qty: i.qty, isWholesale: false, unitPrice: i.unitPrice, discountAmount: i.discountAmount, note: i.note });
    }
    await deleteHoldTransaction(nota.id);
    aturKeranjang(isi);
    await segarkan();
    keTab('jualan');
  };

  return {
    ...data, siap, gagal, muat, segarkan, aturToko, keranjang, simpanItem, hapusItem, bayar, lanjutkan,
    tab, keTab, tumpukan, buka, kembali, kabar, beriKabar,
  };
}

const Isi = createContext<ReturnType<typeof useIsi> | null>(null);
export function Penyedia({ children }: { children: ReactNode }) {
  const isi = useIsi();
  return <Isi.Provider value={isi}>{children}</Isi.Provider>;
}
export function useKasir() {
  const isi = useContext(Isi);
  if (!isi) throw new Error('useKasir dipakai di luar Penyedia');
  return isi;
}

// Membaca data untuk satu layar, lengkap dengan keadaan memuat dan gagal.
export function useBaca<D>(baca: () => Promise<D>) {
  const [isi, aturIsi] = useState<D | null>(null), [gagal, aturGagal] = useState(false), [ke, aturKe] = useState(0);
  useEffect(() => {
    let aktif = true;
    baca().then((d) => { if (aktif) { aturIsi(d); aturGagal(false); } }, () => { if (aktif) aturGagal(true); });
    return () => { aktif = false; };
  }, [baca, ke]);
  return useMemo(() => ({ isi, gagal, ulang: () => aturKe((n) => n + 1) }), [isi, gagal]);
}
