import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '../../src/components/Input';
import { GradientButton } from '../../src/components/GradientButton';
import { saveVehicle, getVehicle } from '../../src/services/vehicleService';
import { useAuthStore } from '../../src/stores/authStore';
import { colors, fontSize, fontFamily, spacing, borderRadius } from '../../src/config/theme';

export default function AddVehicleScreen() {
  const userProfile = useAuthStore((s) => s.userProfile);
  const [plate, setPlate] = useState('');
  const [model, setModel] = useState('');
  const [capacity, setCapacity] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!userProfile?.uid) { setFetching(false); return; }
      try {
        const v = await getVehicle(userProfile.uid);
        if (v) {
          setPlate(v?.plate ?? '');
          setModel(v?.model ?? '');
          setCapacity(String(v?.capacity ?? ''));
        }
      } catch {} finally { setFetching(false); }
    };
    load();
  }, [userProfile?.uid]);

  const handleSave = async () => {
    if (!plate?.trim() || !model?.trim() || !capacity?.trim()) {
      Alert.alert('Hata', 'Tüm alanları doldurun.');
      return;
    }
    const cap = parseInt(capacity, 10);
    if (isNaN(cap) || cap <= 0) {
      Alert.alert('Hata', 'Kapasite geçerli bir sayı olmalıdır.');
      return;
    }
    if (!userProfile?.uid) return;
    setLoading(true);
    try {
      await saveVehicle(userProfile.uid, { plate: plate.trim(), model: model.trim(), capacity: cap });
      router.back();
    } catch {
      Alert.alert('Hata', 'Araç bilgisi kaydedilemedi.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </Pressable>
          <Text style={styles.title}>Araç Bilgileri</Text>

          <View style={styles.form}>
            <Input label="Plaka" value={plate} onChangeText={(t) => setPlate(t?.toUpperCase?.() ?? '')} placeholder="34 ABC 123" autoCapitalize="characters" />
            <Input label="Marka / Model" value={model} onChangeText={setModel} placeholder="Ford Transit" />
            <Input label="Kapasite" value={capacity} onChangeText={setCapacity} placeholder="14" keyboardType="numeric" />
            <GradientButton title="Kaydet" onPress={handleSave} loading={loading} style={{ marginTop: spacing.md }} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.lg, flexGrow: 1 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', marginBottom: spacing.md },
  title: { color: colors.white, fontSize: fontSize.h1, fontWeight: '700', fontFamily, marginBottom: spacing.lg },
  form: { backgroundColor: colors.card, borderRadius: borderRadius.xl, padding: spacing.lg },
});
