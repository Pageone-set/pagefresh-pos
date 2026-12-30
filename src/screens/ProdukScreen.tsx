import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AlertTriangle, Camera, ImagePlus, Plus, X } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Category, Product, StockMovement, UnitType } from '../types/models';
import { colors, fontFamily, radii } from '../theme/tokens';
import { formatDateTimeId, formatRp, formatWeight, parseDecimalInput, parseIntegerInput } from '../utils/format';
import { recordStockMovement, saveProduct } from '../db/database';
import { FruitVisual } from '../components/FruitVisual';

const UNITS: UnitType[] = ['kg', 'ons', 'pcs', 'ikat', 'pak', 'dus'];
const ACCENTS = ['#F9AB00', '#D93025', '#34A853', '#1A73E8', '#FB8C00', '#202124'];

interface Props {
  categories: Category[];
  products: Product[];
  movements: StockMovement[];
  onDataChanged: () => Promise<void>;
}

export function ProdukScreen({ categories, products, movements, onDataChanged }: Props) {
  const insets = useSafeAreaInsets();
  const [subTab, setSubTab] = useState<'katalog' | 'mutasi'>('katalog');
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [moveTarget, setMoveTarget] = useState<Product | null>(null);
  const [moveType, setMoveType] = useState<'restock' | 'waste'>('restock');
  const [moveQty, setMoveQty] = useState('');
  const [moveNote, setMoveNote] = useState('');

  const [name, setName] = useState('');
  const [catId, setCatId] = useState<number>(categories[0]?.id ?? 1);
  const [unit, setUnit] = useState<UnitType>('kg');
  const [priceRetail, setPriceRetail] = useState('');
  const [priceWholesale, setPriceWholesale] = useState('');
  const [wholesaleMin, setWholesaleMin] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [stock, setStock] = useState('');
  const [lowThreshold, setLowThreshold] = useState('3');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [accentColor, setAccentColor] = useState(ACCENTS[0]);
  const [isPopular, setIsPopular] = useState(true);

  const openEditor = (p?: Product) => {
    setEditing(p ?? {});
    setName(p?.name ?? '');
    setCatId(p?.categoryId ?? categories[0]?.id ?? 1);
    setUnit(p?.unit ?? 'kg');
    setPriceRetail(p ? String(p.priceRetail) : '');
    setPriceWholesale(p && p.priceWholesale > 0 ? String(p.priceWholesale) : '');
    setWholesaleMin(p && p.wholesaleMinQty > 0 ? String(p.wholesaleMinQty) : '');
    setCostPrice(p ? String(p.costPrice) : '');
    setStock(p ? String(p.stock) : '10');
    setLowThreshold(p ? String(p.lowStockThreshold) : '3');
    setPhotoUri(p?.photoUri ?? null);
    setAccentColor(p?.accentColor ?? ACCENTS[0]);
    setIsPopular(p?.isPopular ?? false);
  };

  const pickPhoto = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Izin Diperlukan', 'Berikan izin kamera/galeri untuk memilih foto buah.');
      return;
    }
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.65 })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.65 });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setPhotoUri(res.assets[0].uri);
    }
  };

  const handleSaveProduct = async () => {
    if (!name.trim()) {
      Alert.alert('Nama Produk', 'Masukkan nama buah terlebih dahulu.');
      return;
    }
    await saveProduct({
      id: editing?.id,
      categoryId: catId,
      name,
      unit,
      priceRetail: parseIntegerInput(priceRetail),
      priceWholesale: parseIntegerInput(priceWholesale),
      wholesaleMinQty: parseDecimalInput(wholesaleMin),
      costPrice: parseIntegerInput(costPrice),
      stock: parseDecimalInput(stock),
      lowStockThreshold: parseDecimalInput(lowThreshold) || 3,
      photoUri,
      accentColor,
      isPopular,
      isActive: true,
    });
    setEditing(null);
    await onDataChanged();
  };

  const handleSaveMovement = async () => {
    if (!moveTarget) return;
    const qty = parseDecimalInput(moveQty);
    if (qty <= 0) {
      Alert.alert('Jumlah Tidak Valid', 'Masukkan jumlah stok/susut lebih dari 0.');
      return;
    }
    await recordStockMovement({
      productId: moveTarget.id,
      type: moveType,
      qty,
      costValue: Math.round(qty * moveTarget.costPrice),
      note: moveNote || (moveType === 'waste' ? 'Buah busuk / susut' : 'Kulakan stok baru'),
    });
    setMoveTarget(null);
    setMoveQty('');
    setMoveNote('');
    await onDataChanged();
  };

  return (
    <View style={[styles.root, { paddingTop: Math.max(12, insets.top) }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Produk &amp; Stok</Text>
        <Pressable onPress={() => openEditor()} style={styles.addBtn}>
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Tambah</Text>
        </Pressable>
      </View>

      <View style={styles.segRow}>
        <Pressable onPress={() => setSubTab('katalog')} style={[styles.segBtn, subTab === 'katalog' && styles.segActive]}>
          <Text style={[styles.segText, subTab === 'katalog' && styles.segTextActive]}>Katalog ({products.length})</Text>
        </Pressable>
        <Pressable onPress={() => setSubTab('mutasi')} style={[styles.segBtn, subTab === 'mutasi' && styles.segActive]}>
          <Text style={[styles.segText, subTab === 'mutasi' && styles.segTextActive]}>Kulakan &amp; Busuk</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 112, gap: 10 }}>
        {subTab === 'katalog'
          ? products.map((p) => (
              <View key={p.id} style={styles.card}>
                <Pressable onPress={() => openEditor(p)} style={styles.cardMain}>
                  <FruitVisual photoUri={p.photoUri} accentColor={p.accentColor} size={56} borderRadius={16} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.prodName}>{p.name}</Text>
                    <Text style={[styles.prodPrice, styles.tabular]}>
                      {formatRp(p.priceRetail)}/{p.unit} · HPP {formatRp(p.costPrice)}
                    </Text>
                    <Text
                      style={[
                        styles.stockText,
                        styles.tabular,
                        p.stock <= p.lowStockThreshold && { color: colors.warningText },
                      ]}
                    >
                      Stok: {formatWeight(p.stock, p.unit)}
                      {p.stock <= p.lowStockThreshold ? ' (Menipis)' : ''}
                    </Text>
                  </View>
                </Pressable>
                <View style={styles.quickActions}>
                  <Pressable
                    onPress={() => {
                      setMoveTarget(p);
                      setMoveType('restock');
                    }}
                    style={styles.qaGreen}
                  >
                    <Text style={styles.qaGreenText}>+ Kulakan</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setMoveTarget(p);
                      setMoveType('waste');
                    }}
                    style={styles.qaRed}
                  >
                    <AlertTriangle size={13} color={colors.dangerText} />
                    <Text style={styles.qaRedText}>Busuk</Text>
                  </Pressable>
                </View>
              </View>
            ))
          : movements.map((m) => (
              <View key={m.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.prodName}>{m.productName}</Text>
                  <Text
                    style={[
                      styles.prodPrice,
                      styles.tabular,
                      { color: m.qtyDelta < 0 ? colors.dangerText : colors.freshText },
                    ]}
                  >
                    {m.qtyDelta > 0 ? '+' : ''}
                    {formatWeight(m.qtyDelta, m.unit ?? 'kg')}
                  </Text>
                </View>
                <Text style={styles.stockText}>
                  {m.type.toUpperCase()} · {m.note || '-'} · {formatDateTimeId(m.createdAt)}
                </Text>
              </View>
            ))}
      </ScrollView>

      {/* Product Editor Modal */}
      <Modal visible={editing !== null} animationType="slide" transparent onRequestClose={() => setEditing(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <Text style={styles.title}>{editing?.id ? 'Edit Produk' : 'Tambah Produk Buah'}</Text>
              <Pressable onPress={() => setEditing(null)} style={styles.closeBtn}>
                <X size={20} color={colors.textPrimary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 18 }}>
              <View style={styles.photoRow}>
                <FruitVisual photoUri={photoUri} accentColor={accentColor} size={68} borderRadius={18} />
                <Pressable onPress={() => pickPhoto(true)} style={styles.photoBtn}>
                  <Camera size={16} color={colors.textPrimary} />
                  <Text style={styles.photoBtnText}>Kamera</Text>
                </Pressable>
                <Pressable onPress={() => pickPhoto(false)} style={styles.photoBtn}>
                  <ImagePlus size={16} color={colors.textPrimary} />
                  <Text style={styles.photoBtnText}>Galeri</Text>
                </Pressable>
              </View>

              <Text style={styles.label}>Nama Buah</Text>
              <TextInput value={name} onChangeText={setName} placeholder="Mangga Harum Manis" style={styles.input} />

              <Text style={styles.label}>Kategori</Text>
              <View style={styles.pillRow}>
                {categories.map((c) => (
                  <Pressable key={c.id} onPress={() => setCatId(c.id)} style={[styles.pill, catId === c.id && styles.pillActive]}>
                    <Text style={[styles.pillText, catId === c.id && { color: '#FFFFFF' }]}>{c.name}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>Satuan Default</Text>
              <View style={styles.pillRow}>
                {UNITS.map((u) => (
                  <Pressable key={u} onPress={() => setUnit(u)} style={[styles.pill, unit === u && styles.pillDark]}>
                    <Text style={[styles.pillText, unit === u && { color: '#FFFFFF' }]}>{u}</Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Harga Jual (Rp)</Text>
                  <TextInput value={priceRetail} onChangeText={setPriceRetail} keyboardType="number-pad" style={[styles.input, styles.tabular]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Harga Modal / HPP</Text>
                  <TextInput value={costPrice} onChangeText={setCostPrice} keyboardType="number-pad" style={[styles.input, styles.tabular]} />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Harga Grosir (opsional)</Text>
                  <TextInput value={priceWholesale} onChangeText={setPriceWholesale} keyboardType="number-pad" style={[styles.input, styles.tabular]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Min. Qty Grosir</Text>
                  <TextInput value={wholesaleMin} onChangeText={setWholesaleMin} keyboardType="decimal-pad" style={[styles.input, styles.tabular]} />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Stok Saat Ini ({unit})</Text>
                  <TextInput value={stock} onChangeText={setStock} keyboardType="decimal-pad" style={[styles.input, styles.tabular]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Batas Stok Tipis</Text>
                  <TextInput value={lowThreshold} onChangeText={setLowThreshold} keyboardType="decimal-pad" style={[styles.input, styles.tabular]} />
                </View>
              </View>

              <View style={styles.rowBetween}>
                <Text style={styles.label}>Tampilkan di Buah Segar Hari Ini</Text>
                <Switch value={isPopular} onValueChange={setIsPopular} trackColor={{ true: colors.primary }} />
              </View>

              <Pressable onPress={handleSaveProduct} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Simpan Produk</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Restock / Waste Modal */}
      <Modal visible={moveTarget !== null} animationType="fade" transparent onRequestClose={() => setMoveTarget(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <Text style={styles.title}>
                {moveType === 'restock' ? 'Catat Kulakan' : 'Catat Buah Busuk'} — {moveTarget?.name}
              </Text>
              <Pressable onPress={() => setMoveTarget(null)} style={styles.closeBtn}>
                <X size={20} color={colors.textPrimary} />
              </Pressable>
            </View>
            <View style={{ gap: 10 }}>
              <Text style={styles.label}>Jumlah ({moveTarget?.unit})</Text>
              <TextInput value={moveQty} onChangeText={setMoveQty} keyboardType="decimal-pad" placeholder="mis. 2,5" style={[styles.input, styles.tabular]} />
              <Text style={styles.label}>Catatan</Text>
              <TextInput value={moveNote} onChangeText={setMoveNote} placeholder="Keterangan..." style={styles.input} />
              <Pressable
                onPress={handleSaveMovement}
                style={[styles.primaryBtn, moveType === 'waste' && { backgroundColor: colors.danger }]}
              >
                <Text style={styles.primaryBtnText}>Simpan {moveType === 'restock' ? 'Kulakan' : 'Penyusutan'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 22, fontFamily: fontFamily.bold, color: colors.textPrimary },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, paddingHorizontal: 14, height: 40, borderRadius: 9999 },
  addBtnText: { color: '#FFFFFF', fontSize: 13, fontFamily: fontFamily.bold },
  segRow: { flexDirection: 'row', backgroundColor: colors.studioTile, borderRadius: 16, padding: 4, marginBottom: 14 },
  segBtn: { flex: 1, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: colors.textPrimary },
  segText: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textSecondary },
  segTextActive: { color: '#FFFFFF' },
  card: { backgroundColor: colors.studioTile, borderRadius: 22, padding: 14, gap: 10 },
  cardMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  prodName: { fontSize: 15, fontFamily: fontFamily.semibold, color: colors.textPrimary },
  prodPrice: { fontSize: 13, fontFamily: fontFamily.bold, color: colors.primary, marginTop: 2 },
  stockText: { fontSize: 12, fontFamily: fontFamily.medium, color: colors.textSecondary, marginTop: 2 },
  quickActions: { flexDirection: 'row', gap: 8 },
  qaGreen: { flex: 1, height: 36, borderRadius: 12, backgroundColor: colors.freshSoft, alignItems: 'center', justifyContent: 'center' },
  qaGreenText: { fontSize: 12, fontFamily: fontFamily.bold, color: colors.freshText },
  qaRed: { flex: 1, height: 36, borderRadius: 12, backgroundColor: colors.dangerSoft, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center' },
  qaRedText: { fontSize: 12, fontFamily: fontFamily.bold, color: colors.dangerText },
  backdrop: { flex: 1, backgroundColor: 'rgba(32,33,36,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxHeight: '90%' },
  closeBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.studioTile, alignItems: 'center', justifyContent: 'center' },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  photoBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.studioTile, paddingHorizontal: 14, height: 42, borderRadius: 14 },
  photoBtnText: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textPrimary },
  label: { fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textSecondary },
  input: { height: 46, borderRadius: radii.md, backgroundColor: colors.studioTile, paddingHorizontal: 14, fontSize: 14, fontFamily: fontFamily.medium, color: colors.textPrimary },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9999, backgroundColor: colors.studioTile },
  pillActive: { backgroundColor: colors.primary },
  pillDark: { backgroundColor: colors.textPrimary },
  pillText: { fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textPrimary },
  twoCol: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  primaryBtn: { height: 50, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontFamily: fontFamily.bold },
  tabular: { fontVariant: ['tabular-nums'] },
});
