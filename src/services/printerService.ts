import { NativeModules, PermissionsAndroid, Platform, Share } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { AppSettings, PairedPrinter, ReportSummary, ShiftSummary, Transaction } from '../types/models';
import {
  buildReceiptText,
  buildReportText,
  buildShiftSummaryText,
  buildTestPrintBase64,
  bytesToBase64,
  encodeEscPosText,
} from '../utils/escpos';
import { formatDateTimeId, formatRp, formatWeight } from '../utils/format';

interface ThermalPrinterNative {
  getPairedDevices: () => Promise<PairedPrinter[]>;
  printBase64: (address: string, base64Data: string) => Promise<boolean>;
}

const ThermalPrinter = NativeModules.ThermalPrinter as ThermalPrinterNative | undefined;

export async function requestBluetoothPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (Number(Platform.Version) < 31) return true;
  const result = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
  ]);
  return (
    result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED &&
    result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] === PermissionsAndroid.RESULTS.GRANTED
  );
}

export async function getPairedPrinters(): Promise<PairedPrinter[]> {
  if (!ThermalPrinter) {
    throw new Error('Modul Bluetooth thermal hanya tersedia di APK Android PageFresh.');
  }
  const ok = await requestBluetoothPermissions();
  if (!ok) {
    throw new Error('Izin Bluetooth diperlukan untuk mencari printer thermal.');
  }
  return ThermalPrinter.getPairedDevices();
}

async function printRawText(address: string, text: string): Promise<void> {
  if (!ThermalPrinter) {
    throw new Error('Modul Bluetooth thermal hanya tersedia di APK Android PageFresh.');
  }
  const ok = await requestBluetoothPermissions();
  if (!ok) throw new Error('Izin Bluetooth belum diberikan.');
  const base64 = bytesToBase64(encodeEscPosText(text));
  await ThermalPrinter.printBase64(address, base64);
}

export async function printTestReceipt(settings: AppSettings): Promise<void> {
  if (!settings.printerAddress) throw new Error('Pilih printer Bluetooth terlebih dahulu.');
  if (!ThermalPrinter) {
    throw new Error('Modul Bluetooth thermal hanya tersedia di APK Android PageFresh.');
  }
  const ok = await requestBluetoothPermissions();
  if (!ok) throw new Error('Izin Bluetooth belum diberikan.');
  await ThermalPrinter.printBase64(settings.printerAddress, buildTestPrintBase64(settings));
}

export async function printTransactionReceipt(tx: Transaction, settings: AppSettings): Promise<void> {
  if (!settings.printerAddress) throw new Error('Pilih printer Bluetooth di menu Pengaturan.');
  const text = buildReceiptText(tx, settings, settings.paperSize);
  await printRawText(settings.printerAddress, text);
}

export async function printShiftSummary(summary: ShiftSummary, settings: AppSettings): Promise<void> {
  if (!settings.printerAddress) throw new Error('Pilih printer Bluetooth di menu Pengaturan.');
  const text = buildShiftSummaryText(summary, settings, settings.paperSize);
  await printRawText(settings.printerAddress, text);
}

export async function printFinancialReport(report: ReportSummary, settings: AppSettings): Promise<void> {
  if (!settings.printerAddress) throw new Error('Pilih printer Bluetooth di menu Pengaturan.');
  const text = buildReportText(report, settings, settings.paperSize);
  await printRawText(settings.printerAddress, text);
}

export async function shareReceiptText(tx: Transaction, settings: AppSettings): Promise<void> {
  const message = buildReceiptText(tx, settings, settings.paperSize);
  await Share.share({ message, title: `Nota ${tx.invoiceNo}` });
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function exportReceiptPdf(tx: Transaction, settings: AppSettings): Promise<void> {
  const receiptText = escapeHtml(buildReceiptText(tx, settings, settings.paperSize));
  const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: monospace; background: #fff; color: #111; padding: 24px; }
          .sheet { max-width: ${settings.paperSize === 80 ? '360px' : '280px'}; margin: 0 auto; border: 1px dashed #ccc; padding: 16px; border-radius: 10px; }
          pre { white-space: pre-wrap; font-size: 12px; line-height: 1.5; margin: 0; }
        </style>
      </head>
      <body>
        <div class="sheet"><pre>${receiptText}</pre></div>
      </body>
    </html>`;
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Nota ${tx.invoiceNo}` });
  }
}

export async function exportReportPdf(report: ReportSummary, settings: AppSettings): Promise<void> {
  const periodTitle =
    report.period === 'today' ? 'Hari Ini' : report.period === 'week' ? '7 Hari Terakhir' : 'Bulan Ini';
  const rowsHtml = report.topProducts
    .map(
      (p, i) => `
      <tr>
        <td>${i + 1}. ${escapeHtml(p.productName)}</td>
        <td style="text-align:right">${escapeHtml(formatWeight(p.totalQty, p.unit))}</td>
        <td style="text-align:right">${escapeHtml(formatRp(p.totalRevenue))}</td>
      </tr>`
    )
    .join('');

  const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #202124; padding: 28px; }
          h1 { margin: 0 0 4px; font-size: 22px; }
          .sub { color: #5F6368; font-size: 12px; margin-bottom: 20px; }
          .grid { display: flex; gap: 12px; margin-bottom: 20px; }
          .card { flex: 1; background: #F8F9FA; border-radius: 14px; padding: 14px; }
          .card.dark { background: #202124; color: #FFF; }
          .k { font-size: 11px; opacity: .75; }
          .v { font-size: 18px; font-weight: 700; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          th, td { padding: 8px; border-bottom: 1px solid #E8EAED; font-size: 13px; text-align: left; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(settings.tenantName)}</h1>
        <div class="sub">Laporan Penjualan (${periodTitle})${report.cashierFilter ? ` · Kasir: ${escapeHtml(report.cashierFilter)}` : ''} · ${escapeHtml(formatDateTimeId(new Date().toISOString()))}</div>
        <div class="grid">
          <div class="card dark"><div class="k">Omzet</div><div class="v">${escapeHtml(formatRp(report.omzet))}</div></div>
          <div class="card"><div class="k">HPP / Modal</div><div class="v">${escapeHtml(formatRp(report.hpp))}</div></div>
          <div class="card"><div class="k">Penyusutan</div><div class="v" style="color:#D93025">${escapeHtml(formatRp(report.wasteLoss))}</div></div>
          <div class="card"><div class="k">Laba Bersih</div><div class="v" style="color:#137333">${escapeHtml(formatRp(report.netProfit))}</div></div>
        </div>
        <h3>Buah Terlaris</h3>
        <table>
          <tr><th>Produk</th><th style="text-align:right">Qty</th><th style="text-align:right">Omzet</th></tr>
          ${rowsHtml || '<tr><td colspan="3">Belum ada transaksi.</td></tr>'}
        </table>
      </body>
    </html>`;
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Laporan PageFresh' });
  }
}

export async function exportReportCsv(report: ReportSummary, settings: AppSettings): Promise<void> {
  const lines = [
    `Toko,${settings.tenantName.replace(/,/g, ' ')}`,
    `Periode,${report.period}`,
    `Kasir,${report.cashierFilter ?? 'Semua'}`,
    `Total Nota,${report.txCount}`,
    `Omzet,${report.omzet}`,
    `HPP,${report.hpp}`,
    `Penyusutan,${report.wasteLoss}`,
    `Pengeluaran,${report.expenses}`,
    `Laba Bersih,${report.netProfit}`,
    '',
    'Produk,Satuan,Qty,Omzet',
    ...report.topProducts.map((p) => `${p.productName.replace(/,/g, ' ')},${p.unit},${p.totalQty},${p.totalRevenue}`),
  ];
  const fileUri = `${FileSystem.cacheDirectory}pagefresh-laporan-${Date.now()}.csv`;
  await FileSystem.writeAsStringAsync(fileUri, lines.join('\n'), { encoding: FileSystem.EncodingType.UTF8 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, { mimeType: 'text/csv', dialogTitle: 'Ekspor CSV PageFresh' });
  }
}
