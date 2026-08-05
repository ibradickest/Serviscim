import * as Location from 'expo-location';
import { Platform } from 'react-native';

export const requestLocationPermission = async (): Promise<boolean> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
};

export const getCurrentLocation = async (): Promise<Location.LocationObject | null> => {
  try {
    const granted = await requestLocationPermission();
    if (!granted) return null;
    return await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
  } catch {
    return null;
  }
};

export const startLocationUpdates = async (
  callback: (location: Location.LocationObject) => void,
  intervalMs: number = 3000
): Promise<Location.LocationSubscription | null> => {
  try {
    const granted = await requestLocationPermission();
    if (!granted) return null;

    if (Platform.OS === 'web') {
      // Web fallback: use setInterval with getCurrentPosition
      const id = setInterval(async () => {
        try {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          });
          if (loc) callback(loc);
        } catch {}
      }, intervalMs);
      return { remove: () => clearInterval(id) } as Location.LocationSubscription;
    }

    const sub = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: intervalMs,
        distanceInterval: 5,
      },
      callback
    );
    return sub;
  } catch {
    return null;
  }
};
