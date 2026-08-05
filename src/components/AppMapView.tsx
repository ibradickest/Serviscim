import React from 'react';
import { Platform, View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontSize, fontFamily, spacing } from '../config/theme';

// Web fallback for map screens
export function WebMapPlaceholder({ message, subtitle, icon }: { message: string; subtitle?: string; icon?: string }) {
  return (
    <View style={webStyles.container}>
      <Ionicons name={(icon as any) ?? 'map-outline'} size={64} color={colors.textMuted} />
      <Text style={webStyles.text}>{message}</Text>
      {subtitle ? <Text style={webStyles.subtext}>{subtitle}</Text> : null}
    </View>
  );
}

const webStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.elevated,
  },
  text: {
    color: colors.white,
    fontSize: fontSize.h2,
    fontWeight: '700',
    fontFamily,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  subtext: {
    color: colors.textSecondary,
    fontSize: fontSize.body,
    fontFamily,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
});

export const isWeb = Platform.OS === 'web';
