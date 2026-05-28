import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';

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

  useEffect(() => {
    localStorage.setItem('barberia_status', barberStatus);
  }, [barberStatus]);

  useEffect(() => {
    if (walkInStart) localStorage.setItem('barberia_walkin_start', walkInStart);
    else localStorage.removeItem('barberia_walkin_start');
  }, [walkInStart]);

  const toggleBarberStatus = useCallback(() => {
    setBarberStatus(prev => {
      const next = prev === 'disponible' ? 'ocupado' : 'disponible';
      if (next === 'ocupado') setWalkInStart(new Date().toISOString());
      else setWalkInStart(null);
      return next;
    });
  }, []);

  return (
    <BarberContext.Provider value={{ barberStatus, setBarberStatus, toggleBarberStatus, walkInStart }}>
      {children}
    </BarberContext.Provider>
  );
}
