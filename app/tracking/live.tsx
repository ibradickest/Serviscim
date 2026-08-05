import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';
import { getPassengerLink } from '../../src/services/passengerService';
import { getRouteById } from '../../src/services/routeService';
import { getActiveTripByDriver, subscribeLiveLocation } from '../../src/services/tripService';
import { getUserProfile } from '../../src/services/authService';
import { getVehicle } from '../../src/services/vehicleService';
import { WebMapPlaceholder, isWeb } from '../../src/components/AppMapView';
import { colors, fontSize, fontFamily, spacing, borderRadius } from '../../src/config/theme';
import type { LiveLocation, Route, Trip } from '../../src/types';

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

export default function LiveTrackingScreen() {
  const userProfile = useAuthStore((s) => s.userProfile);
  const [route, setRoute] = useState<Route | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [driverLocation, setDriverLocation] = useState<LiveLocation | null>(null);
  const [driverName, setDriverName] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [boardingStopIndex, setBoardingStopIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [followDriver, setFollowDriver] = useState(true);

  useEffect(() => {
    let unsubLocation: (() => void) | null = null;

    const load = async () => {
      if (!userProfile?.uid) { setLoading(false); return; }
      try {
        const link = await getPassengerLink(userProfile.uid);
        if (!link?.routeId || !link?.driverId) { setLoading(false); return; }
        setBoardingStopIndex(link.boardingStopIndex);

        const [r, t, dp, v] = await Promise.all([
          getRouteById(link.routeId),
          getActiveTripByDriver(link.driverId),
          getUserProfile(link.driverId),
          getVehicle(link.driverId),
        ]);
        setRoute(r);
        setTrip(t);
        setDriverName(dp?.name ?? '');
        setVehiclePlate(v?.plate ?? '');

        if (t?.id) {
          unsubLocation = subscribeLiveLocation(t.id, (loc) => {
            setDriverLocation(loc);
          });
        }
      } catch (err) {
        console.error('Live tracking load error:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
    return () => { unsubLocation?.(); };
  }, [userProfile?.uid]);

  if (loading) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  const stops = route?.stops ?? [];
  const polylineCoords = stops.map((s) => ({ latitude: s?.latitude ?? 0, longitude: s?.longitude ?? 0 }));
  const currentStopIndex = driverLocation?.currentStopIndex ?? trip?.currentStopIndex ?? 0;
  const remainingStops = boardingStopIndex != null ? Math.max(0, boardingStopIndex - currentStopIndex) : null;
  const arrivedAtStop = boardingStopIndex != null && currentStopIndex >= boardingStopIndex;

  const driverLat = driverLocation?.latitude ?? stops?.[0]?.latitude ?? 41.0082;
  const driverLng = driverLocation?.longitude ?? stops?.[0]?.longitude ?? 28.9784;

  return (
    <View style={styles.container}>
      {isWeb ? (
        <WebMapPlaceholder
          message="Canlı Takip"
          subtitle={driverLocation ? 'Şoför konumu alınıyor...' : 'Konum bilgisi bekleniyor...'}
          icon="navigate"
        />
      ) : MapView ? (
        <MapView
          style={styles.map}
          region={followDriver ? {
            latitude: driverLat,
            longitude: driverLng,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          } : undefined}
          onPanDrag={() => setFollowDriver(false)}
          userInterfaceStyle="dark"
        >
          {Marker && driverLocation && (
            <Marker coordinate={{ latitude: driverLocation.latitude, longitude: driverLocation.longitude }}>
              <View style={styles.driverMarker}>
                <Ionicons name="bus" size={18} color={colors.white} />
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
                i === boardingStopIndex && styles.boardingMarker,
                i < currentStopIndex && styles.stopDone,
              ]}>
                <Text style={styles.stopMarkerText}>{i + 1}</Text>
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
          <View>
            <Text style={styles.driverNameText}>{driverName || 'Şoför'}</Text>
            <Text style={styles.plateTextTop}>{vehiclePlate}</Text>
          </View>
          {remainingStops != null && (
            <View style={styles.remainingBadge}>
              <Text style={styles.remainingNumber}>{remainingStops}</Text>
              <Text style={styles.remainingLabel}>durak kaldı</Text>
            </View>
          )}
        </View>
      </SafeAreaView>

      {/* Arrived banner */}
      {arrivedAtStop && (
        <View style={styles.arrivedBanner}>
          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
          <Text style={styles.arrivedText}>Servis durağınıza ulaştı!</Text>
        </View>
      )}

      {/* Re-center button */}
      {!followDriver && (
        <Pressable style={styles.recenterBtn} onPress={() => setFollowDriver(true)}>
          <Ionicons name="locate" size={24} color={colors.white} />
        </Pressable>
      )}

      {/* Bottom mini card */}
      <View style={styles.bottomMini}>
        <View style={styles.bottomMiniRow}>
          <View>
            <Text style={styles.bottomMiniLabel}>Mevcut Durak</Text>
            <Text style={styles.bottomMiniValue}>{stops?.[currentStopIndex]?.name ?? '-'}</Text>
          </View>
          {driverLocation?.speed != null && (
            <View>
              <Text style={styles.bottomMiniLabel}>Hız</Text>
              <Text style={styles.bottomMiniValue}>{Math.round((driverLocation?.speed ?? 0) * 3.6)} km/h</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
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
  driverNameText: { color: colors.white, fontSize: fontSize.body, fontWeight: '600', fontFamily },
  plateTextTop: { color: colors.textSecondary, fontSize: fontSize.caption, fontFamily },
  remainingBadge: { alignItems: 'center' },
  remainingNumber: { color: colors.accent, fontSize: fontSize.h1, fontWeight: '700', fontFamily },
  remainingLabel: { color: colors.textSecondary, fontSize: fontSize.small, fontFamily },
  arrivedBanner: {
    position: 'absolute', bottom: 100, left: spacing.lg, right: spacing.lg,
    backgroundColor: 'rgba(16,185,129,0.9)', borderRadius: borderRadius.md,
    padding: spacing.md, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: spacing.sm,
  },
  arrivedText: { color: colors.white, fontSize: fontSize.body, fontWeight: '600', fontFamily },
  recenterBtn: {
    position: 'absolute', bottom: 100, right: spacing.lg,
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  bottomMini: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  bottomMiniRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bottomMiniLabel: { color: colors.textMuted, fontSize: fontSize.small, fontFamily, marginBottom: 2 },
  bottomMiniValue: { color: colors.white, fontSize: fontSize.body, fontWeight: '600', fontFamily },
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
  boardingMarker: { backgroundColor: colors.warning, width: 32, height: 32, borderRadius: 16 },
  stopDone: { backgroundColor: colors.success },
  stopMarkerText: { color: colors.white, fontSize: 11, fontWeight: '700', fontFamily },
});
