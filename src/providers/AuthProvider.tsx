import React, { useEffect, ReactNode } from 'react';
import { useAuthStore } from '../stores/authStore';
import { subscribeToAuth, getUserProfile } from '../services/authService';

interface Props {
  children: ReactNode;
}

export const AuthProvider: React.FC<Props> = ({ children }) => {
  const setUser = useAuthStore((s) => s.setUser);
  const setUserProfile = useAuthStore((s) => s.setUserProfile);
  const setLoading = useAuthStore((s) => s.setLoading);

  useEffect(() => {
    const unsub = subscribeToAuth(async (firebaseUser) => {
      try {
        if (firebaseUser) {
          setUser(firebaseUser);
          const profile = await getUserProfile(firebaseUser.uid);
          setUserProfile(profile);
        } else {
          setUser(null);
          setUserProfile(null);
        }
      } catch (err) {
        console.error('Auth state error:', err);
        setUser(null);
        setUserProfile(null);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub?.();
  }, [setUser, setUserProfile, setLoading]);

  return <>{children}</>;
};
