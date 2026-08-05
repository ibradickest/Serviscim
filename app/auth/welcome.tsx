import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientButton } from '../../src/components/GradientButton';
import { colors, fontSize, fontFamily, spacing, gradientColors } from '../../src/config/theme';

export default function WelcomeScreen() {
  return (
    <LinearGradient
      colors={['#0D0D0D', '#1A1A3A'] as const}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <View style={styles.logoContainer}>
            <View style={styles.iconCircle}>
              <Ionicons name="bus" size={48} color={colors.accent} />
            </View>
            <Text style={styles.appName}>Serviscim</Text>
            <Text style={styles.tagline}>Servis takibini kolaylaştırın</Text>
          </View>
        </View>
        <View style={styles.buttons}>
          <GradientButton
            title="Giriş Yap"
            onPress={() => router.push('/auth/login')}
            style={styles.button}
          />
          <GradientButton
            title="Kayıt Ol"
            onPress={() => router.push('/auth/signup')}
            style={styles.button}
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  appName: {
    color: colors.white,
    fontSize: 36,
    fontWeight: '700',
    fontFamily,
    marginBottom: spacing.sm,
  },
  tagline: {
    color: colors.textSecondary,
    fontSize: fontSize.body,
    fontFamily,
  },
  buttons: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  button: {
    width: '100%',
  },
});
