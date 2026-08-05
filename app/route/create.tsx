import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, TextInput, FlatList, Platform } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';
import { createRoute, getDriverRoute, updateRouteStops } from '../../src/services/routeService';
import { GradientButton } from '../../src/components/GradientButton';
import { WebMapPlaceholder, isWeb } from '../../src/components/AppMapView';
import { colors, fontSize, fontFamily, spacing, borderRadius } from '../../src/config/theme';
import type { RouteStop } from '../../src/types';

interface TempStop {
  name: string;
  latitude: number;
  longitude: number;
}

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

export default function CreateRouteScreen() {
  const userProfile = useAuthStore((s) => s.userProfile);
  const [routeName, setRouteName] = useState('');
  const [stops, setStops] = useState<TempStop[]>([]);
  const [addMode, setAddMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [existingRouteId, setExistingRouteId] = useState<string | null>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    const load = async () => {
      if (!userProfile?.uid) return;
      try {
        const r = await getDriverRoute(userProfile.uid);
        if (r) {
          setExistingRouteId(r.id);
          setRouteName(r?.name ?? '');
          setStops((r?.stops ?? []).map((s) => ({ name: s?.name ?? '', latitude: s?.latitude ?? 0, longitude: s?.longitude ?? 0 })));
        }
      } catch {}
    };
    load();
  }, [userProfile?.uid]);

  const handleMapPress = (e: any) => {
    if (!addMode) return;
    const coord = e?.nativeEvent?.coordinate;
    if (!coord) return;
    const newStop: TempStop = {
      name: `Durak ${(stops?.length ?? 0) + 1}`,
      latitude: coord.latitude,
      longitude: coord.longitude,
    };
    setStops((prev) => [...(prev ?? []), newStop]);
    setAddMode(false);
  };

  const removeStop = (index: number) => {
    setStops((prev) => (prev ?? []).filter((_, i) => i !== index));
  };

  const updateStopName = (index: number, name: string) => {
    setStops((prev) =>
      (prev ?? []).map((s, i) => (i === index ? { ...s, name } : s))
    );
  };

  const handleSave = async () => {
    if (!routeName?.trim()) {
      Alert.alert('Hata', 'Rota adı gereklidir.');
      return;
    }
    if ((stops?.length ?? 0) < 2) {
      Alert.alert('Hata', 'En az 2 durak eklemelisiniz.');
      return;
    }
    if (!userProfile?.uid) return;
    setLoading(true);
    try {
      const orderedStops: RouteStop[] = (stops ?? []).map((s, i) => ({
        name: s?.name ?? '',
        latitude: s?.latitude ?? 0,
        longitude: s?.longitude ?? 0,
        order: i,
      }));
      if (existingRouteId) {
        await updateRouteStops(existingRouteId, routeName.trim(), orderedStops);
      } else {
        await createRoute(userProfile.uid, routeName.trim(), stops ?? []);
      }
      router.back();
    } catch {
      Alert.alert('Hata', 'Rota kaydedilemedi.');
    } finally {
      setLoading(false);
    }
  };

  const polylineCoords = (stops ?? []).map((s) => ({
    latitude: s?.latitude ?? 0,
    longitude: s?.longitude ?? 0,
  }));

  return (
    <View style={styles.container}>
      {isWeb ? (
        <WebMapPlaceholder
          message="Rota Oluştur"
          subtitle={`${stops?.length ?? 0} durak eklendi. Harita mobil cihazlarda kullanılabilir.`}
          icon="map-outline"
        />
      ) : MapView ? (
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            latitude: 41.0082,
            longitude: 28.9784,
            latitudeDelta: 0.1,
            longitudeDelta: 0.1,
          }}
          onPress={handleMapPress}
          userInterfaceStyle="dark"
        >
          {Marker && (stops ?? []).map((stop, i) => (
            <Marker
              key={i}
              coordinate={{ latitude: stop?.latitude ?? 0, longitude: stop?.longitude ?? 0 }}
              title={stop?.name ?? ''}
            >
              <View style={styles.markerContainer}>
                <View style={styles.marker}>
                  <Text style={styles.markerText}>{i + 1}</Text>
                </View>
              </View>
            </Marker>
          ))}
          {Polyline && (stops?.length ?? 0) > 1 && (
            <Polyline
              coordinates={polylineCoords}
              strokeColor={colors.accent}
              strokeWidth={3}
            />
          )}
        </MapView>
      ) : null}

      {/* Top bar */}
      <SafeAreaView style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </Pressable>
        <Text style={styles.topTitle}>Rota Oluştur</Text>
        <View style={{ width: 44 }} />
      </SafeAreaView>

      {addMode && (
        <View style={styles.addBanner}>
          <Text style={styles.addBannerText}>Haritaya dokunarak durak ekleyin</Text>
        </View>
      )}

      {/* Bottom sheet */}
      <View style={styles.bottomSheet}>
        <TextInput
          style={styles.routeNameInput}
          placeholder="Rota Adı"
          placeholderTextColor={colors.textMuted}
          value={routeName}
          onChangeText={setRouteName}
        />

        <FlatList
          data={stops ?? []}
          keyExtractor={(_, i) => i.toString()}
          style={styles.stopList}
          renderItem={({ item, index }) => (
            <View style={styles.stopRow}>
              <View style={styles.stopNumber}>
                <Text style={styles.stopNumberText}>{index + 1}</Text>
              </View>
              <TextInput
                style={styles.stopNameInput}
                value={item?.name ?? ''}
                onChangeText={(t) => updateStopName(index, t)}
                placeholder="Durak adı"
                placeholderTextColor={colors.textMuted}
              />
              <Pressable onPress={() => removeStop(index)} style={styles.removeBtn}>
                <Ionicons name="close-circle" size={22} color={colors.error} />
              </Pressable>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>Henüz durak eklenmedi</Text>}
        />

        <View style={styles.bottomActions}>
          <Pressable onPress={() => setAddMode(true)} style={styles.addStopBtn}>
            <Ionicons name="add-circle" size={20} color={colors.accent} />
            <Text style={styles.addStopText}>Durak Ekle</Text>
          </Pressable>
          <GradientButton
            title="Rotayı Kaydet"
            onPress={handleSave}
            loading={loading}
            disabled={(stops?.length ?? 0) < 2}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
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
  addBanner: {
    position: 'absolute', top: 100, left: spacing.lg, right: spacing.lg,
    backgroundColor: colors.primary, borderRadius: borderRadius.md,
    padding: spacing.md, alignItems: 'center',
  },
  addBannerText: { color: colors.white, fontSize: fontSize.body, fontFamily, fontWeight: '600' },
  bottomSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg, maxHeight: '45%',
  },
  routeNameInput: {
    backgroundColor: colors.elevated, color: colors.white, fontSize: fontSize.body, fontFamily,
    borderRadius: borderRadius.md, paddingHorizontal: spacing.md, paddingVertical: 12,
    marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border,
  },
  stopList: { maxHeight: 150 },
  stopRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm, gap: spacing.sm,
  },
  stopNumber: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  stopNumberText: { color: colors.white, fontSize: fontSize.small, fontWeight: '700', fontFamily },
  stopNameInput: {
    flex: 1, backgroundColor: colors.elevated, color: colors.white,
    fontSize: fontSize.caption, fontFamily, borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm, paddingVertical: 8, borderWidth: 1, borderColor: colors.border,
  },
  removeBtn: { padding: 4 },
  emptyText: { color: colors.textMuted, fontSize: fontSize.caption, fontFamily, textAlign: 'center', marginVertical: spacing.md },
  bottomActions: { gap: spacing.md, marginTop: spacing.md },
  addStopBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.sm,
  },
  addStopText: { color: colors.accent, fontSize: fontSize.body, fontWeight: '600', fontFamily },
  markerContainer: { alignItems: 'center' },
  marker: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.white,
  },
  markerText: { color: colors.white, fontSize: 12, fontWeight: '700', fontFamily },
});
