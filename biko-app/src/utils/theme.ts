export const COLORS = {
  primary: '#89E900', // Neon Lime Green
  primaryDark: '#222222', // Dark Charcoal Grey
  background: '#0B0F19', // Deep Obsidian Black
  surface: '#1E293B', // Sleek Slate Surface
  surfaceLight: '#334155', // Lighter Slate for hover states
  text: '#F8FAFC', // Crisp Off-white
  textMuted: '#94A3B8', // Sleek Slate Gray
  border: '#334155', // Thin Subtle borders
  error: '#EF4444', // Premium Coral Red
  success: '#89E900', // Lime Green
  warning: '#F59E0B', // Vibrant Amber
  white: '#FFFFFF',
  black: '#000000',
  glass: 'rgba(30, 41, 59, 0.7)',
};

export const SIZES = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

export const FONTS = {
  bold: 'System',
  medium: 'System',
  regular: 'System',
};

export const SHADOWS = {
  light: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 5,
  },
  glow: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
};
