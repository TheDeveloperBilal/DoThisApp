export const Colors = {
  // Brand — refined indigo, confident on light surfaces
  primary: '#4F46E5',
  primaryLight: '#818CF8',
  primaryDark: '#4338CA',
  primarySoft: '#EEF0FF',
  secondary: '#0D9488',
  secondaryLight: '#5EEAD4',
  secondarySoft: '#E6F7F4',
  accent: '#DB2777',
  accentLight: '#F9A8D4',
  accentSoft: '#FDF0F6',

  // Semantic — deepened for contrast on white
  success: '#16A34A',
  successSoft: '#E9F7EF',
  warning: '#D97706',
  warningSoft: '#FDF3E3',
  error: '#DC2626',
  errorSoft: '#FDECEC',
  info: '#0284C7',
  infoSoft: '#E7F4FB',

  // Light surfaces
  background: '#F5F6F8',
  surface: '#FFFFFF',
  surfaceLight: '#EDF0F4',
  surfaceElevated: '#FFFFFF',
  card: '#FFFFFF',

  // Ink — slate scale, softer than pure black
  text: '#101828',
  textSecondary: '#475467',
  textTertiary: '#98A2B3',
  textInverse: '#FFFFFF',

  // Hairlines
  border: '#E5E9F0',
  borderLight: '#EFF2F6',

  overlay: 'rgba(16, 24, 40, 0.45)',
  shimmer: 'rgba(16, 24, 40, 0.04)',
};

export const Shadows = {
  card: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  raised: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 6,
  },
  button: {
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 999,
};

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  hero: 40,
};

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  heavy: '800' as const,
};
