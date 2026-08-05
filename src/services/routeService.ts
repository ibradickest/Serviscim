import { doc, setDoc, getDoc, query, collection, where, getDocs, limit, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Route, RouteStop } from '../types';

const generateInviteCode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const createRoute = async (
  driverId: string,
  name: string,
  stops: Omit<RouteStop, 'order'>[]
): Promise<string> => {
  const routeRef = doc(collection(db, 'routes'));
  const orderedStops: RouteStop[] = (stops ?? []).map((s, i) => ({
    ...s,
    order: i,
  }));
  const inviteCode = generateInviteCode();
  await setDoc(routeRef, {
    id: routeRef.id,
    driverId,
    name: name ?? '',
    inviteCode,
    stops: orderedStops,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return routeRef.id;
};

export const getDriverRoute = async (driverId: string): Promise<Route | null> => {
  const q = query(collection(db, 'routes'), where('driverId', '==', driverId), limit(1));
  const snap = await getDocs(q);
  if (snap?.empty) return null;
  const docSnap = snap.docs?.[0];
  if (!docSnap) return null;
  return { id: docSnap.id, ...docSnap.data() } as Route;
};

export const getRouteById = async (routeId: string): Promise<Route | null> => {
  const snap = await getDoc(doc(db, 'routes', routeId));
  if (!snap?.exists?.()) return null;
  return { id: snap.id, ...snap.data() } as Route;
};

export const findRouteByInviteCode = async (code: string): Promise<Route | null> => {
  const q = query(collection(db, 'routes'), where('inviteCode', '==', code), limit(1));
  const snap = await getDocs(q);
  if (snap?.empty) return null;
  const docSnap = snap.docs?.[0];
  if (!docSnap) return null;
  return { id: docSnap.id, ...docSnap.data() } as Route;
};

export const updateRouteStops = async (routeId: string, name: string, stops: RouteStop[]): Promise<void> => {
  await setDoc(doc(db, 'routes', routeId), {
    name,
    stops,
    updatedAt: serverTimestamp(),
  }, { merge: true });
};
