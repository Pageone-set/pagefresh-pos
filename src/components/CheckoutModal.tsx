import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Banknote, BookOpen, Landmark, PauseCircle, QrCode, X } from 'lucide-react-native';
import { AppSettings, CartItem, PaymentMethod, Shift } from '../types/models';
import { colors, fontFamily, radii } from '../theme/tokens';
import { calcCartItemTotal, calcRounding, formatRp, formatWeight, parseIntegerInput } from '../utils/format';

interface Props {
  visible: boolean;
  items: CartItem[];
  settings: AppSettings;
  activeShift: Shift | null;
  onClose: () => void;
  onComplete: (payload: {
    paymentMethod: PaymentMethod;
    isHold: boolean;
    discountAmount: number;
    roundingAmount: number;
    paidAmount: number;
    customerName: string;
    notes: string;
  }) => Promise<void>;
}

const METHODS: Array<{ key: PaymentMethod; label: string; Icon: React.ComponentType<any> }> = [
  { key: 'tunai', label: 'Tunai', Icon: Banknote },
  { key: 'qris', label: 'QRIS', Icon: QrCode },
  { key: 'transfer', label: 'Transfer', Icon: Landmark },
  { key: 'kasbon', label: 'Kasbon', Icon: BookOpen },
];

export function CheckoutModal({ visible, items, settings, activeShift, onClose, onComplete }: Props) {
  const [method, setMethod] = useState<PaymentMethod>('tunai');
  const [discountText, setDiscountText] = useState('');
  const [useRounding, setUseRounding] = useState(settings.roundingEnabled);
  const [paidText, setPaidText] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const subtotal = items.reduce((s, it) => s + calcCartItemTotal(it), 0);
  const discountAmount = parseIntegerInput(discountText);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const { roundedTotal, roundingDelta } = calcRounding(afterDiscount, useRounding, settings.roundingStep);
  const paidAmount = method === 'tunai' ? parseIntegerInput(paidText) : roundedTotal;
  const changeAmount = method === 'tunai' ? Math.max(0, paidAmount - roundedTotal) : 0;

  useEffect(() => {
    if (visible) {
      setMethod('tunai');
      setDiscountText('');
      setUseRounding(settings.roundingEnabled);
      setPaidText(String(calcRounding(subtotal, settings.roundingEnabled, settings.roundingStep).roundedTotal));
      setCustomerName('');
      setNotes('');
    }
  }, [visible, subtotal, settings.roundingEnabled, settings.roundingStep]);

  const submit = async (isHold: boolean) => {
    if (!isHold && method === 'kasbon' && !customerName.trim()) {
      Alert.alert('Nama Pelanggan', 'Masukkan nama pelanggan untuk transaksi Kasbon.');
      return;
    }
    if (!isHold && method === 'tunai' && paidAmount < roundedTotal) {
      Alert.alert('Uang Kurang', 'Nominal uang diterima masih kurang dari total bayar.');
      return;
    }
    setBusy(true);
    try {
      await onComplete({
        paymentMethod: method,
        isHold,
        discountAmount,
        roundingAmount: roundingDelta,
        paidAmount,
        customerName,
        notes,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Pembayaran</Text>
              <Text style={styles.subtitle}>
                {items.length} item
                {settings.shiftEnabled && (activeShift?.cashierName || settings.activeCashierName)
                  ? ` · Kasir: ${activeShift?.cashierName ?? settings.activeCashierName}`
                  : ''}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={() => submit(true)} style={styles.holdBtn}>
                <PauseCircle size={16} color={colors.warningText} />
                <Text style={styles.holdBtnText}>Parkir</Text>
              </Pressable>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <X size={20} color={colors.textPrimary} />
              </Pressable>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            <View style={styles.summaryTile}>
              {items.slice(0, 4).map((it) => (
                <View key={it.key} style={styles.rowBetween}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {it.product.name} ({formatWeight(it.qty, it.unit)})
                  </Text>
                  <Text style={[styles.itemPrice, styles.tabular]}>{formatRp(calcCartItemTotal(it))}</Text>
                </View>
              ))}
              {items.length > 4 && (
                <Text style={styles.moreText}>+{items.length - 4} item lainnya</Text>
              )}
              <View style={styles.divider} />
              <View style={styles.rowBetween}>
                <Text style={styles.totalLabel}>Total Bayar</Text>
                <Text style={[styles.totalValue, styles.tabular]}>{formatRp(roundedTotal)}</Text>
              </View>
            </View>

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionLabel}>Diskon Nota (Rp)</Text>
                <TextInput
                  value={discountText}
                  onChangeText={setDiscountText}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.tabular]}
                />
              </View>
              <View style={styles.roundBox}>
                <Text style={styles.sectionLabel}>Pembulatan</Text>
                <Switch
                  value={useRounding}
                  onValueChange={setUseRounding}
                  trackColor={{ true: colors.primary, false: colors.borderStrong }}
                />
              </View>
            </View>

            <Text style={styles.sectionLabel}>Metode Pembayaran</Text>
            <View style={styles.methodGrid}>
              {METHODS.map(({ key, label, Icon }) => {
                const active = method === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setMethod(key)}
                    style={[styles.methodTile, active && styles.methodTileActive]}
                  >
                    <Icon size={18} color={active ? '#FFFFFF' : colors.textPrimary} />
                    <Text style={[styles.methodText, active && styles.methodTextActive]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {method === 'tunai' && (
              <>
                <Text style={styles.sectionLabel}>Uang Diterima (Rp)</Text>
                <TextInput
                  value={paidText}
                  onChangeText={setPaidText}
                  keyboardType="number-pad"
                  style={[styles.input, styles.tabular, { fontSize: 18, fontFamily: fontFamily.bold }]}
                />
                <View style={styles.pillRow}>
                  {[
                    { label: 'Uang Pas', val: roundedTotal },
                    { label: '50rb', val: 50000 },
                    { label: '100rb', val: 100000 },
                    { label: '200rb', val: 200000 },
                  ].map((b) => (
                    <Pressable key={b.label} onPress={() => setPaidText(String(b.val))} style={styles.cashChip}>
                      <Text style={[styles.cashChipText, styles.tabular]}>{b.label}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={styles.changeTile}>
                  <Text style={styles.changeLabel}>Kembalian</Text>
                  <Text style={[styles.changeValue, styles.tabular]}>{formatRp(changeAmount)}</Text>
                </View>
              </>
            )}

            {method === 'qris' && (
              <View style={styles.qrisBox}>
                {settings.qrisImageUri ? (
                  <Image source={{ uri: settings.qrisImageUri }} style={styles.qrisImg} resizeMode="contain" />
                ) : (
                  <Text style={styles.moreText}>
                    Belum ada gambar QRIS statis. Anda dapat mengunggahnya di Pengaturan → Profil Tenant.
                  </Text>
                )}
              </View>
            )}

            {(method === 'kasbon' || method === 'transfer') && (
              <>
                <Text style={styles.sectionLabel}>
                  {method === 'kasbon' ? 'Nama Pelanggan (Wajib)' : 'Nama Pelanggan (Opsional)'}
                </Text>
                <TextInput
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholder="Contoh: Bu Rina"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
              </>
            )}

            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Catatan nota (opsional)"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
          </ScrollView>

          <Pressable
            disabled={busy}
            onPress={() => submit(false)}
            style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
          >
            <Text style={[styles.ctaText, styles.tabular]}>
              {method === 'kasbon' ? 'Simpan Kasbon' : 'Selesaikan'} · {formatRp(roundedTotal)}
            </Text>
          </Pressable>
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
    maxHeight: '92%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: fontFamily.medium,
    color: colors.textSecondary,
  },
  holdBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.warningSoft,
  },
  holdBtnText: {
    fontSize: 12,
    fontFamily: fontFamily.bold,
    color: colors.warningText,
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
    paddingBottom: 14,
  },
  summaryTile: {
    backgroundColor: colors.studioTile,
    borderRadius: 20,
    padding: 16,
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  itemName: {
    flex: 1,
    fontSize: 13,
    fontFamily: fontFamily.medium,
    color: colors.textSecondary,
  },
  itemPrice: {
    fontSize: 13,
    fontFamily: fontFamily.semibold,
    color: colors.textPrimary,
  },
  moreText: {
    fontSize: 12,
    fontFamily: fontFamily.medium,
    color: colors.textMuted,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: 15,
    fontFamily: fontFamily.semibold,
    color: colors.textPrimary,
  },
  totalValue: {
    fontSize: 22,
    fontFamily: fontFamily.bold,
    color: colors.primary,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-end',
  },
  roundBox: {
    backgroundColor: colors.studioTile,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: fontFamily.semibold,
    color: colors.textSecondary,
    marginBottom: 4,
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
  methodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  methodTile: {
    width: '48%',
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.studioTile,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  methodTileActive: {
    backgroundColor: colors.primary,
  },
  methodText: {
    fontSize: 14,
    fontFamily: fontFamily.semibold,
    color: colors.textPrimary,
  },
  methodTextActive: {
    color: '#FFFFFF',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cashChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
  },
  cashChipText: {
    fontSize: 13,
    fontFamily: fontFamily.semibold,
    color: colors.textPrimary,
  },
  changeTile: {
    backgroundColor: colors.freshSoft,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  changeLabel: {
    fontSize: 14,
    fontFamily: fontFamily.semibold,
    color: colors.freshText,
  },
  changeValue: {
    fontSize: 22,
    fontFamily: fontFamily.bold,
    color: colors.freshText,
  },
  qrisBox: {
    backgroundColor: colors.studioTile,
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
  },
  qrisImg: {
    width: 180,
    height: 180,
    borderRadius: 12,
  },
  cta: {
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: fontFamily.bold,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.9,
  },
});
