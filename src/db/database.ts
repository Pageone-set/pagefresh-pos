import * as SQLite from 'expo-sqlite';
import {
  AppSettings,
  CartItem,
  CashExpense,
  Cashier,
  Category,
  PaymentMethod,
  Product,
  ReportPeriod,
  ReportSummary,
  Shift,
  ShiftLabel,
  ShiftSummary,
  StockMovement,
  Transaction,
  TransactionItem,
  TransactionStatus,
  UnitType,
} from '../types/models';
import { calcCartItemTotal, calcShiftCashVariance, generateInvoiceNo, nextInvoiceNo, periodStartIso, toProductQty, unitFactor } from '../utils/format';

const DB_NAME = 'pagefresh_pos.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export const DEFAULT_SETTINGS: AppSettings = {
  tenantName: 'Toko Buah Segar Jaya',
  tenantAddress: 'Jl. Pasar Segar No. 12',
  tenantPhone: '0812-3456-7890',
  receiptFooter: 'Terima kasih sudah belanja!\nBuah segar pilihan setiap hari.',
  qrisImageUri: null,
  paperSize: 58,
  printerName: null,
  printerAddress: null,
  autoPrint: false,
  roundingEnabled: true,
  roundingStep: 500,
  shiftEnabled: true,
  activeCashierName: 'Admin',
  ownerPin: null,
  gdriveClientId: '',
  lastBackupAt: null,
  lastBackupSizeBytes: null,
};

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await initSchema(db);
      return db;
    })();
  }
  return dbPromise;
}

async function initSchema(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS cashiers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cashier_name TEXT NOT NULL,
      label TEXT NOT NULL,
      opened_at TEXT NOT NULL,
      closed_at TEXT,
      opening_cash INTEGER NOT NULL DEFAULT 0,
      expected_cash INTEGER,
      actual_cash INTEGER,
      variance INTEGER,
      status TEXT NOT NULL DEFAULT 'open',
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS cash_expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shift_id INTEGER,
      title TEXT NOT NULL,
      amount INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#1A73E8',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      unit TEXT NOT NULL DEFAULT 'kg',
      price_retail INTEGER NOT NULL DEFAULT 0,
      price_wholesale INTEGER NOT NULL DEFAULT 0,
      wholesale_min_qty REAL NOT NULL DEFAULT 0,
      cost_price INTEGER NOT NULL DEFAULT 0,
      stock REAL NOT NULL DEFAULT 0,
      low_stock_threshold REAL NOT NULL DEFAULT 3,
      photo_uri TEXT,
      accent_color TEXT NOT NULL DEFAULT '#F9AB00',
      is_popular INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      qty_delta REAL NOT NULL,
      cost_value INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      shift_id INTEGER,
      shift_label TEXT,
      cashier_name TEXT,
      customer_name TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL,
      subtotal INTEGER NOT NULL DEFAULT 0,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      rounding_amount INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL DEFAULT 0,
      cost_total INTEGER NOT NULL DEFAULT 0,
      paid_amount INTEGER NOT NULL DEFAULT 0,
      change_amount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'paid',
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS transaction_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      unit TEXT NOT NULL,
      qty REAL NOT NULL,
      unit_price INTEGER NOT NULL,
      cost_price INTEGER NOT NULL DEFAULT 0,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      line_total INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
    );
  `);

  const catCount = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM categories');
  if (!catCount || catCount.cnt === 0) {
    await seedInitialData(db);
  }
}

async function seedInitialData(db: SQLite.SQLiteDatabase): Promise<void> {
  const now = new Date().toISOString();

  await db.runAsync(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
    ['app_settings', JSON.stringify(DEFAULT_SETTINGS)]
  );

  for (const name of ['Admin', 'Siti (Pagi)', 'Budi (Sore)']) {
    await db.runAsync(
      'INSERT OR IGNORE INTO cashiers (name, is_active, created_at) VALUES (?, 1, ?)',
      [name, now]
    );
  }

  const cats: Array<[string, string, number, number]> = [
    ['Buah Lokal', '#F9AB00', 1, 1],
    ['Buah Impor', '#D93025', 2, 0],
    ['Buah Potong', '#34A853', 3, 0],
    ['Anggur & Berry', '#1A73E8', 4, 0],
    ['Parsel Buah', '#202124', 5, 0],
  ];
  const catIds: number[] = [];
  for (const [name, color, order, featured] of cats) {
    const res = await db.runAsync(
      'INSERT INTO categories (name, color, sort_order, is_featured) VALUES (?, ?, ?, ?)',
      [name, color, order, featured]
    );
    catIds.push(res.lastInsertRowId);
  }

  const fruits: Array<[number, string, UnitType, number, number, number, number, number, number, string, number]> = [
    [catIds[0], 'Mangga Harum Manis', 'kg', 28000, 24000, 5, 19000, 18.5, 3, '#F9AB00', 1],
    [catIds[1], 'Apel Fuji RRC', 'kg', 42000, 38000, 5, 31000, 12.0, 3, '#D93025', 1],
    [catIds[0], 'Jeruk Medan Manis', 'kg', 24000, 21000, 5, 17000, 22.0, 4, '#FB8C00', 1],
    [catIds[0], 'Semangka Merah', 'kg', 14000, 12000, 10, 9000, 34.0, 5, '#34A853', 1],
    [catIds[3], 'Anggur Hitam Seedless', 'kg', 68000, 62000, 3, 51000, 2.4, 3, '#1A73E8', 1],
    [catIds[0], 'Pisang Cavendish', 'ikat', 22000, 19000, 5, 15000, 14, 3, '#FBC02D', 0],
    [catIds[2], 'Buah Potong Segar', 'pak', 15000, 13000, 5, 8500, 16, 4, '#34A853', 1],
    [catIds[4], 'Parsel Buah Mini', 'dus', 125000, 115000, 3, 88000, 5, 2, '#202124', 0],
  ];

  for (const f of fruits) {
    await db.runAsync(
      `INSERT INTO products
       (category_id, name, unit, price_retail, price_wholesale, wholesale_min_qty, cost_price, stock, low_stock_threshold, accent_color, is_popular, is_active, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8], f[9], f[10], now]
    );
  }
}

// ── Settings ─────────────────────────────────────────────────────────────
export async function loadSettings(): Promise<AppSettings> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    ['app_settings']
  );
  if (!row?.value) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(row.value) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(next: AppSettings): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
    ['app_settings', JSON.stringify(next)]
  );
}

// ── Cashiers & Shifts ────────────────────────────────────────────────────
export async function listCashiers(): Promise<Cashier[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: number; name: string; is_active: number; created_at: string }>(
    'SELECT id, name, is_active, created_at FROM cashiers ORDER BY is_active DESC, name ASC'
  );
  return rows.map((r) => ({ id: r.id, name: r.name, isActive: r.is_active === 1, createdAt: r.created_at }));
}

export async function addCashier(name: string): Promise<Cashier> {
  const clean = name.trim();
  if (!clean) throw new Error('Nama kasir tidak boleh kosong.');
  const db = await getDb();
  const now = new Date().toISOString();
  const existing = await db.getFirstAsync<{ id: number }>('SELECT id FROM cashiers WHERE lower(name) = lower(?)', [clean]);
  if (existing) {
    await db.runAsync('UPDATE cashiers SET is_active = 1, name = ? WHERE id = ?', [clean, existing.id]);
    return { id: existing.id, name: clean, isActive: true, createdAt: now };
  }
  const res = await db.runAsync('INSERT INTO cashiers (name, is_active, created_at) VALUES (?, 1, ?)', [clean, now]);
  return { id: res.lastInsertRowId, name: clean, isActive: true, createdAt: now };
}

export async function toggleCashierActive(id: number, isActive: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE cashiers SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
}

function mapShift(r: any): Shift {
  return {
    id: r.id,
    cashierName: r.cashier_name,
    label: r.label as ShiftLabel,
    openedAt: r.opened_at,
    closedAt: r.closed_at ?? null,
    openingCash: r.opening_cash,
    expectedCash: r.expected_cash ?? null,
    actualCash: r.actual_cash ?? null,
    variance: r.variance ?? null,
    status: r.status,
    notes: r.notes ?? '',
  };
}

export async function getActiveShift(): Promise<Shift | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<any>("SELECT * FROM shifts WHERE status = 'open' ORDER BY id DESC LIMIT 1");
  return row ? mapShift(row) : null;
}

export async function listShifts(limit = 30): Promise<Shift[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>('SELECT * FROM shifts ORDER BY id DESC LIMIT ?', [limit]);
  return rows.map(mapShift);
}

export async function openShift(params: {
  cashierName: string;
  label: ShiftLabel;
  openingCash: number;
  notes?: string;
}): Promise<Shift> {
  const db = await getDb();
  const now = new Date().toISOString();
  const cashier = params.cashierName.trim() || 'Admin';
  await db.runAsync('INSERT OR IGNORE INTO cashiers (name, is_active, created_at) VALUES (?, 1, ?)', [cashier, now]);
  const res = await db.runAsync(
    `INSERT INTO shifts (cashier_name, label, opened_at, opening_cash, status, notes)
     VALUES (?, ?, ?, ?, 'open', ?)`,
    [cashier, params.label, now, Math.round(params.openingCash), params.notes?.trim() ?? '']
  );
  const created = await db.getFirstAsync<any>('SELECT * FROM shifts WHERE id = ?', [res.lastInsertRowId]);
  return mapShift(created);
}

export async function addCashExpense(shiftId: number | null, title: string, amount: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO cash_expenses (shift_id, title, amount, created_at) VALUES (?, ?, ?, ?)',
    [shiftId, title.trim() || 'Pengeluaran Kas', Math.round(amount), new Date().toISOString()]
  );
}

export async function getShiftSummary(shiftId: number): Promise<ShiftSummary> {
  const db = await getDb();
  const row = await db.getFirstAsync<any>('SELECT * FROM shifts WHERE id = ?', [shiftId]);
  if (!row) throw new Error('Data shift tidak ditemukan.');
  const shift = mapShift(row);

  const txs = await db.getAllAsync<{ payment_method: PaymentMethod; total_amount: number; status: TransactionStatus }>(
    "SELECT payment_method, total_amount, status FROM transactions WHERE shift_id = ? AND status IN ('paid', 'kasbon')",
    [shiftId]
  );

  let cashSales = 0;
  let qrisSales = 0;
  let transferSales = 0;
  let kasbonSales = 0;
  for (const t of txs) {
    if (t.payment_method === 'tunai') cashSales += t.total_amount;
    else if (t.payment_method === 'qris') qrisSales += t.total_amount;
    else if (t.payment_method === 'transfer') transferSales += t.total_amount;
    else if (t.payment_method === 'kasbon') kasbonSales += t.total_amount;
  }

  const expRows = await db.getAllAsync<any>(
    'SELECT id, shift_id, title, amount, created_at FROM cash_expenses WHERE shift_id = ? ORDER BY id DESC',
    [shiftId]
  );
  const expenses: CashExpense[] = expRows.map((e) => ({
    id: e.id,
    shiftId: e.shift_id,
    title: e.title,
    amount: e.amount,
    createdAt: e.created_at,
  }));
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const expectedCash = shift.openingCash + cashSales - totalExpenses;

  return {
    shift,
    txCount: txs.length,
    totalSales: cashSales + qrisSales + transferSales + kasbonSales,
    cashSales,
    qrisSales,
    transferSales,
    kasbonSales,
    totalExpenses,
    expectedCash,
    expenses,
  };
}

export async function closeShift(shiftId: number, actualCash: number, notes = ''): Promise<ShiftSummary> {
  const db = await getDb();
  const summary = await getShiftSummary(shiftId);
  const { expectedCash, variance } = calcShiftCashVariance(
    summary.shift.openingCash,
    summary.cashSales,
    summary.totalExpenses,
    actualCash
  );
  const closedAt = new Date().toISOString();
  await db.runAsync(
    `UPDATE shifts SET closed_at = ?, expected_cash = ?, actual_cash = ?, variance = ?, status = 'closed', notes = ?
     WHERE id = ?`,
    [closedAt, expectedCash, Math.round(actualCash), variance, notes.trim(), shiftId]
  );
  return getShiftSummary(shiftId);
}

// ── Categories & Products ────────────────────────────────────────────────
export async function listCategories(): Promise<Category[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>('SELECT * FROM categories ORDER BY sort_order ASC, id ASC');
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    color: r.color,
    sortOrder: r.sort_order,
    isFeatured: r.is_featured === 1,
  }));
}

function mapProduct(r: any): Product {
  return {
    id: r.id,
    categoryId: r.category_id,
    name: r.name,
    unit: r.unit as UnitType,
    priceRetail: r.price_retail,
    priceWholesale: r.price_wholesale,
    wholesaleMinQty: r.wholesale_min_qty,
    costPrice: r.cost_price,
    stock: r.stock,
    lowStockThreshold: r.low_stock_threshold,
    photoUri: r.photo_uri ?? null,
    accentColor: r.accent_color,
    isPopular: r.is_popular === 1,
    isActive: r.is_active === 1,
    updatedAt: r.updated_at,
  };
}

export async function listProducts(includeInactive = false): Promise<Product[]> {
  const db = await getDb();
  const sql = includeInactive
    ? 'SELECT * FROM products ORDER BY is_active DESC, is_popular DESC, name ASC'
    : 'SELECT * FROM products WHERE is_active = 1 ORDER BY is_popular DESC, name ASC';
  const rows = await db.getAllAsync<any>(sql);
  return rows.map(mapProduct);
}

export async function saveProduct(input: Omit<Product, 'id' | 'updatedAt'> & { id?: number }): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  if (input.id) {
    await db.runAsync(
      `UPDATE products SET category_id=?, name=?, unit=?, price_retail=?, price_wholesale=?, wholesale_min_qty=?,
       cost_price=?, stock=?, low_stock_threshold=?, photo_uri=?, accent_color=?, is_popular=?, is_active=?, updated_at=?
       WHERE id=?`,
      [
        input.categoryId, input.name.trim(), input.unit, Math.round(input.priceRetail),
        Math.round(input.priceWholesale), input.wholesaleMinQty, Math.round(input.costPrice),
        input.stock, input.lowStockThreshold, input.photoUri, input.accentColor,
        input.isPopular ? 1 : 0, input.isActive ? 1 : 0, now, input.id,
      ]
    );
    return input.id;
  }
  const res = await db.runAsync(
    `INSERT INTO products (category_id, name, unit, price_retail, price_wholesale, wholesale_min_qty,
     cost_price, stock, low_stock_threshold, photo_uri, accent_color, is_popular, is_active, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      input.categoryId, input.name.trim(), input.unit, Math.round(input.priceRetail),
      Math.round(input.priceWholesale), input.wholesaleMinQty, Math.round(input.costPrice),
      input.stock, input.lowStockThreshold, input.photoUri, input.accentColor,
      input.isPopular ? 1 : 0, now,
    ]
  );
  return res.lastInsertRowId;
}

export async function recordStockMovement(params: {
  productId: number;
  type: 'restock' | 'waste' | 'adjustment';
  qty: number;
  costValue: number;
  note: string;
}): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const delta = params.type === 'waste' ? -Math.abs(params.qty) : params.qty;
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO stock_movements (product_id, type, qty_delta, cost_value, note, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [params.productId, params.type, delta, Math.round(params.costValue), params.note.trim(), now]
    );
    await db.runAsync(
      'UPDATE products SET stock = MAX(0, stock + ?), updated_at = ? WHERE id = ?',
      [delta, now, params.productId]
    );
  });
}

export async function listStockMovements(limit = 40): Promise<StockMovement[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<any>(
    `SELECT sm.*, p.name as product_name, p.unit as product_unit
     FROM stock_movements sm
     LEFT JOIN products p ON p.id = sm.product_id
     ORDER BY sm.id DESC LIMIT ?`,
    [limit]
  );
  return rows.map((r) => ({
    id: r.id,
    productId: r.product_id,
    productName: r.product_name ?? 'Produk',
    unit: (r.product_unit as UnitType) ?? 'kg',
    type: r.type,
    qtyDelta: r.qty_delta,
    costValue: r.cost_value,
    note: r.note,
    createdAt: r.created_at,
  }));
}

// ── Transactions ─────────────────────────────────────────────────────────
async function fetchTransactionWithItems(db: SQLite.SQLiteDatabase, row: any): Promise<Transaction> {
  const itemRows = await db.getAllAsync<any>(
    'SELECT * FROM transaction_items WHERE transaction_id = ? ORDER BY id ASC',
    [row.id]
  );
  const items: TransactionItem[] = itemRows.map((it) => ({
    id: it.id,
    transactionId: it.transaction_id,
    productId: it.product_id,
    productName: it.product_name,
    unit: it.unit as UnitType,
    qty: it.qty,
    unitPrice: it.unit_price,
    costPrice: it.cost_price,
    discountAmount: it.discount_amount,
    lineTotal: it.line_total,
    note: it.note ?? '',
  }));
  return {
    id: row.id,
    invoiceNo: row.invoice_no,
    createdAt: row.created_at,
    shiftId: row.shift_id ?? null,
    shiftLabel: row.shift_label ?? null,
    cashierName: row.cashier_name ?? null,
    customerName: row.customer_name ?? '',
    paymentMethod: row.payment_method as PaymentMethod,
    subtotal: row.subtotal,
    discountAmount: row.discount_amount,
    roundingAmount: row.rounding_amount,
    totalAmount: row.total_amount,
    costTotal: row.cost_total,
    paidAmount: row.paid_amount,
    changeAmount: row.change_amount,
    status: row.status as TransactionStatus,
    notes: row.notes ?? '',
    items,
  };
}

export async function createTransaction(params: {
  items: CartItem[];
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  discountAmount: number;
  roundingAmount: number;
  paidAmount: number;
  customerName?: string;
  notes?: string;
  shift: Shift | null;
  cashierName: string | null;
}): Promise<Transaction> {
  const db = await getDb();
  const now = new Date();
  const nowIso = now.toISOString();

  const invoiceRows = await db.getAllAsync<{ invoice_no: string }>(
    'SELECT invoice_no FROM transactions WHERE invoice_no LIKE ?',
    [`${generateInvoiceNo(0, now).slice(0, -3)}%`]
  );
  const invoiceNo = nextInvoiceNo(invoiceRows.map((r) => r.invoice_no), now);

  const subtotal = params.items.reduce((s, it) => s + calcCartItemTotal(it), 0);
  const totalAmount = Math.max(0, subtotal - Math.round(params.discountAmount) + Math.round(params.roundingAmount));
  const costTotal = Math.round(params.items.reduce((s, it) => s + toProductQty(it.qty, it.unit, it.product.unit) * it.product.costPrice, 0));
  const paidAmount = params.status === 'kasbon' ? 0 : Math.round(params.paidAmount);
  const changeAmount = params.paymentMethod === 'tunai' && params.status === 'paid'
    ? Math.max(0, paidAmount - totalAmount)
    : 0;

  let txId = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      `INSERT INTO transactions
       (invoice_no, created_at, shift_id, shift_label, cashier_name, customer_name, payment_method,
        subtotal, discount_amount, rounding_amount, total_amount, cost_total, paid_amount, change_amount, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        invoiceNo, nowIso, params.shift?.id ?? null, params.shift?.label ?? null, params.cashierName ?? null,
        params.customerName?.trim() ?? '', params.paymentMethod, subtotal, Math.round(params.discountAmount),
        Math.round(params.roundingAmount), totalAmount, costTotal, paidAmount, changeAmount, params.status,
        params.notes?.trim() ?? '',
      ]
    );
    txId = res.lastInsertRowId;

    for (const item of params.items) {
      const lineTotal = calcCartItemTotal(item);
      const stockQty = toProductQty(item.qty, item.unit, item.product.unit);
      await db.runAsync(
        `INSERT INTO transaction_items
         (transaction_id, product_id, product_name, unit, qty, unit_price, cost_price, discount_amount, line_total, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          txId, item.product.id, item.product.name, item.unit, item.qty,
          Math.round(item.unitPrice), Math.round(item.product.costPrice * unitFactor(item.unit, item.product.unit)),
          Math.round(item.discountAmount), lineTotal, item.note.trim(),
        ]
      );
      if (params.status !== 'hold') {
        await db.runAsync(
          'UPDATE products SET stock = MAX(0, stock - ?), updated_at = ? WHERE id = ?',
          [stockQty, nowIso, item.product.id]
        );
        await db.runAsync(
          'INSERT INTO stock_movements (product_id, type, qty_delta, cost_value, note, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          [item.product.id, 'sale', -stockQty, Math.round(stockQty * item.product.costPrice), invoiceNo, nowIso]
        );
      }
    }
  });

  const created = await db.getFirstAsync<any>('SELECT * FROM transactions WHERE id = ?', [txId]);
  return fetchTransactionWithItems(db, created);
}

export async function listTransactions(filterStatus?: TransactionStatus, limit = 60): Promise<Transaction[]> {
  const db = await getDb();
  const rows = filterStatus
    ? await db.getAllAsync<any>('SELECT * FROM transactions WHERE status = ? ORDER BY id DESC LIMIT ?', [filterStatus, limit])
    : await db.getAllAsync<any>('SELECT * FROM transactions ORDER BY id DESC LIMIT ?', [limit]);
  const results: Transaction[] = [];
  for (const r of rows) {
    results.push(await fetchTransactionWithItems(db, r));
  }
  return results;
}

export async function settleKasbon(txId: number): Promise<void> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total_amount: number }>('SELECT total_amount FROM transactions WHERE id = ?', [txId]);
  if (!row) return;
  await db.runAsync(
    "UPDATE transactions SET status = 'paid', paid_amount = ?, change_amount = 0 WHERE id = ?",
    [row.total_amount, txId]
  );
}

export async function voidTransaction(txId: number): Promise<void> {
  const db = await getDb();
  const row = await db.getFirstAsync<any>('SELECT * FROM transactions WHERE id = ?', [txId]);
  if (!row || row.status === 'void') return;
  const tx = await fetchTransactionWithItems(db, row);
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    await db.runAsync("UPDATE transactions SET status = 'void' WHERE id = ?", [txId]);
    if (tx.status !== 'hold') {
      // Return what the sale actually took from stock, whatever unit it was sold in.
      const taken = await db.getAllAsync<{ product_id: number; qty: number }>(
        "SELECT product_id, -SUM(qty_delta) as qty FROM stock_movements WHERE type = 'sale' AND note = ? GROUP BY product_id",
        [tx.invoiceNo]
      );
      for (const item of taken) {
        await db.runAsync('UPDATE products SET stock = stock + ?, updated_at = ? WHERE id = ?', [item.qty, now, item.product_id]);
        await db.runAsync(
          'INSERT INTO stock_movements (product_id, type, qty_delta, cost_value, note, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          [item.product_id, 'void_restore', item.qty, 0, `Void ${tx.invoiceNo}`, now]
        );
      }
    }
  });
}

export async function deleteHoldTransaction(txId: number): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM transactions WHERE id = ? AND status = 'hold'", [txId]);
}

// ── Reports ──────────────────────────────────────────────────────────────
export async function getReportSummary(period: ReportPeriod, cashierFilter: string | null = null): Promise<ReportSummary> {
  const db = await getDb();
  const startIso = periodStartIso(period);

  const txRows = cashierFilter
    ? await db.getAllAsync<any>(
        "SELECT * FROM transactions WHERE created_at >= ? AND status IN ('paid', 'kasbon') AND cashier_name = ?",
        [startIso, cashierFilter]
      )
    : await db.getAllAsync<any>(
        "SELECT * FROM transactions WHERE created_at >= ? AND status IN ('paid', 'kasbon')",
        [startIso]
      );

  let omzet = 0;
  let hpp = 0;
  const byPayment: Record<PaymentMethod, number> = { tunai: 0, qris: 0, transfer: 0, kasbon: 0 };
  const txIds: number[] = [];

  for (const r of txRows) {
    omzet += r.total_amount;
    hpp += r.cost_total;
    const pm = r.payment_method as PaymentMethod;
    byPayment[pm] = (byPayment[pm] ?? 0) + r.total_amount;
    txIds.push(r.id);
  }

  const wasteRow = await db.getFirstAsync<{ total: number }>(
    "SELECT COALESCE(SUM(cost_value), 0) as total FROM stock_movements WHERE type = 'waste' AND created_at >= ?",
    [startIso]
  );
  const wasteLoss = wasteRow?.total ?? 0;

  const expRow = await db.getFirstAsync<{ total: number }>(
    'SELECT COALESCE(SUM(amount), 0) as total FROM cash_expenses WHERE created_at >= ?',
    [startIso]
  );
  const expenses = expRow?.total ?? 0;

  let topProducts: ReportSummary['topProducts'] = [];
  if (txIds.length > 0) {
    const placeholders = txIds.map(() => '?').join(',');
    const topRows = await db.getAllAsync<any>(
      `SELECT product_name, unit, SUM(qty) as total_qty, SUM(line_total) as total_revenue
       FROM transaction_items WHERE transaction_id IN (${placeholders})
       GROUP BY product_name, unit ORDER BY total_revenue DESC LIMIT 5`,
      txIds
    );
    topProducts = topRows.map((t) => ({
      productName: t.product_name,
      unit: t.unit as UnitType,
      totalQty: t.total_qty,
      totalRevenue: t.total_revenue,
    }));
  }

  const lowRows = await db.getAllAsync<any>(
    'SELECT * FROM products WHERE is_active = 1 AND stock <= low_stock_threshold ORDER BY stock ASC LIMIT 8'
  );

  const grossProfit = omzet - hpp;
  const netProfit = grossProfit - wasteLoss - expenses;

  return {
    period,
    cashierFilter,
    txCount: txRows.length,
    omzet,
    hpp,
    wasteLoss,
    expenses,
    grossProfit,
    netProfit,
    byPayment,
    topProducts,
    lowStockProducts: lowRows.map(mapProduct),
  };
}

// ── Snapshot Export & Restore (for Google Drive & Local ZIP Backup) ──────
export async function exportDatabaseSnapshot(): Promise<Record<string, any>> {
  const db = await getDb();
  const tables = [
    'settings',
    'cashiers',
    'shifts',
    'cash_expenses',
    'categories',
    'products',
    'stock_movements',
    'transactions',
    'transaction_items',
  ];
  const snapshot: Record<string, any> = {
    app: 'PageFresh',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    tables: {},
  };
  for (const t of tables) {
    snapshot.tables[t] = await db.getAllAsync(`SELECT * FROM ${t}`);
  }
  return snapshot;
}

export async function restoreDatabaseSnapshot(snapshot: Record<string, any>): Promise<void> {
  if (!snapshot?.tables || typeof snapshot.tables !== 'object') {
    throw new Error('Format file backup tidak valid.');
  }
  const db = await getDb();
  const ordered = [
    'settings',
    'cashiers',
    'shifts',
    'cash_expenses',
    'categories',
    'products',
    'stock_movements',
    'transactions',
    'transaction_items',
  ];

  await db.withTransactionAsync(async () => {
    for (const t of [...ordered].reverse()) {
      await db.runAsync(`DELETE FROM ${t}`);
    }
    for (const t of ordered) {
      const rows = snapshot.tables[t];
      if (!Array.isArray(rows) || rows.length === 0) continue;
      for (const row of rows) {
        const cols = Object.keys(row);
        const placeholders = cols.map(() => '?').join(',');
        const values = cols.map((c) => row[c]);
        await db.runAsync(`INSERT INTO ${t} (${cols.join(',')}) VALUES (${placeholders})`, values);
      }
    }
  });
}
