import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CheckCircle2, FileDown, Printer, Share2 } from 'lucide-react-native';
import { AppSettings, PaperSize, Transaction } from '../types/models';
import { colors, fontFamily } from '../theme/tokens';
import { buildReceiptText } from '../utils/escpos';
import { formatRp } from '../utils/format';
import { exportReceiptPdf, printTransactionReceipt, shareReceiptText } from '../services/printerService';
import { PageFreshLogo } from './PageFreshLogo';

interface Props {
  visible: boolean;
  transaction: Transaction | null;
  settings: AppSettings;
  onClose: () => void;
}

export function ReceiptModal({ visible, transaction, settings, onClose }: Props) {
  const [paperSize, setPaperSize] = useState<PaperSize>(settings.paperSize);
  const [printing, setPrinting] = useState(false);

  if (!transaction) return null;

  const previewText = buildReceiptText(transaction, settings, paperSize);

  const handlePrint = async () => {
    setPrinting(true);
    try {
      await printTransactionReceipt(transaction, { ...settings, paperSize });
      Alert.alert('Berhasil', 'Struk dikirim ke printer Bluetooth.');
    } catch (e: any) {
      Alert.alert('Cetak Thermal', e?.message ?? 'Gagal mencetak struk.');
    } finally {
      setPrinting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        <View style={styles.topRow}>
          <View style={styles.okPill}>
            <CheckCircle2 size={16} color={colors.freshText} />
            <Text style={styles.okText}>TRANSAKSI SELESAI</Text>
          </View>
          <View style={styles.toggle}>
            {([58, 80] as PaperSize[]).map((sz) => (
              <Pressable
                key={sz}
                onPress={() => setPaperSize(sz)}
                style={[styles.toggleBtn, paperSize === sz && styles.toggleBtnActive]}
              >
                <Text style={[styles.toggleText, paperSize === sz && styles.toggleTextActive]}>
                  {sz}mm
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.paper}>
            <View style={{ alignItems: 'center', marginBottom: 8 }}>
              <PageFreshLogo size={32} mono />
            </View>
            <Text style={styles.monoText}>{previewText}</Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            disabled={printing}
            onPress={handlePrint}
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          >
            <Printer size={18} color="#FFFFFF" />
            <Text style={[styles.primaryBtnText, styles.tabular]}>
              {printing ? 'Mencetak...' : `CETAK STRUK · ${formatRp(transaction.totalAmount)}`}
            </Text>
          </Pressable>

          <View style={styles.secondaryRow}>
            <Pressable
              onPress={() => shareReceiptText(transaction, { ...settings, paperSize })}
              style={styles.secBtn}
            >
              <Share2 size={16} color={colors.freshText} />
              <Text style={styles.secBtnTextGreen}>Bagikan WA</Text>
            </Pressable>
            <Pressable
              onPress={() => exportReceiptPdf(transaction, { ...settings, paperSize })}
              style={[styles.secBtn, { backgroundColor: colors.studioTile }]}
            >
              <FileDown size={16} color={colors.textPrimary} />
              <Text style={styles.secBtnTextDark}>Simpan PDF</Text>
            </Pressable>
          </View>

          <Pressable onPress={onClose} style={styles.doneLink}>
            <Text style={styles.doneLinkText}>Transaksi Baru →</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 24,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  okPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.freshSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9999,
  },
  okText: {
    fontSize: 12,
    fontFamily: fontFamily.bold,
    color: colors.freshText,
  },
  toggle: {
    flexDirection: 'row',
    backgroundColor: colors.studioTile,
    borderRadius: 12,
    padding: 3,
  },
  toggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
  },
  toggleBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  toggleText: {
    fontSize: 12,
    fontFamily: fontFamily.semibold,
    color: colors.textSecondary,
  },
  toggleTextActive: {
    color: colors.textPrimary,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 10,
  },
  paper: {
    backgroundColor: colors.studioTile,
    borderRadius: 24,
    padding: 20,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 380,
  },
  monoText: {
    fontFamily: fontFamily.monoRegular,
    fontSize: 12,
    lineHeight: 18,
    color: colors.receiptInk,
  },
  footer: {
    gap: 10,
    paddingTop: 14,
  },
  primaryBtn: {
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: fontFamily.bold,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.freshSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  secBtnTextGreen: {
    fontSize: 13,
    fontFamily: fontFamily.bold,
    color: colors.freshText,
  },
  secBtnTextDark: {
    fontSize: 13,
    fontFamily: fontFamily.bold,
    color: colors.textPrimary,
  },
  doneLink: {
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneLinkText: {
    fontSize: 14,
    fontFamily: fontFamily.semibold,
    color: colors.textSecondary,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.9,
  },
});
