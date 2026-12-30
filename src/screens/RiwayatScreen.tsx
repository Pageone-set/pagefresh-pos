import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, Printer, RotateCcw, Share2, Trash2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppSettings, Shift, Transaction } from '../types/models';
import { colors, fontFamily } from '../theme/tokens';
import { formatDateTimeId, formatRp } from '../utils/format';
import { deleteHoldTransaction, getShiftSummary, settleKasbon, voidTransaction } from '../db/database';
import { printShiftSummary, shareReceiptText } from '../services/printerService';

interface Props {
  settings: AppSettings;
  transactions: Transaction[];
  shifts: Shift[];
  onResumeHold: (tx: Transaction) => Promise<void>;
  onSelectReceipt: (tx: Transaction) => void;
  onDataChanged: () => Promise<void>;
}

type FilterKey = 'all' | 'hold' | 'kasbon' | 'shift';

export function RiwayatScreen({
  settings,
  transactions,
  shifts,
  onResumeHold,
  onSelectReceipt,
  onDataChanged,
}: Props) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<FilterKey>('all');

  const filteredTx = transactions.filter((t) => {
    if (filter === 'hold') return t.status === 'hold';
    if (filter === 'kasbon') return t.status === 'kasbon';
    return t.status !== 'hold';
  });

  const handleVoid = (tx: Transaction) => {
    Alert.alert('Batalkan Transaksi?', `Stok untuk ${tx.invoiceNo} akan dikembalikan otomatis.`, [
      { text: 'Tidak', style: 'cancel' },
      {
        text: 'Batalkan',
        style: 'destructive',
        onPress: async () => {
          await voidTransaction(tx.id);
          await onDataChanged();
        },
      },
    ]);
  };

  return (
    <View style={[styles.root, { paddingTop: Math.max(12, insets.top) }]}>
      <Text style={styles.title}>Riwayat &amp; Kasbon</Text>

      <View style={styles.segRow}>
        {(
          [
            ['all', 'Semua'],
            ['hold', 'Hold'],
            ['kasbon', 'Kasbon'],
            ['shift', 'Shift'],
          ] as Array<[FilterKey, string]>
        ).map(([k, label]) => (
          <Pressable key={k} onPress={() => setFilter(k)} style={[styles.segBtn, filter === k && styles.segActive]}>
            <Text style={[styles.segText, filter === k && styles.segTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 112 }}>
        {filter === 'shift' ? (
          shifts.length === 0 ? (
            <Text style={styles.empty}>Belum ada riwayat shift.</Text>
          ) : (
            shifts.map((s) => (
              <View key={s.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.inv}>Shift {s.label} · {s.cashierName}</Text>
                  <View style={[styles.badge, s.status === 'open' ? styles.badgeGreen : styles.badgeMist]}>
                    <Text style={[styles.badgeText, s.status === 'open' && { color: colors.freshText }]}>
                      {s.status === 'open' ? 'Aktif' : 'Selesai'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.meta}>Buka: {formatDateTimeId(s.openedAt)}</Text>
                {s.closedAt && <Text style={styles.meta}>Tutup: {formatDateTimeId(s.closedAt)}</Text>}
                <Text style={[styles.meta, styles.tabular]}>
                  Modal {formatRp(s.openingCash)}
                  {s.actualCash !== null ? ` · Fisik ${formatRp(s.actualCash)}` : ''}
                  {s.variance !== null ? ` · Selisih ${formatRp(s.variance)}` : ''}
                </Text>
                <Pressable
                  onPress={async () => {
                    try {
                      const sum = await getShiftSummary(s.id);
                      await printShiftSummary(sum, settings);
                    } catch (e: any) {
                      Alert.alert('Printer', e?.message ?? 'Gagal mencetak rekap shift.');
                    }
                  }}
                  style={styles.actionBtn}
                >
                  <Printer size={14} color={colors.primary} />
                  <Text style={styles.actionText}>Cetak Rekap Shift</Text>
                </Pressable>
              </View>
            ))
          )
        ) : filteredTx.length === 0 ? (
          <Text style={styles.empty}>Belum ada transaksi pada tab ini.</Text>
        ) : (
          filteredTx.map((tx) => (
            <View key={tx.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.inv}>#{tx.invoiceNo}</Text>
                <View
                  style={[
                    styles.badge,
                    tx.status === 'paid' && styles.badgeGreen,
                    tx.status === 'kasbon' && styles.badgeAmber,
                    tx.status === 'void' && styles.badgeRed,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      tx.status === 'paid' && { color: colors.freshText },
                      tx.status === 'kasbon' && { color: colors.warningText },
                      tx.status === 'void' && { color: colors.dangerText },
                    ]}
                  >
                    {tx.status.toUpperCase()}
                  </Text>
                </View>
              </View>
              <Text style={styles.meta}>
                {formatDateTimeId(tx.createdAt)} · {tx.paymentMethod.toUpperCase()}
                {tx.cashierName ? ` · Kasir: ${tx.cashierName}` : ''}
                {tx.customerName ? ` · ${tx.customerName}` : ''}
              </Text>
              <Text style={[styles.total, styles.tabular]}>{formatRp(tx.totalAmount)}</Text>

              <View style={styles.actions}>
                {tx.status === 'hold' ? (
                  <>
                    <Pressable onPress={() => onResumeHold(tx)} style={styles.actionBtn}>
                      <RotateCcw size={14} color={colors.primary} />
                      <Text style={styles.actionText}>Lanjutkan</Text>
                    </Pressable>
                    <Pressable
                      onPress={async () => {
                        await deleteHoldTransaction(tx.id);
                        await onDataChanged();
                      }}
                      style={[styles.actionBtn, { backgroundColor: colors.dangerSoft }]}
                    >
                      <Trash2 size={14} color={colors.dangerText} />
                      <Text style={[styles.actionText, { color: colors.dangerText }]}>Hapus</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Pressable onPress={() => onSelectReceipt(tx)} style={styles.actionBtn}>
                      <Printer size={14} color={colors.primary} />
                      <Text style={styles.actionText}>Struk</Text>
                    </Pressable>
                    <Pressable onPress={() => shareReceiptText(tx, settings)} style={styles.actionBtn}>
                      <Share2 size={14} color={colors.textPrimary} />
                      <Text style={[styles.actionText, { color: colors.textPrimary }]}>WA</Text>
                    </Pressable>
                    {tx.status === 'kasbon' && (
                      <Pressable
                        onPress={async () => {
                          await settleKasbon(tx.id);
                          await onDataChanged();
                        }}
                        style={[styles.actionBtn, { backgroundColor: colors.freshSoft }]}
                      >
                        <Check size={14} color={colors.freshText} />
                        <Text style={[styles.actionText, { color: colors.freshText }]}>Lunas</Text>
                      </Pressable>
                    )}
                    {tx.status !== 'void' && (
                      <Pressable onPress={() => handleVoid(tx)} style={[styles.actionBtn, { backgroundColor: colors.dangerSoft }]}>
                        <Text style={[styles.actionText, { color: colors.dangerText }]}>Void</Text>
                      </Pressable>
                    )}
                  </>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },
  title: { fontSize: 22, fontFamily: fontFamily.bold, color: colors.textPrimary, marginBottom: 12 },
  segRow: { flexDirection: 'row', backgroundColor: colors.studioTile, borderRadius: 16, padding: 4, marginBottom: 14 },
  segBtn: { flex: 1, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: colors.textPrimary },
  segText: { fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textSecondary },
  segTextActive: { color: '#FFFFFF' },
  card: { backgroundColor: colors.studioTile, borderRadius: 22, padding: 14, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inv: { fontSize: 14, fontFamily: fontFamily.bold, color: colors.textPrimary },
  meta: { fontSize: 12, fontFamily: fontFamily.medium, color: colors.textSecondary },
  total: { fontSize: 18, fontFamily: fontFamily.bold, color: colors.primary },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 },
  badgeGreen: { backgroundColor: colors.freshSoft },
  badgeAmber: { backgroundColor: colors.warningSoft },
  badgeRed: { backgroundColor: colors.dangerSoft },
  badgeMist: { backgroundColor: '#FFFFFF' },
  badgeText: { fontSize: 12, fontFamily: fontFamily.bold, color: colors.textSecondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFFFFF', paddingHorizontal: 12, height: 36, borderRadius: 12 },
  actionText: { fontSize: 12, fontFamily: fontFamily.bold, color: colors.primary },
  empty: { textAlign: 'center', color: colors.textSecondary, paddingVertical: 40, fontSize: 14, fontFamily: fontFamily.medium },
  tabular: { fontVariant: ['tabular-nums'] },
});
