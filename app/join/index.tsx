import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';
import { findRouteByInviteCode } from '../../src/services/routeService';
import { joinService } from '../../src/services/passengerService';
import { GradientButton } from '../../src/components/GradientButton';
import { colors, fontSize, fontFamily, spacing, borderRadius } from '../../src/config/theme';

export default function JoinServiceScreen() {
  const userProfile = useAuthStore((s) => s.userProfile);
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const handleChange = (text: string, index: number) => {
    const digit = text?.replace?.(/[^0-9]/g, '') ?? '';
    if (!digit && !text) {
      // backspace
      const newCode = [...code];
      newCode[index] = '';
      setCode(newCode);
      if (index > 0) inputRefs.current?.[index - 1]?.focus?.();
      return;
    }
    const char = digit?.[0] ?? '';
    const newCode = [...code];
    newCode[index] = char;
    setCode(newCode);
    if (char && index < 5) {
      inputRefs.current?.[index + 1]?.focus?.();
    }
  };

  const handleJoin = async () => {
    const fullCode = code.join('');
    if (fullCode.length !== 6) {
      setError('Lütfen 6 haneli kodu girin.');
      return;
    }
    if (!userProfile?.uid) return;
    setError('');
    setLoading(true);
    try {
      const route = await findRouteByInviteCode(fullCode);
      if (!route) {
        setError('Geçersiz kod. Lütfen tekrar deneyin.');
        setLoading(false);
        return;
      }
      await joinService(userProfile.uid, route.driverId, route.id);
      router.push('/boarding/select');
    } catch {
      setError('Bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={24} color={colors.white} />
      </Pressable>

      <View style={styles.content}>
        <Ionicons name="key" size={48} color={colors.accent} style={{ marginBottom: spacing.lg }} />
        <Text style={styles.title}>Servise Katıl</Text>
        <Text style={styles.subtitle}>Şoförünüzden aldığınız 6 haneli kodu girin</Text>

        <View style={styles.codeRow}>
          {code.map((digit, i) => (
            <TextInput
              key={i}
              ref={(r) => { inputRefs.current[i] = r; }}
              style={[
                styles.codeCell,
                !!digit && styles.codeCellFilled,
              ]}
              value={digit}
              onChangeText={(t) => handleChange(t, i)}
              keyboardType="numeric"
              maxLength={1}
              selectTextOnFocus
              accessibilityLabel={`Kod hane ${i + 1}`}
            />
          ))}
        </View>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <GradientButton
          title="Katıl"
          onPress={handleJoin}
          loading={loading}
          style={{ marginTop: spacing.lg, width: '100%' }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  backBtn: { width: 44, height: 44, justifyContent: 'center', marginBottom: spacing.lg },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.white, fontSize: fontSize.h1, fontWeight: '700', fontFamily, marginBottom: spacing.sm },
  subtitle: { color: colors.textSecondary, fontSize: fontSize.body, fontFamily, textAlign: 'center', marginBottom: spacing.xl },
  codeRow: { flexDirection: 'row', gap: spacing.sm },
  codeCell: {
    width: 48, height: 56, borderRadius: borderRadius.md,
    backgroundColor: colors.card, borderWidth: 2, borderColor: colors.border,
    color: colors.white, fontSize: fontSize.h1, fontWeight: '700', fontFamily,
    textAlign: 'center',
  },
  codeCellFilled: { borderColor: colors.accent },
  error: { color: colors.error, fontSize: fontSize.caption, fontFamily, marginTop: spacing.md, textAlign: 'center' },
});
