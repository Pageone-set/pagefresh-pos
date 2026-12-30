import { AppSettings, PaperSize, ReportSummary, ShiftSummary, Transaction } from '../types/models';
import { formatDateTimeId, formatRp, formatWeight } from './format';

const PAYMENT_LABEL: Record<string, string> = {
  tunai: 'Tunai',
  qris: 'QRIS',
  transfer: 'Transfer',
  kasbon: 'Kasbon',
};

function cols(paperSize: PaperSize): number {
  return paperSize === 80 ? 48 : 32;
}

function rule(width: number, ch = '-'): string {
  return ch.repeat(width);
}

function centerLine(text: string, width: number): string {
  const trimmed = text.slice(0, width);
  const pad = Math.max(0, Math.floor((width - trimmed.length) / 2));
  return ' '.repeat(pad) + trimmed;
}

function lrLine(left: string, right: string, width: number): string {
  const maxLeft = Math.max(1, width - right.length - 1);
  const l = left.length > maxLeft ? left.slice(0, maxLeft) : left;
  const spaces = Math.max(1, width - l.length - right.length);
  return l + ' '.repeat(spaces) + right;
}

export function buildReceiptText(tx: Transaction, settings: AppSettings, paperSize = settings.paperSize): string {
  const w = cols(paperSize);
  const lines: string[] = [];

  lines.push(centerLine(settings.tenantName.toUpperCase(), w));
  if (settings.tenantAddress.trim()) lines.push(centerLine(settings.tenantAddress.trim(), w));
  if (settings.tenantPhone.trim()) lines.push(centerLine(`WA: ${settings.tenantPhone.trim()}`, w));
  lines.push(rule(w));

  lines.push(lrLine(`#${tx.invoiceNo}`, formatDateTimeId(tx.createdAt).split(' · ')[1] ?? '', w));
  lines.push(lrLine(formatDateTimeId(tx.createdAt).split(' · ')[0] ?? '', PAYMENT_LABEL[tx.paymentMethod] ?? tx.paymentMethod, w));

  if (settings.shiftEnabled && (tx.cashierName || tx.shiftLabel)) {
    const shiftText = tx.shiftLabel ? `Shift ${tx.shiftLabel}` : '-';
    lines.push(lrLine(`Kasir: ${tx.cashierName ?? '-'}`, shiftText, w));
  }
  if (tx.customerName.trim()) {
    lines.push(`Pelanggan: ${tx.customerName.trim()}`);
  }
  lines.push(rule(w));

  for (const item of tx.items) {
    lines.push(item.productName);
    const qtyPrice = `  ${formatWeight(item.qty, item.unit)} x ${formatRp(item.unitPrice).replace('Rp ', '')}`;
    lines.push(lrLine(qtyPrice, formatRp(item.lineTotal).replace('Rp ', ''), w));
    if (item.discountAmount > 0) {
      lines.push(lrLine('  Diskon item', `-${formatRp(item.discountAmount).replace('Rp ', '')}`, w));
    }
    if (item.note.trim()) {
      lines.push(`  (${item.note.trim()})`);
    }
  }

  lines.push(rule(w));
  if (tx.discountAmount > 0 || tx.roundingAmount !== 0) {
    lines.push(lrLine('Subtotal', formatRp(tx.subtotal), w));
  }
  if (tx.discountAmount > 0) {
    lines.push(lrLine('Diskon Nota', `-${formatRp(tx.discountAmount)}`, w));
  }
  if (tx.roundingAmount !== 0) {
    const prefix = tx.roundingAmount > 0 ? '+' : '';
    lines.push(lrLine('Pembulatan', `${prefix}${formatRp(tx.roundingAmount)}`, w));
  }

  lines.push(lrLine('TOTAL', formatRp(tx.totalAmount), w));
  if (tx.paymentMethod === 'tunai') {
    lines.push(lrLine('Bayar Tunai', formatRp(tx.paidAmount), w));
    lines.push(lrLine('Kembali', formatRp(tx.changeAmount), w));
  } else if (tx.status === 'kasbon') {
    lines.push(lrLine('Status', 'BELUM LUNAS (KASBON)', w));
  } else {
    lines.push(lrLine('Status', 'LUNAS', w));
  }

  if (tx.status === 'void') {
    lines.push(rule(w, '='));
    lines.push(centerLine('TRANSAKSI DIBATALKAN', w));
  }

  lines.push(rule(w));
  if (settings.receiptFooter.trim()) {
    for (const part of settings.receiptFooter.trim().split('\n')) {
      lines.push(centerLine(part.trim(), w));
    }
  }
  lines.push(centerLine('PageFresh POS', w));
  return lines.join('\n');
}

export function buildShiftSummaryText(summary: ShiftSummary, settings: AppSettings, paperSize = settings.paperSize): string {
  const w = cols(paperSize);
  const { shift } = summary;
  const lines: string[] = [];

  lines.push(centerLine(settings.tenantName.toUpperCase(), w));
  lines.push(centerLine(`REKAP SHIFT ${shift.label.toUpperCase()}`, w));
  lines.push(rule(w));
  lines.push(lrLine('Kasir', shift.cashierName, w));
  lines.push(lrLine('Buka', formatDateTimeId(shift.openedAt), w));
  lines.push(lrLine('Tutup', shift.closedAt ? formatDateTimeId(shift.closedAt) : 'Masih Aktif', w));
  lines.push(rule(w));
  lines.push(lrLine('Jumlah Nota', String(summary.txCount), w));
  lines.push(lrLine('Total Omzet', formatRp(summary.totalSales), w));
  lines.push(lrLine('  Tunai', formatRp(summary.cashSales), w));
  lines.push(lrLine('  QRIS', formatRp(summary.qrisSales), w));
  lines.push(lrLine('  Transfer', formatRp(summary.transferSales), w));
  lines.push(lrLine('  Kasbon', formatRp(summary.kasbonSales), w));
  lines.push(rule(w));
  lines.push(lrLine('Modal Awal', formatRp(shift.openingCash), w));
  lines.push(lrLine('Pengeluaran', `-${formatRp(summary.totalExpenses)}`, w));
  lines.push(lrLine('Kas Seharusnya', formatRp(summary.expectedCash), w));
  if (shift.actualCash !== null) {
    lines.push(lrLine('Kas Fisik', formatRp(shift.actualCash), w));
    const varVal = shift.variance ?? shift.actualCash - summary.expectedCash;
    const prefix = varVal > 0 ? '+' : '';
    lines.push(lrLine('Selisih', `${prefix}${formatRp(varVal)}`, w));
  }
  lines.push(rule(w));
  lines.push(centerLine('PageFresh POS', w));
  return lines.join('\n');
}

export function buildReportText(report: ReportSummary, settings: AppSettings, paperSize = settings.paperSize): string {
  const w = cols(paperSize);
  const periodLabel =
    report.period === 'today' ? 'HARI INI' : report.period === 'week' ? '7 HARI TERAKHIR' : 'BULAN INI';
  const lines: string[] = [];

  lines.push(centerLine(settings.tenantName.toUpperCase(), w));
  lines.push(centerLine(`LAPORAN ${periodLabel}`, w));
  if (report.cashierFilter) {
    lines.push(centerLine(`Kasir: ${report.cashierFilter}`, w));
  }
  lines.push(rule(w));
  lines.push(lrLine('Total Nota', String(report.txCount), w));
  lines.push(lrLine('Omzet', formatRp(report.omzet), w));
  lines.push(lrLine('HPP / Modal', formatRp(report.hpp), w));
  lines.push(lrLine('Penyusutan', formatRp(report.wasteLoss), w));
  lines.push(lrLine('Pengeluaran', formatRp(report.expenses), w));
  lines.push(rule(w));
  lines.push(lrLine('LABA BERSIH', formatRp(report.netProfit), w));
  lines.push(rule(w));
  lines.push('Pembayaran:');
  lines.push(lrLine('  Tunai', formatRp(report.byPayment.tunai), w));
  lines.push(lrLine('  QRIS', formatRp(report.byPayment.qris), w));
  lines.push(lrLine('  Transfer', formatRp(report.byPayment.transfer), w));
  lines.push(lrLine('  Kasbon', formatRp(report.byPayment.kasbon), w));
  if (report.topProducts.length > 0) {
    lines.push(rule(w));
    lines.push('Buah Terlaris:');
    report.topProducts.slice(0, 5).forEach((p, idx) => {
      lines.push(lrLine(`${idx + 1}. ${p.productName}`, formatWeight(p.totalQty, p.unit), w));
    });
  }
  lines.push(rule(w));
  lines.push(centerLine('PageFresh POS', w));
  return lines.join('\n');
}

export function encodeEscPosText(text: string): Uint8Array {
  const sanitized = text
    .replace(/·/g, '-')
    .replace(/×/g, 'x')
    .replace(/→/g, '->')
    .replace(/[^\x0A\x20-\x7E]/g, ' ');

  const init = [0x1b, 0x40]; // ESC @
  const alignLeft = [0x1b, 0x61, 0x00];
  const fontNormal = [0x1d, 0x21, 0x00];
  const body: number[] = [];
  for (let i = 0; i < sanitized.length; i++) {
    body.push(sanitized.charCodeAt(i) & 0x7f);
  }
  const feedAndCut = [0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x42, 0x00]; // partial cut

  return new Uint8Array([...init, ...alignLeft, ...fontNormal, ...body, ...feedAndCut]);
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = i + 1 < bytes.length ? bytes[i + 1] ?? 0 : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] ?? 0 : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += BASE64_CHARS[(triple >> 18) & 63];
    out += BASE64_CHARS[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? BASE64_CHARS[(triple >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? BASE64_CHARS[triple & 63] : '=';
  }
  return out;
}

export function buildTestPrintBase64(settings: AppSettings): string {
  const w = cols(settings.paperSize);
  const text = [
    centerLine(settings.tenantName.toUpperCase(), w),
    centerLine('TEST PRINT PAGEFRESH POS', w),
    rule(w),
    lrLine('Ukuran Kertas', `${settings.paperSize}mm (${w} char)`, w),
    lrLine('Status', 'BLUETOOTH OK', w),
    lrLine('Waktu', formatDateTimeId(new Date().toISOString()), w),
    rule(w),
    centerLine('Printer siap digunakan!', w),
  ].join('\n');
  return bytesToBase64(encodeEscPosText(text));
}
