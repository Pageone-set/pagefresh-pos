import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
  JetBrainsMono_600SemiBold,
} from '@expo-google-fonts/jetbrains-mono';
import {
  AppSettings,
  CartItem,
  Cashier,
  Category,
  MainTab,
  PaymentMethod,
  Product,
  Shift,
  StockMovement,
  Transaction,
  UnitType,
} from './src/types/models';
import {
  DEFAULT_SETTINGS,
  createTransaction,
  deleteHoldTransaction,
  getActiveShift,
  listCashiers,
  listCategories,
  listProducts,
  listShifts,
  listStockMovements,
  listTransactions,
  loadSettings,
  saveSettings,
} from './src/db/database';
import { colors } from './src/theme/tokens';
import { useResponsiveLayout } from './src/hooks/useResponsiveLayout';
import { FloatingNav } from './src/components/FloatingNav';
import { WeightModal } from './src/components/WeightModal';
import { ShiftModal } from './src/components/ShiftModal';
import { CheckoutModal } from './src/components/CheckoutModal';
import { ReceiptModal } from './src/components/ReceiptModal';
import { KasirScreen } from './src/screens/KasirScreen';
import { ProdukScreen } from './src/screens/ProdukScreen';
import { RiwayatScreen } from './src/screens/RiwayatScreen';
import { LaporanPengaturanScreen } from './src/screens/LaporanPengaturanScreen';
import { printTransactionReceipt } from './src/services/printerService';

function MainApp() {
  const { isTabletLandscape } = useResponsiveLayout();
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
  });

  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<MainTab>('kasir');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [cashiers, setCashiers] = useState<Cashier[]>([]);
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [weightProduct, setWeightProduct] = useState<Product | null>(null);
  const [shiftModalVisible, setShiftModalVisible] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);

  const loadAll = useCallback(async () => {
    const [s, cs, actShift, shList, cats, prods, movs, txs] = await Promise.all([
      loadSettings(),
      listCashiers(),
      getActiveShift(),
      listShifts(),
      listCategories(),
      listProducts(),
      listStockMovements(),
      listTransactions(),
    ]);
    setSettings(s);
    setCashiers(cs);
    setActiveShift(actShift);
    setShifts(shList);
    setCategories(cats);
    setProducts(prods);
    setMovements(movs);
    setTransactions(txs);
    setReady(true);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUpdateSettings = async (next: AppSettings) => {
    await saveSettings(next);
    setSettings(next);
  };

  const handleShiftChanged = async (shift: Shift | null, cashierName?: string) => {
    setActiveShift(shift);
    if (cashierName) {
      const next = { ...settings, activeCashierName: cashierName };
      await saveSettings(next);
      setSettings(next);
    }
    await loadAll();
  };

  const handleAddToCart = (payload: {
    product: Product;
    unit: UnitType;
    qty: number;
    isWholesale: boolean;
    unitPrice: number;
    discountAmount: number;
    note: string;
  }) => {
    const key = `${payload.product.id}-${payload.unit}-${payload.isWholesale ? 'w' : 'r'}-${Date.now()}`;
    setCart((prev) => [...prev, { key, ...payload }]);
  };

  const handleAdjustCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) => {
          if (it.key !== key) return it;
          const step = it.unit === 'kg' || it.unit === 'ons' ? 0.25 : 1;
          const nextQty = Number((it.qty + delta * step).toFixed(2));
          return { ...it, qty: nextQty };
        })
        .filter((it) => it.qty > 0)
    );
  };

  const handleCheckoutComplete = async (payload: {
    paymentMethod: PaymentMethod;
    isHold: boolean;
    discountAmount: number;
    roundingAmount: number;
    paidAmount: number;
    customerName: string;
    notes: string;
  }) => {
    const cashierName = settings.shiftEnabled
      ? activeShift?.cashierName ?? settings.activeCashierName
      : null;
    const status = payload.isHold
      ? 'hold'
      : payload.paymentMethod === 'kasbon'
      ? 'kasbon'
      : 'paid';

    const tx = await createTransaction({
      items: cart,
      paymentMethod: payload.paymentMethod,
      status,
      discountAmount: payload.discountAmount,
      roundingAmount: payload.roundingAmount,
      paidAmount: payload.paidAmount,
      customerName: payload.customerName,
      notes: payload.notes,
      shift: settings.shiftEnabled ? activeShift : null,
      cashierName,
    });

    setCart([]);
    setCheckoutVisible(false);
    await loadAll();

    if (payload.isHold) {
      Alert.alert('Transaksi Diparkir', `Keranjang disimpan sebagai #${tx.invoiceNo}.`);
      return;
    }

    setReceiptTx(tx);
    if (settings.autoPrint && settings.printerAddress) {
      try {
        await printTransactionReceipt(tx, settings);
      } catch {
        // User can print manually from ReceiptModal
      }
    }
  };

  const handleResumeHold = async (tx: Transaction) => {
    const nextCart: CartItem[] = [];
    for (const it of tx.items) {
      const prod = products.find((p) => p.id === it.productId);
      if (!prod) continue;
      nextCart.push({
        key: `hold-${it.id}-${Date.now()}`,
        product: prod,
        unit: it.unit,
        qty: it.qty,
        isWholesale: false,
        unitPrice: it.unitPrice,
        discountAmount: it.discountAmount,
        note: it.note,
      });
    }
    await deleteHoldTransaction(tx.id);
    setCart(nextCart);
    setActiveTab('kasir');
    await loadAll();
  };

  if (!fontsLoaded || !ready) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const holdCount = transactions.filter((t) => t.status === 'hold').length;

  return (
    <View style={[styles.app, isTabletLandscape && styles.appRow]}>
      <StatusBar style="dark" />
      {isTabletLandscape && (
        <FloatingNav activeTab={activeTab} onSelectTab={setActiveTab} isRail />
      )}

      <View style={{ flex: 1 }}>
        {activeTab === 'kasir' && (
          <KasirScreen
            settings={settings}
            categories={categories}
            products={products}
            cart={cart}
            activeShift={activeShift}
            holdCount={holdCount}
            onPressProduct={setWeightProduct}
            onAdjustCartQty={handleAdjustCartQty}
            onOpenCheckout={() => setCheckoutVisible(true)}
            onOpenShift={() => setShiftModalVisible(true)}
            onOpenHoldList={() => setActiveTab('riwayat')}
          />
        )}
        {activeTab === 'produk' && (
          <ProdukScreen
            categories={categories}
            products={products}
            movements={movements}
            onDataChanged={loadAll}
          />
        )}
        {activeTab === 'riwayat' && (
          <RiwayatScreen
            settings={settings}
            transactions={transactions}
            shifts={shifts}
            onResumeHold={handleResumeHold}
            onSelectReceipt={setReceiptTx}
            onDataChanged={loadAll}
          />
        )}
        {activeTab === 'laporan' && (
          <LaporanPengaturanScreen
            settings={settings}
            cashiers={cashiers}
            activeShift={activeShift}
            onUpdateSettings={handleUpdateSettings}
            onOpenShift={() => setShiftModalVisible(true)}
            onDataChanged={loadAll}
          />
        )}
      </View>

      {!isTabletLandscape && (
        <FloatingNav activeTab={activeTab} onSelectTab={setActiveTab} isRail={false} />
      )}

      <WeightModal
        visible={weightProduct !== null}
        product={weightProduct}
        onClose={() => setWeightProduct(null)}
        onConfirm={handleAddToCart}
      />

      <ShiftModal
        visible={shiftModalVisible}
        settings={settings}
        cashiers={cashiers}
        activeShift={activeShift}
        onClose={() => setShiftModalVisible(false)}
        onShiftChanged={handleShiftChanged}
      />

      <CheckoutModal
        visible={checkoutVisible}
        items={cart}
        settings={settings}
        activeShift={activeShift}
        onClose={() => setCheckoutVisible(false)}
        onComplete={handleCheckoutComplete}
      />

      <ReceiptModal
        visible={receiptTx !== null}
        transaction={receiptTx}
        settings={settings}
        onClose={() => setReceiptTx(null)}
      />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.background },
  appRow: { flexDirection: 'row' },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
});
