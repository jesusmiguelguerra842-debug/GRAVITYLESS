import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, X } from 'lucide-react';
import { useToast } from './context/ToastContext';
import { useBarber } from './context/BarberContext';
import { useBooking } from './context/BookingContext';

import ImmersiveBackground from './components/ImmersiveBackground';
import AdminProducts from './components/admin/AdminProducts';
import AdminAccounting from './components/admin/AdminAccounting';
import AdminResults from './components/admin/AdminResults';
import ClientResults from './components/client/ClientResults';
import { type BookingSlot } from './types';
import { playNotificationSound, vibrate } from './utils/sound';
import { startRealtimeSync, resetAllData, saveService, deleteService, subscribeServices, getServices } from './services/db';
import { useAccounting } from './hooks/useRealtime';
import AppNavbar from './components/AppNavbar';
import AdminPinModal from './components/AdminPinModal';
import HeroSection from './components/client/HeroSection';
import ServicesSection from './components/client/ServicesSection';
import BarberBanner from './components/client/BarberBanner';
import BookingSection from './components/client/BookingSection';
import RitualSection from './components/client/RitualSection';
import AdminDashboard from './components/admin/AdminDashboard';
import AdminSchedule from './components/admin/AdminSchedule';
import ServicesEditor from './components/admin/ServicesEditor';
import BottomNav from './components/BottomNav';
import AppFooter from './components/AppFooter';
import FABs from './components/FABs';

export default function App() {
  const { showToast } = useToast();
  const { barberStatus, toggleBarberStatus } = useBarber();
  const accountingRecords = useAccounting();
  const { calendarDays, bookingSlots, setBookingSlots, services, setServices, selectedService, setSelectedService, selectedDayNum, setSelectedDayNum, currentTimeLabel, todayDayNum, todayDayLabel, currentDayLabel, filteredSlots, todayAppointments, clientName, setClientName, clientPhone, setClientPhone, activeClientSlot, setActiveClientSlot, bookingStep, setBookingStep, sendWhatsApp } = useBooking();

  const [activeTab, setActiveTab] = useState<'client' | 'admin'>(() => localStorage.getItem('barberia_activeTab') === 'admin' ? 'admin' : 'client');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => localStorage.getItem('barberia_admin_auth') === 'true');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminAccessRequested, setAdminAccessRequested] = useState(false);
  const [adminAccessError, setAdminAccessError] = useState<string | null>(null);
  const ADMIN_PIN = '1234';
  const [adminSubTab, setAdminSubTab] = useState<'dashboard' | 'turnos' | 'servicios' | 'products' | 'accounting' | 'results'>('dashboard');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const editingServicesRef = useRef(false);
  const servicesDebounceRef = useRef<ReturnType<typeof setTimeout>>();
  const uniqueViewers = 0;

  useEffect(() => { localStorage.setItem('barberia_activeTab', activeTab); }, [activeTab]);
  useEffect(() => { localStorage.setItem('barberia_admin_auth', String(isAdminAuthenticated)); }, [isAdminAuthenticated]);

  const debouncedSaveService = useCallback((service: any) => {
    if (servicesDebounceRef.current) clearTimeout(servicesDebounceRef.current);
    servicesDebounceRef.current = setTimeout(() => saveService(service), 400);
  }, []);

  useEffect(() => {
    startRealtimeSync();
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  }, []);

  useEffect(() => {
    const unsub = subscribeServices(() => {
      if (editingServicesRef.current) return;
      setServices(getServices());
    });
    return unsub;
  }, []);

  const prevPendingIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isAdminAuthenticated) return;
    const currPending = filteredSlots.filter(s => s.status === 'pending');
    const currIds = new Set(currPending.map(s => s.id));
    const prevIds = prevPendingIdsRef.current;
    const newSlots = currPending.filter(s => !prevIds.has(s.id));
    if (newSlots.length > 0) {
      try { const ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch {}
      if (soundEnabled) playNotificationSound();
      if ('Notification' in window && Notification.permission === 'granted') {
        newSlots.forEach(slot => new Notification('Barbería SARIAS - Nueva reserva', { body: `${slot.client} solicitó ${slot.service} a las ${slot.time}`, icon: '/favicon.ico' }));
      }
      const WHATSAPP_BARBER = import.meta.env.VITE_WHATSAPP_BARBER as string || '34123456789';
      newSlots.forEach(slot => sendWhatsApp(WHATSAPP_BARBER, `🔴 *Confirmacion Pendiente*\n\nCliente: ${slot.client}\nServicio: ${slot.service}\nHorario: ${slot.time}\nTelefono: ${slot.phone || 'No disponible'}\n\nRevisa el panel de administracion para aceptar o rechazar.`));
    }
    prevPendingIdsRef.current = currIds;
  }, [filteredSlots, soundEnabled, isAdminAuthenticated, activeTab, sendWhatsApp]);

  useEffect(() => { if (focusMode) setAdminSubTab('turnos'); }, [focusMode]);
  useEffect(() => { if (adminSubTab !== 'servicios') editingServicesRef.current = false; }, [adminSubTab]);

  const handleSetActiveTab = useCallback((tab: 'client' | 'admin') => {
    setActiveTab(tab);
    if (tab === 'client') setBookingStep(1);
    setIsMobileMenuOpen(false);
  }, [setBookingStep]);

  const handleRequestAdminPanel = () => {
    setIsMobileMenuOpen(false);
    if (isAdminAuthenticated) { setActiveTab('admin'); return; }
    setAdminAccessRequested(true);
    setAdminAccessError(null);
  };

  const handleConfirmAdminPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPinInput.trim() === ADMIN_PIN) {
      setIsAdminAuthenticated(true);
      setAdminAccessRequested(false);
      setActiveTab('admin');
      setAdminPinInput('');
      setAdminAccessError(null);
      showToast('PIN correcto. Bienvenido al panel de barbería.');
      return;
    }
    setAdminAccessError('PIN incorrecto. Intenta otra vez.');
  };

  const { netBalance, appointmentsCount, cutsCount, beardsCount, comboCount, totalExpenses, totalIncome, thisMonthExpenses, topServiceName, topServiceCount } = useMemo(() => {
    const occupied = bookingSlots.filter(s => s.status === 'occupied');
    const pending = bookingSlots.filter(s => s.status === 'pending');
    let balance = 0, cuts = 0, beards = 0, combos = 0;
    const serviceCount: Record<string, number> = {};
    [...occupied, ...pending].forEach(slot => {
      const service = services.find(s => slot.service.includes(s.name));
      if (service) balance += service.price;
      if (slot.service.includes('Corte')) cuts += 1;
      else if (slot.service.includes('Barba')) beards += 1;
      else combos += 1;
      serviceCount[slot.service || 'Sin especificar'] = (serviceCount[slot.service || 'Sin especificar'] || 0) + 1;
    });
    let topName = 'Sin servicios', topCount = 0;
    for (const [name, count] of Object.entries(serviceCount)) {
      if (count > topCount) { topName = name; topCount = count; }
    }
    const income = accountingRecords.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0);
    const expenses = accountingRecords.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthExpenses = accountingRecords.filter(r => r.type === 'expense' && r.date.startsWith(thisMonth)).reduce((s, r) => s + r.amount, 0);
    return { netBalance: balance, appointmentsCount: occupied.length + pending.length, cutsCount: cuts, beardsCount: beards, comboCount: combos, totalIncome: income, totalExpenses: expenses, thisMonthExpenses: monthExpenses, topServiceName: topName, topServiceCount: topCount };
  }, [bookingSlots, services, accountingRecords]);

  const handleRegisterWalkIn = () => {
    const wasDisponible = barberStatus === 'disponible';
    toggleBarberStatus();
    showToast(wasDisponible ? 'Atendiendo a un cliente presencial. Estado reflejado en clientes.' : 'Atención finalizada. Barbero disponible.');
  };

  const handleToggleAdminSlot = (slotId: string) => {
    setBookingSlots(prev => prev.map(slot => {
      if (slot.id !== slotId) return slot;
      if (slot.status === 'available') return { ...slot, status: 'occupied', client: 'Reserva Manual', service: services[0]?.name || 'Servicio' };
      if (slot.status === 'pending') { showToast(`Cita de ${slot.client} confirmada.`); return { ...slot, status: 'occupied' }; }
      return { ...slot, status: 'available', client: '', service: '', phone: '', source: undefined };
    }));
  };

  const handleAcceptAppointment = (slot: BookingSlot) => {
    setBookingSlots(prev => prev.map(s => s.id === slot.id ? { ...s, status: 'occupied' } : s));
    sendWhatsApp(slot.phone || '', `¡Hola ${slot.client}! Tu cita para ${slot.service} hoy a las ${slot.time} ha sido CONFIRMADA. Te esperamos en Barbería SARIAS.`);
    showToast(`Cita de ${slot.client} confirmada.`);
  };

  const handleRejectAppointment = (slot: BookingSlot) => {
    setBookingSlots(prev => prev.map(s => s.id === slot.id ? { ...s, status: 'available', client: '', service: '', phone: '', source: undefined, date: s.date, time: s.time, id: s.id } : s));
    showToast(`Cita de ${slot.client} rechazada y horario liberado.`);
  };

  const handleSendReminder = (slot: BookingSlot) => {
    const WHATSAPP_BARBER = import.meta.env.VITE_WHATSAPP_BARBER as string || '34123456789';
    sendWhatsApp(slot.phone || '', `Recordatorio: ${slot.client}, tienes una cita en Barbería SARIAS hoy a las ${slot.time} para ${slot.service}. ¡Te esperamos!`);
    sendWhatsApp(WHATSAPP_BARBER, `Recordatorio enviado a ${slot.client} para ${slot.service} a las ${slot.time}. Reconfirma la cita desde el panel.`);
    showToast(`Recordatorio enviado a ${slot.client}.`);
  };

  const handleServiceFieldChange = (serviceId: string, field: string, value: string | number) => {
    editingServicesRef.current = true;
    setServices(prev => {
      const next = prev.map((s: any) => s.id === serviceId ? { ...s, [field]: value } : s);
      const changed = next.find((s: any) => s.id === serviceId);
      if (changed) debouncedSaveService(changed);
      return next;
    });
  };

  const handleAddService = () => {
    editingServicesRef.current = true;
    setServices(prev => {
      const newService = { id: `service-${Date.now()}`, name: 'Nuevo servicio', price: 0, iconName: 'scissors', description: 'Descripción editable del servicio.', duration: '30 Minutos', accent: 'Detalle adicional', popular: false };
      saveService(newService);
      return [...prev, newService];
    });
  };

  const handleRemoveService = (serviceId: string) => {
    setServices(prev => prev.filter(s => s.id !== serviceId));
    deleteService(serviceId);
  };

  const sentReminders = useRef(new Set<string>());

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const nowTotal = now.getHours() * 60 + now.getMinutes();
      const WHATSAPP_BARBER = import.meta.env.VITE_WHATSAPP_BARBER as string || '34123456789';
      bookingSlots.forEach(slot => {
        if (slot.status !== 'occupied' || slot.date !== todayDayNum || !slot.phone) return;
        const [time, period] = slot.time.split(' ');
        let [h, m] = time.split(':').map(Number);
        if (period === 'PM' && h !== 12) h += 12;
        if (period === 'AM' && h === 12) h = 0;
        if (h * 60 + m - nowTotal !== 30 || sentReminders.current.has(slot.id)) return;
        sentReminders.current.add(slot.id);
        sendWhatsApp(slot.phone, `Recordatorio: ${slot.client}, tienes una cita en Barbería SARIAS hoy a las ${slot.time} para ${slot.service}. ¡Te esperamos!`);
        sendWhatsApp(WHATSAPP_BARBER, `Recordatorio automático: ${slot.client} tiene cita a las ${slot.time} para ${slot.service}. Reconfirma desde el panel.`);
        showToast(`Recordatorio enviado a ${slot.client}.`);
        if (Notification.permission === 'granted') new Notification('Barbería SARIAS - Recordatorio', { body: `${slot.client} tiene cita a las ${slot.time} para ${slot.service}` });
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [bookingSlots, todayDayNum]);

  const scrollToBooking = () => { document.getElementById('booking-section')?.scrollIntoView({ behavior: 'smooth' }); };

  const handleSelectService = useCallback((service: any) => {
    setSelectedService(service);
    scrollToBooking();
    vibrate(10);
    showToast(`Seleccionado: ${service.name}. Elige el día y la hora abajo.`);
  }, [setSelectedService, showToast]);

  const handleToggleSound = useCallback(() => setSoundEnabled(p => !p), []);
  const handleToggleFocus = useCallback(() => setFocusMode(p => !p), []);
  const handleResetAllData = useCallback(async () => {
    if (window.confirm('¿Estás seguro? Se borrarán TODOS los datos. Esta acción no se puede deshacer.')) {
      await resetAllData();
      window.location.reload();
    }
  }, []);

  function renderTodayAppointments() {
    if (todayAppointments.length === 0) return (<div className="text-center py-16 text-slate-500"><p className="text-sm italic">No hay citas agendadas para hoy.</p><p className="text-xs mt-2 text-slate-600">Los clientes pueden reservar desde el Portal Cliente.</p></div>);
    return (
      <div className="space-y-3">{todayAppointments.map(slot => (
        <div key={slot.id} className={`p-4 rounded-xl border transition-all duration-300 ${slot.status === 'pending' ? 'bg-yellow-500/[0.04] border-yellow-500/20' : 'bg-[#0f172a]/60 border-white/5'}`}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="font-mono text-sm font-bold text-slate-400 w-16">{slot.time}</div>
              <div className="h-8 w-[1px] bg-white/10"></div>
              <div>
                <p className="text-sm font-semibold text-white">{slot.client}</p>
                <p className="text-[10px] text-slate-500">{slot.service}</p>
                <div className="flex flex-wrap gap-2 mt-1">
                  <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded font-bold tracking-wider ${slot.status === 'pending' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' : 'bg-green-500/10 text-green-400 border border-green-500/20'}`}>{slot.status === 'pending' ? 'Pendiente' : 'Confirmada'}</span>
                  {slot.source && <span className="text-[9px] font-mono uppercase text-slate-500 bg-slate-800/50 px-2 py-0.5 rounded border border-slate-700/50">{slot.source === 'whatsapp' ? 'WhatsApp' : slot.source === 'walk-in' ? 'Presencial' : 'Sistema'}</span>}
                  {slot.phone && <span className="text-[9px] font-mono text-slate-500">{slot.phone}</span>}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-start gap-1.5 shrink-0">{
              slot.status === 'pending' ? (
                <><button onClick={() => handleAcceptAppointment(slot)} className="text-[9px] font-mono uppercase px-3 py-2 rounded-lg border font-bold tracking-wider transition-all cursor-pointer bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20">Aceptar</button><button onClick={() => handleRejectAppointment(slot)} className="text-[9px] font-mono uppercase px-3 py-2 rounded-lg border font-bold tracking-wider transition-all cursor-pointer bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/20">Rechazar</button></>
              ) : (
                <button onClick={() => handleSendReminder(slot)} className="text-[9px] font-mono uppercase px-3 py-2 rounded-lg border font-bold tracking-wider transition-all cursor-pointer bg-cyan-500/10 text-cyan-400 border-cyan-500/20 hover:bg-cyan-500/20">Recordar</button>
              )
            }</div>
          </div>
        </div>
      ))}</div>
    );
  }

  const todayAppointmentsNode = renderTodayAppointments();

  const adminSubTabs = ['dashboard', 'turnos', 'servicios', 'products', 'accounting', 'results'] as const;
  const subTabLabels: Record<string, string> = { dashboard: 'Panel Principal', turnos: 'Turnos', servicios: 'Servicios', products: 'Productos', accounting: 'Contabilidad', results: 'Resultados' };

  return (
    <>
      <ImmersiveBackground />
      <div className="immersive-bg text-slate-100 min-h-screen font-sans flex flex-col justify-between overflow-x-hidden pb-16 md:pb-0 relative">
        <AppNavbar activeTab={activeTab} isAdminAuthenticated={isAdminAuthenticated} isMobileMenuOpen={isMobileMenuOpen} onToggleMobileMenu={() => setIsMobileMenuOpen(p => !p)} onSetActiveTab={handleSetActiveTab} onRequestAdminPanel={handleRequestAdminPanel} onScrollToBooking={scrollToBooking} />
        <AdminPinModal isOpen={adminAccessRequested} pinInput={adminPinInput} error={adminAccessError} onPinChange={setAdminPinInput} onSubmit={handleConfirmAdminPin} onClose={() => { setAdminAccessRequested(false); setAdminAccessError(null); setAdminPinInput(''); }} />
        <main className="flex-grow">
          {activeTab === 'client' ? (
            <div className="animate-fade-in">
              <HeroSection uniqueViewers={uniqueViewers} onScrollToBooking={scrollToBooking} />
              <ServicesSection services={services} selectedService={selectedService} onSelectService={handleSelectService} onScrollToBooking={scrollToBooking} />
              <BarberBanner barberStatus={barberStatus} />
              <ClientResults />
              <BookingSection selectedService={selectedService} barberStatus={barberStatus} onRequestAdminPanel={handleRequestAdminPanel} />
              <RitualSection />
            </div>
          ) : (
            <div className="animate-fade-in py-6 px-3 sm:py-8 sm:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-8 overflow-x-hidden">
              <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/[0.01] p-6 rounded-2xl border border-white/5">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-cyan-400">ACCESO SOLO BARBERO</span>
                  <h1 className="font-serif text-3xl font-bold text-white tracking-tight">Panel del Barbero</h1>
                  <p className="text-xs text-slate-450 leading-relaxed font-light">Acceso exclusivo para el barbero. Verifica el día, la hora actual y administra los turnos rápidos en el local.</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <span className="text-[10px] uppercase tracking-widest font-semibold text-cyan-400 bg-white/5 px-3 py-2 rounded-xl border border-cyan-500/15">{currentDayLabel}</span>
                    <span className="text-[10px] uppercase tracking-widest font-semibold text-slate-300 bg-slate-900/70 px-3 py-2 rounded-xl border border-slate-800">Hora actual: {currentTimeLabel}</span>
                  </div>
                </div>
                <button onClick={handleRegisterWalkIn} className={`font-bold text-xs px-5 py-3 rounded-xl tracking-wider uppercase flex items-center gap-2 shadow-lg cursor-pointer ${barberStatus === 'ocupado' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 hover:bg-rose-500/30' : 'bg-[#38bdf8] text-[#020617] hover:opacity-90 shadow-[#38bdf8]/15'}`}>{barberStatus === 'ocupado' ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}{barberStatus === 'ocupado' ? 'Finalizar atención' : 'Iniciar atención'}</button>
                <button onClick={() => { setActiveTab('client'); setIsAdminAuthenticated(false); setAdminPinInput(''); }} className="font-bold text-xs px-4 py-3 rounded-xl tracking-wider uppercase flex items-center gap-2 transition-all bg-slate-800/50 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-white/5 hover:border-rose-500/20">Salir</button>
              </header>
              <div className="flex gap-1 overflow-x-auto bg-[#0f172a]/60 p-1.5 sm:p-2 rounded-2xl border border-white/5 custom-scrollbar -mx-3 sm:mx-0 px-3 sm:px-0">{adminSubTabs.map(tab => (
                <button key={tab} onClick={() => setAdminSubTab(tab)} className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold tracking-wider transition-all ${adminSubTab === tab ? 'bg-cyan-400 text-[#020617] shadow-lg shadow-cyan-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>{subTabLabels[tab]}</button>
              ))}</div>
              <AnimatePresence mode="wait">
                {adminSubTab === 'dashboard' && <AdminDashboard barberStatus={barberStatus} toggleBarberStatus={toggleBarberStatus} netBalance={netBalance} appointmentsCount={appointmentsCount} cutsCount={cutsCount} beardsCount={beardsCount} comboCount={comboCount} totalIncome={totalIncome} totalExpenses={totalExpenses} thisMonthExpenses={thisMonthExpenses} currentTimeLabel={currentTimeLabel} todayDayLabel={todayDayLabel} todayDayNum={todayDayNum} soundEnabled={soundEnabled} focusMode={focusMode} onToggleSound={handleToggleSound} onToggleFocus={handleToggleFocus} onResetAllData={handleResetAllData} renderTodayAppointments={todayAppointmentsNode} calendarDays={calendarDays} />}
                {adminSubTab === 'turnos' && <AdminSchedule calendarDays={calendarDays} selectedDayNum={selectedDayNum} onSelectDay={setSelectedDayNum} filteredSlots={filteredSlots} onToggleSlot={handleToggleAdminSlot} appointmentsCount={appointmentsCount} totalExpenses={totalExpenses} thisMonthExpenses={thisMonthExpenses} totalIncome={totalIncome} comboCount={comboCount} cutsCount={cutsCount} beardsCount={beardsCount} currentTimeLabel={currentTimeLabel} topServiceName={topServiceName} topServiceCount={topServiceCount} />}
                {adminSubTab === 'servicios' && <ServicesEditor services={services} onServiceFieldChange={handleServiceFieldChange} onAddService={handleAddService} onRemoveService={handleRemoveService} />}
                {adminSubTab === 'products' && <motion.div key="products" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}><div className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80"><AdminProducts /></div></motion.div>}
                {adminSubTab === 'accounting' && <motion.div key="accounting" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}><div className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80"><AdminAccounting /></div></motion.div>}
                {adminSubTab === 'results' && <motion.div key="results" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}><div className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80"><AdminResults /></div></motion.div>}
              </AnimatePresence>
            </div>
          )}
        </main>
        <FABs activeTab={activeTab} barberStatus={barberStatus} onRegisterWalkIn={handleRegisterWalkIn} onSendWhatsApp={() => sendWhatsApp('573182305080', 'Hola, quisiera comunicarme con el barbero de Barbería SARIAS.')} />
        <BottomNav activeTab={activeTab} onSetActiveTab={handleSetActiveTab} onRequestAdminPanel={handleRequestAdminPanel} />
        <AppFooter />
      </div>
    </>
  );
}
