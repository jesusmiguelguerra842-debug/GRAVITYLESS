import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import { doc, setDoc, onSnapshot, getDoc } from 'firebase/firestore';
import { db, isFirebaseReady } from '../firebase';

interface BarberContextValue {
  barberStatus: 'disponible' | 'ocupado';
  setBarberStatus: (status: 'disponible' | 'ocupado') => void;
  toggleBarberStatus: () => void;
  walkInStart: string | null;
}

const BarberContext = createContext<BarberContextValue>({
  barberStatus: 'disponible',
  setBarberStatus: () => {},
  toggleBarberStatus: () => {},
  walkInStart: null,
});

export function useBarber() {
  return useContext(BarberContext);
}

export function BarberProvider({ children }: { children: ReactNode }) {
  const [barberStatus, setBarberStatus] = useState<'disponible' | 'ocupado'>(() => {
    const saved = localStorage.getItem('barberia_status');
    return saved === 'disponible' || saved === 'ocupado' ? saved : 'disponible';
  });

  const [walkInStart, setWalkInStart] = useState<string | null>(() => {
    return localStorage.getItem('barberia_walkin_start');
  });

  const firestoreSyncRef = useRef(false);

  // Sync local state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('barberia_status', barberStatus);
  }, [barberStatus]);

  useEffect(() => {
    if (walkInStart) {
      localStorage.setItem('barberia_walkin_start', walkInStart);
    } else {
      localStorage.removeItem('barberia_walkin_start');
    }
  }, [walkInStart]);

  // Listen to localStorage changes from other tabs
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage) return;
      
      if (event.key === 'barberia_status' && (event.newValue === 'disponible' || event.newValue === 'ocupado')) {
        setBarberStatus(event.newValue);
      }
      
      if (event.key === 'barberia_walkin_start') {
        setWalkInStart(event.newValue);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Real-time listener for Firestore updates
  // This syncs data from other clients and ensures persistence
  useEffect(() => {
    if (!isFirebaseReady || !db) {
      console.warn('Firebase not ready, using localStorage only');
      return;
    }

    console.log('[BarberContext] Setting up Firestore listener...');

    const unsubscribe = onSnapshot(
      doc(db, 'config', 'barberStatus'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { status: 'disponible' | 'ocupado'; walkInStart: string | null };
          console.log('[BarberContext] Firestore data received:', data);
          
          // Only update if this is NOT our own pending write
          if (!firestoreSyncRef.current) {
            setBarberStatus(data.status);
            setWalkInStart(data.walkInStart ?? null);
          } else {
            firestoreSyncRef.current = false;
          }
        } else {
          // Document doesn't exist, initialize it
          console.log('[BarberContext] Document does not exist, initializing...');
          const initialData = {
            status: 'disponible' as const,
            walkInStart: null,
          };
          setDoc(doc(db, 'config', 'barberStatus'), initialData)
            .then(() => console.log('[BarberContext] Document initialized in Firestore'))
            .catch((err) => console.error('[BarberContext] Error initializing document:', err));
        }
      },
      (error) => {
        console.error('[BarberContext] Firestore listener error:', error);
        // Fall back to localStorage
      }
    );

    return () => {
      console.log('[BarberContext] Cleaning up Firestore listener');
      unsubscribe();
    };
  }, []);

  const toggleBarberStatus = useCallback(() => {
    setBarberStatus((prev) => {
      const next = prev === 'disponible' ? 'ocupado' : 'disponible';
      const walkIn = next === 'ocupado' ? new Date().toISOString() : null;

      console.log('[BarberContext] Toggling status from', prev, 'to', next);

      // Update localStorage immediately for instant UI response
      localStorage.setItem('barberia_status', next);
      if (walkIn) {
        localStorage.setItem('barberia_walkin_start', walkIn);
      } else {
        localStorage.removeItem('barberia_walkin_start');
      }
      setWalkInStart(walkIn);

      // Then persist to Firestore in the background
      if (isFirebaseReady && db) {
        firestoreSyncRef.current = true;
        setDoc(doc(db, 'config', 'barberStatus'), { status: next, walkInStart: walkIn })
          .then(() => {
            console.log('[BarberContext] Successfully saved to Firestore:', { status: next, walkInStart: walkIn });
          })
          .catch((err) => {
            console.error('[BarberContext] Error saving to Firestore:', err);
            // Data is still in localStorage, so it's safe
          });
      } else {
        console.log('[BarberContext] Firebase not available, using localStorage only');
      }

      return next;
    });
  }, []);

  return (
    <BarberContext.Provider value={{ barberStatus, setBarberStatus, toggleBarberStatus, walkInStart }}>
      {children}
    </BarberContext.Provider>
  );
}
