import { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef, type ReactNode, type FormEvent } from 'react';
import { type BookingSlot } from '../types';
import { PREMIUM_SERVICES, getCalendarDays, getInitialSlots, DATA_VERSION } from '../data';
import { saveSlots, subscribeSlots, getSlots } from '../services/db';

interface BookingContextValue {
  calendarDays: ReturnType<typeof getCalendarDays>;
  bookingSlots: BookingSlot[];
  setBookingSlots: (slots: BookingSlot[]) => void;
  updateSlot: (id: string, updates: Partial<BookingSlot>) => void;
  services: any[];
  setServices: (services: any[]) => void;
  selectedService: any;
  setSelectedService: (service: any) => void;
  selectedDayNum: string;
  setSelectedDayNum: (day: string) => void;
  currentTimeLabel: string;
  todayDayNum: string;
  todayDayLabel: string;
  currentDayLabel: string;
  filteredSlots: BookingSlot[];
  todayAppointments: BookingSlot[];
  clientName: string;
  setClientName: (name: string) => void;
  clientPhone: string;
  setClientPhone: (phone: string) => void;
  activeClientSlot: BookingSlot | null;
  setActiveClientSlot: (slot: BookingSlot | null) => void;
  bookingStep: 1 | 2 | 3;
  setBookingStep: (step: 1 | 2 | 3) => void;
  handleClientSelectSlot: (slot: BookingSlot) => void;
  handleConfirmReservation: (e: FormEvent) => void;
  handleSendWhatsAppBooking: (e: FormEvent) => void;
  sendWhatsApp: (phone: string, message: string) => void;
}

const BookingContext = createContext<BookingContextValue>(null!);

export function useBooking() {
  return useContext(BookingContext);
}

function getPersistedServices() {
  const saved = localStorage.getItem('barberia_services');
  return saved ? JSON.parse(saved) : PREMIUM_SERVICES;
}

function getPersistedSelectedService(services: any[]) {
  const saved = localStorage.getItem('selected_service');
  if (saved) {
    const parsed = JSON.parse(saved);
    const match = services.find((s: any) => s.id === parsed.id);
    if (match) return match;
  }
  return services[0] || PREMIUM_SERVICES[0];
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const [calendarDays] = useState(() => {
    const storedVersion = localStorage.getItem('barberia_data_version');
    if (storedVersion !== DATA_VERSION) {
      const keysToKeep = ['barberia_data_version', 'barberia_status', 'barberia_walkin_start'];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && !keysToKeep.includes(key)) {
          localStorage.removeItem(key);
        }
      }
      localStorage.setItem('barberia_data_version', DATA_VERSION);
    }
    return getCalendarDays();
  });

  const [bookingSlots, setBookingSlots] = useState<BookingSlot[]>(() => {
    const saved = localStorage.getItem('gentry_slots');
    return saved ? JSON.parse(saved) : getInitialSlots(calendarDays);
  });

  const [services, setServices] = useState<any[]>(getPersistedServices);
  const [selectedService, setSelectedService] = useState<any>(() => {
    return getPersistedSelectedService(getPersistedServices());
  });
  const [selectedDayNum, setSelectedDayNum] = useState<string>(() => calendarDays[0]?.dayNum || '');

  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeClientSlot, setActiveClientSlot] = useState<BookingSlot | null>(null);
  const [bookingStep, setBookingStep] = useState<1 | 2 | 3>(1);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');

  const prevSlotsRef = useRef(bookingSlots);
  const syncingRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const prev = prevSlotsRef.current;
    localStorage.setItem('gentry_slots', JSON.stringify(bookingSlots));

    const changed = bookingSlots.some(
      (s, i) => i >= prev.length || s.id !== prev[i].id || JSON.stringify(s) !== JSON.stringify(prev[i])
    );
    
    if (changed && !syncingRef.current) {
      // Clear existing timer
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      
      // Debounce Firestore save to avoid rapid updates
      debounceTimerRef.current = setTimeout(async () => {
        syncingRef.current = true;
        try {
          await saveSlots(bookingSlots);
          console.log('[BookingContext] Slots saved to Firestore:', bookingSlots);
        } catch (err) {
          console.error('[BookingContext] Error saving slots:', err);
        } finally {
          syncingRef.current = false;
        }
      }, 300); // Wait 300ms before saving to batch changes
    }
    
    prevSlotsRef.current = bookingSlots;
  }, [bookingSlots]);

  useEffect(() => {
    const unsub = subscribeSlots(() => {
      const stored = getSlots();
      const current = prevSlotsRef.current;
      
      // Only update if data is actually different and not currently syncing
      if (JSON.stringify(stored) !== JSON.stringify(current) && !syncingRef.current) {
        console.log('[BookingContext] Slots synced from Firestore:', stored);
        syncingRef.current = true;
        setBookingSlots(stored);
        syncingRef.current = false;
      }
    });
    
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      unsub();
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('barberia_services', JSON.stringify(services));
  }, [services]);

  useEffect(() => {
    localStorage.setItem('selected_service', JSON.stringify(selectedService));
  }, [selectedService]);

  useEffect(() => {
    const matched = services.find((s: any) => s.id === selectedService?.id);
    if (!matched) setSelectedService(services[0] || selectedService);
  }, [services, selectedService]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  const updateSlot = useCallback((id: string, updates: Partial<BookingSlot>) => {
    setBookingSlots(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  }, []);

  const currentTimeLabel = useMemo(
    () => currentTime.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
    [currentTime]
  );

  const currentDayLabel = useMemo(
    () => calendarDays.find(d => d.dayNum === selectedDayNum)?.fullDate || '',
    [selectedDayNum, calendarDays]
  );

  const filteredSlots = useMemo(
    () => bookingSlots.filter(s => s.date === selectedDayNum),
    [bookingSlots, selectedDayNum]
  );

  const todayDayNum = useMemo(() => calendarDays[0]?.dayNum || '', [calendarDays]);
  const todayDayLabel = useMemo(
    () => calendarDays.find(d => d.dayNum === todayDayNum)?.fullDate || '',
    [todayDayNum, calendarDays]
  );

  const todayAppointments = useMemo(
    () => bookingSlots
      .filter(s => s.date === todayDayNum && (s.status === 'pending' || s.status === 'occupied'))
      .sort((a, b) => a.time.localeCompare(b.time)),
    [bookingSlots, todayDayNum]
  );

  const handleClientSelectSlot = useCallback((slot: BookingSlot) => {
    if (slot.status !== 'available') return;
    setActiveClientSlot(slot);
    setBookingStep(2);
  }, []);

  const sendWhatsApp = useCallback((phone: string, message: string) => {
    const url = `https://wa.me/${phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  }, []);

  const handleConfirmReservation = useCallback((e: FormEvent) => {
    e.preventDefault();
    if (!activeClientSlot || !clientName.trim()) return;
    setBookingSlots(prev =>
      prev.map(s =>
        s.id === activeClientSlot.id
          ? { ...s, status: 'pending', client: clientName.trim(), phone: clientPhone || undefined, service: selectedService?.name || '', source: 'web' as const }
          : s
      )
    );
    setBookingStep(3);
  }, [activeClientSlot, clientName, clientPhone, selectedService]);

  const handleSendWhatsAppBooking = useCallback((e: FormEvent) => {
    e.preventDefault();
    if (!activeClientSlot || !clientName.trim()) return;
    const message = `Hola, soy ${clientName.trim()} y quiero reservar el turno del *${currentDayLabel}* a las *${activeClientSlot.time}* para el servicio *${selectedService?.name || ''}*.`;
    sendWhatsApp(import.meta.env.VITE_WHATSAPP_BARBER as string || '34123456789', message);
    setBookingSlots(prev =>
      prev.map(s =>
        s.id === activeClientSlot.id
          ? { ...s, status: 'pending', client: clientName.trim(), phone: clientPhone || undefined, service: selectedService?.name || '', source: 'whatsapp' as const }
          : s
      )
    );
    setBookingStep(3);
  }, [activeClientSlot, clientName, clientPhone, selectedService, currentDayLabel, sendWhatsApp]);

  const value = useMemo(() => ({
    calendarDays, bookingSlots, setBookingSlots, updateSlot,
    services, setServices, selectedService, setSelectedService,
    selectedDayNum, setSelectedDayNum,
    currentTimeLabel, todayDayNum, todayDayLabel, currentDayLabel,
    filteredSlots, todayAppointments,
    clientName, setClientName, clientPhone, setClientPhone,
    activeClientSlot, setActiveClientSlot,
    bookingStep, setBookingStep,
    handleClientSelectSlot, handleConfirmReservation, handleSendWhatsAppBooking, sendWhatsApp,
  }), [
    calendarDays, bookingSlots, services, selectedService,
    selectedDayNum, currentTimeLabel, todayDayNum, todayDayLabel, currentDayLabel,
    filteredSlots, todayAppointments,
    clientName, clientPhone, activeClientSlot, bookingStep,
    handleClientSelectSlot, handleConfirmReservation, handleSendWhatsAppBooking, sendWhatsApp, updateSlot,
  ]);

  return (
    <BookingContext.Provider value={value}>
      {children}
    </BookingContext.Provider>
  );
}
