import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useAuthStore } from '../../src/stores/authStore';
import { GradientButton } from '../../src/components/GradientButton';
import { getVehicle } from '../../src/services/vehicleService';
import { getDriverRoute } from '../../src/services/routeService';
import { getActiveTrip, startTrip, endTrip } from '../../src/services/tripService';
import { getPassengerLink } from '../../src/services/passengerService';
import { getActiveTripByDriver } from '../../src/services/tripService';
import { getUserProfile } from '../../src/services/authService';
import { getRouteById } from '../../src/services/routeService';
import { colors, fontSize, fontFamily, spacing, borderRadius } from '../../src/config/theme';
import type { Vehicle, Route, Trip, PassengerLink } from '../../src/types';

export default function HomeScreen() {
  const userProfile = useAuthStore((s) => s.userProfile);
  const role = userProfile?.role;

  if (role === 'driver') return <DriverHome />;
  return <PassengerHome />;
}

function DriverHome() {
  const userProfile = useAuthStore((s) => s.userProfile);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!userProfile?.uid) return;
    setLoading(true);
    try {
      const [v, r, t] = await Promise.all([
        getVehicle(userProfile.uid),
        getDriverRoute(userProfile.uid),
        getActiveTrip(userProfile.uid),
      ]);
      setVehicle(v);
      setRoute(r);
      setActiveTrip(t);
    } catch (err) {
      console.error('Driver home load error:', err);
    } finally {
      setLoading(false);
    }
  }, [userProfile?.uid]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleStartTrip = async () => {
    if (!userProfile?.uid || !route?.id) return;
    setActionLoading(true);
    try {
      const tripId = await startTrip(userProfile.uid, route.id);
      router.push('/trip/active');
    } catch (err) {
      Alert.alert('Hata', 'Sefer başlatılamadı.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndTrip = async () => {
    if (!activeTrip?.id) return;
    Alert.alert('Seferi Bitir', 'Seferi bitirmek istediğinize emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Evet, Bitir',
        style: 'destructive',
        onPress: async () => {
          setActionLoading(true);
          try {
            await endTrip(activeTrip.id);
            setActiveTrip(null);
          } catch {
            Alert.alert('Hata', 'Sefer bitirilemedi.');
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  const copyCode = async () => {
    if (route?.inviteCode) {
      await Clipboard.setStringAsync(route.inviteCode);
      Alert.alert('Kopyalandı', 'Davet kodu kopyalandı.');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const today = new Date();
  const dateStr = today.toLocaleDateString('tr-TR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.greeting}>Merhaba, {userProfile?.name ?? 'Şoför'}</Text>
        <Text style={styles.date}>{dateStr}</Text>

        {/* Vehicle Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="bus" size={20} color={colors.accent} />
            <Text style={styles.cardTitle}>Araç Bilgisi</Text>
          </View>
          {vehicle ? (
            <>
              <Text style={styles.plateText}>{vehicle?.plate ?? ''}</Text>
              <Text style={styles.cardSubtext}>{vehicle?.model ?? ''} • {vehicle?.capacity ?? 0} koltuk</Text>
              <Pressable onPress={() => router.push('/vehicle/add')} style={styles.editBtn}>
                <Text style={styles.editText}>Düzenle</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Ionicons name="bus-outline" size={40} color={colors.textMuted} style={{ alignSelf: 'center', marginVertical: spacing.md }} />
              <Text style={styles.emptyText}>Araç bilgisi eklenmedi</Text>
              <GradientButton title="Araç Ekle" onPress={() => router.push('/vehicle/add')} style={{ marginTop: spacing.md }} />
            </>
          )}
        </View>

        {/* Route Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="map" size={20} color={colors.accent} />
            <Text style={styles.cardTitle}>Rota</Text>
          </View>
          {route ? (
            <>
              <Text style={styles.routeName}>{route?.name ?? ''}</Text>
              <Text style={styles.cardSubtext}>{route?.stops?.length ?? 0} durak</Text>
              {(route?.stops ?? []).map((s, i) => (
                <Text key={i} style={styles.stopItem}>{i + 1}. {s?.name ?? ''}</Text>
              ))}
              <Pressable onPress={() => router.push('/route/create')} style={styles.editBtn}>
                <Text style={styles.editText}>Düzenle</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Ionicons name="map-outline" size={40} color={colors.textMuted} style={{ alignSelf: 'center', marginVertical: spacing.md }} />
              <Text style={styles.emptyText}>Rota oluşturulmadı</Text>
              <GradientButton title="Rota Oluştur" onPress={() => router.push('/route/create')} style={{ marginTop: spacing.md }} />
            </>
          )}
        </View>

        {/* Invite Code Card */}
        {route?.inviteCode ? (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="key" size={20} color={colors.accent} />
              <Text style={styles.cardTitle}>Davet Kodu</Text>
            </View>
            <Text style={styles.inviteCode}>{route.inviteCode}</Text>
            <Pressable onPress={copyCode} style={styles.copyBtn}>
              <Ionicons name="copy-outline" size={16} color={colors.accent} />
              <Text style={styles.copyText}>Kodu Kopyala</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Trip Control */}
        {vehicle && route ? (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="navigate" size={20} color={colors.accent} />
              <Text style={styles.cardTitle}>Sefer Kontrol</Text>
            </View>
            {activeTrip ? (
              <>
                <View style={styles.activeBadge}>
                  <View style={styles.pulseDot} />
                  <Text style={styles.activeText}>Aktif Sefer</Text>
                </View>
                <GradientButton
                  title="Seferi Görüntüle"
                  onPress={() => router.push('/trip/active')}
                  style={{ marginTop: spacing.md }}
                />
                <Pressable onPress={handleEndTrip} style={styles.endTripBtn} disabled={actionLoading}>
                  <Text style={styles.endTripText}>{actionLoading ? 'Bitiriliyor...' : 'Seferi Bitir'}</Text>
                </Pressable>
              </>
            ) : (
              <GradientButton
                title="Seferi Başlat"
                onPress={handleStartTrip}
                loading={actionLoading}
                style={{ marginTop: spacing.sm }}
              />
            )}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function PassengerHome() {
  const userProfile = useAuthStore((s) => s.userProfile);
  const [passengerLink, setPassengerLink] = useState<PassengerLink | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [driverName, setDriverName] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!userProfile?.uid) return;
    setLoading(true);
    try {
      const link = await getPassengerLink(userProfile.uid);
      setPassengerLink(link);
      if (link?.routeId) {
        const r = await getRouteById(link.routeId);
        setRoute(r);
        if (link?.driverId) {
          const trip = await getActiveTripByDriver(link.driverId);
          setActiveTrip(trip);
          const driverProfile = await getUserProfile(link.driverId);
          setDriverName(driverProfile?.name ?? '');
          const v = await getVehicle(link.driverId);
          setVehiclePlate(v?.plate ?? '');
        }
      }
    } catch (err) {
      console.error('Passenger home load error:', err);
    } finally {
      setLoading(false);
    }
  }, [userProfile?.uid]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const boardingStop = passengerLink?.boardingStopIndex != null
    ? route?.stops?.[passengerLink.boardingStopIndex]
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.greeting}>Merhaba, {userProfile?.name ?? 'Yolcu'}</Text>

        {!passengerLink ? (
          <View style={styles.card}>
            <Ionicons name="bus-outline" size={48} color={colors.textMuted} style={{ alignSelf: 'center', marginBottom: spacing.md }} />
            <Text style={styles.emptyText}>Henüz bir servise katılmadınız</Text>
            <GradientButton
              title="Servise Katıl"
              onPress={() => router.push('/join')}
              style={{ marginTop: spacing.lg }}
            />
          </View>
        ) : (
          <>
            {/* Service Info */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="bus" size={20} color={colors.accent} />
                <Text style={styles.cardTitle}>Servis Bilgisi</Text>
              </View>
              <Text style={styles.cardSubtext}>Şoför: {driverName || '-'}</Text>
              <Text style={styles.cardSubtext}>Plaka: {vehiclePlate || '-'}</Text>
              <Text style={styles.cardSubtext}>Rota: {route?.name ?? '-'}</Text>
              <Text style={styles.cardSubtext}>{route?.stops?.length ?? 0} durak</Text>
            </View>

            {/* Boarding Point */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="location" size={20} color={colors.accent} />
                <Text style={styles.cardTitle}>Biniş Noktası</Text>
              </View>
              {boardingStop ? (
                <Text style={styles.routeName}>{boardingStop?.name ?? ''}</Text>
              ) : (
                <Text style={styles.emptyText}>Biniş noktası seçilmedi</Text>
              )}
              <Pressable onPress={() => router.push('/boarding/select')} style={styles.editBtn}>
                <Text style={styles.editText}>{boardingStop ? 'Biniş Noktasını Değiştir' : 'Biniş Noktası Seç'}</Text>
              </Pressable>
            </View>

            {/* Trip Status */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="navigate" size={20} color={colors.accent} />
                <Text style={styles.cardTitle}>Sefer Durumu</Text>
              </View>
              {activeTrip ? (
                <>
                  <View style={styles.activeBadge}>
                    <View style={styles.pulseDot} />
                    <Text style={styles.activeText}>Sefer Aktif</Text>
                  </View>
                  {passengerLink?.boardingStopIndex != null && activeTrip?.currentStopIndex != null ? (
                    <Text style={styles.remainingStops}>
                      {Math.max(0, (passengerLink.boardingStopIndex ?? 0) - (activeTrip?.currentStopIndex ?? 0))} durak kaldı
                    </Text>
                  ) : null}
                  <GradientButton
                    title="Canlı Takip"
                    onPress={() => router.push('/tracking/live')}
                    style={{ marginTop: spacing.md }}
                  />
                </>
              ) : (
                <Text style={styles.inactiveText}>Aktif sefer yok</Text>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  greeting: {
    color: colors.white,
    fontSize: fontSize.h1,
    fontWeight: '700',
    fontFamily,
    marginBottom: spacing.xs,
  },
  date: {
    color: colors.textSecondary,
    fontSize: fontSize.caption,
    fontFamily,
    marginBottom: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  cardTitle: {
    color: colors.white,
    fontSize: fontSize.h2,
    fontWeight: '600',
    fontFamily,
  },
  cardSubtext: {
    color: colors.textSecondary,
    fontSize: fontSize.body,
    fontFamily,
    marginBottom: 4,
  },
  plateText: {
    color: colors.white,
    fontSize: fontSize.h1,
    fontWeight: '700',
    fontFamily,
    marginBottom: 4,
  },
  routeName: {
    color: colors.white,
    fontSize: fontSize.h2,
    fontWeight: '600',
    fontFamily,
    marginBottom: spacing.sm,
  },
  stopItem: {
    color: colors.textSecondary,
    fontSize: fontSize.caption,
    fontFamily,
    marginLeft: spacing.sm,
    marginBottom: 2,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: fontSize.body,
    fontFamily,
    textAlign: 'center',
  },
  editBtn: {
    marginTop: spacing.md,
    alignSelf: 'flex-end',
  },
  editText: {
    color: colors.accent,
    fontSize: fontSize.caption,
    fontWeight: '600',
    fontFamily,
  },
  inviteCode: {
    color: colors.white,
    fontSize: 32,
    fontWeight: '700',
    fontFamily,
    letterSpacing: 8,
    textAlign: 'center',
    marginVertical: spacing.md,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  copyText: {
    color: colors.accent,
    fontSize: fontSize.caption,
    fontFamily,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  activeText: {
    color: colors.accent,
    fontSize: fontSize.caption,
    fontWeight: '600',
    fontFamily,
  },
  endTripBtn: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.error,
    alignItems: 'center',
  },
  endTripText: {
    color: colors.error,
    fontSize: fontSize.body,
    fontWeight: '600',
    fontFamily,
  },
  remainingStops: {
    color: colors.accent,
    fontSize: fontSize.h1,
    fontWeight: '700',
    fontFamily,
    textAlign: 'center',
    marginVertical: spacing.md,
  },
  inactiveText: {
    color: colors.textMuted,
    fontSize: fontSize.body,
    fontFamily,
    textAlign: 'center',
  },
});
