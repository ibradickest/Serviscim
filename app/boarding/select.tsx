import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, Alert, Platform, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';
import { getPassengerLink, updateBoardingStop } from '../../src/services/passengerService';
import { getRouteById } from '../../src/services/routeService';
import { GradientButton } from '../../src/components/GradientButton';
import { WebMapPlaceholder, isWeb } from '../../src/components/AppMapView';
import { colors, fontSize, fontFamily, spacing, borderRadius } from '../../src/config/theme';
import type { Route } from '../../src/types';

// Lazy load MapView only on native
let MapView: any = null;
let Marker: any = null;
let Polyline: any = null;
if (Platform.OS !== 'web') {
  const maps = require('react-native-maps');
  MapView = maps.default;
  Marker = maps.Marker;
  Polyline = maps.Polyline;
}

export default function SelectBoardingPointScreen() {
  const userProfile = useAuthStore((s) => s.userProfile);
  const [route, setRoute] = useState<Route | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!userProfile?.uid) { setLoading(false); return; }
      try {
        const link = await getPassengerLink(userProfile.uid);
        if (link?.routeId) {
          const r = await getRouteById(link.routeId);
          setRoute(r);
          if (link.boardingStopIndex != null) setSelectedIndex(link.boardingStopIndex);
        }
      } catch {} finally { setLoading(false); }
    };
    load();
  }, [userProfile?.uid]);

  const handleConfirm = async () => {
    if (selectedIndex == null || !userProfile?.uid) {
      Alert.alert('Hata', 'Lütfen bir biniş noktası seçin.');
      return;
    }
    setSaving(true);
    try {
      await updateBoardingStop(userProfile.uid, selectedIndex);
      router.back();
    } catch {
      Alert.alert('Hata', 'Biniş noktası kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  const stops = route?.stops ?? [];
  const polylineCoords = stops.map((s) => ({ latitude: s?.latitude ?? 0, longitude: s?.longitude ?? 0 }));

  return (
    <View style={styles.container}>
      {isWeb ? (
        <WebMapPlaceholder
          message="Biniş Noktası Seç"
          subtitle="Aşağıdan bir durak seçin"
          icon="location"
        />
      ) : MapView ? (
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: stops?.[0]?.latitude ?? 41.0082,
            longitude: stops?.[0]?.longitude ?? 28.9784,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
          userInterfaceStyle="dark"
        >
          {Marker && stops.map((stop, i) => (
            <Marker
              key={i}
              coordinate={{ latitude: stop?.latitude ?? 0, longitude: stop?.longitude ?? 0 }}
              title={stop?.name ?? ''}
              onPress={() => setSelectedIndex(i)}
            >
              <View style={[
                styles.stopMarker,
                i === selectedIndex && styles.stopMarkerSelected,
              ]}>
                <Text style={styles.stopMarkerText}>{i + 1}</Text>
              </View>
            </Marker>
          ))}
          {Polyline && stops.length > 1 && <Polyline coordinates={polylineCoords} strokeColor={colors.accent} strokeWidth={3} />}
        </MapView>
      ) : null}

      <SafeAreaView style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </Pressable>
        <Text style={styles.topTitle}>Biniş Noktası Seç</Text>
        <View style={{ width: 44 }} />
      </SafeAreaView>

      <View style={styles.bottomSheet}>
        <FlatList
          data={stops}
          keyExtractor={(_, i) => i.toString()}
          style={styles.stopList}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => setSelectedIndex(index)}
              style={[
                styles.stopRow,
                index === selectedIndex && styles.stopRowSelected,
              ]}
            >
              <View style={[
                styles.stopNum,
                index === selectedIndex && styles.stopNumSelected,
              ]}>
                <Text style={styles.stopNumText}>{index + 1}</Text>
              </View>
              <Text style={[
                styles.stopName,
                index === selectedIndex && styles.stopNameSelected,
              ]}>
                {item?.name ?? ''}
              </Text>
              {index === selectedIndex && (
                <Ionicons name="checkmark-circle" size={22} color={colors.accent} />
              )}
            </Pressable>
          )}
        />
        <GradientButton
          title="Onayla"
          onPress={handleConfirm}
          loading={saving}
          disabled={selectedIndex == null}
          style={{ marginTop: spacing.md }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  map: { flex: 1 },
  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingTop: spacing.sm,
  },
  backBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
  },
  topTitle: { color: colors.white, fontSize: fontSize.h2, fontWeight: '700', fontFamily },
  bottomSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg, maxHeight: '45%',
  },
  stopList: { maxHeight: 200 },
  stopRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md, marginBottom: spacing.xs,
  },
  stopRowSelected: { backgroundColor: 'rgba(6,182,212,0.1)' },
  stopNum: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center',
  },
  stopNumSelected: { backgroundColor: colors.accent },
  stopNumText: { color: colors.white, fontSize: fontSize.small, fontWeight: '700', fontFamily },
  stopName: { flex: 1, color: colors.textSecondary, fontSize: fontSize.body, fontFamily },
  stopNameSelected: { color: colors.white, fontWeight: '600' },
  stopMarker: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.white,
  },
  stopMarkerSelected: { backgroundColor: colors.accent },
  stopMarkerText: { color: colors.white, fontSize: 11, fontWeight: '700', fontFamily },
});
