import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono';
import { PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts } from '@expo-google-fonts/plus-jakarta-sans';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Denyut, Naik } from './src/gerak';
import { ChartColumn, Package, ShoppingBasket, Store, TriangleAlert } from './src/ikon';
import { Penyedia, useKasir, type Halaman } from './src/keadaan';
import { useSamping } from './src/layar';
import { Bayar } from './src/layar/bayar';
import { Jualan } from './src/layar/jualan';
import { Laporan, ShiftLayar } from './src/layar/laporan';
import { Nota, Riwayat, Selesai } from './src/layar/nota';
import { Mutasi, Produk, Ubah } from './src/layar/produk';
import { Timbang } from './src/layar/timbang';
import { Backup, KasirLayar, PrinterLayar, Profil, Qris, Toko } from './src/layar/toko';
import { BILAH } from './src/tata';
import { huruf, J, Kosong, Pesan, R, T, Tombol, W } from './src/ui';

const TAB = [['jualan', 'Jualan', ShoppingBasket, Jualan], ['laporan', 'Laporan', ChartColumn, Laporan], ['produk', 'Produk', Package, Produk], ['toko', 'Toko', Store, Toko]] as const;

function Isi({ h }: { h: Halaman }) {
  switch (h.nama) {
    case 'timbang': return <Timbang produk={h.produk} item={h.item} />;
    case 'bayar': return <Bayar />;
    case 'selesai': return <Selesai nota={h.nota} cetak={h.cetak} />;
    case 'nota': return <Nota nota={h.nota} />;
    case 'riwayat': return <Riwayat saring={h.saring} />;
    case 'shift': return <ShiftLayar />;
    case 'ubah': return <Ubah produk={h.produk} />;
    case 'mutasi': return <Mutasi />;
    case 'profil': return <Profil />;
    case 'qris': return <Qris />;
    case 'kasir': return <KasirLayar />;
    case 'printer': return <PrinterLayar />;
    case 'backup': return <Backup />;
  }
}

function Utama() {
  const { tab, keTab, tumpukan, siap, gagal, muat, kabar } = useKasir(), tepi = useSafeAreaInsets(), samping = useSamping();
  const [hurufSiap, hurufGagal] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, JetBrainsMono_400Regular });
  if (!hurufSiap && !hurufGagal) return <View style={g.penuh} />;
  if (gagal && !siap) return <View style={g.penuh}><Kosong Ikon={TriangleAlert} judul="Data belum terbaca" ket="Data kamu tetap tersimpan. Coba buka lagi."><Tombol teks="Coba lagi" onPress={muat} /></Kosong></View>;
  if (!siap) return <View style={g.penuh} />;
  const Tab = TAB.find(([k]) => k === tab)![3], dalam = tumpukan.length > 0, terang = tumpukan[tumpukan.length - 1]?.nama === 'selesai';
  return (
    <View style={g.penuh}>
      <StatusBar style={terang ? 'light' : 'dark'} />
      <View style={[g.penuh, samping && g.baring]} importantForAccessibility={dalam ? 'no-hide-descendants' : 'auto'}>
        <View style={g.penuh}><Tab /></View>
        <View accessibilityRole="tablist" style={samping ? [g.bilah, { width: BILAH + tepi.left, paddingLeft: tepi.left, paddingTop: tepi.top, paddingBottom: tepi.bottom }] : [g.bar, { height: 64 + tepi.bottom, paddingBottom: tepi.bottom }]}>
          {TAB.map(([k, nama, Ikon]) => {
            const aktif = k === tab, warna = aktif ? W.aksi : W.teksKedua;
            return (
              <Pressable key={k} onPress={() => keTab(k)} accessibilityRole="tab" accessibilityLabel={nama} accessibilityState={{ selected: aktif }} style={[g.tab, samping && aktif && { backgroundColor: W.terpilih }]}>
                <Denyut nilai={Number(aktif)} naikSaja dari={1.25}><Ikon color={warna} size={24} /></Denyut>
                <T maxFontSizeMultiplier={1} style={huruf('kecil', 700)} warna={warna}>{nama}</T>
              </Pressable>
            );
          })}
        </View>
      </View>
      {/* Layar sebelumnya tetap hidup di bawahnya, jadi isian tidak hilang saat kembali. */}
      {tumpukan.map((h, i) => <View key={`${i}-${h.nama}`} style={g.atas} importantForAccessibility={i < tumpukan.length - 1 ? 'no-hide-descendants' : 'auto'}><Isi h={h} /></View>)}
      {kabar ? <View pointerEvents="none" style={[g.kabar, { top: tepi.top + J[3] }]}><Naik key={kabar.no} jarak={-16} style={g.kabarIsi}><Pesan jenis={kabar.jenis}>{kabar.teks}</Pesan></Naik></View> : null}
    </View>
  );
}

export default function App() {
  return <SafeAreaProvider><Penyedia><Utama /></Penyedia></SafeAreaProvider>;
}

const g = StyleSheet.create({
  penuh: { flex: 1, backgroundColor: W.latar }, baring: { flexDirection: 'row-reverse' }, atas: { ...StyleSheet.absoluteFillObject, backgroundColor: W.latar },
  bar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: W.garis, backgroundColor: W.latar }, bilah: { borderRightWidth: 1, borderRightColor: W.garis, backgroundColor: W.latar },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  kabar: { position: 'absolute', left: J[4], right: J[4], alignItems: 'center' }, kabarIsi: { maxWidth: 480, borderRadius: R.s, backgroundColor: W.latar, elevation: 6, shadowColor: W.teks, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
});
