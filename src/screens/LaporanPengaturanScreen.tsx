import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Bluetooth,
  Clock,
  CloudUpload,
  FileDown,
  ImagePlus,
  Printer,
  UserPlus,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppSettings,
  Cashier,
  PairedPrinter,
  PaperSize,
  ReportPeriod,
  ReportSummary,
  Shift,
} from '../types/models';
import { colors, fontFamily, radii } from '../theme/tokens';
import { formatDateTimeId, formatFileSize, formatRp, formatWeight } from '../utils/format';
import { addCashier, getReportSummary, toggleCashierActive } from '../db/database';
import {
  exportReportCsv,
  exportReportPdf,
  getPairedPrinters,
  printFinancialReport,
  printTestReceipt,
} from '../services/printerService';
import {
  exportLocalBackup,
  importLocalBackup,
  listGDriveBackups,
  restoreBackupFromGDrive,
  uploadBackupToGDrive,
} from '../services/backupService';

WebBrowser.maybeCompleteAuthSession();

interface Props {
  settings: AppSettings;
  cashiers: Cashier[];
  activeShift: Shift | null;
  onUpdateSettings: (next: AppSettings) => Promise<void>;
  onOpenShift: () => void;
  onDataChanged: () => Promise<void>;
}

const GDRIVE_DISCOVERY = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
};

export function LaporanPengaturanScreen({
  settings,
  cashiers,
  activeShift,
  onUpdateSettings,
  onOpenShift,
  onDataChanged,
}: Props) {
  const insets = useSafeAreaInsets();
  const [subTab, setSubTab] = useState<'laporan' | 'pengaturan'>('laporan');
  const [period, setPeriod] = useState<ReportPeriod>('today');
  const [cashierFilter, setCashierFilter] = useState<string | null>(null);
  const [report, setReport] = useState<ReportSummary | null>(null);

  const [tenantName, setTenantName] = useState(settings.tenantName);
  const [tenantAddress, setTenantAddress] = useState(settings.tenantAddress);
  const [tenantPhone, setTenantPhone] = useState(settings.tenantPhone);
  const [receiptFooter, setReceiptFooter] = useState(settings.receiptFooter);
  const [newCashierName, setNewCashierName] = useState('');
  const [gdriveClientId, setGdriveClientId] = useState(settings.gdriveClientId);
  const [ownerPin, setOwnerPin] = useState(settings.ownerPin ?? '');

  const [printers, setPrinters] = useState<PairedPrinter[]>([]);
  const [gdriveToken, setGdriveToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'com.pagefresh.pos' });
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: gdriveClientId.trim() || 'missing-client-id',
      scopes: ['https://www.googleapis.com/auth/drive.file'],
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
    },
    GDRIVE_DISCOVERY
  );

  useEffect(() => {
    if (response?.type === 'success' && response.params.code && request?.codeVerifier && gdriveClientId.trim()) {
      AuthSession.exchangeCodeAsync(
        {
          clientId: gdriveClientId.trim(),
          code: response.params.code,
          redirectUri,
          extraParams: { code_verifier: request.codeVerifier },
        },
        GDRIVE_DISCOVERY
      )
        .then((tok) => {
          setGdriveToken(tok.accessToken);
          Alert.alert('Google Drive Terhubung', 'Anda sekarang dapat mencadangkan atau memulihkan data.');
        })
        .catch(() => Alert.alert('OAuth Gagal', 'Periksa Google OAuth Client ID dan SHA-1 keystore Anda.'));
    }
  }, [response]);

  useEffect(() => {
    setTenantName(settings.tenantName);
    setTenantAddress(settings.tenantAddress);
    setTenantPhone(settings.tenantPhone);
    setReceiptFooter(settings.receiptFooter);
    setGdriveClientId(settings.gdriveClientId);
    setOwnerPin(settings.ownerPin ?? '');
  }, [settings]);

  const refreshReport = async () => {
    const r = await getReportSummary(period, cashierFilter);
    setReport(r);
  };

  useEffect(() => {
    if (subTab === 'laporan') {
      refreshReport();
    }
  }, [subTab, period, cashierFilter]);

  const handleSaveTenant = async () => {
    await onUpdateSettings({
      ...settings,
      tenantName: tenantName.trim() || 'Toko Buah Segar',
      tenantAddress: tenantAddress.trim(),
      tenantPhone: tenantPhone.trim(),
      receiptFooter: receiptFooter.trim(),
      gdriveClientId: gdriveClientId.trim(),
      ownerPin: ownerPin.trim() || null,
    });
    Alert.alert('Tersimpan', 'Profil tenant & pengaturan berhasil diperbarui.');
  };

  const handlePickQris = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!res.canceled && res.assets?.[0]?.uri) {
      await onUpdateSettings({ ...settings, qrisImageUri: res.assets[0].uri });
    }
  };

  const handleAddCashier = async () => {
    if (!newCashierName.trim()) return;
    await addCashier(newCashierName);
    setNewCashierName('');
    await onDataChanged();
  };

  const handleScanPrinters = async () => {
    try {
      const list = await getPairedPrinters();
      setPrinters(list);
      if (list.length === 0) {
        Alert.alert('Printer Kosong', 'Pasangkan (pair) printer thermal di Pengaturan Bluetooth Android dulu.');
      }
    } catch (e: any) {
      Alert.alert('Bluetooth', e?.message ?? 'Gagal memindai printer.');
    }
  };

  const handleGDriveBackup = async () => {
    if (!gdriveToken) {
      if (!gdriveClientId.trim()) {
        Alert.alert('Client ID Kosong', 'Isi Google OAuth Client ID terlebih dahulu, atau gunakan Backup Lokal (.zip).');
        return;
      }
      await promptAsync();
      return;
    }
    setBusy(true);
    try {
      const res = await uploadBackupToGDrive(gdriveToken);
      await onUpdateSettings({
        ...settings,
        lastBackupAt: new Date().toISOString(),
        lastBackupSizeBytes: res.sizeBytes,
      });
      Alert.alert('Backup Selesai', `Tersimpan di Google Drive: ${res.fileName} (${formatFileSize(res.sizeBytes)})`);
    } catch (e: any) {
      Alert.alert('Backup Gagal', e?.message ?? 'Gagal mengunggah ke Google Drive.');
    } finally {
      setBusy(false);
    }
  };

  const handleGDriveRestore = async () => {
    if (!gdriveToken) {
      Alert.alert('Belum Terhubung', 'Hubungkan akun Google Drive terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      const files = await listGDriveBackups(gdriveToken);
      if (files.length === 0) {
        Alert.alert('Kosong', 'Belum ada file backup di folder PageFresh Backups.');
        return;
      }
      const latest = files[0];
      Alert.alert('Pulihkan Backup Terbaru?', `${latest.name} (${formatFileSize(latest.size)})`, [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Pulihkan',
          onPress: async () => {
            await restoreBackupFromGDrive(gdriveToken, latest.id);
            await onDataChanged();
            Alert.alert('Berhasil', 'Data dan foto produk berhasil dipulihkan.');
          },
        },
      ]);
    } catch (e: any) {
      Alert.alert('Restore Gagal', e?.message ?? 'Gagal memulihkan dari Google Drive.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: Math.max(12, insets.top) }]}>
      <Text style={styles.title}>Laporan &amp; Pengaturan</Text>

      <View style={styles.segRow}>
        <Pressable onPress={() => setSubTab('laporan')} style={[styles.segBtn, subTab === 'laporan' && styles.segActive]}>
          <Text style={[styles.segText, subTab === 'laporan' && styles.segTextActive]}>Laporan</Text>
        </Pressable>
        <Pressable onPress={() => setSubTab('pengaturan')} style={[styles.segBtn, subTab === 'pengaturan' && styles.segActive]}>
          <Text style={[styles.segText, subTab === 'pengaturan' && styles.segTextActive]}>Pengaturan</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {subTab === 'laporan' && report ? (
          <>
            <View style={styles.pillRow}>
              {(
                [
                  ['today', 'Hari Ini'],
                  ['week', '7 Hari'],
                  ['month', 'Bulan Ini'],
                ] as Array<[ReportPeriod, string]>
              ).map(([k, lbl]) => (
                <Pressable key={k} onPress={() => setPeriod(k)} style={[styles.pill, period === k && styles.pillDark]}>
                  <Text style={[styles.pillText, period === k && { color: '#FFFFFF' }]}>{lbl}</Text>
                </Pressable>
              ))}
            </View>

            {settings.shiftEnabled && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                <Pressable
                  onPress={() => setCashierFilter(null)}
                  style={[styles.pill, cashierFilter === null && styles.pillActive]}
                >
                  <Text style={[styles.pillText, cashierFilter === null && { color: '#FFFFFF' }]}>Semua Kasir</Text>
                </Pressable>
                {cashiers.map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() => setCashierFilter(c.name)}
                    style={[styles.pill, cashierFilter === c.name && styles.pillActive]}
                  >
                    <Text style={[styles.pillText, cashierFilter === c.name && { color: '#FFFFFF' }]}>{c.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>OMZET · {report.txCount} NOTA</Text>
              <Text style={[styles.heroValue, styles.tabular]}>{formatRp(report.omzet)}</Text>
              <Text style={styles.heroProfit}>
                Laba Bersih: <Text style={styles.tabular}>{formatRp(report.netProfit)}</Text>
              </Text>
            </View>

            <View style={styles.kpiRow}>
              <View style={styles.kpiTile}>
                <Text style={styles.kpiLabel}>HPP / Modal</Text>
                <Text style={[styles.kpiVal, styles.tabular]}>{formatRp(report.hpp)}</Text>
              </View>
              <View style={styles.kpiTile}>
                <Text style={[styles.kpiLabel, { color: colors.dangerText }]}>Penyusutan</Text>
                <Text style={[styles.kpiVal, styles.tabular, { color: colors.danger }]}>
                  {formatRp(report.wasteLoss)}
                </Text>
              </View>
            </View>

            <View style={styles.bento}>
              <Text style={styles.secTitle}>Buah Terlaris</Text>
              {report.topProducts.length === 0 ? (
                <Text style={styles.muted}>Belum ada penjualan pada periode ini.</Text>
              ) : (
                report.topProducts.map((p, idx) => (
                  <View key={p.productName} style={styles.rowBetween}>
                    <Text style={styles.bodyText}>{idx + 1}. {p.productName}</Text>
                    <Text style={[styles.bodyBold, styles.tabular]}>{formatWeight(p.totalQty, p.unit)}</Text>
                  </View>
                ))
              )}
            </View>

            <View style={styles.exportRow}>
              <Pressable
                onPress={async () => {
                  try {
                    await printFinancialReport(report, settings);
                  } catch (e: any) {
                    Alert.alert('Printer', e?.message ?? 'Gagal mencetak laporan.');
                  }
                }}
                style={styles.expBtn}
              >
                <Printer size={16} color={colors.primary} />
                <Text style={styles.expBtnText}>Thermal</Text>
              </Pressable>
              <Pressable onPress={() => exportReportPdf(report, settings)} style={styles.expBtn}>
                <FileDown size={16} color={colors.textPrimary} />
                <Text style={[styles.expBtnText, { color: colors.textPrimary }]}>PDF</Text>
              </Pressable>
              <Pressable onPress={() => exportReportCsv(report, settings)} style={styles.expBtn}>
                <FileDown size={16} color={colors.freshText} />
                <Text style={[styles.expBtnText, { color: colors.freshText }]}>CSV</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            {/* Shift & Nama Kasir */}
            <View style={styles.bento}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Clock size={18} color={colors.primary} />
                  <Text style={styles.secTitle}>Fitur Shift &amp; Nama Kasir</Text>
                </View>
                <Switch
                  value={settings.shiftEnabled}
                  onValueChange={(v) => onUpdateSettings({ ...settings, shiftEnabled: v })}
                  trackColor={{ true: colors.primary }}
                />
              </View>
              <Text style={styles.muted}>
                Tampilkan nama kasir &amp; shift pada layar Kasir, struk thermal, dan rekap tutup laci.
              </Text>
              <View style={styles.rowGap}>
                <TextInput
                  value={newCashierName}
                  onChangeText={setNewCashierName}
                  placeholder="Tambah nama kasir..."
                  style={[styles.input, { flex: 1, backgroundColor: '#FFFFFF' }]}
                />
                <Pressable onPress={handleAddCashier} style={styles.iconActionBtn}>
                  <UserPlus size={18} color="#FFFFFF" />
                </Pressable>
              </View>
              <View style={styles.pillRow}>
                {cashiers.map((c) => {
                  const selected = settings.activeCashierName === c.name;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => onUpdateSettings({ ...settings, activeCashierName: c.name })}
                      onLongPress={async () => {
                        await toggleCashierActive(c.id, !c.isActive);
                        await onDataChanged();
                      }}
                      style={[
                        styles.pill,
                        { backgroundColor: '#FFFFFF' },
                        selected && styles.pillActive,
                        !c.isActive && { opacity: 0.45 },
                      ]}
                    >
                      <Text style={[styles.pillText, selected && { color: '#FFFFFF' }]}>{c.name}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable onPress={onOpenShift} style={styles.softBlueBtn}>
                <Text style={styles.softBlueBtnText}>
                  {activeShift ? `Kelola Shift ${activeShift.label} (${activeShift.cashierName})` : 'Buka Shift Baru'}
                </Text>
              </Pressable>
            </View>

            {/* Profil Tenant */}
            <View style={styles.bento}>
              <Text style={styles.secTitle}>Profil Toko (Tenant)</Text>
              <TextInput value={tenantName} onChangeText={setTenantName} placeholder="Nama Toko" style={[styles.input, { backgroundColor: '#FFFFFF' }]} />
              <TextInput value={tenantAddress} onChangeText={setTenantAddress} placeholder="Alamat" style={[styles.input, { backgroundColor: '#FFFFFF' }]} />
              <TextInput value={tenantPhone} onChangeText={setTenantPhone} placeholder="No. HP / WA" style={[styles.input, { backgroundColor: '#FFFFFF' }]} />
              <TextInput value={receiptFooter} onChangeText={setReceiptFooter} placeholder="Footer Struk" multiline style={[styles.input, { backgroundColor: '#FFFFFF', height: 68, paddingTop: 10 }]} />
              <View style={styles.rowGap}>
                <Pressable onPress={handlePickQris} style={[styles.expBtn, { flex: 1, backgroundColor: '#FFFFFF' }]}>
                  <ImagePlus size={16} color={colors.textPrimary} />
                  <Text style={[styles.expBtnText, { color: colors.textPrimary }]}>
                    {settings.qrisImageUri ? 'Ganti QRIS Toko' : 'Upload QRIS Statis'}
                  </Text>
                </Pressable>
              </View>
              <Text style={styles.muted}>PIN Pemilik Opsional (kosongkan jika tidak dipakai)</Text>
              <TextInput value={ownerPin} onChangeText={setOwnerPin} keyboardType="number-pad" placeholder="Contoh: 1234" secureTextEntry style={[styles.input, { backgroundColor: '#FFFFFF' }]} />
              <Pressable onPress={handleSaveTenant} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Simpan Profil &amp; Pengaturan</Text>
              </Pressable>
            </View>

            {/* Bluetooth Printer */}
            <View style={styles.bento}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Bluetooth size={18} color={colors.primary} />
                  <Text style={styles.secTitle}>Printer Thermal Bluetooth</Text>
                </View>
              </View>
              <Text style={styles.muted}>
                Aktif: {settings.printerName ?? 'Belum dipilih'} · Kertas {settings.paperSize}mm
              </Text>
              <View style={styles.pillRow}>
                {([58, 80] as PaperSize[]).map((sz) => (
                  <Pressable
                    key={sz}
                    onPress={() => onUpdateSettings({ ...settings, paperSize: sz })}
                    style={[styles.pill, { backgroundColor: '#FFFFFF' }, settings.paperSize === sz && styles.pillDark]}
                  >
                    <Text style={[styles.pillText, settings.paperSize === sz && { color: '#FFFFFF' }]}>
                      {sz}mm
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.rowGap}>
                <Pressable onPress={handleScanPrinters} style={[styles.expBtn, { flex: 1, backgroundColor: '#FFFFFF' }]}>
                  <Text style={[styles.expBtnText, { color: colors.textPrimary }]}>Cari Printer</Text>
                </Pressable>
                <Pressable
                  onPress={async () => {
                    try {
                      await printTestReceipt(settings);
                      Alert.alert('Berhasil', 'Test print dikirim.');
                    } catch (e: any) {
                      Alert.alert('Printer', e?.message ?? 'Gagal test print.');
                    }
                  }}
                  style={[styles.expBtn, { flex: 1, backgroundColor: colors.primarySoft }]}
                >
                  <Text style={styles.expBtnText}>Test Print</Text>
                </Pressable>
              </View>
              {printers.map((pr) => (
                <Pressable
                  key={pr.address}
                  onPress={() => onUpdateSettings({ ...settings, printerName: pr.name, printerAddress: pr.address })}
                  style={[styles.printerItem, settings.printerAddress === pr.address && { backgroundColor: colors.primarySoft }]}
                >
                  <Text style={styles.bodyBold}>{pr.name}</Text>
                  <Text style={styles.muted}>{pr.address}</Text>
                </Pressable>
              ))}
            </View>

            {/* Backup Google Drive + Local ZIP */}
            <View style={[styles.bento, { backgroundColor: colors.primarySoft }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <CloudUpload size={18} color={colors.primary} />
                <Text style={[styles.secTitle, { color: colors.primaryPressed }]}>Backup Google Drive &amp; Lokal</Text>
              </View>
              <Text style={styles.muted}>
                Terakhir:{' '}
                {settings.lastBackupAt
                  ? `${formatDateTimeId(settings.lastBackupAt)} (${formatFileSize(settings.lastBackupSizeBytes)})`
                  : 'Belum pernah backup'}
              </Text>
              <TextInput
                value={gdriveClientId}
                onChangeText={setGdriveClientId}
                placeholder="Google OAuth Android Client ID (opsional)"
                style={[styles.input, { backgroundColor: '#FFFFFF' }]}
              />
              <View style={styles.rowGap}>
                <Pressable disabled={busy} onPress={handleGDriveBackup} style={[styles.primaryBtn, { flex: 1 }]}>
                  <Text style={styles.primaryBtnText}>{gdriveToken ? 'Backup GDrive' : 'Hubung GDrive'}</Text>
                </Pressable>
                <Pressable disabled={busy} onPress={handleGDriveRestore} style={[styles.expBtn, { flex: 0.9, height: 50, backgroundColor: '#FFFFFF' }]}>
                  <Text style={[styles.expBtnText, { color: colors.textPrimary }]}>Restore</Text>
                </Pressable>
              </View>
              <View style={styles.rowGap}>
                <Pressable
                  onPress={async () => {
                    const size = await exportLocalBackup();
                    await onUpdateSettings({ ...settings, lastBackupAt: new Date().toISOString(), lastBackupSizeBytes: size });
                  }}
                  style={[styles.expBtn, { flex: 1, backgroundColor: '#FFFFFF' }]}
                >
                  <Text style={[styles.expBtnText, { color: colors.freshText }]}>Ekspor ZIP Lokal</Text>
                </Pressable>
                <Pressable
                  onPress={async () => {
                    const ok = await importLocalBackup();
                    if (ok) {
                      await onDataChanged();
                      Alert.alert('Berhasil', 'Backup lokal berhasil dipulihkan.');
                    }
                  }}
                  style={[styles.expBtn, { flex: 1, backgroundColor: '#FFFFFF' }]}
                >
                  <Text style={[styles.expBtnText, { color: colors.textPrimary }]}>Impor ZIP</Text>
                </Pressable>
              </View>
            </View>
          </>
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
  segText: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.textSecondary },
  segTextActive: { color: '#FFFFFF' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9999, backgroundColor: colors.studioTile },
  pillActive: { backgroundColor: colors.primary },
  pillDark: { backgroundColor: colors.textPrimary },
  pillText: { fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textPrimary },
  heroCard: { backgroundColor: colors.surfaceHero, borderRadius: 24, padding: 20, gap: 6 },
  heroLabel: { fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textOnHeroMuted },
  heroValue: { fontSize: 30, fontFamily: fontFamily.bold, color: '#FFFFFF' },
  heroProfit: { fontSize: 14, fontFamily: fontFamily.semibold, color: colors.fresh },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiTile: { flex: 1, backgroundColor: colors.studioTile, borderRadius: 20, padding: 16, gap: 4 },
  kpiLabel: { fontSize: 12, fontFamily: fontFamily.semibold, color: colors.textSecondary },
  kpiVal: { fontSize: 17, fontFamily: fontFamily.bold, color: colors.textPrimary },
  bento: { backgroundColor: colors.studioTile, borderRadius: 24, padding: 16, gap: 10 },
  secTitle: { fontSize: 15, fontFamily: fontFamily.bold, color: colors.textPrimary },
  bodyText: { fontSize: 13, fontFamily: fontFamily.medium, color: colors.textPrimary },
  bodyBold: { fontSize: 13, fontFamily: fontFamily.bold, color: colors.textPrimary },
  muted: { fontSize: 12, fontFamily: fontFamily.regular, color: colors.textSecondary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { height: 46, borderRadius: radii.md, paddingHorizontal: 14, fontSize: 14, fontFamily: fontFamily.medium, color: colors.textPrimary },
  iconActionBtn: { width: 46, height: 46, borderRadius: radii.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  softBlueBtn: { height: 44, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  softBlueBtnText: { fontSize: 13, fontFamily: fontFamily.bold, color: colors.primary },
  primaryBtn: { height: 50, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontFamily: fontFamily.bold },
  exportRow: { flexDirection: 'row', gap: 8 },
  expBtn: { flex: 1, height: 44, borderRadius: 14, backgroundColor: colors.studioTile, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  expBtnText: { fontSize: 13, fontFamily: fontFamily.bold, color: colors.primary },
  printerItem: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 14 },
  tabular: { fontVariant: ['tabular-nums'] },
});
