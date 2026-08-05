import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '../../src/stores/authStore';
import { logOut } from '../../src/services/authService';
import { colors, fontSize, fontFamily, spacing, borderRadius, gradientColors } from '../../src/config/theme';

export default function ProfileScreen() {
  const userProfile = useAuthStore((s) => s.userProfile);

  const handleLogout = () => {
    Alert.alert('Çıkış Yap', 'Hesabınızdan çıkmak istediğinize emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Çıkış Yap',
        style: 'destructive',
        onPress: async () => {
          try {
            await logOut();
          } catch {
            Alert.alert('Hata', 'Çıkış yapılamadı.');
          }
        },
      },
    ]);
  };

  const initials = (userProfile?.name ?? '')
    .split(' ')
    .map((w) => w?.[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const roleBadge = userProfile?.role === 'driver' ? 'Şoför' : 'Yolcu';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.avatarContainer}>
          <LinearGradient
            colors={gradientColors}
            style={styles.avatar}
          >
            <Text style={styles.initials}>{initials}</Text>
          </LinearGradient>
          <Text style={styles.name}>{userProfile?.name ?? ''}</Text>
          <Text style={styles.email}>{userProfile?.email ?? ''}</Text>
          <View style={styles.roleBadge}>
            <Ionicons
              name={userProfile?.role === 'driver' ? 'bus' : 'person'}
              size={14}
              color={colors.accent}
            />
            <Text style={styles.roleText}>{roleBadge}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Ionicons name="mail-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.infoText}>{userProfile?.email ?? ''}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.infoText}>{roleBadge}</Text>
          </View>
        </View>

        <Pressable onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.logoutText}>Çıkış Yap</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    marginTop: spacing.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  initials: {
    color: colors.white,
    fontSize: fontSize.h1,
    fontWeight: '700',
    fontFamily,
  },
  name: {
    color: colors.white,
    fontSize: fontSize.h1,
    fontWeight: '700',
    fontFamily,
    marginBottom: spacing.xs,
  },
  email: {
    color: colors.textSecondary,
    fontSize: fontSize.caption,
    fontFamily,
    marginBottom: spacing.sm,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  roleText: {
    color: colors.accent,
    fontSize: fontSize.caption,
    fontWeight: '600',
    fontFamily,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  infoText: {
    color: colors.textSecondary,
    fontSize: fontSize.body,
    fontFamily,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.error,
  },
  logoutText: {
    color: colors.error,
    fontSize: fontSize.body,
    fontWeight: '600',
    fontFamily,
  },
});
