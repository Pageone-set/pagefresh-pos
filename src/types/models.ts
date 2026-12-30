export type PaymentMethod = 'tunai' | 'qris' | 'transfer' | 'kasbon';
export type TransactionStatus = 'paid' | 'hold' | 'kasbon' | 'void';
export type UnitType = 'kg' | 'ons' | 'pcs' | 'ikat' | 'pak' | 'dus';
export type PaperSize = 58 | 80;
export type ShiftLabel = 'Pagi' | 'Siang' | 'Sore' | 'Malam';
export type ReportPeriod = 'today' | 'week' | 'month';
export type MainTab = 'kasir' | 'produk' | 'riwayat' | 'laporan';

export interface AppSettings {
  tenantName: string;
  tenantAddress: string;
  tenantPhone: string;
  receiptFooter: string;
  qrisImageUri: string | null;
  paperSize: PaperSize;
  printerName: string | null;
  printerAddress: string | null;
  autoPrint: boolean;
  roundingEnabled: boolean;
  roundingStep: number;
  shiftEnabled: boolean;
  activeCashierName: string;
  ownerPin: string | null;
  gdriveClientId: string;
  lastBackupAt: string | null;
  lastBackupSizeBytes: number | null;
}

export interface Cashier {
  id: number;
  name: string;
  isActive: boolean;
  createdAt: string;
}

export interface Shift {
  id: number;
  cashierName: string;
  label: ShiftLabel;
  openedAt: string;
  closedAt: string | null;
  openingCash: number;
  expectedCash: number | null;
  actualCash: number | null;
  variance: number | null;
  status: 'open' | 'closed';
  notes: string;
}

export interface CashExpense {
  id: number;
  shiftId: number | null;
  title: string;
  amount: number;
  createdAt: string;
}

export interface ShiftSummary {
  shift: Shift;
  txCount: number;
  totalSales: number;
  cashSales: number;
  qrisSales: number;
  transferSales: number;
  kasbonSales: number;
  totalExpenses: number;
  expectedCash: number;
  expenses: CashExpense[];
}

export interface Category {
  id: number;
  name: string;
  color: string;
  sortOrder: number;
  isFeatured: boolean;
}

export interface Product {
  id: number;
  categoryId: number;
  name: string;
  unit: UnitType;
  priceRetail: number;
  priceWholesale: number;
  wholesaleMinQty: number;
  costPrice: number;
  stock: number;
  lowStockThreshold: number;
  photoUri: string | null;
  accentColor: string;
  isPopular: boolean;
  isActive: boolean;
  updatedAt: string;
}

export interface StockMovement {
  id: number;
  productId: number;
  productName?: string;
  unit?: UnitType;
  type: 'restock' | 'waste' | 'sale' | 'void_restore' | 'adjustment';
  qtyDelta: number;
  costValue: number;
  note: string;
  createdAt: string;
}

export interface CartItem {
  key: string;
  product: Product;
  unit: UnitType;
  qty: number;
  isWholesale: boolean;
  unitPrice: number;
  discountAmount: number;
  note: string;
}

export interface TransactionItem {
  id: number;
  transactionId: number;
  productId: number;
  productName: string;
  unit: UnitType;
  qty: number;
  unitPrice: number;
  costPrice: number;
  discountAmount: number;
  lineTotal: number;
  note: string;
}

export interface Transaction {
  id: number;
  invoiceNo: string;
  createdAt: string;
  shiftId: number | null;
  shiftLabel: string | null;
  cashierName: string | null;
  customerName: string;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discountAmount: number;
  roundingAmount: number;
  totalAmount: number;
  costTotal: number;
  paidAmount: number;
  changeAmount: number;
  status: TransactionStatus;
  notes: string;
  items: TransactionItem[];
}

export interface ReportSummary {
  period: ReportPeriod;
  cashierFilter: string | null;
  txCount: number;
  omzet: number;
  hpp: number;
  wasteLoss: number;
  expenses: number;
  grossProfit: number;
  netProfit: number;
  byPayment: Record<PaymentMethod, number>;
  topProducts: Array<{
    productName: string;
    unit: UnitType;
    totalQty: number;
    totalRevenue: number;
  }>;
  lowStockProducts: Product[];
}

export interface PairedPrinter {
  name: string;
  address: string;
}

export interface GDriveBackupFile {
  id: string;
  name: string;
  modifiedTime: string;
  size: number;
}
