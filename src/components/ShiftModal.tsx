import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Clock, PlusCircle, Printer, UserRound, X } from 'lucide-react-native';
import { AppSettings, Cashier, Shift, ShiftLabel, ShiftSummary } from '../types/models';
import { colors, fontFamily, radii } from '../theme/tokens';
import { calcShiftCashVariance, formatDateTimeId, formatRp, parseIntegerInput } from '../utils/format';
import { addCashExpense, closeShift, getShiftSummary, openShift } from '../db/database';
import { printShiftSummary } from '../services/printerService';

const SHIFT_LABELS: ShiftLabel[] = ['Pagi', 'Siang', 'Sore', 'Malam'];

interface Props {
  visible: boolean;
  settings: AppSettings;
  cashiers: Cashier[];
  activeShift: Shift | null;
  onClose: () => void;
  onShiftChanged: (shift: Shift | null, cashierName?: string) => Promise<void>;
}

export function ShiftModal({
  visible,
  settings,
  cashiers,
  activeShift,
  onClose,
  onShiftChanged,
}: Props) {
  const [selectedCashier, setSelectedCashier] = useState(settings.activeCashierName || 'Admin');
  const [customCashier, setCustomCashier] = useState('');
  const [shiftLabel, setShiftLabel] = useState<ShiftLabel>('Pagi');
  const [openingCashText, setOpeningCashText] = useState('200000');
  const [notes, setNotes] = useState('');

  const [summary, setSummary] = useState<ShiftSummary | null>(null);
  const [actualCashText, setActualCashText] = useState('');
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseAmountText, setExpenseAmountText] = useState('');
  const [busy, setBusy] = useState(false);

  const loadSummary = async (shiftId: number) => {
    try {
      const s = await getShiftSummary(shiftId);
      setSummary(s);
      setActualCashText(String(s.expectedCash));
    } catch {
      setSummary(null);
    }
  };

  useEffect(() => {
    if (!visible) return;
    setSelectedCashier(activeShift?.cashierName ?? settings.activeCashierName ?? 'Admin');
    setCustomCashier('');
    setNotes('');
    if (activeShift) {
      loadSummary(activeShift.id);
    } else {
      setSummary(null);
      const hr = new Date().getHours();
      setShiftLabel(hr < 11 ? 'Pagi' : hr < 15 ? 'Siang' : hr < 19 ? 'Sore' : 'Malam');
    }
  }, [visible, activeShift]);

  const handleOpenShift = async () => {
    const finalName = customCashier.trim() || selectedCashier.trim() || 'Admin';
    setBusy(true);
    try {
      const opened = await openShift({
        cashierName: finalName,
        label: shiftLabel,
        openingCash: parseIntegerInput(openingCashText),
        notes,
      });
      await onShiftChanged(opened, finalName);
      onClose();
    } catch (e: any) {
      Alert.alert('Gagal Buka Shift', e?.message ?? 'Terjadi kesalahan.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddExpense = async () => {
    if (!activeShift) return;
    const amount = parseIntegerInput(expenseAmountText);
    if (!expenseTitle.trim() || amount <= 0) {
      Alert.alert('Lengkapi Data', 'Masukkan keterangan dan nominal pengeluaran.');
      return;
    }
    setBusy(true);
    try {
      await addCashExpense(activeShift.id, expenseTitle, amount);
      setExpenseTitle('');
      setExpenseAmountText('');
      await loadSummary(activeShift.id);
    } finally {
      setBusy(false);
    }
  };

  const handleCloseShift = async () => {
    if (!activeShift || !summary) return;
    const actualCash = parseIntegerInput(actualCashText);
    setBusy(true);
    try {
      const closed = await closeShift(activeShift.id, actualCash, notes);
      await onShiftChanged(null, closed.shift.cashierName);
      Alert.alert(
        'Shift Ditutup',
        `Rekap Shift ${closed.shift.label} (${closed.shift.cashierName}) tersimpan.\nSelisih: ${formatRp(closed.shift.variance ?? 0)}`,
        [
          {
            text: 'Cetak Rekap',
            onPress: async () => {
              try {
                await printShiftSummary(closed, settings);
              } catch (err: any) {
                Alert.alert('Printer', err?.message ?? 'Gagal mencetak rekap shift.');
              }
            },
          },
          { text: 'Selesai', style: 'cancel' },
        ]
      );
      onClose();
    } catch (e: any) {
      Alert.alert('Gagal Tutup Shift', e?.message ?? 'Terjadi kesalahan.');
    } finally {
      setBusy(false);
    }
  };

  const varianceInfo = summary
    ? calcShiftCashVariance(
        summary.shift.openingCash,
        summary.cashSales,
        summary.totalExpenses,
        parseIntegerInput(actualCashText)
      )
    : null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.iconCircle}>
                <Clock size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={styles.title}>
                  {activeShift ? `Shift ${activeShift.label} Aktif` : 'Buka Shift Baru'}
                </Text>
                <Text style={styles.subtitle}>
                  {activeShift
                    ? `${activeShift.cashierName} · ${formatDateTimeId(activeShift.openedAt)}`
                    : 'Pilih nama kasir & modal awal laci'}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {!activeShift ? (
              <>
                <Text style={styles.label}>Pilih Nama Kasir</Text>
                <View style={styles.pillRow}>
                  {cashiers.filter((c) => c.isActive).map((c) => {
                    const active = !customCashier.trim() && selectedCashier === c.name;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => {
                          setSelectedCashier(c.name);
                          setCustomCashier('');
                        }}
                        style={[styles.pill, active && styles.pillActive]}
                      >
                        <UserRound size={13} color={active ? '#FFFFFF' : colors.textPrimary} />
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>{c.name}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <TextInput
                  value={customCashier}
                  onChangeText={setCustomCashier}
                  placeholder="Atau ketik nama kasir baru..."
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Label Shift</Text>
                <View style={styles.pillRow}>
                  {SHIFT_LABELS.map((lbl) => {
                    const active = shiftLabel === lbl;
                    return (
                      <Pressable
                        key={lbl}
                        onPress={() => setShiftLabel(lbl)}
                        style={[styles.pill, active && styles.pillDark]}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>{lbl}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.label}>Modal Awal Laci (Rp)</Text>
                <TextInput
                  value={openingCashText}
                  onChangeText={setOpeningCashText}
                  keyboardType="number-pad"
                  placeholder="200000"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.tabular]}
                />

                <Pressable
                  disabled={busy}
                  onPress={handleOpenShift}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryBtnText}>Mulai Shift &amp; Kasir</Text>
                </Pressable>
              </>
            ) : (
              summary && (
                <>
                  <View style={styles.heroCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.heroLabel}>TOTAL OMZET SHIFT</Text>
                      <Text style={styles.heroGreen}>{summary.txCount} Nota</Text>
                    </View>
                    <Text style={[styles.heroValue, styles.tabular]}>{formatRp(summary.totalSales)}</Text>
                    <View style={styles.heroSubRow}>
                      <Text style={styles.heroSub}>Tunai {formatRp(summary.cashSales)}</Text>
                      <Text style={styles.heroSub}>QRIS {formatRp(summary.qrisSales)}</Text>
                    </View>
                  </View>

                  <View style={styles.tile}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.tileKey}>Modal Awal</Text>
                      <Text style={[styles.tileVal, styles.tabular]}>{formatRp(summary.shift.openingCash)}</Text>
                    </View>
                    <View style={styles.rowBetween}>
                      <Text style={styles.tileKey}>Penjualan Tunai</Text>
                      <Text style={[styles.tileVal, styles.tabular]}>+{formatRp(summary.cashSales)}</Text>
                    </View>
                    <View style={styles.rowBetween}>
                      <Text style={styles.tileKey}>Pengeluaran Kas Kecil</Text>
                      <Text style={[styles.tileVal, styles.tabular, { color: colors.dangerText }]}>
                        -{formatRp(summary.totalExpenses)}
                      </Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.rowBetween}>
                      <Text style={[styles.tileKey, { fontFamily: fontFamily.bold, color: colors.textPrimary }]}>
                        Kas Seharusnya
                      </Text>
                      <Text style={[styles.tileVal, styles.tabular, { color: colors.primary, fontSize: 16 }]}>
                        {formatRp(summary.expectedCash)}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.label}>Catat Pengeluaran Kas Kecil</Text>
                  <View style={styles.expRow}>
                    <TextInput
                      value={expenseTitle}
                      onChangeText={setExpenseTitle}
                      placeholder="Plastik, es, parkir..."
                      placeholderTextColor={colors.textMuted}
                      style={[styles.input, { flex: 1.3 }]}
                    />
                    <TextInput
                      value={expenseAmountText}
                      onChangeText={setExpenseAmountText}
                      keyboardType="number-pad"
                      placeholder="Rp"
                      placeholderTextColor={colors.textMuted}
                      style={[styles.input, styles.tabular, { flex: 0.9 }]}
                    />
                    <Pressable onPress={handleAddExpense} style={styles.addExpBtn}>
                      <PlusCircle size={20} color="#FFFFFF" />
                    </Pressable>
                  </View>

                  <Text style={styles.label}>Uang Fisik Saat Tutup Shift (Rp)</Text>
                  <TextInput
                    value={actualCashText}
                    onChangeText={setActualCashText}
                    keyboardType="number-pad"
                    style={[styles.input, styles.tabular]}
                  />
                  {varianceInfo && (
                    <View style={styles.varianceRow}>
                      <Text style={styles.tileKey}>Selisih Kas:</Text>
                      <Text
                        style={[
                          styles.tileVal,
                          styles.tabular,
                          {
                            color:
                              varianceInfo.variance === 0
                                ? colors.freshText
                                : varianceInfo.variance < 0
                                ? colors.dangerText
                                : colors.primary,
                          },
                        ]}
                      >
                        {varianceInfo.variance > 0 ? '+' : ''}
                        {formatRp(varianceInfo.variance)}
                      </Text>
                    </View>
                  )}

                  <View style={styles.actionRow}>
                    <Pressable
                      onPress={async () => {
                        try {
                          await printShiftSummary(summary, settings);
                        } catch (e: any) {
                          Alert.alert('Printer', e?.message ?? 'Gagal mencetak.');
                        }
                      }}
                      style={[styles.secondaryBtn, { flex: 1 }]}
                    >
                      <Printer size={16} color={colors.primary} />
                      <Text style={styles.secondaryBtnText}>Cetak Rekap</Text>
                    </Pressable>
                    <Pressable
                      disabled={busy}
                      onPress={handleCloseShift}
                      style={[styles.primaryBtn, { flex: 1.3, backgroundColor: colors.textPrimary }]}
                    >
                      <Text style={styles.primaryBtnText}>Tutup Shift</Text>
                    </Pressable>
                  </View>
                </>
              )
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(32, 33, 36, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: fontFamily.medium,
    color: colors.textSecondary,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.studioTile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: 12,
    paddingBottom: 16,
  },
  label: {
    fontSize: 12,
    fontFamily: fontFamily.semibold,
    color: colors.textSecondary,
    marginTop: 4,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.studioTile,
  },
  pillActive: {
    backgroundColor: colors.primary,
  },
  pillDark: {
    backgroundColor: colors.textPrimary,
  },
  pillText: {
    fontSize: 13,
    fontFamily: fontFamily.semibold,
    color: colors.textPrimary,
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  input: {
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.studioTile,
    paddingHorizontal: 14,
    fontSize: 14,
    fontFamily: fontFamily.medium,
    color: colors.textPrimary,
  },
  heroCard: {
    backgroundColor: colors.surfaceHero,
    borderRadius: 22,
    padding: 18,
    gap: 6,
  },
  heroLabel: {
    fontSize: 12,
    fontFamily: fontFamily.semibold,
    color: colors.textOnHeroMuted,
  },
  heroGreen: {
    fontSize: 12,
    fontFamily: fontFamily.bold,
    color: colors.fresh,
  },
  heroValue: {
    fontSize: 28,
    fontFamily: fontFamily.bold,
    color: '#FFFFFF',
  },
  heroSubRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  heroSub: {
    fontSize: 12,
    fontFamily: fontFamily.medium,
    color: '#DADCE0',
  },
  tile: {
    backgroundColor: colors.studioTile,
    borderRadius: 20,
    padding: 16,
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tileKey: {
    fontSize: 13,
    fontFamily: fontFamily.medium,
    color: colors.textSecondary,
  },
  tileVal: {
    fontSize: 14,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  expRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  addExpBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.fresh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  varianceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: fontFamily.bold,
  },
  secondaryBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  secondaryBtnText: {
    color: colors.primary,
    fontSize: 14,
    fontFamily: fontFamily.bold,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.9,
  },
});
