// Kerangka layar: kepala, isi yang bisa digulir, dan tombol bawah. Saat landscape tombol pindah ke panel kanan.
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from './ikon';
import { useKasir } from './keadaan';
import { ISI_MAKS, lebarPanel, modeSamping } from './tata';
import { J, Ket, T, W } from './ui';

export function useSamping() {
  const { width, height } = useWindowDimensions();
  return modeSamping(width, height);
}

export function Layar({ judul, kembali, kanan, atas, bawah, panel, tab, penuhWarna, lebar, children }: {
  judul?: string; kembali?: boolean; kanan?: ReactNode; atas?: ReactNode; bawah?: ReactNode; panel?: ReactNode;
  tab?: boolean; penuhWarna?: boolean; lebar?: boolean; children: ReactNode;
}) {
  const { kembali: mundur } = useKasir();
  const tepi = useSafeAreaInsets(), { width, height } = useWindowDimensions(), samping = modeSamping(width, height);
  const adaPanel = samping && Boolean(bawah || panel), latar = penuhWarna ? W.aksi : W.latar;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'}
      style={[g.penuh, samping && g.baring, { backgroundColor: latar, paddingTop: tepi.top, paddingLeft: samping && tab ? 0 : tepi.left, paddingRight: adaPanel ? 0 : tepi.right }]}>
      <View style={g.penuh}>
        {judul !== undefined && (
          <View style={g.kepala}>
            {kembali && (
              <Pressable onPress={mundur} accessibilityRole="button" accessibilityLabel="Kembali" style={g.kembali}>
                <ChevronLeft color={W.teks} size={26} />
              </Pressable>
            )}
            <T gaya="judul" numberOfLines={2} accessibilityRole="header" style={g.penuh}>{judul}</T>
            {kanan}
          </View>
        )}
        {atas ? <View style={g.atas}>{atas}</View> : null}
        <ScrollView style={g.penuh} contentContainerStyle={[g.isi, !lebar && g.isiMaks, !tab && !bawah && { paddingBottom: J[6] + tepi.bottom }]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
      {adaPanel ? (
        <View style={[g.panel, { width: lebarPanel(width, height) + tepi.right, paddingRight: tepi.right, paddingBottom: tepi.bottom }, penuhWarna && g.panelWarna]}>
          <ScrollView style={g.penuh} keyboardShouldPersistTaps="handled" contentContainerStyle={[g.panelIsi, !panel && g.panelBawah]}>{panel || bawah}</ScrollView>
          {panel && bawah ? <View style={g.panelKaki}>{bawah}</View> : null}
        </View>
      ) : bawah ? (
        <View style={[g.bawah, penuhWarna && g.bawahWarna, { paddingBottom: J[3] + (tab ? 0 : tepi.bottom) }]}><View style={g.bawahIsi}>{bawah}</View></View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

// Baris dengan sakelar. Seluruh baris bisa diketuk.
export function BarisSakelar({ judul, ket, nilai, ubah, atas }: { judul: string; ket?: string; nilai: boolean; ubah: (v: boolean) => void; atas?: boolean }) {
  return (
    <Pressable onPress={() => ubah(!nilai)} accessibilityRole="switch" accessibilityState={{ checked: nilai }} accessibilityLabel={judul} style={[g.sakelar, !atas && g.batas]}>
      <View style={g.penuh}><T tebal={700}>{judul}</T>{ket ? <Ket>{ket}</Ket> : null}</View>
      <View pointerEvents="none"><Switch value={nilai} trackColor={{ true: W.aksi, false: W.garisInput }} thumbColor={W.latar} /></View>
    </Pressable>
  );
}

const g = StyleSheet.create({
  penuh: { flex: 1 }, baring: { flexDirection: 'row' },
  kepala: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: J[3], paddingHorizontal: J[4], paddingTop: J[3], paddingBottom: J[1] },
  kembali: { width: 48, height: 48, marginLeft: -J[3], marginRight: -J[2], alignItems: 'center', justifyContent: 'center' },
  atas: { paddingHorizontal: J[4], paddingTop: J[2], gap: J[2] },
  isi: { flexGrow: 1, gap: J[3], paddingHorizontal: J[4], paddingTop: J[3], paddingBottom: J[6] },
  isiMaks: { width: '100%', maxWidth: ISI_MAKS, alignSelf: 'center' },
  panel: { flexGrow: 0, flexShrink: 0, backgroundColor: W.permukaan, borderLeftWidth: 1, borderLeftColor: W.garis },
  panelWarna: { backgroundColor: W.aksi, borderLeftWidth: 0 },
  panelIsi: { flexGrow: 1, gap: J[2], padding: J[4] }, panelBawah: { justifyContent: 'flex-end' },
  panelKaki: { gap: J[2], paddingHorizontal: J[4], paddingVertical: J[3], borderTopWidth: 1, borderTopColor: W.garis },
  bawah: { paddingHorizontal: J[4], paddingTop: J[3], backgroundColor: W.latar, borderTopWidth: 1, borderTopColor: W.garis },
  bawahWarna: { backgroundColor: W.aksi, borderTopWidth: 0 },
  bawahIsi: { width: '100%', maxWidth: ISI_MAKS, alignSelf: 'center', gap: J[2] },
  sakelar: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: J[3], paddingHorizontal: J[4], paddingVertical: J[2] },
  batas: { borderTopWidth: 1, borderTopColor: W.garis },
});
