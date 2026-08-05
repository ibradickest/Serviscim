import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { colors, fontSize, fontFamily, spacing } from '../src/config/theme';

export default function NotFound() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sayfa Bulunamadı</Text>
      <Pressable style={styles.button} onPress={() => router.replace('/')}>
        <Text style={styles.buttonText}>Ana Sayfaya Dön</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  title: {
    color: colors.white,
    fontSize: fontSize.h1,
    fontWeight: '700',
    fontFamily,
    marginBottom: spacing.lg,
  },
  button: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 12,
  },
  buttonText: {
    color: colors.white,
    fontSize: fontSize.body,
    fontFamily,
  },
});
