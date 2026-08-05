import { doc, setDoc, getDoc, query, collection, where, getDocs, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { PassengerLink } from '../types';

export const joinService = async (
  passengerId: string,
  driverId: string,
  routeId: string
): Promise<void> => {
  await setDoc(doc(db, 'passengers', passengerId), {
    passengerId,
    driverId,
    routeId,
    boardingStopIndex: null,
    joinedAt: serverTimestamp(),
  });
};

export const getPassengerLink = async (passengerId: string): Promise<PassengerLink | null> => {
  const snap = await getDoc(doc(db, 'passengers', passengerId));
  if (!snap?.exists?.()) return null;
  return snap.data() as PassengerLink;
};

export const updateBoardingStop = async (passengerId: string, stopIndex: number): Promise<void> => {
  await updateDoc(doc(db, 'passengers', passengerId), {
    boardingStopIndex: stopIndex,
  });
};

export const getPassengersForRoute = async (routeId: string): Promise<PassengerLink[]> => {
  const q = query(collection(db, 'passengers'), where('routeId', '==', routeId));
  const snap = await getDocs(q);
  return (snap?.docs ?? []).map((d) => d.data() as PassengerLink);
};
