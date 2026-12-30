import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Product, UnitType } from '../types/models';
import { colors, fontFamily, radii } from '../theme/tokens';
import { formatRp, parseDecimalInput, parseIntegerInput, resolveUnitPrice } from '../utils/format';
import { FruitVisual } from './FruitVisual';

const UNITS: UnitType[] = ['kg', 'ons', 'pcs', 'ikat', 'pak', 'dus'];
const QUICK_WEIGHTS = [0.25, 0.5, 1, 1.25, 1.5, 2];
const QUICK_COUNTS = [1, 2, 3, 5, 10];

interface Props {
  visible: boolean;
  product: Product | null;
  onClose: () => void;
  onConfirm: (payload: {
    product: Product;
    unit: UnitType;
    qty: number;
    isWholesale: boolean;
    unitPrice: number;
    discountAmount: number;
    note: string;
  }) => void;
}

export function WeightModal({ visible, product, onClose, onConfirm }: Props) {
  const [unit, setUnit] = useState<UnitType>('kg');
  const [qtyText, setQtyText] = useState('1');
  const [forceWholesale, setForceWholesale] = useState(false);
  const [discountText, setDiscountText] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (product) {
      setUnit(product.unit);
      setQtyText('1');
      setForceWholesale(false);
      setDiscountText('');
      setNote('');
    }
  }, [product, visible]);

  if (!product) return null;

  const qty = parseDecimalInput(qtyText);
  const { unitPrice, isWholesale } = resolveUnitPrice(product, qty, forceWholesale);
  const discountAmount = parseIntegerInput(discountText);
  const subtotal = Math.max(0, Math.round(qty * unitPrice) - discountAmount);
  const quickList = unit === 'kg' || unit === 'ons' ? QUICK_WEIGHTS : QUICK_COUNTS;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{product.name}</Text>
              <Text style={styles.subtitle}>
                {formatRp(unitPrice)} / {unit}
                {isWholesale ? ' · Harga Grosir' : ''}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            <View style={styles.heroCircle}>
              <FruitVisual
                photoUri={product.photoUri}
                accentColor={product.accentColor}
                size={112}
                borderRadius={56}
              />
            </View>

            <Text style={styles.sectionLabel}>Pilih Cepat Jumlah / Berat</Text>
            <View style={styles.pillRow}>
              {quickList.map((val) => {
                const label = String(val).replace('.', ',');
                const active = Math.abs(qty - val) < 0.001;
                return (
                  <Pressable
                    key={val}
                    onPress={() => setQtyText(label)}
                    style={[styles.pill, active && styles.pillActive]}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextActive]}>
                      {label} {unit}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Satuan</Text>
            <View style={styles.pillRow}>
              {UNITS.map((u) => {
                const active = unit === u;
                return (
                  <Pressable
                    key={u}
                    onPress={() => setUnit(u)}
                    style={[styles.unitPill, active && styles.unitPillActive]}
                  >
                    <Text style={[styles.unitPillText, active && styles.unitPillTextActive]}>
                      {u}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionLabel}>Jumlah ({unit})</Text>
                <TextInput
                  value={qtyText}
                  onChangeText={setQtyText}
                  keyboardType="decimal-pad"
                  placeholder="mis. 1,25"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.tabular]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionLabel}>Diskon Item (Rp)</Text>
                <TextInput
                  value={discountText}
                  onChangeText={setDiscountText}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.tabular]}
                />
              </View>
            </View>

            {product.priceWholesale > 0 && (
              <View style={styles.pillRow}>
                <Pressable
                  onPress={() => setForceWholesale(false)}
                  style={[styles.pill, !isWholesale && styles.pillDark]}
                >
                  <Text style={[styles.pillText, !isWholesale && styles.pillTextActive]}>
                    Eceran {formatRp(product.priceRetail)}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setForceWholesale(true)}
                  style={[styles.pill, isWholesale && styles.pillDark]}
                >
                  <Text style={[styles.pillText, isWholesale && styles.pillTextActive]}>
                    Grosir {formatRp(product.priceWholesale)}
                  </Text>
                </Pressable>
              </View>
            )}

            <Text style={styles.sectionLabel}>Catatan (Opsional)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Contoh: pilih yang manis / kupas"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
          </ScrollView>

          <Pressable
            disabled={qty <= 0}
            onPress={() => {
              onConfirm({
                product,
                unit,
                qty,
                isWholesale,
                unitPrice,
                discountAmount,
                note,
              });
              onClose();
            }}
            style={({ pressed }) => [
              styles.cta,
              qty <= 0 && styles.ctaDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.ctaText, styles.tabular]}>
              Tambah · {formatRp(subtotal)}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 22,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 20,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: fontFamily.medium,
    color: colors.primary,
    marginTop: 2,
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
    paddingBottom: 16,
    gap: 12,
  },
  heroCircle: {
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: colors.studioTile,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: fontFamily.semibold,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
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
  unitPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
  },
  unitPillActive: {
    backgroundColor: colors.textPrimary,
  },
  unitPillText: {
    fontSize: 12,
    fontFamily: fontFamily.semibold,
    color: colors.textSecondary,
  },
  unitPillTextActive: {
    color: '#FFFFFF',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 12,
  },
  input: {
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.studioTile,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: fontFamily.medium,
    color: colors.textPrimary,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  cta: {
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaDisabled: {
    backgroundColor: colors.borderStrong,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: fontFamily.bold,
  },
  pressed: {
    opacity: 0.9,
  },
});
