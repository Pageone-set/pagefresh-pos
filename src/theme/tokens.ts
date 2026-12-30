/**
 * PageFresh Design System Tokens v2.1 (Single Source of Truth for React Native)
 * Theme: Product-First Borderless Bento · Professional Harmony · Dual Orientation
 * Synced with docs/design-system/tokens.json (v2.1.0)
 */

export const primitiveColors = {
  blue: {
    50: '#E8F0FE',
    100: '#D2E3FC',
    200: '#AECBFA',
    600: '#1A73E8',
    700: '#1557B0',
  },
  green: {
    50: '#E6F4EA',
    200: '#A8DAB5',
    500: '#34A853',
    700: '#137333',
  },
  charcoal: {
    0: '#FFFFFF',
    50: '#F8F9FA',
    100: '#F1F3F4',
    200: '#E8EAED',
    300: '#DADCE0',
    400: '#9AA0A6',
    500: '#80868B',
    600: '#5F6368',
    900: '#202124',
  },
  amber: {
    50: '#FEF7E0',
    500: '#F9AB00',
    700: '#B06000',
  },
  red: {
    50: '#FCE8E6',
    600: '#D93025',
    700: '#C5221F',
  },
} as const;

export const colors = {
  // Pure white gallery canvas + borderless soft-mist studio tiles
  background: primitiveColors.charcoal[0],      // #FFFFFF
  studioTile: primitiveColors.charcoal[50],     // #F8F9FA (borderless product tile)
  orderRail: primitiveColors.charcoal[50],      // #F8F9FA (tablet right "Pesanan" rail)
  surface: primitiveColors.charcoal[0],         // #FFFFFF
  surfaceMuted: primitiveColors.charcoal[100],  // #F1F3F4
  surfaceHero: primitiveColors.charcoal[900],   // #202124
  border: primitiveColors.charcoal[200],        // #E8EAED (used sparingly)
  borderStrong: primitiveColors.charcoal[300],  // #DADCE0

  textPrimary: primitiveColors.charcoal[900],   // #202124
  textSecondary: primitiveColors.charcoal[600], // #5F6368
  textMuted: primitiveColors.charcoal[500],     // #80868B
  textInverse: primitiveColors.charcoal[0],     // #FFFFFF
  textOnHeroMuted: primitiveColors.charcoal[400],

  primary: primitiveColors.blue[600],           // #1A73E8
  primaryPressed: primitiveColors.blue[700],    // #1557B0
  primarySoft: primitiveColors.blue[50],        // #E8F0FE
  primarySoftBorder: primitiveColors.blue[200], // #AECBFA
  featuredTile: primitiveColors.blue[600],      // #1A73E8
  onPrimary: primitiveColors.charcoal[0],

  fresh: primitiveColors.green[500],            // #34A853
  freshText: primitiveColors.green[700],        // #137333
  freshSoft: primitiveColors.green[50],         // #E6F4EA
  stepperPlus: primitiveColors.green[500],      // #34A853 ("+" pill in order rail)

  success: primitiveColors.green[500],
  successText: primitiveColors.green[700],
  successSoft: primitiveColors.green[50],
  warning: primitiveColors.amber[500],
  warningText: primitiveColors.amber[700],
  warningSoft: primitiveColors.amber[50],
  danger: primitiveColors.red[600],
  dangerText: primitiveColors.red[700],
  dangerSoft: primitiveColors.red[50],
  info: primitiveColors.blue[600],
  infoText: primitiveColors.blue[700],
  infoSoft: primitiveColors.blue[50],

  navDockBg: primitiveColors.charcoal[900],     // #202124
  navDockActive: primitiveColors.blue[600],     // #1A73E8
  navDockIconActive: primitiveColors.charcoal[0],
  navDockIconInactive: primitiveColors.charcoal[400],

  receiptPaper: '#FFFFFF',
  receiptInk: '#111111',
} as const;

export const fontFamily = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  monoRegular: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
  monoSemibold: 'JetBrainsMono_600SemiBold',
} as const;

export const typography = {
  display: { fontSize: 32, lineHeight: 40, fontFamily: fontFamily.bold, letterSpacing: -0.64 },
  h1: { fontSize: 26, lineHeight: 32, fontFamily: fontFamily.bold, letterSpacing: -0.52 },
  h2: { fontSize: 20, lineHeight: 28, fontFamily: fontFamily.semibold, letterSpacing: -0.2 },
  h3: { fontSize: 17, lineHeight: 24, fontFamily: fontFamily.semibold, letterSpacing: -0.1 },
  body: { fontSize: 15, lineHeight: 22, fontFamily: fontFamily.regular, letterSpacing: 0 },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontFamily: fontFamily.medium, letterSpacing: 0 },
  bodySmall: { fontSize: 13, lineHeight: 18, fontFamily: fontFamily.regular, letterSpacing: 0 },
  label: { fontSize: 12, lineHeight: 16, fontFamily: fontFamily.semibold, letterSpacing: 0.12 },
  caption: { fontSize: 12, lineHeight: 16, fontFamily: fontFamily.medium, letterSpacing: 0.1 },
  monoReceipt: { fontSize: 12, lineHeight: 16, fontFamily: fontFamily.monoRegular, letterSpacing: 0 },
} as const;

export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  giant: 48,
  screenPhone: 16,
  screenTablet: 24,
  sectionGap: 24,
} as const;

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
  studio: 24,
  squircle: 24,
  rail: 24,
  pill: 9999,
} as const;

export const touch = {
  minTarget: 48,
  buttonPrimaryHeight: 52,
  buttonCompactHeight: 40,
  squircleCtaRadius: 24,
  stepperSize: 32,
} as const;

export const bento = {
  borderWidth: 0, // borderless studio tiles
  radius: radii.studio,
  gap: spacing.md,
  padding: spacing.lg,
  orderRailWidth: 320,
} as const;

export const navigation = {
  dock: {
    height: 64,
    bottomOffset: 12,
    horizontalMargin: 16,
    radius: radii.pill,
    background: colors.navDockBg,
    activePill: colors.navDockActive,
    iconActive: colors.navDockIconActive,
    iconInactive: colors.navDockIconInactive,
  },
  rail: {
    width: 72,
    outerMargin: 16,
    radius: radii.rail,
    background: colors.navDockBg,
    activePill: colors.navDockActive,
    iconActive: colors.navDockIconActive,
    iconInactive: colors.navDockIconInactive,
  },
} as const;

export const breakpoints = {
  phonePortrait: 0,
  tabletLandscape: 768,
  tabletLarge: 1024,
} as const;

export const shadows = {
  none: { shadowColor: 'transparent', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0, shadowRadius: 0, elevation: 0 },
  xs: { shadowColor: '#202124', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1 },
  sm: { shadowColor: '#202124', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  dock: { shadowColor: '#202124', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.22, shadowRadius: 24, elevation: 10 },
} as const;

export const receiptConfig = {
  width58mmChars: 32,
  width80mmChars: 48,
} as const;

export const theme = {
  colors,
  primitiveColors,
  fontFamily,
  typography,
  spacing,
  radii,
  touch,
  bento,
  navigation,
  breakpoints,
  shadows,
  receiptConfig,
} as const;

export type Theme = typeof theme;
