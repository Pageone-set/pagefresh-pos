import { CartItem, Product, UnitType } from '../types/models';

const MONTH_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export function formatRp(value: number): string {
  const safe = Math.round(Number.isFinite(value) ? value : 0);
  const sign = safe < 0 ? '-' : '';
  const digits = Math.abs(safe).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp ${digits}`;
}

export function formatNumberId(value: number, maxDecimals = 2): string {
  const num = Number.isFinite(value) ? value : 0;
  // Only trim zeros after the decimal point, so 10 stays 10.
  const fixed = num.toFixed(maxDecimals).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return fixed.replace('.', ',');
}

export function formatWeight(qty: number, unit: UnitType): string {
  const decimals = unit === 'kg' || unit === 'ons' ? 3 : 0;
  return `${formatNumberId(qty, decimals)} ${unit}`;
}

export function parseDecimalInput(raw: string): number {
  const cleaned = raw.trim().replace(/[^0-9.,]/g, '').replace(/,/g, '.');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function parseIntegerInput(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, '');
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function formatDateTimeId(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  const day = String(d.getDate()).padStart(2, '0');
  const mon = MONTH_SHORT_ID[d.getMonth()] ?? 'Jan';
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${mon} ${year} · ${hh}:${mm}`;
}

export function formatTimeId(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

// How much of the product's own unit is in one sold unit (1 ons = 0.1 kg).
export function unitFactor(soldUnit: UnitType, productUnit: UnitType): number {
  if (soldUnit === 'ons' && productUnit === 'kg') return 0.1;
  if (soldUnit === 'kg' && productUnit === 'ons') return 10;
  return 1;
}

// Sold quantity expressed in the product's own unit, for stock and cost.
export function toProductQty(qty: number, soldUnit: UnitType, productUnit: UnitType): number {
  return Number((qty * unitFactor(soldUnit, productUnit)).toFixed(4));
}

export function resolveUnitPrice(
  product: Product,
  qty: number,
  forceWholesale = false,
  soldUnit: UnitType = product.unit
): {
  unitPrice: number;
  isWholesale: boolean;
} {
  const autoWholesale =
    product.priceWholesale > 0 &&
    product.wholesaleMinQty > 0 &&
    toProductQty(qty, soldUnit, product.unit) >= product.wholesaleMinQty;
  const useWholesale = product.priceWholesale > 0 && (forceWholesale || autoWholesale);
  return {
    unitPrice: toProductQty(useWholesale ? product.priceWholesale : product.priceRetail, soldUnit, product.unit),
    isWholesale: useWholesale,
  };
}

export function calcCartItemTotal(item: CartItem): number {
  const gross = Math.round(item.qty * item.unitPrice);
  return Math.max(0, gross - Math.round(item.discountAmount));
}

export function calcRounding(amount: number, enabled: boolean, step = 500): {
  roundedTotal: number;
  roundingDelta: number;
} {
  if (!enabled || step <= 0 || amount <= 0) {
    return { roundedTotal: Math.round(amount), roundingDelta: 0 };
  }
  const roundedTotal = Math.round(amount / step) * step;
  return {
    roundedTotal,
    roundingDelta: roundedTotal - Math.round(amount),
  };
}

export function calcShiftCashVariance(
  openingCash: number,
  cashSales: number,
  totalExpenses: number,
  actualCash: number
): { expectedCash: number; variance: number } {
  const expectedCash = Math.round(openingCash + cashSales - totalExpenses);
  return {
    expectedCash,
    variance: Math.round(actualCash) - expectedCash,
  };
}

export function generateInvoiceNo(seq: number, now = new Date()): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const num = String(seq).padStart(3, '0');
  return `PF-${yy}${mm}${dd}-${num}`;
}

// Next number after today's highest. Counting rows would reuse a number once a held note is deleted.
export function nextInvoiceNo(existing: string[], now = new Date()): string {
  const prefix = generateInvoiceNo(0, now).slice(0, -3);
  const highest = existing
    .filter((no) => no.startsWith(prefix))
    .reduce((max, no) => Math.max(max, Number.parseInt(no.slice(prefix.length), 10) || 0), 0);
  return generateInvoiceNo(highest + 1, now);
}

export function periodStartIso(period: 'today' | 'week' | 'month', now = new Date()): string {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  if (period === 'week') {
    d.setDate(d.getDate() - 6);
  } else if (period === 'month') {
    d.setDate(1);
  }
  return d.toISOString();
}

// Common cash amounts just above the total, smallest first.
export function cashSuggestions(total: number): number[] {
  const out = new Set<number>();
  for (const step of [5000, 10000, 20000, 50000, 100000]) out.add(Math.ceil((total + 1) / step) * step);
  return [...out].sort((a, b) => a - b).slice(0, 3);
}

// Units that can be priced from the product's own unit.
export function sellUnits(unit: UnitType): UnitType[] {
  return unit === 'kg' || unit === 'ons' ? ['kg', 'ons'] : [unit];
}
