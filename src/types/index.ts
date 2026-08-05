import { Timestamp } from 'firebase/firestore';

export type UserRole = 'driver' | 'passenger';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Timestamp | null;
}

export interface Vehicle {
  driverId: string;
  plate: string;
  model: string;
  capacity: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RouteStop {
  name: string;
  latitude: number;
  longitude: number;
  order: number;
}

export interface Route {
  id: string;
  driverId: string;
  name: string;
  inviteCode: string;
  stops: RouteStop[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Trip {
  id: string;
  driverId: string;
  routeId: string;
  status: 'active' | 'completed';
  currentStopIndex: number;
  startedAt: Timestamp | null;
  completedAt: Timestamp | null;
}

export interface PassengerLink {
  passengerId: string;
  driverId: string;
  routeId: string;
  boardingStopIndex: number | null;
  joinedAt?: Timestamp | null;
}

export interface LiveLocation {
  latitude: number;
  longitude: number;
  heading: number;
  speed: number;
  currentStopIndex: number;
  timestamp: number;
}
