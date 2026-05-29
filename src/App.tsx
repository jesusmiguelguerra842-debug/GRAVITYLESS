/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  Scissors,
  User,
  Calendar,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  Phone,
  ArrowLeft,
  Award,
  Shield,
  Plus,
  Menu,
  Coffee,
  Check,
  Smartphone,
  Sparkles,
  ChevronRight,
  X,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from './context/ToastContext';
import { useBarber } from './context/BarberContext';
import { useBooking } from './context/BookingContext';
import AnimatedCounter from './components/AnimatedCounter';
import StatsDashboard from './components/StatsDashboard';
import {
  CanHoverElement,
  CanGrowElement,
  useCursorPresences,
} from '@playhtml/react';
import AdminProducts from './components/admin/AdminProducts';
import AdminAccounting from './components/admin/AdminAccounting';
import AdminResults from './components/admin/AdminResults';
import ClientResults from './components/client/ClientResults';
import { type BookingSlot } from './types';
import { playNotificationSound, vibrate } from './utils/sound';
import { startRealtimeSync, resetAllData, saveService, deleteService, subscribeServices, getServices } from './services/db';
import { useAccounting } from './hooks/useRealtime';

export default function App() {
  const { showToast } = useToast();
  const { barberStatus, toggleBarberStatus } = useBarber();
  const accountingRecords = useAccounting();
  const {
    calendarDays,
    bookingSlots, setBookingSlots,
    services, setServices,
    selectedService, setSelectedService,
    selectedDayNum, setSelectedDayNum,
    currentTimeLabel,
    todayDayNum, todayDayLabel, currentDayLabel,
    filteredSlots, todayAppointments,
    clientName, setClientName,
    clientPhone, setClientPhone,
    activeClientSlot, setActiveClientSlot,
    bookingStep, setBookingStep,
    sendWhatsApp,
  } = useBooking();

  const [activeTab, setActiveTab] = useState<'client' | 'admin'>(() => {
    const saved = localStorage.getItem('barberia_activeTab');
    return saved === 'admin' ? 'admin' : 'client';
  });
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => {
    return localStorage.getItem('barberia_admin_auth') === 'true';
  });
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
  const cursorPresences = useCursorPresences();
  const uniqueViewers = cursorPresences.size;

  useEffect(() => {
    localStorage.setItem('barberia_activeTab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem('barberia_admin_auth', String(isAdminAuthenticated));
  }, [isAdminAuthenticated]);

  const debouncedSaveService = useCallback((service: any) => {
    if (servicesDebounceRef.current) clearTimeout(servicesDebounceRef.current);
    servicesDebounceRef.current = setTimeout(() => saveService(service), 400);
  }, []);

  useEffect(() => {
    startRealtimeSync();
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Sync services from Firestore to BookingContext (skip while admin is editing)
  useEffect(() => {
    const unsub = subscribeServices(() => {
      if (editingServicesRef.current) return;
      const remote = getServices();
      setServices(remote);
    });
    return unsub;
  }, []);

  // Notification + WhatsApp barber when new pending slot arrives
  const prevPendingIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isAdminAuthenticated) return;

    const currPending = filteredSlots.filter(s => s.status === 'pending');
    const currIds = new Set(currPending.map(s => s.id));
    const prevIds = prevPendingIdsRef.current;

    const newSlots = currPending.filter(s => !prevIds.has(s.id));

    if (newSlots.length > 0) {
      // Resume AudioContext if suspended
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
      } catch {}

      // Sound
      if (soundEnabled) playNotificationSound();

      // Browser notification
      if ('Notification' in window && Notification.permission === 'granted') {
        newSlots.forEach(slot => {
          new Notification('Barbería SARIAS - Nueva reserva', {
            body: `${slot.client} solicitó ${slot.service} a las ${slot.time}`,
            icon: '/favicon.ico',
          });
        });
      }

      // WhatsApp to barber
      newSlots.forEach(slot => {
        const msg = `🔴 *Confirmacion Pendiente*\n\nCliente: ${slot.client}\nServicio: ${slot.service}\nHorario: ${slot.time}\nTelefono: ${slot.phone || 'No disponible'}\n\nRevisa el panel de administracion para aceptar o rechazar.`;
        sendWhatsApp(WHATSAPP_BARBER, msg);
      });
    }

    prevPendingIdsRef.current = currIds;
  }, [filteredSlots, soundEnabled, isAdminAuthenticated, activeTab, sendWhatsApp]);

  useEffect(() => {
    if (focusMode) {
      setAdminSubTab('turnos');
    }
  }, [focusMode]);

  useEffect(() => {
    if (adminSubTab !== 'servicios') {
      editingServicesRef.current = false;
    }
  }, [adminSubTab]);

  const handleRequestAdminPanel = () => {
    setIsMobileMenuOpen(false);
    if (isAdminAuthenticated) {
      setActiveTab('admin');
      return;
    }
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

  const handleAdminLogout = () => {
    setIsAdminAuthenticated(false);
    setActiveTab('client');
    showToast('Cierre de sesión del panel de barbería.');
  };

  // Compute Metrics dynamically based on state
  const { netBalance, appointmentsCount, cutsCount, beardsCount, comboCount, totalExpenses, totalIncome, thisMonthExpenses, topServiceName, topServiceCount } = useMemo(() => {
    const occupied = bookingSlots.filter((slot) => slot.status === 'occupied');
    const pending = bookingSlots.filter((slot) => slot.status === 'pending');

    let balance = 0;
    let cuts = 0;
    let beards = 0;
    let combos = 0;

    const serviceCount: Record<string, number> = {};

    [...occupied, ...pending].forEach((slot) => {
      const service = services.find((s) => slot.service.includes(s.name));
      if (service) balance += service.price;

      if (slot.service.includes('Corte')) {
        cuts += 1;
      } else if (slot.service.includes('Barba')) {
        beards += 1;
      } else {
        combos += 1;
      }

      const name = slot.service || 'Sin especificar';
      serviceCount[name] = (serviceCount[name] || 0) + 1;
    });

    let topName = 'Sin servicios';
    let topCount = 0;
    for (const [name, count] of Object.entries(serviceCount)) {
      if (count > topCount) { topName = name; topCount = count; }
    }

    const income = accountingRecords.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0);
    const expenses = accountingRecords.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthExpenses = accountingRecords
      .filter(r => r.type === 'expense' && r.date.startsWith(thisMonth))
      .reduce((s, r) => s + r.amount, 0);

    return {
      netBalance: balance,
      appointmentsCount: occupied.length + pending.length,
      cutsCount: cuts,
      beardsCount: beards,
      comboCount: combos,
      totalIncome: income,
      totalExpenses: expenses,
      thisMonthExpenses: monthExpenses,
      topServiceName: topName,
      topServiceCount: topCount,
    };
  }, [bookingSlots, services, accountingRecords]);

  // Quick Action: Barber Walk-in generator
  const handleRegisterWalkIn = () => {
    const wasDisponible = barberStatus === 'disponible';
    toggleBarberStatus();
    showToast(wasDisponible ? 'Atendiendo a un cliente presencial. Estado reflejado en clientes.' : 'Atención finalizada. Barbero disponible.');
  };

  // Toggle slot availability on Admin tap
  const handleToggleAdminSlot = (slotId: string) => {
    setBookingSlots((prev) =>
      prev.map((slot) => {
        if (slot.id === slotId) {
          if (slot.status === 'available') {
            // Block it as booked
            return {
              ...slot,
              status: 'occupied',
              client: 'Reserva Manual',
              service: services[0]?.name || 'Servicio',
            };
          } else if (slot.status === 'pending') {
            // Approve pending to occupied
            showToast(`Cita de ${slot.client} confirmada.`);
            return { ...slot, status: 'occupied' };
          } else {
            // Free it up
            return { ...slot, status: 'available', client: '', service: '', phone: '', source: undefined };
          }
        }
        return slot;
      })
    );
  };

  // Handle Client select slot from schedule list
  const handleClientSelectSlot = (slot: BookingSlot) => {
    setActiveClientSlot(slot);
    setBookingStep(2);
  };

  // Confirm booking submission
  const handleConfirmReservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      showToast('Por favor introduce tu nombre completo.');
      return;
    }

    if (!activeClientSlot) return;

    // Update state
    setBookingSlots((prev) =>
      prev.map((slot) =>
        slot.id === activeClientSlot.id
          ? {
              ...slot,
              status: 'pending',
              client: clientName,
              service: selectedService.name,
              phone: clientPhone || '+34 600 000 000',
              source: 'web',
            }
          : slot
      )
    );

    setBookingStep(3);
    showToast(`¡Reserva solicitada con éxito a las ${activeClientSlot.time}!`);
  };

  const handleSendWhatsAppBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      showToast('Por favor introduce tu nombre completo.');
      return;
    }

    if (!activeClientSlot) return;

    const whatsappMessage = encodeURIComponent(
      `Hola, quiero agendar una cita para ${selectedService.name} el ${currentDayLabel} a las ${activeClientSlot.time}. Mi nombre es ${clientName} y mi teléfono es ${clientPhone || 'no proporcionado'}.`
    );
    const whatsappUrl = `https://wa.me/${import.meta.env.VITE_WHATSAPP_BARBER || '34123456789'}?text=${whatsappMessage}`;

    setBookingSlots((prev) =>
      prev.map((slot) =>
        slot.id === activeClientSlot.id
          ? {
              ...slot,
              status: 'pending',
              client: clientName,
              service: selectedService.name,
              phone: clientPhone || '+34 600 000 000',
              source: 'whatsapp',
            }
          : slot
      )
    );

    window.open(whatsappUrl, '_blank');
    setBookingStep(3);
    showToast('Solicitud enviada por WhatsApp. Revisa el panel de barbería.');
  };

  const WHATSAPP_BARBER = import.meta.env.VITE_WHATSAPP_BARBER as string || '34123456789';

  const handleAcceptAppointment = (slot: BookingSlot) => {
    const updatedSlots = bookingSlots.map((s) =>
      s.id === slot.id ? { ...s, status: 'occupied' } : s
    );
    setBookingSlots(updatedSlots);
    
    // Send confirmation message
    const message = `¡Hola ${slot.client}! Tu cita para ${slot.service} hoy a las ${slot.time} ha sido CONFIRMADA. Te esperamos en Barbería SARIAS.`;
    sendWhatsApp(slot.phone || '', message);
    showToast(`Cita de ${slot.client} confirmada.`);
  };

  const handleRejectAppointment = (slot: BookingSlot) => {
    // Clear the slot by resetting to available state
    const updatedSlots = bookingSlots.map((s) =>
      s.id === slot.id
        ? {
            ...s,
            status: 'available',
            client: '',
            service: '',
            phone: '',
            source: undefined,
            date: s.date,
            time: s.time,
            id: s.id,
          }
        : s
    );
    setBookingSlots(updatedSlots);
    
    // Only show local confirmation - NO automatic WhatsApp
    showToast(`Cita de ${slot.client} rechazada y horario liberado.`);
  };

  const handleSendReminder = (slot: BookingSlot) => {
    const clientMsg = `Recordatorio: ${slot.client}, tienes una cita en Barbería SARIAS hoy a las ${slot.time} para ${slot.service}. ¡Te esperamos!`;
    sendWhatsApp(slot.phone || '', clientMsg);

    const barberMsg = `Recordatorio enviado a ${slot.client} para ${slot.service} a las ${slot.time}. Reconfirma la cita desde el panel.`;
    sendWhatsApp(WHATSAPP_BARBER, barberMsg);

    showToast(`Recordatorio enviado a ${slot.client}.`);
  };

  const handleServiceFieldChange = (serviceId: string, field: string, value: string | number) => {
    editingServicesRef.current = true;
    setServices((prev) => {
      const next = prev.map((service: any) =>
        service.id === serviceId ? { ...service, [field]: value } : service
      );
      const changed = next.find((s: any) => s.id === serviceId);
      if (changed) debouncedSaveService(changed);
      return next;
    });
  };

  const handleAddService = () => {
    editingServicesRef.current = true;
    setServices((prev) => {
      const newService = {
        id: `service-${Date.now()}`,
        name: 'Nuevo servicio',
        price: 0,
        iconName: 'scissors',
        description: 'Descripción editable del servicio.',
        duration: '30 Minutos',
        accent: 'Detalle adicional',
        popular: false,
      };
      saveService(newService);
      return [...prev, newService];
    });
  };

  const handleRemoveService = (serviceId: string) => {
    setServices((prev) => prev.filter((service) => service.id !== serviceId));
    deleteService(serviceId);
  };

  // Auto-reminder: check every 60s for appointments within 30 min
  const sentReminders = useRef(new Set<string>());

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();
      const nowTotal = currentHour * 60 + currentMin;

      bookingSlots.forEach((slot) => {
        if (slot.status === 'occupied' && slot.date === todayDayNum && slot.phone) {
          const [time, period] = slot.time.split(' ');
          let [h, m] = time.split(':').map(Number);
          if (period === 'PM' && h !== 12) h += 12;
          if (period === 'AM' && h === 12) h = 0;
          const slotTotal = h * 60 + m;
          const diff = slotTotal - nowTotal;

          if (diff === 30 && !sentReminders.current.has(slot.id)) {
            sentReminders.current.add(slot.id);

            const clientMsg = `Recordatorio: ${slot.client}, tienes una cita en Barbería SARIAS hoy a las ${slot.time} para ${slot.service}. ¡Te esperamos!`;
            sendWhatsApp(slot.phone, clientMsg);

            const barberMsg = `Recordatorio automático: ${slot.client} tiene cita a las ${slot.time} para ${slot.service}. Reconfirma desde el panel.`;
            sendWhatsApp(WHATSAPP_BARBER, barberMsg);

            showToast(`Recordatorio enviado a ${slot.client}.`);
            if (Notification.permission === 'granted') {
              new Notification('Barbería SARIAS - Recordatorio', {
                body: `${slot.client} tiene cita a las ${slot.time} para ${slot.service}`,
              });
            }
          }
        }
      });
    }, 60000);

    return () => clearInterval(interval);
  }, [bookingSlots, todayDayNum]);

  // Scroll smoothly to appointment section
  const scrollToBooking = () => {
    const element = document.getElementById('booking-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  function renderTodayAppointments() {
    if (todayAppointments.length === 0) {
      return (
        <div className="text-center py-16 text-slate-500">
          <p className="text-sm italic">No hay citas agendadas para hoy.</p>
          <p className="text-xs mt-2 text-slate-600">Los clientes pueden reservar desde el Portal Cliente.</p>
        </div>
      );
    }
    return (
      <div className="space-y-3">
        {todayAppointments.map((slot) => (
          <div
            key={slot.id}
            className={`p-4 rounded-xl border transition-all duration-300 ${
              slot.status === 'pending'
                ? 'bg-yellow-500/[0.04] border-yellow-500/20'
                : 'bg-[#0f172a]/60 border-white/5'
            }`}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="font-mono text-sm font-bold text-slate-400 w-16">
                {slot.time}
              </div>
              <div className="h-8 w-[1px] bg-white/10"></div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {slot.client}
                </p>
                <p className="text-[10px] text-slate-500">
                  {slot.service}
                </p>
                <div className="flex flex-wrap gap-2 mt-1">
                  <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded font-bold tracking-wider ${
                    slot.status === 'pending'
                      ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                      : 'bg-green-500/10 text-green-400 border border-green-500/20'
                  }`}>
                    {slot.status === 'pending' ? 'Pendiente' : 'Confirmada'}
                  </span>
                  {slot.source && (
                    <span className="text-[9px] font-mono uppercase text-slate-500 bg-slate-800/50 px-2 py-0.5 rounded border border-slate-700/50">
                      {slot.source === 'whatsapp' ? 'WhatsApp' : slot.source === 'walk-in' ? 'Presencial' : 'Sistema'}
                    </span>
                  )}
                  {slot.phone && (
                    <span className="text-[9px] font-mono text-slate-500">
                      {slot.phone}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-start gap-1.5 shrink-0">
              {slot.status === 'pending' ? (
                <>
                  <button
                    onClick={() => handleAcceptAppointment(slot)}
                    className="text-[9px] font-mono uppercase px-3 py-2 rounded-lg border font-bold tracking-wider transition-all cursor-pointer bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20"
                  >
                    Aceptar
                  </button>
                  <button
                    onClick={() => handleRejectAppointment(slot)}
                    className="text-[9px] font-mono uppercase px-3 py-2 rounded-lg border font-bold tracking-wider transition-all cursor-pointer bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/20"
                  >
                    Rechazar
                  </button>
                </>
              ) : (
                <button
                  onClick={() => handleSendReminder(slot)}
                  className="text-[9px] font-mono uppercase px-3 py-2 rounded-lg border font-bold tracking-wider transition-all cursor-pointer bg-cyan-500/10 text-cyan-400 border-cyan-500/20 hover:bg-cyan-500/20"
                >
                  Recordar
                </button>
              )}
            </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="immersive-bg text-slate-100 min-h-screen font-sans flex flex-col justify-between overflow-x-hidden pb-16 md:pb-0 relative">
      {/* Dynamic Header */}
      <nav id="navbar-header" className="sticky top-0 w-full z-50 bg-[#0f172a]/75 backdrop-blur-xl border-b border-[#38bdf8]/15 shadow-2xl">
        <div className="flex justify-between items-center px-4 md:px-8 py-4 w-full max-w-7xl mx-auto">
          {/* Logo */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab('client')}>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-400 to-[#38bdf8] flex items-center justify-center text-[#020617] font-bold shadow-lg shadow-cyan-500/10">
              <Scissors className="w-5 h-5 text-[#020617]" />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-xl md:text-2xl font-bold tracking-tight text-[#38bdf8] hover:text-cyan-300 transition-colors">
                Barbería SARIAS
              </span>
              <span className="text-[9px] font-sans tracking-[0.2em] text-cyan-300/80 uppercase -mt-1 font-semibold">
                Barbero Profesional
              </span>
            </div>
            {activeTab === 'client' ? (
              <div className="hidden md:flex items-center gap-1 lg:gap-3 ml-2 lg:ml-4">
                <a href="#services" className="text-xs lg:text-sm font-medium text-slate-400 hover:text-cyan-400 transition-colors px-2 py-1">
                  Servicios
                </a>
                <button onClick={scrollToBooking} className="text-xs lg:text-sm font-medium text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer px-2 py-1">
                  Reservar
                </button>
                <a href="#ritual" className="text-xs lg:text-sm font-medium text-slate-400 hover:text-cyan-400 transition-colors px-2 py-1">
                  El Ritual
                </a>
              </div>
            ) : (
              <>
                <span className="text-xs bg-cyan-500/10 text-cyan-400 px-3 py-1 rounded-full font-mono border border-cyan-500/20 uppercase tracking-wider">
                  Panel de Barbería
                </span>
              </>
            )}

            <div className="h-4 w-[1px] bg-white/10 mx-2"></div>

            {/* Portal Switcher */}
            <div className="flex bg-[#0f172a]/80 backdrop-blur-md rounded-full p-1 border border-[#38bdf8]/20">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab('client');
                  setBookingStep(1);
                  setIsMobileMenuOpen(false);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'client'
                    ? 'bg-cyan-400 text-[#020617] shadow-[0_0_15px_rgba(56,189,248,0.4)] font-bold'
                    : 'text-slate-450 hover:text-white'
                }`}
              >
                Portal Cliente
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRequestAdminPanel();
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'admin'
                    ? 'bg-indigo-500 text-white shadow-[0_0_15px_rgba(129,140,248,0.4)] font-bold'
                    : 'text-slate-450 hover:text-white'
                }`}
              >
                Panel Barbería
              </button>
            </div>

            {/* Right side Profile Avatar for administrator */}
            {activeTab === 'admin' && (
              <div className="w-9 h-9 rounded-full border border-cyan-500/30 overflow-hidden ml-2 ring-2 ring-cyan-500/20">
                <img
                  alt="Master Barber Profile"
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuA6zgygx8scYc5B3ioOcD-ikhgQVH42zmL1B4T7DRMX8zIJ5ajy8TIgibYqAV8UROos-7pOVnfNb4wuU6Mf25pzYfc65NBr_tmdgeE1J8I8D0QWLkV2-u79w3_C7exAevwwXKmsNfh-hndx8PrINoeTdvQcs70Md3617c-jjT41ubS_6zGLYDQV1M_VQf3y14YHWPPGFX4M7g7LJ6_DdnLpo8muEDtclyFQYaJMGO6hRL6aBLuOUWSwmWmjN17pYTms9MygR-_oOO7y"
                  referrerPolicy="no-referrer"
                />
              </div>
            )}
          </div>

          {/* Mobile Menu Action */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-slate-350 hover:text-cyan-400 focus:outline-none"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden bg-[#0f172a] border-t border-[#38bdf8]/15 overflow-hidden px-6 py-4 space-y-4"
            >
              <div className="flex flex-col gap-3">
                <p className="text-xs font-bold text-cyan-350 uppercase tracking-widest px-2">Vistas Disponibles</p>
                <button
                  onClick={() => {
                    setActiveTab('client');
                    setBookingStep(1);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-xl flex items-center justify-between text-sm ${
                    activeTab === 'client' ? 'bg-cyan-500/10 text-cyan-400 font-bold border border-cyan-500/20' : 'text-slate-400'
                  }`}
                >
                  <span>Portal Cliente (Reservas)</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={handleRequestAdminPanel}
                  className={`w-full text-left px-4 py-3 rounded-xl flex items-center justify-between text-sm ${
                    activeTab === 'admin' ? 'bg-indigo-550/10 text-[#818cf8] font-bold border border-[#818cf8]/20' : 'text-slate-400'
                  }`}
                >
                  <span>Panel Barbería (solo barbero)</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {activeTab === 'client' && (
                <div className="pt-2 border-t border-white/5 flex flex-col gap-2">
                  <a
                    href="#services"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-slate-400 hover:text-cyan-400"
                  >
                    Nuestros Servicios
                  </a>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      scrollToBooking();
                    }}
                    className="block text-left px-4 py-2 text-sm text-slate-400 hover:text-cyan-400"
                  >
                    Agendar Cita
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {adminAccessRequested && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 px-4 py-6">
          <div className="w-full max-w-md rounded-[2rem] bg-[#020617] border border-cyan-500/20 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-cyan-400 font-bold mb-2">
                  Acceso Barbero
                </p>
                <h2 className="font-serif text-2xl font-bold text-white">
                  Ingresa tu PIN de seguridad
                </h2>
              </div>
              <button
                onClick={() => setAdminAccessRequested(false)}
                className="text-slate-400 hover:text-white text-sm font-semibold"
              >
                Cerrar
              </button>
            </div>

            <form onSubmit={handleConfirmAdminPin} className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-[0.35em] text-slate-500 font-bold">
                  Código
                </label>
                <input
                  type="password"
                  value={adminPinInput}
                  onChange={(e) => setAdminPinInput(e.target.value)}
                  className="mt-3 w-full rounded-2xl border border-white/10 bg-[#0f172a] px-4 py-3 text-white outline-none transition focus:border-cyan-400"
                  placeholder="Ej. 1234"
                  autoFocus
                />
              </div>

              {adminAccessError && (
                <p className="text-sm text-red-400">{adminAccessError}</p>
              )}

              <button
                type="submit"
                className="w-full rounded-full bg-cyan-400 py-3 text-sm font-bold text-[#020617] uppercase tracking-[0.2em] hover:opacity-90 transition"
              >
                Entrar al panel
              </button>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Este panel es solo para el barbero. Si no tienes el PIN, no podrás ingresar.
              </p>
            </form>
          </div>
        </div>
      )}

      {/* Main Body */}
      <main className="flex-grow">
        {activeTab === 'client' ? (
          /* ==================== CLIENT PORTAL SCREEN ==================== */
          <div className="animate-fade-in">
            {/* Hero Section */}
            <section className="relative h-[90vh] md:h-[85vh] flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 z-0">
                <CanGrowElement dataSource="hero-image">
                  <img
                    className="w-full h-full object-cover brightness-[0.45] scale-105 transform contrast-110"
                    alt="Barberia SARIAS"
                    src="/frame-final.png"
                  />
                </CanGrowElement>
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-transparent to-[#0B0C10]/50"></div>
                <div className="absolute inset-0 bg-black/30"></div>
              </div>

              {/* Live visitors badge */}
              {uniqueViewers > 0 && (
                <div className="absolute top-6 right-6 z-20 flex items-center gap-2 bg-black/60 backdrop-blur-md border border-cyan-500/20 rounded-full px-4 py-2 text-xs text-cyan-300 font-mono">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
                  </span>
                  {uniqueViewers} {uniqueViewers === 1 ? 'persona' : 'personas'} viendo
                </div>
              )}

              <div className="relative z-10 text-center px-4 max-w-4xl max-auto">
                <span className="text-xs uppercase tracking-[0.3em] text-cyan-400 font-bold mb-3 block blue-glow">
                  PRESTIGIO • PRECISIÓN • TRADICIÓN
                </span>
                <h1 className="font-serif text-4xl md:text-6xl lg:text-7xl font-bold mb-6 text-white blue-glow text-balance leading-tight">
                  Reserva tu lugar en la élite
                </h1>
                <p className="font-sans text-base md:text-xl mb-10 text-slate-300 max-w-2xl mx-auto leading-relaxed font-light">
                  Experimenta el arte del grooming tradicional en un ambiente de exclusividad absoluta. Precisión, estilo y distinción para el caballero moderno.
                </p>

                  <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  <button
                    onClick={() => { scrollToBooking(); vibrate(15); }}
                    className="w-full sm:w-auto bg-[#38bdf8] text-[#020617] px-8 py-4 rounded-full font-sans font-bold text-sm tracking-widest hover:opacity-90 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 duration-300 shadow-[0_0_25px_rgba(56,189,248,0.45)] cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-[#020617]" />
                    AGENDAR CITA
                  </button>
                  <a
                    href="#services"
                    className="w-full sm:w-auto border border-cyan-400 text-cyan-400 hover:bg-cyan-400/10 px-8 py-4 rounded-full font-sans font-bold text-sm tracking-widest active:scale-95 transition-all flex items-center justify-center gap-2 duration-300"
                  >
                    VER SERVICIOS
                  </a>
                </div>
              </div>

              {/* Infinite ambient floating arrows */}
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-70 animate-bounce">
                <span className="text-xs tracking-widest uppercase font-semibold text-cyan-305">Desplazar</span>
                <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full"></div>
              </div>
            </section>

            {/* Services Section */}
            <section id="services" className="py-24 px-4 max-w-7xl mx-auto scroll-mt-20">
              <div className="text-center mb-16">
                <span className="text-xs uppercase tracking-[0.25em] text-cyan-400 font-bold block mb-2 font-mono">
                  CATÁLOGO EXCLUSIVO
                </span>
                <h2 className="font-serif text-3xl md:text-5xl font-bold text-white mb-4">
                  Servicios Premium
                </h2>
                <div className="h-0.5 w-24 bg-gradient-to-r from-transparent via-cyan-400 to-transparent mx-auto rounded-full"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {services.map((service, idx) => (
                  <motion.div
                    key={service.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: idx * 0.1 }}
                    viewport={{ once: true }}
                  >
                    <CanHoverElement>
                      <motion.div
                        onClick={() => {
                          setSelectedService(service);
                          scrollToBooking();
                          vibrate(10);
                          showToast(`Seleccionado: ${service.name}. Elige el día y la hora abajo.`);
                        }}
                        whileHover={{ y: -8 }}
                        className={`relative p-8 rounded-2xl glass-card flex flex-col justify-between cursor-pointer border can-hover-glow transition-all ${
                          selectedService?.id === service.id
                            ? 'border-cyan-400/60 bg-cyan-500/[0.04] shadow-[0_0_20px_rgba(56,189,248,0.15)]'
                            : 'border-white/5 hover:border-white/10'
                        }`}
                      >
                        {service.popular && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.2 }}
                            className="absolute top-0 right-0 bg-gradient-to-r from-indigo-600 to-cyan-400 text-white px-4 py-1.5 font-sans text-[10px] font-extrabold rounded-bl-2xl rounded-tr-xl shadow-md uppercase tracking-wider"
                          >
                            POPULAR
                          </motion.div>
                        )}

                        <div>
                          <div className="mb-6 flex justify-between items-start">
                            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 border border-cyan-500/15">
                              {service.id === 'haircut' && <Scissors className="w-6 h-6" />}
                              {service.id === 'beard' && <User className="w-6 h-6" />}
                              {service.id === 'combo' && <Award className="w-6 h-6" />}
                            </div>
                            <span className="font-serif text-3xl font-semibold text-cyan-300 blue-glow">
                              ${service.price}
                            </span>
                          </div>

                          <h3 className="font-serif text-2xl font-bold text-white mb-3 group-hover:text-cyan-305 transition-colors">
                            {service.name}
                          </h3>
                          <p className="font-sans text-sm text-slate-400 mb-6 leading-relaxed">
                            {service.description}
                          </p>
                        </div>

                        <div className="space-y-3 pt-6 border-t border-white/5">
                          <div className="flex items-center gap-2.5 text-xs text-slate-300">
                            <Check className="w-4 h-4 text-cyan-400 shrink-0" />
                            <span>{service.duration} de servicio</span>
                          </div>
                          <div className="flex items-center gap-2.5 text-xs text-slate-300">
                            <Check className="w-4 h-4 text-cyan-400 shrink-0" />
                            <span className="font-semibold text-cyan-300">{service.accent}</span>
                          </div>
                        </div>

                        {/* Pre-select Button overlay */}
                        <div className="mt-6">
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className={`w-full py-2.5 rounded-lg text-xs tracking-wider uppercase font-bold transition-all btn-glow ${
                              selectedService?.id === service.id
                                ? 'bg-cyan-400 text-[#0B0C10] shadow-[0_0_20px_rgba(56,189,248,0.3)]'
                                : 'bg-[#1e293b]/50 text-slate-350 hover:bg-cyan-400 hover:text-slate-950 hover:shadow-[0_0_20px_rgba(56,189,248,0.3)]'
                            }`}
                          >
                            {selectedService?.id === service.id ? 'Seleccionado' : 'Reservar este'}
                          </motion.button>
                        </div>
                      </motion.div>
                    </CanHoverElement>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* Barber availability banner for walk-in clients */}
            <div className="max-w-7xl mx-auto px-4 my-6">
              <div className={`flex items-center gap-3 px-4 py-3 rounded-2xl border ${
                barberStatus === 'disponible'
                  ? 'bg-green-500/10 border-green-500/20 text-green-400'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
              }`}>
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  barberStatus === 'disponible' ? 'bg-green-400 animate-pulse' : 'bg-rose-400'
                }`}></span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider">
                    {barberStatus === 'disponible' ? 'Barbero disponible' : 'Barbero ocupado'}
                  </p>
                  <p className="text-[10px] opacity-70 mt-0.5">
                    {barberStatus === 'disponible'
                      ? 'Puedes acercarte al local sin necesidad de reserva.'
                      : 'Atendiendo a un cliente. Vuelve a consultar en unos minutos.'}
                  </p>
                </div>
              </div>
            </div>

            <ClientResults />

            {/* Interactive Booking Section */}
            <section id="booking-section" className="py-24 bg-[#0f172a]/50 border-y border-[#38bdf8]/15 scroll-mt-20">
              <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
                {/* Column Left (Context) */}
                <div className="lg:col-span-5 space-y-8">
                  <span className="text-xs uppercase tracking-[0.25em] text-cyan-400 font-bold block font-mono">
                    SISTEMA DE CITAS EN TIEMPO REAL
                  </span>
                  <h2 className="font-serif text-4xl font-bold text-white leading-tight">
                    Reserva tu Experiencia
                  </h2>
                  <p className="font-sans text-slate-400 leading-relaxed font-light">
                    Selecciona el día y la hora que mejor se adapte a tu agenda. Nuestro sistema interactivo te permite ver en tiempo real la disponibilidad de nuestros maestros barberos.
                  </p>

                  <div className="space-y-6 pt-4">
                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white tracking-wide">Confirmación Inmediata</h4>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          Toda cita solicitada se registra en tiempo real en la agenda del barbero para su aprobación y confirmación.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
                        <Coffee className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white tracking-wide">Lounge &amp; Drinks Incluido</h4>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          Te aconsejamos llegar 10 minutos antes para disfrutar de nuestra carta exclusiva de whiskies, cafés italianos selectos o infusiones premium de cortesía.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Curated Service card helper */}
                  {selectedService && (
                    <div className="p-5 rounded-2xl bg-gradient-to-r from-cyan-500/10 to-transparent border border-cyan-500/20 space-y-2">
                      <div className="flex justify-between items-center text-xs text-cyan-400 uppercase font-bold tracking-wider">
                        <span>Servicio Seleccionado</span>
                        <span>${selectedService.price}</span>
                      </div>
                      <p className="text-lg font-serif text-white font-bold">{selectedService.name}</p>
                      <p className="text-xs text-slate-400">{selectedService.description}</p>
                    </div>
                  )}
                </div>

                {/* Column Right (Dynamic Interactive Widget) */}
                <div className="lg:col-span-7">
                  <div className="glass-panel p-6 md:p-8 rounded-3xl relative overflow-hidden">
                    {/* Background dust indicator */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

                    <AnimatePresence mode="wait">
                      {bookingStep === 1 && (
                        /* STEP 1: DATE & SLOT SELECTION */
                        <motion.div
                          key="step-1"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          className="space-y-6"
                        >
                          {/* Calendar Picker Header */}
                          <div>
                            <div className="flex justify-between items-center mb-3">
                              <label className="text-xs font-bold text-cyan-400 uppercase tracking-widest block font-mono">
                                1. Selecciona Fecha (Mayo 2026)
                              </label>
                              <span className="text-[11px] text-slate-400 font-semibold italic bg-white/5 px-2.5 py-0.5 rounded-full">
                                {currentDayLabel}
                              </span>
                            </div>

                            {/* Standard 7 Day horizontal strip */}
                            <div className="grid grid-cols-7 gap-2 text-center bg-[#020617] p-2.5 rounded-2xl border border-cyan-500/20">
                              {calendarDays.map((day) => {
                                const isActive = selectedDayNum === day.dayNum;
                                return (
                                  <button
                                    key={day.dayNum}
                                    onClick={() => {
                                      setSelectedDayNum(day.dayNum);
                                      // Reset active client slot if we change dates
                                      setActiveClientSlot(null);
                                    }}
                                    className={`py-3 rounded-xl flex flex-col items-center justify-center transition-all ${
                                      isActive
                                        ? 'bg-cyan-400 text-slate-950 font-extrabold shadow-lg shadow-cyan-500/20 ring-2 ring-cyan-400/30'
                                        : 'text-slate-450 hover:bg-white/5 hover:text-white'
                                    }`}
                                  >
                                    <span className="text-[10px] uppercase font-semibold tracking-wider opacity-80">
                                      {day.label}
                                    </span>
                                    <span className="text-sm font-bold mt-1">{day.dayNum}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Available slots in selected Date */}
                          <div>
                            <label className="text-xs font-bold text-cyan-400 uppercase tracking-widest block mb-1 font-mono">
                              2. Horarios Disponibles
                            </label>
                            <div className="flex items-center gap-2 mb-3">
                              <span className="relative flex w-2 h-2">
                                <span className="absolute inline-flex w-full h-full rounded-full bg-green-400 opacity-75 pulse-ring"></span>
                                <span className="relative inline-flex w-2 h-2 rounded-full bg-green-400"></span>
                              </span>
                              <span className="text-[9px] font-mono text-green-400/70 tracking-wider">Consultando agenda en vivo...</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                              {filteredSlots.map((slot, idx) => {
                                const isOccupied = slot.status === 'occupied';
                                const isPending = slot.status === 'pending';

                                return (
                                  <motion.button
                                    key={slot.id}
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: idx * 0.05, duration: 0.3 }}
                                    whileHover={!isOccupied && !isPending ? { scale: 1.02, y: -2 } : {}}
                                    whileTap={!isOccupied && !isPending ? { scale: 0.98 } : {}}
                                    disabled={isOccupied || isPending}
                                    onClick={() => handleClientSelectSlot(slot)}
                                    className={`p-4 border rounded-xl text-left transition-all flex justify-between items-center group relative ${
                                      isOccupied
                                        ? 'border-white/5 bg-[#141414]/50 opacity-40 cursor-not-allowed'
                                        : isPending
                                        ? 'border-yellow-500/20 bg-yellow-500/5 opacity-60 cursor-help'
                                        : 'border-white/10 hover:border-cyan-400/55 hover:bg-cyan-500/[0.02] cursor-pointer active:scale-98'
                                    }`}
                                  >
                                    <div className="flex items-center gap-3">
                                      <motion.div whileHover={{ scale: 1.2 }} className={`w-4 h-4 ${isOccupied ? 'text-gray-600' : 'text-cyan-400'}`}>
                                        <Clock className="w-4 h-4" />
                                      </motion.div>
                                      <span className="font-mono text-sm font-semibold tracking-wide text-white">
                                        {slot.time}
                                      </span>
                                    </div>

                                    <div>
                                      {isOccupied ? (
                                        <span className="text-[9px] font-mono uppercase bg-red-950/40 text-red-400 px-2.5 py-1 rounded-full border border-red-500/10 font-bold tracking-widest">
                                          Ocupado
                                        </span>
                                      ) : isPending ? (
                                        <span className="text-[9px] font-mono uppercase bg-yellow-950/45 text-yellow-400 px-2.5 py-1 rounded-full border border-yellow-500/10 font-bold tracking-widest">
                                          Pendiente
                                        </span>
                                      ) : (
                                        <motion.span
                                          whileHover={{ scale: 1.05 }}
                                          className="text-[9px] font-mono uppercase bg-cyan-950/40 text-cyan-400 px-2.5 py-1 rounded-full border border-cyan-500/15 font-bold tracking-widest group-hover:bg-cyan-400 group-hover:text-slate-950 group-hover:border-transparent transition-colors inline-block"
                                        >
                                          Disponible
                                        </motion.span>
                                      )}
                                    </div>
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {bookingStep === 2 && activeClientSlot && (
                        /* STEP 2: DETAILS INPUT FORM */
                        <motion.form
                          key="step-2"
                          onSubmit={handleConfirmReservation}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="space-y-6"
                        >
                          {/* Back Link */}
                          <button
                            type="button"
                            onClick={() => setBookingStep(1)}
                            className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-bold uppercase tracking-wider font-mono bg-[#020617] border border-cyan-500/15 px-3 py-1.5 rounded-full"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" /> Volver a los horarios
                          </button>

                          <div>
                            <h3 className="font-serif text-2xl font-bold text-white mb-2">
                              Detalles de la Reserva
                            </h3>
                            <p className="text-xs text-slate-400">
                              Por favor completa tus datos. Al enviar, la cita se agregará provisionalmente al panel para su validación de cortesía.
                            </p>
                          </div>

                          {/* Selected details badge */}
                          <div className="p-4 rounded-xl bg-[#020617]/60 border border-cyan-500/15 grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">DURACIÓN Y LOGÍSTICA</span>
                              <p className="text-xs text-slate-300 font-medium">
                                {currentDayLabel} — {activeClientSlot.time}
                              </p>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">SERVICIO PREFERIDO</span>
                              <p className="text-xs text-cyan-400 font-semibold">
                                {selectedService.name} (${selectedService.price})
                              </p>
                            </div>
                          </div>

                          {/* Inputs */}
                          <div className="space-y-4">
                            <div>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2 font-mono">
                                Nombre Completo
                              </label>
                              <input
                                required
                                value={clientName}
                                onChange={(e) => setClientName(e.target.value)}
                                className="w-full bg-[#020617]/80 border-b border-cyan-500/15 focus:border-cyan-400 outline-none py-3.5 px-3 text-sm text-white transition-colors tracking-wide rounded-t-lg"
                                placeholder="Ej. Juan Pérez"
                                type="text"
                              />
                            </div>

                            <div>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2 font-mono">
                                WhatsApp / Teléfono
                              </label>
                              <div className="relative">
                                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                <input
                                  required
                                  value={clientPhone}
                                  onChange={(e) => setClientPhone(e.target.value)}
                                  className="w-full bg-[#020617]/80 border-b border-cyan-500/15 focus:border-cyan-400 outline-none py-3.5 pl-11 pr-3 text-sm text-white transition-colors tracking-wide rounded-t-lg font-mono"
                                  placeholder="+34 600 000 000"
                                  type="tel"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Information notice */}
                          <div className="p-4 bg-cyan-500/[0.03] rounded-xl border border-cyan-500/15 text-xs text-slate-400 flex gap-2.5 leading-relaxed">
                            <Shield className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                            <span>
                              Tu privacidad es primordial. La sesión incluye lockers privados para guardar tus dispositivos si deseas una experiencia offline zen completa.
                            </span>
                          </div>

                          {/* Submission Trigger */}
                          <div className="grid gap-3">
                            <button
                              type="submit"
                              className="w-full bg-[#38bdf8] text-[#020617] hover:opacity-90 active:scale-95 transition-all py-4 px-6 rounded-full font-bold text-sm tracking-wider uppercase flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/10 cursor-pointer"
                            >
                              <Calendar className="w-4 h-4 text-[#020617]" />
                              Reservar Cita
                            </button>
                          </div>
                        </motion.form>
                      )}

                      {bookingStep === 3 && activeClientSlot && (
                        /* STEP 3: SUCCESS CONFIRMATION PANEL */
                        <motion.div
                          key="step-3"
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="text-center py-8 space-y-6"
                        >
                          <div className="w-20 h-20 bg-gradient-to-tr from-cyan-500 to-cyan-300 rounded-full flex items-center justify-center mx-auto shadow-xl shadow-cyan-500/20">
                            <CheckCircle className="w-10 h-10 text-slate-900 font-extrabold animate-pulse" />
                          </div>

                          <div className="space-y-2">
                            <span className="text-[10px] uppercase font-extrabold tracking-widest text-cyan-400 font-mono">
                              RESERVA REGISTRADA CON ÉXITO
                            </span>
                            <h3 className="font-serif text-3xl font-bold text-white">
                              ¡Pronto en la Élite!
                            </h3>
                            <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                              Hemos registrado tu solicitud para el <span className="font-bold text-white">{currentDayLabel}</span> a las <span className="font-bold text-white font-mono">{activeClientSlot.time}</span>.
                            </p>
                          </div>

                          {/* Reservation Summary */}
                          <div className="p-5 rounded-2xl bg-[#020617]/60 border border-cyan-500/15 inline-block text-left w-full max-w-sm space-y-2">
                            <div className="flex justify-between text-xs text-slate-550 font-bold">
                              <span>CLIENTE</span>
                              <span className="text-white font-semibold">{clientName}</span>
                            </div>
                            <div className="flex justify-between text-xs text-slate-550 font-bold">
                              <span>CONTACTO</span>
                              <span className="text-white font-mono">{clientPhone}</span>
                            </div>
                            <div className="flex justify-between text-xs text-slate-550 font-bold">
                              <span>SERVICIO</span>
                              <span className="text-cyan-400 font-semibold">{selectedService.name}</span>
                            </div>
                            <div className="flex justify-between text-xs text-slate-550 font-bold">
                              <span>TARIFA</span>
                              <span className="text-cyan-400 font-mono font-bold">${selectedService.price}</span>
                            </div>
                          </div>

                          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
                            <button
                              onClick={() => {
                                setBookingStep(1);
                                setClientName('');
                                setClientPhone('');
                                setActiveClientSlot(null);
                              }}
                              className="bg-white/10 hover:bg-white/15 text-white font-semibold text-xs py-3 px-6 rounded-full transition-all tracking-wider uppercase"
                            >
                              Agendar otra cita
                            </button>
                            <button
                              onClick={() => {
                                handleRequestAdminPanel();
                                setBookingStep(1);
                              }}
                              className="bg-[#38bdf8] text-[#020617] font-bold text-xs py-3 px-6 rounded-full hover:opacity-90 active:scale-95 transition-all tracking-wider uppercase shadow-md shadow-[#38bdf8]/10"
                            >
                              Ver en Panel Barbería
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </section>

            {/* Atmosphere section (ritual details) */}
            <section id="ritual" className="relative py-28 overflow-hidden">
              <div className="absolute inset-0 z-0">
                <img
                  className="w-full h-full object-cover brightness-[0.25]"
                  alt="Barberia SARIAS Ambiente"
                  src="/scroll-inicio.png"
                />
                <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md"></div>
                <div className="absolute inset-0 bg-gradient-to-b from-[#0B0C10] via-transparent to-[#0B0C10]"></div>
              </div>

              <div className="relative z-10 max-w-5xl mx-auto px-4 text-center space-y-12">
                <div className="space-y-4">
                  <span className="text-xs uppercase tracking-[0.3em] text-cyan-400 font-bold block font-mono">
                    MÁS QUE UN CORTE, UN RITUAL
                  </span>
                  <h2 className="font-serif text-3xl md:text-5xl font-bold text-white text-balance leading-tight">
                    Experiencia Singular Heritage
                  </h2>
                  <p className="font-sans text-slate-400 max-w-2xl mx-auto leading-relaxed text-sm md:text-base font-light">
                    En Barbería SARIAS, cada minuto está dedicado a perfeccionar tu imagen. Disfruta de un espacio diseñado exclusivamente para el relax, equipado con barberos expertos y un trato de absoluta distinción.
                  </p>
                </div>

                {/* Key Metric Indicators Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 max-w-3xl mx-auto">
                  <div className="p-6 bg-[#0f172a]/40 rounded-2xl border border-cyan-500/10 space-y-2">
                    <span className="font-serif text-4xl md:text-5xl font-bold text-cyan-400 block blue-glow">15+</span>
                    <span className="text-xs text-slate-450 font-semibold uppercase tracking-widest font-mono block">
                      Años de Maestría
                    </span>
                  </div>

                  <div className="p-6 bg-[#0f172a]/40 rounded-2xl border border-cyan-500/10 space-y-2">
                    <span className="font-serif text-4xl md:text-5xl font-bold text-cyan-400 block blue-glow">5k+</span>
                    <span className="text-xs text-slate-450 font-semibold uppercase tracking-widest font-mono block">
                      Clientes Satisfechos
                    </span>
                  </div>

                  <div className="p-6 bg-[#0f172a]/40 rounded-2xl border border-cyan-500/10 space-y-2">
                    <span className="font-serif text-4xl md:text-5xl font-bold text-cyan-400 block blue-glow">100%</span>
                    <span className="text-xs text-slate-450 font-semibold uppercase tracking-widest font-mono block">
                      Privacidad y Silencio
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* ==================== BARBER ADMIN DASHBOARD SCREEN ==================== */
          <div className="animate-fade-in py-6 px-3 sm:py-8 sm:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-8 overflow-x-hidden">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/[0.01] p-6 rounded-2xl border border-white/5">
              <div className="space-y-1">
                <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-cyan-400">
                  ACCESO SOLO BARBERO
                </span>
                <h1 className="font-serif text-3xl font-bold text-white tracking-tight">
                  Panel del Barbero
                </h1>
                <p className="text-xs text-slate-450 leading-relaxed font-light">
                  Acceso exclusivo para el barbero. Verifica el día, la hora actual y administra los turnos rápidos en el local.
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <span className="text-[10px] uppercase tracking-widest font-semibold text-cyan-400 bg-white/5 px-3 py-2 rounded-xl border border-cyan-500/15">
                    {currentDayLabel}
                  </span>
                  <span className="text-[10px] uppercase tracking-widest font-semibold text-slate-300 bg-slate-900/70 px-3 py-2 rounded-xl border border-slate-800">
                    Hora actual: {currentTimeLabel}
                  </span>
                </div>
              </div>

              {/* Action FAB triggered helper inside header */}
              <button
                onClick={handleRegisterWalkIn}
                className={`font-bold text-xs px-5 py-3 rounded-xl tracking-wider uppercase flex items-center gap-2 shadow-lg cursor-pointer ${
                  barberStatus === 'ocupado'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 hover:bg-rose-500/30'
                    : 'bg-[#38bdf8] text-[#020617] hover:opacity-90 shadow-[#38bdf8]/15'
                }`}
              >
                {barberStatus === 'ocupado' ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {barberStatus === 'ocupado' ? 'Finalizar atención' : 'Iniciar atención'}
              </button>
              <button
                onClick={() => { setActiveTab('client'); setIsAdminAuthenticated(false); setAdminPinInput(''); }}
                className="font-bold text-xs px-4 py-3 rounded-xl tracking-wider uppercase flex items-center gap-2 transition-all bg-slate-800/50 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-white/5 hover:border-rose-500/20"
              >
                Salir
              </button>
            </header>

            {/* Admin Sub-Tab Navigation */}
            <div className="flex gap-1 overflow-x-auto bg-[#0f172a]/60 p-1.5 sm:p-2 rounded-2xl border border-white/5 custom-scrollbar -mx-3 sm:mx-0 px-3 sm:px-0">
              <button
                onClick={() => setAdminSubTab('dashboard')}
                className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold tracking-wider transition-all ${
                  adminSubTab === 'dashboard'
                    ? 'bg-cyan-400 text-[#020617] shadow-lg shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Panel Principal
              </button>
              <button
                onClick={() => setAdminSubTab('turnos')}
                className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold tracking-wider transition-all ${
                  adminSubTab === 'turnos'
                    ? 'bg-cyan-400 text-[#020617] shadow-lg shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Turnos
              </button>
              <button
                onClick={() => setAdminSubTab('servicios')}
                className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold tracking-wider transition-all ${
                  adminSubTab === 'servicios'
                    ? 'bg-cyan-400 text-[#020617] shadow-lg shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Servicios
              </button>
              <button
                onClick={() => setAdminSubTab('products')}
                className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold tracking-wider transition-all ${
                  adminSubTab === 'products'
                    ? 'bg-cyan-400 text-[#020617] shadow-lg shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Productos
              </button>
              <button
                onClick={() => setAdminSubTab('accounting')}
                className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold tracking-wider transition-all ${
                  adminSubTab === 'accounting'
                    ? 'bg-cyan-400 text-[#020617] shadow-lg shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Contabilidad
              </button>
              <button
                onClick={() => setAdminSubTab('results')}
                className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold tracking-wider transition-all ${
                  adminSubTab === 'results'
                    ? 'bg-cyan-400 text-[#020617] shadow-lg shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Resultados
              </button>
            </div>

            <AnimatePresence mode="wait">
            {adminSubTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
            <section className="glass-panel p-4 sm:p-6 rounded-2xl border border-cyan-500/10">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-cyan-400">
                    ESTADO DEL BARBERO
                  </span>
                  <h2 className="font-serif text-xl font-bold text-white mt-1">
                    ¿Estás disponible para atender?
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {barberStatus === 'disponible'
                      ? 'Puedes recibir clientes presenciales.'
                      : 'Estás atendiendo a un cliente. Los clientes presenciales verán que estás ocupado.'}
                  </p>
                </div>
                <button
                  onClick={toggleBarberStatus}
                  className={`relative px-8 py-4 rounded-2xl font-bold text-sm uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                    barberStatus === 'disponible'
                      ? 'bg-green-500/20 text-green-400 border-2 border-green-500/50 hover:bg-green-500/30 shadow-lg shadow-green-500/10'
                      : 'bg-red-500/20 text-red-400 border-2 border-red-500/50 hover:bg-red-500/30 shadow-lg shadow-red-500/10'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full ${
                      barberStatus === 'disponible' ? 'bg-green-400 animate-pulse' : 'bg-red-400 animate-pulse'
                    }`}></span>
                    {barberStatus === 'disponible' ? 'Disponible' : 'Ocupado'}
                  </span>
                </button>
              </div>
            </section>

            <section className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
              <div className="flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center mb-6">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
                    CITAS DE HOY
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-white">
                    Citas agendadas para hoy
                  </h2>
                  <p className="text-sm text-slate-400 max-w-2xl leading-relaxed mt-1">
                    {todayDayLabel} — Revisa y confirma las citas pendientes de los clientes.
                  </p>
                </div>
                <span className="text-cyan-400 text-xs font-mono bg-cyan-400/10 px-3 py-1.5 rounded-full border border-cyan-400/20 shrink-0">
                  {currentTimeLabel}
                </span>
              </div>

              {renderTodayAppointments()}
            </section>

            {/* Sound & Focus controls */}
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setSoundEnabled(prev => !prev)}
                className={`text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                  soundEnabled
                    ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20 hover:bg-cyan-500/20'
                    : 'bg-slate-800/50 text-slate-500 border-slate-700/30 hover:text-slate-400'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                {soundEnabled ? 'Sonido' : 'Silencio'}
              </button>
              <button
                onClick={() => setFocusMode(prev => !prev)}
                className={`text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
                  focusMode
                    ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 hover:bg-indigo-500/20'
                    : 'bg-slate-800/50 text-slate-500 border-slate-700/30 hover:text-slate-400'
                }`}
              >
                {focusMode ? <Sparkles className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
                {focusMode ? 'Focus' : 'Normal'}
              </button>
            </div>

            <section className="glass-panel p-4 sm:p-6 rounded-2xl border border-cyan-500/10">
              <div className="mb-6">
                <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
                  ESTADÍSTICAS
                </span>
                <h2 className="font-serif text-2xl font-bold text-white">
                  Resumen del período
                </h2>
              </div>
              <StatsDashboard
                netBalance={netBalance}
                appointmentsCount={appointmentsCount}
                cutsCount={cutsCount}
                beardsCount={beardsCount}
                comboCount={comboCount}
              />
            </section>

            <section className="glass-panel p-4 sm:p-6 rounded-2xl border border-red-500/10">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.35em] text-red-400 font-bold font-mono block mb-2">
                    PELIGRO
                  </span>
                  <h2 className="font-serif text-xl font-bold text-white">
                    Reiniciar todos los datos
                  </h2>
                  <p className="text-xs text-slate-400 mt-1 max-w-lg">
                    Borra todos los casos, productos, contabilidad y estado del barbero. Esta acción no se puede deshacer.
                  </p>
                </div>
                <button
                  onClick={async () => {
                    if (window.confirm('¿Estás seguro? Se borrarán TODOS los datos. Esta acción no se puede deshacer.')) {
                      await resetAllData();
                      window.location.reload();
                    }
                  }}
                  className="px-6 py-3 rounded-2xl font-bold text-sm uppercase tracking-wider bg-red-500/20 text-red-400 border-2 border-red-500/50 hover:bg-red-500/30 cursor-pointer transition-all shrink-0"
                >
                  Reset
                </button>
              </div>
            </section>
            </motion.div>
            )}

            {adminSubTab === 'turnos' && (
            <motion.div
              key="turnos"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">

              {/* Card 2: Appointments */}
              <div className="lg:col-span-6 glass-panel p-6 rounded-2xl border-l-4 border-[#818cf8] flex flex-col justify-between space-y-4 shadow-[0_0_15px_rgba(129,140,248,0.1)]">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-mono tracking-widest uppercase font-extrabold text-slate-500">
                      Citas Agendadas
                    </span>
                    <span className="text-xs text-[#818cf8] font-semibold bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-[#818cf8]/10 uppercase tracking-widest font-mono">
                      ACTIVA
                    </span>
                  </div>
                  <h3 className="font-serif text-3.5xl md:text-4xl font-extrabold text-white tracking-tight">
                    {appointmentsCount}
                  </h3>
                </div>
                <p className="text-[11px] text-slate-550 font-semibold font-mono uppercase tracking-wider">
                  Agendadas este mes
                </p>
              </div>

              {/* Card 3: Expenses */}
              <div className="lg:col-span-6 glass-panel p-6 rounded-2xl border-l-4 border-red-500 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-mono tracking-widest uppercase font-extrabold text-slate-500">
                      Gastos &amp; Insumos
                    </span>
                    <span className={`text-xs font-semibold flex items-center px-2.5 py-0.5 rounded-full border ${thisMonthExpenses > 0 ? 'text-red-400 bg-red-500/10 border-red-500/10' : 'text-slate-500 bg-slate-800/50 border-white/5'}`}>
                      <TrendingDown className="w-3 h-3 mr-1" />
                      Este mes
                    </span>
                  </div>
                  <h3 className="font-serif text-3.5xl md:text-4xl font-extrabold text-white tracking-tight">
                    ${totalExpenses.toFixed(2)}
                  </h3>
                </div>
                <p className="text-[11px] text-slate-550 font-semibold font-mono uppercase tracking-wider">
                  ${thisMonthExpenses.toFixed(2)} en lo que va del mes
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Daily slots manager list */}
              <div className="lg:col-span-5 glass-panel p-6 rounded-2xl flex flex-col h-[520px]">
                <div className="flex justify-between items-center mb-6">
                  <div className="space-y-1">
                    <h2 className="font-serif text-xl font-bold text-white">Turnos de Hoy</h2>
                    <p className="text-[11px] text-slate-450">Toca un turno para reservarlo, confirmarlo o liberarlo.</p>
                  </div>
                  <span className="text-cyan-400 text-xs font-mono bg-cyan-400/10 px-2.5 py-1 rounded-full border border-cyan-400/20 shadow-[0_0_10px_rgba(56,189,248,0.05)]">
                    Hoy • {currentTimeLabel}
                  </span>
                </div>

                {/* Day selector carousel specifically for dashboard view */}
                <div className="flex gap-1.5 overflow-x-auto pb-4 mb-4 border-b border-[#38bdf8]/15 custom-scrollbar shrink-0">
                  {calendarDays.map((day) => {
                    const isSel = selectedDayNum === day.dayNum;
                    return (
                      <button
                        key={day.dayNum}
                        onClick={() => setSelectedDayNum(day.dayNum)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-colors ${
                          isSel
                            ? 'bg-cyan-400 text-slate-950 font-extrabold shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                            : 'bg-slate-900/60 border border-slate-800 text-slate-400 hover:text-white hover:bg-cyan-500/10'
                        }`}
                      >
                        {day.label} {day.dayNum}
                      </button>
                    );
                  })}
                </div>

                <div className="flex-grow overflow-y-auto pr-1.5 space-y-3 custom-scrollbar">
                  {filteredSlots.length === 0 ? (
                    <div className="text-center py-12 text-slate-500 text-sm italic">
                      No hay turnos configurados para este día.
                    </div>
                  ) : (
                    filteredSlots.map((slot) => {
                      const isOccupied = slot.status === 'occupied';
                      const isPending = slot.status === 'pending';

                      return (
                        <div
                          key={slot.id}
                          onClick={() => handleToggleAdminSlot(slot.id)}
                          className={`p-4 rounded-xl border flex items-center justify-between transition-all duration-300 cursor-pointer ${
                            isOccupied
                              ? 'bg-[#0f172a]/80 border-slate-900/60 hover:bg-[#1e293b]/50'
                              : isPending
                              ? 'bg-yellow-500/[0.04] border-yellow-500/20 hover:bg-yellow-500/[0.08]'
                              : 'bg-cyan-550/[0.01] border-cyan-500/15 border-dashed hover:bg-cyan-550/[0.06] shadow-[0_0_8px_rgba(56,189,248,0.03)]'
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div className="font-mono text-sm font-bold text-slate-400 w-16">
                              {slot.time}
                            </div>
                            <div className="h-6 w-[1px] bg-white/10"></div>
                            <div>
                              <p
                                className={`text-xs font-semibold ${
                                  isOccupied
                                    ? 'text-white'
                                    : isPending
                                    ? 'text-yellow-400'
                                    : 'text-cyan-500/65 italic'
                                }`}
                              >
                                {isOccupied ? slot.client : isPending ? `${slot.client} (Pendiente)` : 'Horario Disponible'}
                              </p>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                {isOccupied
                                  ? slot.service
                                  : isPending
                                  ? `${slot.service} • Clic para Confirmar`
                                  : 'Listo para llegada o cliente'}
                              </p>
                              {slot.source && (
                                <p className="text-[9px] uppercase tracking-[0.22em] text-slate-400 mt-1 font-mono">
                                  Fuente: {slot.source === 'whatsapp' ? 'WhatsApp' : slot.source === 'walk-in' ? 'Presencial' : 'Sistema'}
                                </p>
                              )}
                            </div>
                          </div>

                          <div>
                            {isOccupied ? (
                              <span className="text-[9px] font-mono uppercase bg-indigo-500/10 text-[#818cf8] px-2.5 py-1 rounded border border-[#818cf8]/20 font-bold tracking-wider">
                                booked
                              </span>
                            ) : isPending ? (
                              <span className="text-[9px] font-mono uppercase bg-yellow-500/10 text-yellow-400 px-2.5 py-1 rounded border border-yellow-500/20 font-bold tracking-wider animate-pulse">
                                pendiente
                              </span>
                            ) : (
                              <span className="text-[9px] font-mono uppercase bg-cyan-500/10 text-cyan-400 px-2.5 py-1 rounded border border-cyan-500/20 font-bold tracking-wider shadow-[0_0_10px_rgba(56,189,248,0.05)]">
                                open
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Financial Charts */}
              <div className="lg:col-span-7 space-y-8">
                {/* Real Revenue Summary */}
                <div className="glass-panel p-6 rounded-2xl space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="font-serif text-lg font-bold text-white">Resumen Financiero</h2>
                    <span className="text-[11px] font-mono tracking-wider uppercase font-bold text-gray-500">
                      2026
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-green-500/[0.04] border border-green-500/15">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-green-400 font-bold">Ingresos</p>
                      <p className="font-serif text-2xl font-bold text-white mt-1">
                        <AnimatedCounter value={totalIncome} prefix="$" decimals={2} />
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-red-500/[0.04] border border-red-500/15">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-red-400 font-bold">Gastos</p>
                      <p className="font-serif text-2xl font-bold text-white mt-1">
                        <AnimatedCounter value={totalExpenses} prefix="$" decimals={2} />
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-cyan-500/[0.04] border border-cyan-500/15">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold">Balance Neto</p>
                      <p className="font-serif text-2xl font-bold text-white mt-1">
                        <AnimatedCounter value={totalIncome - totalExpenses} prefix="$" decimals={2} />
                      </p>
                    </div>
                  </div>

                  {(totalIncome > 0 || totalExpenses > 0) && (
                    <div className="pt-2">
                      <div className="h-3 bg-[#1e293b] rounded-full overflow-hidden flex">
                        <div
                          className="bg-green-500 h-full transition-all duration-500"
                          style={{ width: `${totalIncome + totalExpenses > 0 ? (totalIncome / (totalIncome + totalExpenses)) * 100 : 0}%` }}
                        />
                        <div
                          className="bg-red-500 h-full transition-all duration-500"
                          style={{ width: `${totalIncome + totalExpenses > 0 ? (totalExpenses / (totalIncome + totalExpenses)) * 100 : 0}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] font-mono text-gray-500 mt-1.5">
                        <span>Ingresos {totalIncome + totalExpenses > 0 ? `${Math.round(totalIncome / (totalIncome + totalExpenses) * 100)}%` : '0%'}</span>
                        <span>Gastos {totalIncome + totalExpenses > 0 ? `${Math.round(totalExpenses / (totalIncome + totalExpenses) * 100)}%` : '0%'}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Service Distribution Pie Card */}
                  <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
                    <h3 className="text-sm font-semibold tracking-wide text-white mb-4">
                      Service Distribution
                    </h3>

                    {cutsCount + beardsCount + comboCount > 0 ? (
                      <div className="flex items-center gap-6">
                        {/* Animated circular wheel representation */}
                        <div className="w-24 h-24 relative shrink-0">
                          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                            <circle cx="18" cy="18" r="15.915" fill="none" stroke="#252525" strokeWidth="3" />
                            {cutsCount > 0 && (
                              <circle
                                cx="18" cy="18" r="15.915"
                                fill="none" stroke="#38bdf8" strokeWidth="3.5"
                                strokeDasharray={`${(cutsCount / (cutsCount + beardsCount + comboCount)) * 100} ${100 - (cutsCount / (cutsCount + beardsCount + comboCount)) * 100}`}
                                strokeDashoffset="0"
                              />
                            )}
                            {beardsCount > 0 && (
                              <circle
                                cx="18" cy="18" r="15.915"
                                fill="none" stroke="#818cf8" strokeWidth="3.5"
                                strokeDasharray={`${(beardsCount / (cutsCount + beardsCount + comboCount)) * 100} ${100 - (beardsCount / (cutsCount + beardsCount + comboCount)) * 100}`}
                                strokeDashoffset={-cutsCount / (cutsCount + beardsCount + comboCount) * 100}
                              />
                            )}
                            {comboCount > 0 && (
                              <circle
                                cx="18" cy="18" r="15.915"
                                fill="none" stroke="#334155" strokeWidth="3.5"
                                strokeDasharray={`${(comboCount / (cutsCount + beardsCount + comboCount)) * 100} ${100 - (comboCount / (cutsCount + beardsCount + comboCount)) * 100}`}
                                strokeDashoffset={-(cutsCount + beardsCount) / (cutsCount + beardsCount + comboCount) * 100}
                              />
                            )}
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center flex-col">
                            <span className="text-sm font-extrabold text-white">
                              {cutsCount + beardsCount + comboCount}
                            </span>
                            <span className="text-[8px] text-gray-500 font-bold uppercase tracking-wider">Citas</span>
                          </div>
                        </div>

                        {/* Legend Labels */}
                        <div className="text-xs space-y-2 flex-grow">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8]"></span>
                              <span className="text-slate-400 font-sans">Cortes ({cutsCount})</span>
                            </div>
                            <span className="font-mono text-slate-300 font-semibold">
                              {Math.round((cutsCount / (cutsCount + beardsCount + comboCount)) * 100)}%
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-[#818cf8]"></span>
                              <span className="text-slate-400 font-sans">Perfilado ({beardsCount})</span>
                            </div>
                            <span className="font-mono text-slate-300 font-semibold">
                              {Math.round((beardsCount / (cutsCount + beardsCount + comboCount)) * 100)}%
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-[#334155]"></span>
                              <span className="text-slate-400 font-sans">Combo ({comboCount})</span>
                            </div>
                            <span className="font-mono text-slate-300 font-semibold">
                              {Math.round((comboCount / (cutsCount + beardsCount + comboCount)) * 100)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-500">
                        <p className="text-sm italic">Sin datos de servicios aún.</p>
                      </div>
                    )}
                  </div>

                  {/* Top performer highlight widget */}
                  <div className="glass-panel p-6 rounded-2xl bg-cyan-950/10 border-cyan-500/15 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-cyan-400">
                        <Sparkles className="w-4 h-4 text-cyan-400" />
                        <h4 className="text-xs font-bold font-mono uppercase tracking-widest">
                          Servicio más solicitado
                        </h4>
                      </div>
                      <p className="font-serif text-lg font-bold text-white leading-snug">
                        {topServiceName}
                      </p>
                    </div>

                    {appointmentsCount > 0 && (
                      <div className="space-y-1 pt-4">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-4xl font-extrabold text-cyan-400 tracking-tight blue-glow">
                            {appointmentsCount > 0 ? Math.round(topServiceCount / appointmentsCount * 100) : 0}%
                          </span>
                          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider font-sans">
                            de reservas totales
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-light">
                          {topServiceCount} reserva{topServiceCount !== 1 ? 's' : ''} realizadas
                        </p>
                      </div>
                    )}
                    {appointmentsCount === 0 && (
                      <div className="pt-4">
                        <p className="text-[11px] text-slate-500 font-light italic">
                          Sin reservas todavía.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            </motion.div>
            )}

            {adminSubTab === 'servicios' && (
            <motion.div
              key="servicios"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
            <section className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
              <div className="flex flex-col lg:flex-row justify-between gap-4 mb-6 items-start lg:items-center">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
                    CATÁLOGO DE SERVICIOS
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-white">Modificar servicios y precios</h2>
                  <p className="text-sm text-slate-400 max-w-2xl leading-relaxed mt-2">
                    Ajusta los nombres, los precios y la descripción de los servicios. El cliente verá estos cambios al reservar.
                  </p>
                </div>
                <button
                  onClick={handleAddService}
                  className="bg-[#38bdf8] hover:bg-[#22c3f1] text-[#020617] font-bold text-xs px-4 py-3 rounded-full uppercase tracking-wider shadow-lg shadow-[#38bdf8]/15"
                >
                  Añadir servicio
                </button>
              </div>

              <div className="grid gap-4">
                {services.map((service) => (
                  <div key={service.id} className="grid gap-3 p-5 bg-slate-950/60 border border-white/5 rounded-3xl">
                    <div className="flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono">
                            Servicio
                          </span>
                          <button
                            onClick={() => handleRemoveService(service.id)}
                            className="text-xs text-slate-400 hover:text-rose-400 transition-colors"
                          >
                            Eliminar
                          </button>
                        </div>
                        <input
                          value={service.name}
                          onChange={(e) => handleServiceFieldChange(service.id, 'name', e.target.value)}
                          className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                          placeholder="Nombre del servicio"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3 w-full md:w-auto">
                        <input
                          type="number"
                          min={0}
                          value={service.price}
                          onChange={(e) => handleServiceFieldChange(service.id, 'price', Number(e.target.value))}
                          className="bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                          placeholder="Precio"
                        />
                        <input
                          value={service.duration}
                          onChange={(e) => handleServiceFieldChange(service.id, 'duration', e.target.value)}
                          className="bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                          placeholder="Duración"
                        />
                      </div>
                    </div>

                    <input
                      value={service.description}
                      onChange={(e) => handleServiceFieldChange(service.id, 'description', e.target.value)}
                      className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                      placeholder="Descripción breve"
                    />
                  </div>
                ))}
              </div>
            </section>
            </motion.div>
            )}

            {adminSubTab === 'products' && (
              <motion.div
                key="products"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
              <div className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
                <AdminProducts />
              </div>
              </motion.div>
            )}

            {adminSubTab === 'accounting' && (
              <motion.div
                key="accounting"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
              <div className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
                <AdminAccounting />
              </div>
              </motion.div>
            )}

            {adminSubTab === 'results' && (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
              <div className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
                <AdminResults />
              </div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>
        )}
      </main>

      {/* Walk-in FAB: toggle barber atención presencial */}
      {activeTab === 'admin' && (
        <button
          onClick={handleRegisterWalkIn}
          className={`fixed bottom-24 md:bottom-8 right-6 w-14 h-14 rounded-full flex items-center justify-center active:scale-90 hover:scale-105 transition-all z-50 duration-300 cursor-pointer shadow-[0_8px_30px_rgba(56,189,248,0.35)] ${
            barberStatus === 'ocupado'
              ? 'bg-rose-500 shadow-[0_8px_30px_rgba(239,68,68,0.35)]'
              : 'bg-cyan-400'
          }`}
          title={barberStatus === 'ocupado' ? 'Finalizar atención' : 'Iniciar atención presencial'}
        >
          {barberStatus === 'ocupado' ? (
            <X className="w-6 h-6 text-white font-extrabold" />
          ) : (
            <Plus className="w-6 h-6 text-slate-950 font-extrabold" />
          )}
        </button>
      )}

      {/* WhatsApp Contact FAB: always visible for clients */}
      {activeTab === 'client' && (
        <button
          onClick={() => sendWhatsApp('573182305080', 'Hola, quisiera comunicarme con el barbero de Barbería SARIAS.')}
          className="fixed bottom-24 md:bottom-8 right-6 w-14 h-14 rounded-full flex items-center justify-center active:scale-90 hover:scale-105 transition-all z-50 duration-300 cursor-pointer bg-[#25D366] shadow-[0_8px_30px_rgba(37,211,102,0.35)]"
          title="Contactar al barbero por WhatsApp"
        >
          <Smartphone className="w-6 h-6 text-white font-extrabold" />
        </button>
      )}



      {/* Bottom Nav Bar (Mobile-only) */}
      <nav id="bottom-navbar" className="md:hidden fixed bottom-0 left-0 w-full h-20 bg-[#0f172a]/95 backdrop-blur-2xl border-t border-[#38bdf8]/15 z-40 shadow-[0_-8px_30px_rgba(0,0,0,0.6)] flex justify-around items-center px-4">
        <button
          onClick={() => {
            setActiveTab('client');
            setBookingStep(1);
          }}
          className={`flex flex-col items-center justify-center gap-1 transition-all ${
            activeTab === 'client' ? 'text-cyan-400 font-bold' : 'text-slate-450'
          }`}
        >
          <Calendar className="w-5.5 h-5.5" />
          <span className="text-[10px] font-medium tracking-wide uppercase">Reservas</span>
        </button>

        <button
          onClick={handleRequestAdminPanel}
          className={`flex flex-col items-center justify-center gap-1 transition-all ${
            activeTab === 'admin' ? 'text-[#818cf8] font-bold' : 'text-slate-450'
          }`}
        >
          <TrendingUp className="w-5.5 h-5.5" />
          <span className="text-[10px] font-medium tracking-wide uppercase">Dashboard</span>
        </button>
      </nav>

      {/* Beautiful Footer */}
      <footer className="bg-[#020617] border-t border-[#38bdf8]/15 py-12 px-6 w-full text-center space-y-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Scissors className="w-4 h-4 text-cyan-400" />
            <span className="font-sans text-sm font-extrabold tracking-widest text-cyan-300">
              Barbería SARIAS
            </span>
          </div>

          <nav className="flex flex-wrap justify-center gap-6 text-xs text-slate-400">
            <a href="#" className="hover:text-cyan-400 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-cyan-400 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-cyan-400 transition-colors">Contacto</a>
          </nav>

          <p className="text-[10px] text-slate-500 font-mono">
            © 2026 Barbería SARIAS. TODOS LOS DERECHOS RESERVADOS.
          </p>
        </div>
      </footer>
    </div>
  );
}
