// Komponen dasar PageDev untuk React Native (Expo). Diambil dari PageIce 0.4.1.
// Perlu: src/tokens.json (salin dari dist/), gerak.tsx, ikon.ts, angka.ts, font Plus Jakarta Sans.
import type { LucideIcon } from 'lucide-react-native';
import { Check, Search, TriangleAlert, X } from './ikon';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Denyut, Naik, Tekan } from './gerak';
import { adaAngka, angka, ribu } from './angka';
import token from './tokens.json';

export const W = token.warna.terang;
export const J = token.jarak;
export const R = token.lengkung;

const FONT: Record<number, string> = {
  500: 'PlusJakartaSans_500Medium', 600: 'PlusJakartaSans_600SemiBold',
  700: 'PlusJakartaSans_700Bold', 800: 'PlusJakartaSans_800ExtraBold',
};
type Gaya = Exclude<keyof typeof token.tipografi, 'keluarga'>;
export const huruf = (gaya: Gaya, tebal: number = token.tipografi[gaya].tebal): TextStyle => {
  const { ukuran, tinggi } = token.tipografi[gaya];
  return { fontFamily: FONT[tebal], fontSize: ukuran, lineHeight: tinggi, fontVariant: ['tabular-nums'] };
};

export function T({ gaya = 'isi', tebal, warna = W.teks, tengah, style, ...p }: TextProps & { gaya?: Gaya; tebal?: number; warna?: string; tengah?: boolean }) {
  return <Text maxFontSizeMultiplier={1.3} {...p} style={[huruf(gaya, tebal), { color: warna }, tengah && s.teksTengah, style]} />;
}
export const Ket = (p: TextProps & { tengah?: boolean }) => <T gaya="kecil" warna={W.teksKedua} {...p} />;

export function Lembar({ buka, tutup, judul, children }: { buka: boolean; tutup: () => void; judul: string; children: ReactNode }) {
  const tepi = useSafeAreaInsets();
  return (
    <Modal visible={buka} transparent animationType="fade" onRequestClose={tutup} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={s.penuh}>
        <Pressable style={s.tirai} onPress={tutup} accessibilityLabel="Tutup" />
        <Naik style={s.lembar}>
          <ScrollView contentContainerStyle={[s.lembarIsi, { paddingBottom: J[5] + tepi.bottom }]} keyboardShouldPersistTaps="handled">
            <T gaya="judul" accessibilityRole="header">{judul}</T>
            {children}
          </ScrollView>
        </Naik>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ---------- Tombol ---------- */
type Jenis = 'utama' | 'garis' | 'sorot' | 'bahaya' | 'garisPutih';
const JENIS: Record<Jenis, { latar: string; tekan: string; garis: string; teks: string }> = {
  utama: { latar: W.aksi, tekan: W.aksiTekan, garis: W.aksi, teks: W.teksPadaAksi },
  garis: { latar: W.latar, tekan: W.terpilih, garis: W.aksi, teks: W.aksi },
  sorot: { latar: W.sorot, tekan: W.sorot, garis: W.sorot, teks: W.teksPadaSorot },
  bahaya: { latar: W.latar, tekan: W.bahayaLatar, garis: W.bahaya, teks: W.bahaya },
  garisPutih: { latar: W.aksi, tekan: W.aksiTekan, garis: W.teksPadaAksi, teks: W.teksPadaAksi },
};
export function Tombol({ teks, teksKanan, Ikon, jenis = 'utama', besar, mati, onPress, style }: {
  teks: string; teksKanan?: string; Ikon?: LucideIcon; jenis?: Jenis; besar?: boolean; mati?: boolean; onPress: () => void; style?: StyleProp<ViewStyle>;
}) {
  const j = JENIS[jenis];
  const warna = mati ? W.teksKedua : j.teks;
  return (
    <Tekan kecil={0.97}
      onPress={onPress} disabled={mati} accessibilityRole="button" accessibilityState={{ disabled: Boolean(mati) }}
      style={(pressed) => [s.tombol, { minHeight: besar ? 64 : 56, backgroundColor: pressed ? j.tekan : j.latar, borderColor: j.garis }, teksKanan !== undefined && s.pisah, mati && s.mati, style]}>
      {Ikon && <Ikon color={warna} size={22} />}
      <T gaya="subjudul" warna={warna} style={s.susut} tengah>{teks}</T>
      {teksKanan !== undefined && <Denyut nilai={angka(teksKanan)} dari={1.12}><T gaya="subjudul" tebal={800} warna={warna}>{teksKanan}</T></Denyut>}
    </Tekan>
  );
}
export const Tautan = ({ teks, warna = W.tautan, onPress }: { teks: string; warna?: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" style={s.tautan}>
    <T tebal={700} warna={warna} tengah style={s.garisBawah}>{teks}</T>
  </Pressable>
);
export const Pil = ({ teks, pilih, tipis, onPress }: { teks: string; pilih?: boolean; tipis?: boolean; onPress: () => void }) => (
  <Tekan onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: Boolean(pilih) }}
    style={[s.pil, pilih && s.pilPilih, tipis && s.pilTipis]}>
    <T gaya="kecil" tebal={700} warna={pilih ? W.permukaan : tipis ? W.bahaya : W.teks}>{teks}</T>
  </Tekan>
);

/* ---------- Isian ---------- */
export function Isian({ label, nilai, ubah, contoh, ket, salah, uang, desimal, banyak, maks = 40, fokus }: {
  label: string; nilai: string; ubah: (v: string) => void; contoh?: string; ket?: string; salah?: string; uang?: boolean; desimal?: boolean; banyak?: boolean; maks?: number; fokus?: boolean;
}) {
  return (
    <View style={s.isian}>
      <T tebal={700}>{label}</T>
      <TextInput
        value={nilai} onChangeText={(v) => ubah(uang ? (adaAngka(v) ? ribu(angka(v)) : '') : v)} placeholder={contoh} placeholderTextColor={W.teksKedua}
        accessibilityLabel={label} accessibilityHint={salah ?? ket} keyboardType={uang ? 'number-pad' : desimal ? 'decimal-pad' : 'default'} multiline={banyak} maxLength={uang ? 13 : maks} autoFocus={fokus}
        maxFontSizeMultiplier={1.3} style={[s.kotak, salah ? s.kotakSalah : null]} />
      {salah ? <T gaya="kecil" warna={W.bahaya} accessibilityLiveRegion="polite">{salah}</T> : ket ? <Ket>{ket}</Ket> : null}
    </View>
  );
}
export const Cari = ({ nilai, ubah, label }: { nilai: string; ubah: (v: string) => void; label: string }) => (
  <View style={s.cari}>
    <Search color={W.teksKedua} size={22} />
    <TextInput value={nilai} onChangeText={ubah} placeholder={label} placeholderTextColor={W.teksKedua} accessibilityLabel={label}
      returnKeyType="search" autoCorrect={false} maxLength={28} maxFontSizeMultiplier={1.3} style={s.cariIsi} />
    {nilai ? <Pressable onPress={() => ubah('')} accessibilityRole="button" accessibilityLabel="Hapus pencarian" style={s.cariHapus}><X color={W.teks} size={22} /></Pressable> : null}
  </View>
);
const PESAN = {
  berhasil: { latar: W.berhasilLatar, teks: W.berhasil, Ikon: Check },
  awas: { latar: W.awasLatar, teks: W.awas, Ikon: TriangleAlert },
  bahaya: { latar: W.bahayaLatar, teks: W.bahaya, Ikon: TriangleAlert },
};
export const Pesan = ({ jenis = 'bahaya', children }: { jenis?: keyof typeof PESAN; children: string }) => {
  const { latar, teks, Ikon } = PESAN[jenis];
  return (
    <View accessibilityLiveRegion="polite" style={[s.pesan, { backgroundColor: latar }]}>
      <Ikon color={teks} size={22} /><T tebal={700} warna={teks} style={s.penuh}>{children}</T>
    </View>
  );
};
export const Kosong = ({ Ikon, judul, ket, children }: { Ikon?: LucideIcon; judul: string; ket: string; children?: ReactNode }) => (
  <View style={s.kosong}>
    {Ikon ? <Ikon color={W.teksKedua} size={40} /> : null}
    <T gaya="subjudul" tengah>{judul}</T><Ket tengah>{ket}</Ket>{children}
  </View>
);

/* ---------- Daftar ---------- */
export const Daftar = ({ children }: { children: ReactNode }) => <View style={s.daftar}>{children}</View>;
export function Baris({ kiri, judul, ket, kanan, onPress, coret, atas }: {
  kiri?: ReactNode; judul: string; ket?: string; kanan?: ReactNode; onPress?: () => void; coret?: boolean; atas?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessible={Boolean(onPress)} accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [s.baris, !atas && s.batas, pressed && { backgroundColor: W.permukaanTekan }]}>
      {kiri}
      <View style={s.penuh}><T tebal={700} style={coret && s.coret}>{judul}</T>{ket ? <Ket>{ket}</Ket> : null}</View>
      {kanan}
    </Pressable>
  );
}
export const Pasangan = ({ kiri, kanan, warna, tebal = 500 }: { kiri: string; kanan: string; warna?: string; tebal?: number }) => (
  <View style={s.pasangan}><T warna={warna} tebal={tebal} style={s.penuh}>{kiri}</T><T warna={warna} tebal={800}>{kanan}</T></View>
);

export const s = StyleSheet.create({
  penuh: { flex: 1 }, susut: { flexShrink: 1 }, teksTengah: { textAlign: 'center' }, dua: { flexDirection: 'row', gap: J[2] },
  kosong: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: J[2], paddingHorizontal: J[5], paddingVertical: J[8] },
  tirai: { flex: 1, minHeight: 60, backgroundColor: W.tirai },
  lembar: { flexShrink: 1, backgroundColor: W.tirai },
  lembarIsi: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: J[3], padding: J[4], paddingTop: J[5], backgroundColor: W.latar, borderTopLeftRadius: R.l, borderTopRightRadius: R.l },
  tombol: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: J[4], paddingVertical: 6, borderRadius: R.m, borderWidth: 2 },
  pisah: { justifyContent: 'space-between' },
  mati: { backgroundColor: W.permukaanTekan, borderColor: W.permukaanTekan },
  tautan: { minHeight: 48, minWidth: 48, justifyContent: 'center', paddingHorizontal: J[2] }, garisBawah: { textDecorationLine: 'underline' },
  pil: { minHeight: 52, justifyContent: 'center', paddingHorizontal: J[4], borderRadius: 99, backgroundColor: W.permukaan, borderWidth: 1, borderColor: W.garis },
  pilPilih: { backgroundColor: W.teks, borderColor: W.teks }, pilTipis: { backgroundColor: W.bahayaLatar, borderColor: W.bahayaLatar },
  isian: { gap: 6 },
  kotak: { ...huruf('subjudul'), lineHeight: undefined, minHeight: 56, paddingHorizontal: 14, color: W.teks, backgroundColor: W.permukaan, borderWidth: 2, borderColor: W.garisInput, borderRadius: R.s },
  cari: { height: 52, flexDirection: 'row', alignItems: 'center', gap: J[2], paddingLeft: 14, borderRadius: R.m, borderWidth: 1, borderColor: W.garisInput, backgroundColor: W.permukaan },
  cariIsi: { ...huruf('isi', 600), lineHeight: undefined, flex: 1, minWidth: 0, alignSelf: 'stretch', paddingVertical: 0, paddingRight: J[2], color: W.teks },
  cariHapus: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  kotakSalah: { borderColor: W.bahaya },
  pesan: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: J[3], paddingHorizontal: 14, borderRadius: R.s },
  daftar: { backgroundColor: W.permukaan, borderRadius: R.m, overflow: 'hidden' },
  baris: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: J[3], paddingHorizontal: J[4], paddingVertical: J[2] },
  batas: { borderTopWidth: 1, borderTopColor: W.garis }, coret: { textDecorationLine: 'line-through', color: W.teksKedua },
  pasangan: { flexDirection: 'row', alignItems: 'center', gap: J[3] },
  kartu: { backgroundColor: W.permukaan, borderRadius: R.m, padding: J[4], gap: J[2] },
});
