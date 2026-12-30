import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Clock, PauseCircle, Search } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppSettings, CartItem, Category, Product, Shift } from '../types/models';
import { colors, fontFamily, radii } from '../theme/tokens';
import { calcCartItemTotal, formatRp, formatWeight } from '../utils/format';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { PageFreshLogo } from '../components/PageFreshLogo';
import { FruitVisual } from '../components/FruitVisual';

interface Props {
  settings: AppSettings;
  categories: Category[];
  products: Product[];
  cart: CartItem[];
  activeShift: Shift | null;
  holdCount: number;
  onPressProduct: (product: Product) => void;
  onAdjustCartQty: (key: string, delta: number) => void;
  onOpenCheckout: () => void;
  onOpenShift: () => void;
  onOpenHoldList: () => void;
}

export function KasirScreen({
  settings,
  categories,
  products,
  cart,
  activeShift,
  holdCount,
  onPressProduct,
  onAdjustCartQty,
  onOpenCheckout,
  onOpenShift,
  onOpenHoldList,
}: Props) {
  const insets = useSafeAreaInsets();
  const { isTabletLandscape, catalogColumns } = useResponsiveLayout();
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCatId !== null && p.categoryId !== selectedCatId) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, selectedCatId, query]);

  const popular = useMemo(() => products.filter((p) => p.isPopular).slice(0, 6), [products]);
  const cartTotal = useMemo(() => cart.reduce((s, it) => s + calcCartItemTotal(it), 0), [cart]);
  const cartQtyMap = useMemo(() => {
    const m = new Map<number, number>();
    for (const it of cart) m.set(it.product.id, (m.get(it.product.id) ?? 0) + 1);
    return m;
  }, [cart]);

  const shiftPillLabel = activeShift
    ? `${activeShift.label} · ${activeShift.cashierName}`
    : `Buka Shift · ${settings.activeCashierName}`;

  if (isTabletLandscape) {
    return (
      <View style={[styles.tabletRoot, { paddingTop: Math.max(12, insets.top) }]}>
        {/* CENTER: Pure white gallery catalog */}
        <ScrollView style={styles.tabletCenter} contentContainerStyle={styles.tabletCenterContent}>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.greetingBold}>{settings.tenantName}</Text>
              <Text style={styles.greetingSub}>Pilih buah segar hari ini</Text>
            </View>
            <View style={styles.headerActions}>
              {settings.shiftEnabled && (
                <Pressable onPress={onOpenShift} style={[styles.shiftPill, activeShift && styles.shiftPillActive]}>
                  <Clock size={14} color={activeShift ? colors.freshText : colors.primary} />
                  <Text style={[styles.shiftText, activeShift && { color: colors.freshText }]}>
                    {shiftPillLabel}
                  </Text>
                </Pressable>
              )}
              {holdCount > 0 && (
                <Pressable onPress={onOpenHoldList} style={styles.holdBadge}>
                  <PauseCircle size={14} color={colors.warningText} />
                  <Text style={styles.holdText}>H{holdCount}</Text>
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.searchWrap}>
            <Search size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Cari mangga, apel, jeruk..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
            />
          </View>

          {/* Borderless Category Bento Grid */}
          <View style={styles.catGrid}>
            <Pressable
              onPress={() => setSelectedCatId(null)}
              style={[styles.catTile, selectedCatId === null && styles.catTileFeatured]}
            >
              <FruitVisual accentColor={selectedCatId === null ? '#FFFFFF' : '#34A853'} size={42} />
              <Text style={[styles.catName, selectedCatId === null && { color: '#FFFFFF' }]}>
                Semua Buah
              </Text>
            </Pressable>
            {categories.slice(0, 5).map((cat) => {
              const active = selectedCatId === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setSelectedCatId(active ? null : cat.id)}
                  style={[styles.catTile, active && styles.catTileFeatured]}
                >
                  <FruitVisual accentColor={active ? '#FFFFFF' : cat.color} size={42} />
                  <Text style={[styles.catName, active && { color: '#FFFFFF' }]} numberOfLines={1}>
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionTitle}>
            {selectedCatId === null && !query ? 'Populer & Katalog' : 'Hasil Produk'}
          </Text>
          <View style={[styles.gridWrap]}>
            {filtered.map((p) => {
              const inCart = cartQtyMap.get(p.id) ?? 0;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => onPressProduct(p)}
                  style={({ pressed }) => [
                    styles.tabletFruitCard,
                    { width: catalogColumns >= 4 ? '23.5%' : '31.5%' },
                    pressed && styles.pressed,
                  ]}
                >
                  {inCart > 0 ? (
                    <View style={styles.qtyDot}>
                      <Text style={styles.qtyDotText}>{inCart}</Text>
                    </View>
                  ) : p.stock <= p.lowStockThreshold ? (
                    <View style={styles.lowDot} />
                  ) : p.isPopular ? (
                    <View style={styles.freshDot} />
                  ) : null}
                  <FruitVisual photoUri={p.photoUri} accentColor={p.accentColor} size={68} borderRadius={18} />
                  <Text style={styles.fruitName} numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text style={[styles.fruitPrice, styles.tabular]}>
                    {formatRp(p.priceRetail)}
                    <Text style={styles.fruitUnit}>/{p.unit}</Text>
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* RIGHT: Soft-mist #F8F9FA "Pesanan" Rail */}
        <View style={[styles.orderRail, { paddingBottom: Math.max(18, insets.bottom + 8) }]}>
          <View style={styles.railHead}>
            <Text style={styles.railTitle}>Pesanan</Text>
            <Text style={styles.railSub}>
              {settings.shiftEnabled && activeShift
                ? `${activeShift.label} · ${activeShift.cashierName}`
                : 'Kasir · Offline'}
            </Text>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.railList} showsVerticalScrollIndicator={false}>
            {cart.length === 0 ? (
              <View style={styles.emptyRail}>
                <Text style={styles.emptyText}>Belum ada buah dipilih.</Text>
                <Text style={styles.emptySub}>Ketuk produk di sebelah kiri untuk menambahkan.</Text>
              </View>
            ) : (
              cart.map((item) => (
                <View key={item.key} style={styles.railItem}>
                  <FruitVisual
                    photoUri={item.product.photoUri}
                    accentColor={item.product.accentColor}
                    size={42}
                    borderRadius={12}
                  />
                  <Text style={styles.railItemName} numberOfLines={1}>
                    {item.product.name}
                  </Text>
                  <Text style={[styles.railItemPrice, styles.tabular]}>
                    {formatRp(calcCartItemTotal(item))}
                  </Text>
                  <View style={styles.stepper}>
                    <Pressable onPress={() => onAdjustCartQty(item.key, -1)} style={styles.stepMinus}>
                      <Text style={styles.stepMinusText}>−</Text>
                    </Pressable>
                    <Text style={[styles.stepQty, styles.tabular]}>{formatWeight(item.qty, item.unit)}</Text>
                    <Pressable onPress={() => onAdjustCartQty(item.key, 1)} style={styles.stepPlus}>
                      <Text style={styles.stepPlusText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.railFooter}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={[styles.totalBig, styles.tabular]}>{formatRp(cartTotal)}</Text>
            <Pressable
              disabled={cart.length === 0}
              onPress={onOpenCheckout}
              style={({ pressed }) => [
                styles.squirclePay,
                cart.length === 0 && { backgroundColor: colors.borderStrong },
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.squirclePayText}>Bayar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  // ── PHONE PORTRAIT (BREW-inspired clean product-hero showcase) ──
  return (
    <View style={[styles.phoneRoot, { paddingTop: Math.max(12, insets.top) }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: cart.length > 0 ? 170 : 108 }}
      >
        <View style={styles.phoneHeader}>
          <View style={styles.brandRow}>
            <PageFreshLogo size={30} />
            <View>
              <Text style={styles.phoneTenant} numberOfLines={1}>
                {settings.tenantName}
              </Text>
              <Text style={styles.phoneSub}>Offline SQLite</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            {holdCount > 0 && (
              <Pressable onPress={onOpenHoldList} style={styles.holdBadge}>
                <PauseCircle size={14} color={colors.warningText} />
                <Text style={styles.holdText}>H{holdCount}</Text>
              </Pressable>
            )}
          </View>
        </View>

        {settings.shiftEnabled && (
          <Pressable
            onPress={onOpenShift}
            style={[styles.phoneShiftBanner, activeShift && { backgroundColor: colors.freshSoft }]}
          >
            <Clock size={15} color={activeShift ? colors.freshText : colors.primary} />
            <Text style={[styles.phoneShiftText, activeShift && { color: colors.freshText }]}>
              {activeShift
                ? `Shift ${activeShift.label} aktif · Kasir: ${activeShift.cashierName}`
                : 'Shift belum dibuka — Ketuk untuk pilih kasir'}
            </Text>
          </Pressable>
        )}

        <View style={styles.searchWrap}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Cari buah segar..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
        </View>

        {!query && selectedCatId === null && (
          <>
            <View style={styles.secHeader}>
              <Text style={styles.sectionTitle}>Buah Segar Hari Ini</Text>
              <Text style={styles.sectionSub}>Siap timbang &amp; langsung bayar</Text>
            </View>
            <FlatList
              horizontal
              data={popular}
              keyExtractor={(item) => `pop-${item.id}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12, paddingVertical: 4 }}
              renderItem={({ item }) => {
                const inCart = cartQtyMap.get(item.id) ?? 0;
                return (
                  <Pressable
                    onPress={() => onPressProduct(item)}
                    style={({ pressed }) => [styles.showcaseCard, pressed && styles.pressed]}
                  >
                    {inCart > 0 ? (
                      <View style={styles.qtyDot}>
                        <Text style={styles.qtyDotText}>{inCart}</Text>
                      </View>
                    ) : (
                      <View style={styles.freshDot} />
                    )}
                    <FruitVisual
                      photoUri={item.photoUri}
                      accentColor={item.accentColor}
                      size={84}
                      borderRadius={20}
                    />
                    <Text style={styles.showcaseName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={[styles.fruitPrice, styles.tabular]}>
                      {formatRp(item.priceRetail)}
                      <Text style={styles.fruitUnit}>/{item.unit}</Text>
                    </Text>
                  </Pressable>
                );
              }}
            />
          </>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <Pressable
            onPress={() => setSelectedCatId(null)}
            style={[styles.chip, selectedCatId === null && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedCatId === null && styles.chipTextActive]}>Semua</Text>
          </Pressable>
          {categories.map((cat) => {
            const active = selectedCatId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCatId(active ? null : cat.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[styles.sectionTitle, { marginBottom: 10 }]}>Semua Buah</Text>
        <View style={styles.phoneGrid}>
          {filtered.map((p) => {
            const inCart = cartQtyMap.get(p.id) ?? 0;
            return (
              <Pressable
                key={p.id}
                onPress={() => onPressProduct(p)}
                style={({ pressed }) => [styles.phoneCard, pressed && styles.pressed]}
              >
                {inCart > 0 ? (
                  <View style={styles.qtyDot}>
                    <Text style={styles.qtyDotText}>{inCart}</Text>
                  </View>
                ) : p.stock <= p.lowStockThreshold ? (
                  <View style={styles.lowDot} />
                ) : null}
                <FruitVisual photoUri={p.photoUri} accentColor={p.accentColor} size={68} borderRadius={18} />
                <Text style={styles.fruitName} numberOfLines={2}>
                  {p.name}
                </Text>
                <Text style={[styles.fruitPrice, styles.tabular]}>
                  {formatRp(p.priceRetail)}
                  <Text style={styles.fruitUnit}>/{p.unit}</Text>
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {cart.length > 0 && (
        <Pressable
          onPress={onOpenCheckout}
          style={({ pressed }) => [
            styles.floatingPayBar,
            { bottom: Math.max(88, insets.bottom + 84) },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.floatingPayText, styles.tabular]}>
            {cart.length} item · {formatRp(cartTotal)}
          </Text>
          <Text style={styles.floatingPayCta}>Bayar →</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  phoneRoot: { flex: 1, backgroundColor: colors.background },
  phoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  phoneTenant: { fontSize: 16, fontFamily: fontFamily.bold, color: colors.textPrimary, maxWidth: 210 },
  phoneSub: { fontSize: 12, fontFamily: fontFamily.medium, color: colors.textSecondary },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  phoneShiftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    marginBottom: 12,
  },
  phoneShiftText: { fontSize: 12, fontFamily: fontFamily.semibold, color: colors.primary },
  shiftPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
  },
  shiftPillActive: { backgroundColor: colors.freshSoft },
  shiftText: { fontSize: 12, fontFamily: fontFamily.bold, color: colors.primary },
  holdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.warningSoft,
  },
  holdText: { fontSize: 12, fontFamily: fontFamily.bold, color: colors.warningText },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.studioTile,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: fontFamily.medium, color: colors.textPrimary },
  secHeader: { marginBottom: 10 },
  sectionTitle: { fontSize: 18, fontFamily: fontFamily.bold, color: colors.textPrimary },
  sectionSub: { fontSize: 12, fontFamily: fontFamily.regular, color: colors.textSecondary },
  showcaseCard: {
    width: 156,
    backgroundColor: colors.studioTile,
    borderRadius: 24,
    padding: 14,
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    position: 'relative',
  },
  showcaseName: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textPrimary },
  chipRow: { gap: 8, paddingVertical: 8, marginBottom: 10 },
  chip: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.studioTile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.textPrimary },
  chipText: { fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  phoneGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  phoneCard: {
    width: '48.2%',
    backgroundColor: colors.studioTile,
    borderRadius: 24,
    padding: 14,
    alignItems: 'center',
    gap: 8,
    position: 'relative',
  },
  freshDot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.fresh,
  },
  lowDot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.warning,
  },
  qtyDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    minWidth: 24,
    height: 24,
    paddingHorizontal: 7,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyDotText: { color: '#FFFFFF', fontSize: 12, fontFamily: fontFamily.bold },
  fruitName: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textPrimary, textAlign: 'center' },
  fruitPrice: { fontSize: 13, fontFamily: fontFamily.bold, color: colors.primary },
  fruitUnit: { fontSize: 12, fontFamily: fontFamily.regular, color: colors.textSecondary },
  floatingPayBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 56,
    borderRadius: 20,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 6,
  },
  floatingPayText: { color: '#FFFFFF', fontSize: 14, fontFamily: fontFamily.bold },
  floatingPayCta: { color: '#FFFFFF', fontSize: 15, fontFamily: fontFamily.bold },

  // Tablet Landscape Split-View
  tabletRoot: { flex: 1, flexDirection: 'row', backgroundColor: colors.background },
  tabletCenter: { flex: 1, backgroundColor: colors.background },
  tabletCenterContent: { padding: 24, gap: 18, paddingBottom: 32 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  greetingBold: { fontSize: 26, fontFamily: fontFamily.bold, color: colors.textPrimary, letterSpacing: -0.5 },
  greetingSub: { fontSize: 16, fontFamily: fontFamily.regular, color: colors.textSecondary },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  catTile: {
    width: '31.5%',
    minHeight: 108,
    borderRadius: 24,
    backgroundColor: colors.studioTile,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  catTileFeatured: { backgroundColor: colors.primary },
  catName: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textPrimary },
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tabletFruitCard: {
    backgroundColor: colors.studioTile,
    borderRadius: 24,
    padding: 14,
    alignItems: 'center',
    gap: 8,
    position: 'relative',
  },
  orderRail: {
    width: 310,
    backgroundColor: colors.orderRail,
    paddingHorizontal: 18,
    paddingTop: 22,
    justifyContent: 'space-between',
  },
  railHead: { marginBottom: 14 },
  railTitle: { fontSize: 22, fontFamily: fontFamily.bold, color: colors.textPrimary },
  railSub: { fontSize: 12, fontFamily: fontFamily.medium, color: colors.textSecondary, marginTop: 2 },
  railList: { gap: 14, paddingBottom: 16 },
  emptyRail: { paddingVertical: 48, alignItems: 'center', gap: 6 },
  emptyText: { fontSize: 14, fontFamily: fontFamily.semibold, color: colors.textPrimary },
  emptySub: { fontSize: 12, fontFamily: fontFamily.regular, color: colors.textSecondary, textAlign: 'center' },
  railItem: { alignItems: 'center', gap: 4, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  railItemName: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textPrimary },
  railItemPrice: { fontSize: 12, fontFamily: fontFamily.medium, color: colors.textSecondary },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  stepMinus: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  stepMinusText: { fontSize: 18, fontFamily: fontFamily.bold, color: colors.textPrimary },
  stepQty: { fontSize: 12, fontFamily: fontFamily.bold, color: colors.textPrimary, minWidth: 50, textAlign: 'center' },
  stepPlus: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.stepperPlus, alignItems: 'center', justifyContent: 'center' },
  stepPlusText: { fontSize: 18, fontFamily: fontFamily.bold, color: '#FFFFFF' },
  railFooter: { alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border, gap: 6 },
  totalLabel: { fontSize: 12, fontFamily: fontFamily.medium, color: colors.textSecondary },
  totalBig: { fontSize: 28, fontFamily: fontFamily.bold, color: colors.textPrimary, marginBottom: 8 },
  squirclePay: { width: '100%', height: 64, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  squirclePayText: { color: '#FFFFFF', fontSize: 17, fontFamily: fontFamily.bold },
  tabular: { fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.88 },
});
