import { doc, setDoc, getDoc, query, collection, where, getDocs, limit, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ref, set, onValue, off } from 'firebase/database';
import { db, rtdb } from '../config/firebase';
import { Trip, LiveLocation } from '../types';

export const startTrip = async (driverId: string, routeId: string): Promise<string> => {
  const tripRef = doc(collection(db, 'trips'));
  await setDoc(tripRef, {
    id: tripRef.id,
    driverId,
    routeId,
    status: 'active',
    currentStopIndex: 0,
    startedAt: serverTimestamp(),
    completedAt: null,
  });
  return tripRef.id;
};

export const endTrip = async (tripId: string): Promise<void> => {
  await updateDoc(doc(db, 'trips', tripId), {
    status: 'completed',
    completedAt: serverTimestamp(),
  });
  // Clear live location
  const locRef = ref(rtdb, `liveLocations/${tripId}`);
  await set(locRef, null);
};

export const updateCurrentStopIndex = async (tripId: string, index: number): Promise<void> => {
  await updateDoc(doc(db, 'trips', tripId), {
    currentStopIndex: index,
  });
};

export const getActiveTrip = async (driverId: string): Promise<Trip | null> => {
  const q = query(
    collection(db, 'trips'),
    where('driverId', '==', driverId),
    where('status', '==', 'active'),
    limit(1)
  );
  const snap = await getDocs(q);
  if (snap?.empty) return null;
  const docSnap = snap.docs?.[0];
  if (!docSnap) return null;
  return { id: docSnap.id, ...docSnap.data() } as Trip;
};

export const getActiveTripByDriver = async (driverId: string): Promise<Trip | null> => {
  return getActiveTrip(driverId);
};

export const broadcastLocation = async (tripId: string, location: LiveLocation): Promise<void> => {
  const locRef = ref(rtdb, `liveLocations/${tripId}`);
  await set(locRef, {
    latitude: location?.latitude ?? 0,
    longitude: location?.longitude ?? 0,
    heading: location?.heading ?? 0,
    speed: location?.speed ?? 0,
    currentStopIndex: location?.currentStopIndex ?? 0,
    timestamp: Date.now(),
  });
};

export const subscribeLiveLocation = (
  tripId: string,
  callback: (location: LiveLocation | null) => void
) => {
  const locRef = ref(rtdb, `liveLocations/${tripId}`);
  const unsub = onValue(locRef, (snapshot) => {
    const data = snapshot?.val?.();
    if (data) {
      callback(data as LiveLocation);
    } else {
      callback(null);
    }
  });
  return () => off(locRef);
};
