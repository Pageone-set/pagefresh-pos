# PageFresh — Design System Guide (v2.1 · Product-First Borderless Bento)

## Brand & Visual Philosophy
**PageFresh** is an ultra-clean, gallery-minimalist offline-first Android POS app for Indonesian fruit vendors and fresh produce shops (*pedagang dan toko buah*).
Built on a **Pure White `#FFFFFF` canvas**, **borderless `#F8F9FA` studio Bento tiles (`24px` radius)**, generous breathing room, **Professional Harmony** palette (`#1A73E8`, `#F8F9FA`, `#34A853`, `#202124`), **typographic fruit (`pf`) logo**, **modern floating navigation**, and **adaptive Phone Portrait + Tablet Landscape Split-View**.

## Color Palette — Professional Harmony
- **Canvas Background:** `#FFFFFF` (gallery pure white so fruit photos are the undisputed hero)
- **Studio Bento Tile & Order Rail:** `#F8F9FA` (borderless soft mist surface — tonal contrast, zero harsh outlines)
- **Featured Category / Primary CTA:** `#1A73E8` (pressed `#1557B0`, soft tint `#E8F0FE`, WCAG AA 4.54:1 with `#FFFFFF`)
- **Fresh Orchard Green:** `#34A853` (logo leaf, `+` stepper pill, fresh indicator dot, growth KPI; text `#137333` on `#E6F4EA`; 5.05:1 directly on `#202124`)
- **Rich Charcoal Ink:** `#202124` (primary headings/text, dark floating navigation dock/rail, dark hero KPI tile; secondary `#5F6368`, muted `#80868B`)
- **Supporting Status:** Warning/Low Stock/Kasbon (`#F9AB00` / `#B06000` on `#FEF7E0`), Danger/Waste/Void (`#D93025` / `#C5221F` on `#FCE8E6`)

## Radical De-Cluttering (Product-First Rule)
- Fruit cards show **only**: large centered fruit visual on borderless `#F8F9FA` studio tile (`24px` radius), crisp product name (`15sp` SemiBold `#202124`), and tabular price (`Rp 28.000/kg`).
- At most **1 minimal corner indicator** (tiny `#34A853` fresh dot or `#1A73E8` qty pill when added to cart). No noisy multi-badge overlays.

## Typographic Fruit Logo (`pf`)
- Interlocked lowercase geometric **`p`** (`#202124`) + **`f`** (`#1A73E8`) forming a round fruit silhouette with a **`#34A853`** leaf sprouting from the curve.
- Monochrome `#000000` version dedicated for 58mm/80mm thermal receipts.

## Typography
- **UI Font:** `Plus Jakarta Sans` (400, 500, 600, 700)
- **Receipt / Code Font:** `JetBrains Mono` (400, 500, 600)
- **Numeric Rule:** All prices (`Rp 28.000`), weights (`1,25 kg`), stock counts, and totals MUST use `tabular-nums`.
- **Scale:** Display `32/40` Bold, H1 `26/32` Bold, H2 `20/28` SemiBold, H3 `17/24` SemiBold, Body `15/22` Regular/Medium, Small `13/18`, Label `12/16` SemiBold, Caption `12/16` Medium, Mono Receipt `12/16`.

## Spacing, Radii & Touch Targets
- Base grid: `4dp` · Generous section spacing: `20–24dp`
- Borderless studio tile radius: `24px` (`borderWidth: 0`)
- Large squircle primary Checkout CTA (Tablet right rail): `24px` radius
- Minimum touch target: `48dp × 48dp` · Primary button height: `52dp`

## Modern Floating Navigation
- **Phone Portrait (`< 768dp`):** Floating `#202124` dark pill dock (`borderRadius: 9999`, height `64dp`, suspended `12dp` above bottom safe area, active capsule in `#1A73E8` with white icon + label).
- **Tablet Landscape (`>= 768dp`):** Floating vertical `#202124` Navigation Rail on the left edge (`width: 72dp`, `borderRadius: 24px`, `pf` mark at top, `#1A73E8` active pill).

## Adaptive Dual Orientation (`orientation: "default"`)
1. **Phone Portrait (`< 768dp` — Clean Product-Hero Showcase):**
   - Pure `#FFFFFF` canvas, minimalist top bar (`pf` + Tenant name left, subtle sync + cart icons right).
   - **"Buah Segar Hari Ini"** horizontal studio showcase (2 large cards, 1 tiny dot, clean name + price).
   - **"Semua Buah"** 2-column borderless `#F8F9FA` studio grid.
   - **Visual Weight Picker:** airy centered fruit hero with floating quick-weight pills (`0,25 kg`, `0,5 kg`, `1 kg`, `2 kg`), unit pills (`kg`, `pcs`, `ikat`, `dus`), and full-width `#1A73E8` CTA (`Tambah · Rp 35.000`).
   - **Receipt Ready:** centered 58mm/80mm thermal receipt hero on pure `#FFFFFF`, bold `#1A73E8` CTA (`CETAK STRUK · Rp 77.000`), and subtle secondary links.
2. **Tablet Landscape (`>= 768dp` — Clean Kiosk Split-View):**
   - **Left (`72dp`):** Floating `#202124` vertical Navigation Rail.
   - **Center (Pure `#FFFFFF`):** Bold friendly 2-line greeting, 2×3 borderless `#F8F9FA` Category Bento Tiles (featured tile in solid `#1A73E8`), followed by `"Populer"` 3-column floating fruit cutouts.
   - **Right (`320–360dp`, `#F8F9FA` full-height rail):** `"Pesanan"` header, centered mini fruit thumbnails with `- qty +` steppers (`#34A853` green `+` pill), bold `"Total"` + squircle `#1A73E8` **`Bayar`** button.

## Optional Shift & Cashier Management (Toggleable)
- **Setting:** `Aktifkan Fitur Shift & Nama Kasir` switch inside **Pengaturan**. Can be turned ON for multi-cashier / shift shops or OFF for solo fruit vendors.
- **Cashier Roster:** Add, edit, or deactivate cashier names (e.g. `Admin`, `Kasir Pagi`, `Kasir Sore`).
- **Active Shift Pill:** Displayed subtly in the Kasir header when enabled (`Shift Pagi · Siti`); tapping opens the **Shift Modal** (`Buka Shift`, `Catat Kas Kecil / Pengeluaran`, `Tutup Shift` with expected vs actual cash & live variance).
- **Receipts & Reports:** Active cashier name and shift label automatically appear on 58mm/80mm thermal receipts, PDF/WhatsApp notes, Rekap Shift thermal printouts, and report filters.

