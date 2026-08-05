import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, Platform } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';
import { getActiveTrip, endTrip, updateCurrentStopIndex, broadcastLocation } from '../../src/services/tripService';
import { getDriverRoute } from '../../src/services/routeService';
import { startLocationUpdates } from '../../src/services/locationService';
import { GradientButton } from '../../src/components/GradientButton';
import { WebMapPlaceholder, isWeb } from '../../src/components/AppMapView';
import { colors, fontSize, fontFamily, spacing, borderRadius } from '../../src/config/theme';
import type { Trip, Route as AppRoute } from '../../src/types';
import type { LocationSubscription } from 'expo-location';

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

export default function ActiveTripScreen() {
  const userProfile = useAuthStore((s) => s.userProfile);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [route, setRoute] = useState<AppRoute | null>(null);
  const [currentLat, setCurrentLat] = useState(41.0082);
  const [currentLng, setCurrentLng] = useState(28.9784);
  const [elapsed, setElapsed] = useState(0);
  const locationSubRef = useRef<LocationSubscription | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadData = useCallback(async () => {
    if (!userProfile?.uid) return;
    try {
      const [t, r] = await Promise.all([
        getActiveTrip(userProfile.uid),
        getDriverRoute(userProfile.uid),
      ]);
      setTrip(t);
      setRoute(r);
    } catch {}
  }, [userProfile?.uid]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Location broadcasting
  useEffect(() => {
    if (!trip?.id) return;
    let sub: LocationSubscription | null = null;
    const start = async () => {
      sub = await startLocationUpdates((loc) => {
        const lat = loc?.coords?.latitude ?? 0;
        const lng = loc?.coords?.longitude ?? 0;
        setCurrentLat(lat);
        setCurrentLng(lng);
        broadcastLocation(trip.id, {
          latitude: lat,
          longitude: lng,
          heading: loc?.coords?.heading ?? 0,
          speed: loc?.coords?.speed ?? 0,
          currentStopIndex: trip?.currentStopIndex ?? 0,
          timestamp: Date.now(),
        }).catch(() => {});
      }, 3000);
      locationSubRef.current = sub;
    };
    start();
    return () => { sub?.remove?.(); };
  }, [trip?.id, trip?.currentStopIndex]);

  // Timer
  useEffect(() => {
    if (!trip?.startedAt) return;
    const startTime = trip.startedAt?.toDate?.()?.getTime?.() ?? Date.now();
    timerRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [trip?.startedAt]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleArriveStop = async () => {
    if (!trip?.id || !route?.stops) return;
    const nextIndex = (trip?.currentStopIndex ?? 0) + 1;
    if (nextIndex >= (route?.stops?.length ?? 0)) {
      Alert.alert('Bilgi', 'Son durağa ulaştınız.');
      return;
    }
    try {
      await updateCurrentStopIndex(trip.id, nextIndex);
      setTrip((prev) => prev ? { ...prev, currentStopIndex: nextIndex } : null);
    } catch {}
  };

  const handleEndTrip = () => {
    if (!trip?.id) return;
    Alert.alert('Seferi Bitir', 'Seferi bitirmek istediğinize emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Evet, Bitir',
        style: 'destructive',
        onPress: async () => {
          try {
            await endTrip(trip.id);
            locationSubRef.current?.remove?.();
            router.back();
          } catch {
            Alert.alert('Hata', 'Sefer bitirilemedi.');
          }
        },
      },
    ]);
  };

  const stops = route?.stops ?? [];
  const currentStopIndex = trip?.currentStopIndex ?? 0;
  const nextStop = stops?.[currentStopIndex + 1];
  const polylineCoords = stops.map((s) => ({ latitude: s?.latitude ?? 0, longitude: s?.longitude ?? 0 }));

  return (
    <View style={styles.container}>
      {isWeb ? (
        <WebMapPlaceholder
          message="Aktif Sefer"
          subtitle={`Konum yayını aktif (${formatTime(elapsed)})`}
          icon="navigate"
        />
      ) : MapView ? (
        <MapView
          style={styles.map}
          region={{
            latitude: currentLat,
            longitude: currentLng,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }}
          userInterfaceStyle="dark"
        >
          {Marker && (
            <Marker coordinate={{ latitude: currentLat, longitude: currentLng }}>
              <View style={styles.driverMarker}>
                <Ionicons name="bus" size={20} color={colors.white} />
              </View>
            </Marker>
          )}
          {Marker && stops.map((stop, i) => (
            <Marker
              key={i}
              coordinate={{ latitude: stop?.latitude ?? 0, longitude: stop?.longitude ?? 0 }}
              title={stop?.name ?? ''}
            >
              <View style={[
                styles.stopMarker,
                i < currentStopIndex && styles.stopDone,
                i === currentStopIndex && styles.stopCurrent,
              ]}>
                <Text style={styles.stopMarkerText}>{i < currentStopIndex ? '✓' : (i + 1).toString()}</Text>
              </View>
            </Marker>
          ))}
          {Polyline && stops.length > 1 && <Polyline coordinates={polylineCoords} strokeColor={colors.accent} strokeWidth={3} />}
        </MapView>
      ) : null}

      {/* Top overlay */}
      <SafeAreaView style={styles.topOverlay}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </Pressable>
        <View style={styles.topCard}>
          <Text style={styles.topTitle}>Aktif Sefer</Text>
          <Text style={styles.topTime}>{formatTime(elapsed)}</Text>
        </View>
      </SafeAreaView>

      {/* Bottom sheet */}
      <View style={styles.bottomSheet}>
        <View style={styles.stopProgress}>
          {stops.map((_, i) => (
            <View key={i} style={[
              styles.progressDot,
              i < currentStopIndex && styles.progressDone,
              i === currentStopIndex && styles.progressCurrent,
            ]} />
          ))}
        </View>

        <Text style={styles.nextStopLabel}>
          {nextStop ? `Sonraki Durak: ${nextStop?.name ?? ''}` : 'Son durak'}
        </Text>

        <View style={styles.bottomActions}>
          <GradientButton title="Durağa Vardım" onPress={handleArriveStop} />
          <Pressable onPress={handleEndTrip} style={styles.endBtn}>
            <Text style={styles.endBtnText}>Seferi Bitir</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  map: { flex: 1 },
  topOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingHorizontal: spacing.md, paddingTop: spacing.sm,
  },
  backBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
  },
  topCard: {
    flex: 1, backgroundColor: 'rgba(26,26,26,0.9)',
    borderRadius: borderRadius.md, padding: spacing.md,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  topTitle: { color: colors.white, fontSize: fontSize.body, fontWeight: '600', fontFamily },
  topTime: { color: colors.accent, fontSize: fontSize.h2, fontWeight: '700', fontFamily },
  bottomSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  stopProgress: {
    flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.md, justifyContent: 'center',
  },
  progressDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.border },
  progressDone: { backgroundColor: colors.success },
  progressCurrent: { backgroundColor: colors.accent },
  nextStopLabel: {
    color: colors.white, fontSize: fontSize.body, fontWeight: '600', fontFamily,
    textAlign: 'center', marginBottom: spacing.md,
  },
  bottomActions: { gap: spacing.md },
  endBtn: {
    paddingVertical: spacing.sm, borderRadius: borderRadius.md,
    borderWidth: 1, borderColor: colors.error, alignItems: 'center',
  },
  endBtnText: { color: colors.error, fontSize: fontSize.body, fontWeight: '600', fontFamily },
  driverMarker: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: colors.white,
  },
  stopMarker: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.white,
  },
  stopDone: { backgroundColor: colors.success },
  stopCurrent: { backgroundColor: colors.accent },
  stopMarkerText: { color: colors.white, fontSize: 11, fontWeight: '700', fontFamily },
});
