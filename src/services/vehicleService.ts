import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Vehicle } from '../types';

export const saveVehicle = async (driverId: string, data: { plate: string; model: string; capacity: number }): Promise<void> => {
  await setDoc(doc(db, 'vehicles', driverId), {
    driverId,
    plate: data.plate?.toUpperCase?.() ?? '',
    model: data.model ?? '',
    capacity: data.capacity ?? 0,
    updatedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  }, { merge: true });
};

export const getVehicle = async (driverId: string): Promise<Vehicle | null> => {
  const snap = await getDoc(doc(db, 'vehicles', driverId));
  if (!snap?.exists?.()) return null;
  return snap.data() as Vehicle;
};
