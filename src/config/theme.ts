import { Platform } from 'react-native';

export const colors = {
  background: '#0D0D0D',
  card: '#1A1A1A',
  elevated: '#242424',
  border: '#2A2A2A',
  primary: '#4F46E5',
  accent: '#06B6D4',
  white: '#FFFFFF',
  textPrimary: '#FFFFFF',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',
  error: '#EF4444',
  success: '#10B981',
  warning: '#F59E0B',
  gradientStart: '#4F46E5',
  gradientEnd: '#06B6D4',
} as const;

export const gradientColors = ['#4F46E5', '#06B6D4'] as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
} as const;

export const fontFamily = Platform.select({
  ios: 'System',
  android: 'Roboto',
  default: 'Arial, sans-serif',
}) ?? 'System';

export const fontSize = {
  display: 32,
  h1: 24,
  h2: 20,
  body: 16,
  caption: 13,
  small: 12,
} as const;
