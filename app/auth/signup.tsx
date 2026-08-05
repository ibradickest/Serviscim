import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '../../src/components/Input';
import { GradientButton } from '../../src/components/GradientButton';
import { signUp } from '../../src/services/authService';
import { colors, fontSize, fontFamily, spacing, borderRadius } from '../../src/config/theme';
import { UserRole } from '../../src/types';

export default function SignupScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignup = async () => {
    if (!name?.trim() || !email?.trim() || !password || !confirmPassword) {
      setError('Tüm alanları doldurun.');
      return;
    }
    if (password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Şifreler eşleşmiyor.');
      return;
    }
    if (!role) {
      setError('Lütfen bir rol seçin.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await signUp(email.trim(), password, name.trim(), role);
      // Auth state handles redirect
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? '';
      if (msg.includes('email-already-in-use')) {
        setError('Bu e-posta adresi zaten kullanılıyor.');
      } else {
        setError('Kayıt başarısız. Lütfen tekrar deneyin.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </Pressable>

          <Text style={styles.title}>Kayıt Ol</Text>
          <Text style={styles.subtitle}>Yeni hesap oluşturun</Text>

          <View style={styles.form}>
            <Input
              label="Ad Soyad"
              value={name}
              onChangeText={setName}
              placeholder="Adınız ve soyadınız"
            />
            <Input
              label="E-posta"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="ornek@email.com"
            />
            <Input
              label="Şifre"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="En az 6 karakter"
            />
            <Input
              label="Şifre Tekrar"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              placeholder="Şifrenizi tekrar girin"
            />

            <Text style={styles.roleLabel}>Rol Seçin</Text>
            <View style={styles.roleRow}>
              <Pressable
                style={[
                  styles.roleCard,
                  role === 'driver' && styles.roleCardSelected,
                ]}
                onPress={() => setRole('driver')}
                accessibilityLabel="Şoför rolü seç"
              >
                <Ionicons
                  name="bus"
                  size={32}
                  color={role === 'driver' ? colors.accent : colors.textMuted}
                />
                <Text
                  style={[
                    styles.roleText,
                    role === 'driver' && styles.roleTextSelected,
                  ]}
                >
                  Şoför
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.roleCard,
                  role === 'passenger' && styles.roleCardSelected,
                ]}
                onPress={() => setRole('passenger')}
                accessibilityLabel="Yolcu rolü seç"
              >
                <Ionicons
                  name="person"
                  size={32}
                  color={role === 'passenger' ? colors.accent : colors.textMuted}
                />
                <Text
                  style={[
                    styles.roleText,
                    role === 'passenger' && styles.roleTextSelected,
                  ]}
                >
                  Yolcu
                </Text>
              </Pressable>
            </View>

            {!!error && <Text style={styles.error}>{error}</Text>}

            <GradientButton
              title="Kayıt Ol"
              onPress={handleSignup}
              loading={loading}
              style={{ marginTop: spacing.md }}
            />

            <Pressable onPress={() => router.replace('/auth/login')} style={styles.link}>
              <Text style={styles.linkText}>
                Zaten hesabınız var mı? <Text style={styles.linkBold}>Giriş Yap</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },
  scroll: {
    padding: spacing.lg,
    flexGrow: 1,
  },
  backBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    color: colors.white,
    fontSize: fontSize.display,
    fontWeight: '700',
    fontFamily,
    marginBottom: spacing.xs,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: fontSize.body,
    fontFamily,
    marginBottom: spacing.lg,
  },
  form: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  roleLabel: {
    color: colors.textSecondary,
    fontSize: fontSize.caption,
    fontFamily,
    marginBottom: spacing.sm,
  },
  roleRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  roleCard: {
    flex: 1,
    backgroundColor: colors.elevated,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    minHeight: 90,
    gap: spacing.sm,
  },
  roleCardSelected: {
    borderColor: colors.accent,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
  },
  roleText: {
    color: colors.textMuted,
    fontSize: fontSize.body,
    fontWeight: '600',
    fontFamily,
  },
  roleTextSelected: {
    color: colors.accent,
  },
  error: {
    color: colors.error,
    fontSize: fontSize.caption,
    fontFamily,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  link: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  linkText: {
    color: colors.textSecondary,
    fontSize: fontSize.caption,
    fontFamily,
  },
  linkBold: {
    color: colors.accent,
    fontWeight: '700',
  },
});
