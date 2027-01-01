import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calcRounding,
  calcShiftCashVariance,
  cashSuggestions,
  formatRp,
  formatWeight,
  nextInvoiceNo,
  parseDecimalInput,
  resolveUnitPrice,
  toProductQty,
} from '../format';
import { buildReceiptText, buildShiftSummaryText, encodeEscPosText } from '../escpos';
import { AppSettings, Product, ShiftSummary, Transaction } from '../../types/models';

const sampleSettings: AppSettings = {
  tenantName: 'Toko Buah Segar Jaya',
  tenantAddress: 'Jl. Pasar Segar No. 12',
  tenantPhone: '0812-3456-7890',
  receiptFooter: 'Terima kasih sudah belanja!',
  qrisImageUri: null,
  paperSize: 58,
  printerName: null,
  printerAddress: null,
  autoPrint: false,
  roundingEnabled: true,
  roundingStep: 500,
  shiftEnabled: true,
  activeCashierName: 'Siti',
  ownerPin: null,
  gdriveClientId: '',
  lastBackupAt: null,
  lastBackupSizeBytes: null,
};

const sampleProduct: Product = {
  id: 1,
  categoryId: 1,
  name: 'Mangga Harum Manis',
  unit: 'kg',
  priceRetail: 28000,
  priceWholesale: 24000,
  wholesaleMinQty: 5,
  costPrice: 19000,
  stock: 20,
  lowStockThreshold: 3,
  photoUri: null,
  accentColor: '#F9AB00',
  isPopular: true,
  isActive: true,
  updatedAt: '2026-12-30T10:00:00.000Z',
};

const sampleTx: Transaction = {
  id: 10,
  invoiceNo: 'PF-261230-014',
  createdAt: '2026-12-30T07:27:00.000Z',
  shiftId: 1,
  shiftLabel: 'Pagi',
  cashierName: 'Siti',
  customerName: '',
  paymentMethod: 'tunai',
  subtotal: 35000,
  discountAmount: 0,
  roundingAmount: 0,
  totalAmount: 35000,
  costTotal: 23750,
  paidAmount: 50000,
  changeAmount: 15000,
  status: 'paid',
  notes: '',
  items: [
    {
      id: 1,
      transactionId: 10,
      productId: 1,
      productName: 'Mangga Harum Manis',
      unit: 'kg',
      qty: 1.25,
      unitPrice: 28000,
      costPrice: 19000,
      discountAmount: 0,
      lineTotal: 35000,
      note: 'pilih manis',
    },
  ],
};

describe('PageFresh POS formatting & calculations', () => {
  it('formats Rupiah and Indonesian decimal weights', () => {
    assert.equal(formatRp(28000), 'Rp 28.000');
    assert.equal(formatRp(-1500), '-Rp 1.500');
    assert.equal(formatWeight(1.25, 'kg'), '1,25 kg');
    assert.equal(formatWeight(2, 'kg'), '2 kg');
    assert.equal(formatWeight(3, 'dus'), '3 dus');
    assert.equal(formatWeight(10, 'dus'), '10 dus');
    assert.equal(formatWeight(20, 'kg'), '20 kg');
    assert.equal(formatWeight(1.235, 'kg'), '1,235 kg');
    assert.deepEqual(cashSuggestions(78000), [80000, 100000]);
    assert.deepEqual(cashSuggestions(20000), [25000, 30000, 40000]);
    assert.equal(parseDecimalInput('1,25'), 1.25);
  });

  it('resolves retail vs wholesale pricing and rounding', () => {
    assert.deepEqual(resolveUnitPrice(sampleProduct, 2), { unitPrice: 28000, isWholesale: false });
    assert.deepEqual(resolveUnitPrice(sampleProduct, 5), { unitPrice: 24000, isWholesale: true });
    assert.deepEqual(calcRounding(18750, true, 500), { roundedTotal: 19000, roundingDelta: 250 });
    assert.deepEqual(calcRounding(18750, false, 500), { roundedTotal: 18750, roundingDelta: 0 });
  });

  it('converts kg prices, wholesale minimum and stock when selling in ons', () => {
    assert.deepEqual(resolveUnitPrice(sampleProduct, 1, false, 'ons'), { unitPrice: 2800, isWholesale: false });
    assert.deepEqual(resolveUnitPrice(sampleProduct, 49, false, 'ons'), { unitPrice: 2800, isWholesale: false });
    assert.deepEqual(resolveUnitPrice(sampleProduct, 50, false, 'ons'), { unitPrice: 2400, isWholesale: true });
    assert.deepEqual(resolveUnitPrice({ ...sampleProduct, unit: 'ons', priceRetail: 2800, priceWholesale: 0 }, 1, false, 'kg'), {
      unitPrice: 28000,
      isWholesale: false,
    });
    assert.equal(toProductQty(3, 'ons', 'kg'), 0.3);
    assert.equal(toProductQty(3, 'pcs', 'pcs'), 3);
  });

  it('never reuses an invoice number after a held note is removed', () => {
    const now = new Date(2027, 0, 2, 10);
    assert.equal(nextInvoiceNo([], now), 'PF-270102-001');
    assert.equal(nextInvoiceNo(['PF-270102-001', 'PF-270102-003'], now), 'PF-270102-004');
    assert.equal(nextInvoiceNo(['PF-270102-999', 'PF-270102-1000', 'PF-270101-2000'], now), 'PF-270102-1001');
  });

  it('calculates shift expected cash and variance accurately', () => {
    const res = calcShiftCashVariance(200000, 650000, 25000, 820000);
    assert.equal(res.expectedCash, 825000);
    assert.equal(res.variance, -5000);
  });
});

describe('ESC/POS receipt & shift summary', () => {
  it('includes cashier and shift when shiftEnabled is true', () => {
    const txt58 = buildReceiptText(sampleTx, sampleSettings, 58);
    assert.match(txt58, /Kasir: Siti/);
    assert.match(txt58, /Shift Pagi/);
    assert.match(txt58, /1,25 kg/);
    assert.match(txt58, /Rp 35\.000/);

    const txtNoShift = buildReceiptText(sampleTx, { ...sampleSettings, shiftEnabled: false }, 58);
    assert.doesNotMatch(txtNoShift, /Kasir:/);
  });

  it('formats 80mm receipt and encodes ESC/POS bytes cleanly', () => {
    const txt80 = buildReceiptText(sampleTx, sampleSettings, 80);
    assert.ok(txt80.includes('------------------------------------------------'));
    const bytes = encodeEscPosText(txt80);
    assert.equal(bytes[0], 0x1b);
    assert.equal(bytes[1], 0x40);
  });

  it('builds shift rekap summary receipt', () => {
    const summary: ShiftSummary = {
      shift: {
        id: 1,
        cashierName: 'Siti',
        label: 'Pagi',
        openedAt: '2026-12-30T01:00:00.000Z',
        closedAt: '2026-12-30T09:00:00.000Z',
        openingCash: 200000,
        expectedCash: 825000,
        actualCash: 825000,
        variance: 0,
        status: 'closed',
        notes: '',
      },
      txCount: 12,
      totalSales: 900000,
      cashSales: 650000,
      qrisSales: 250000,
      transferSales: 0,
      kasbonSales: 0,
      totalExpenses: 25000,
      expectedCash: 825000,
      expenses: [],
    };
    const txt = buildShiftSummaryText(summary, sampleSettings, 58);
    assert.match(txt, /REKAP SHIFT PAGI/);
    assert.match(txt, /Siti/);
    assert.match(txt, /Rp 825\.000/);
  });
});
