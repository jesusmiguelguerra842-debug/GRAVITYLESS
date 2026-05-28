/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BookingSlot, RevenueData, ServiceDistribution } from './types';

export const DATA_VERSION = '1';

export interface CalendarDay {
  label: string;
  dayNum: string;
  fullDate: string;
}

export function getCalendarDays(): CalendarDay[] {
  const today = new Date();
  const days: CalendarDay[] = [];
  const dayLabels = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const dayNum = date.getDate().toString();
    const label = dayLabels[date.getDay()];
    const fullDate = date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    const capitalized = fullDate.charAt(0).toUpperCase() + fullDate.slice(1);
    days.push({ label, dayNum, fullDate: capitalized });
  }

  return days;
}

export function getInitialSlots(calendarDays: CalendarDay[]): BookingSlot[] {
  const timeSlots = ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'];
  const slots: BookingSlot[] = [];

  calendarDays.forEach((day) => {
    timeSlots.forEach((time) => {
      slots.push({
        id: `${day.dayNum}-${time.replace(/[\s:]/g, '')}`,
        time,
        status: 'available' as const,
        client: '',
        service: '',
        date: day.dayNum,
      });
    });
  });

  return slots;
}

export const PREMIUM_SERVICES = [
  {
    id: 'haircut',
    name: 'Corte Ejecutivo',
    price: 35,
    iconName: 'scissors',
    description: 'Corte preciso, lavado con productos naturales y peinado con estilo impecable.',
    duration: '45 Minutos',
    accent: 'Acabado con toalla caliente',
    popular: false,
  },
  {
    id: 'beard',
    name: 'Perfilado de Barba',
    price: 25,
    iconName: 'face',
    description: 'Perfilado a navaja, hidratación profunda y masaje facial relajante.',
    duration: '30 Minutos',
    accent: 'Aceites esenciales',
    popular: true,
  },
  {
    id: 'combo',
    name: 'Combo Completo',
    price: 50,
    iconName: 'award',
    description: 'Experiencia completa: Corte Ejecutivo + Perfilado de Barba + bebida de cortesía.',
    duration: '75 Minutos',
    accent: 'Bebida de cortesía',
    popular: false,
  },
];

export const CALENDAR_DAYS = [
  { label: 'L', dayNum: '14', fullDate: 'Lunes, May 25' },
  { label: 'M', dayNum: '15', fullDate: 'Martes, May 26' },
  { label: 'X', dayNum: '16', fullDate: 'Miércoles, May 27' },
  { label: 'J', dayNum: '17', fullDate: 'Jueves, May 28' }, // Current day in metadata!
  { label: 'V', dayNum: '18', fullDate: 'Viernes, May 29' },
  { label: 'S', dayNum: '19', fullDate: 'Sábado, May 30' },
  { label: 'D', dayNum: '20', fullDate: 'Domingo, May 31' },
];

export const INITIAL_REVENUE_DATA: RevenueData[] = [
  { month: 'Ene', amount: 8400 },
  { month: 'Feb', amount: 9800 },
  { month: 'Mar', amount: 9200 },
  { month: 'Abr', amount: 10800 },
  { month: 'May', amount: 11900 },
  { month: 'Jun', amount: 12450 },
];

export const INITIAL_SERVICE_DISTRIBUTION: ServiceDistribution[] = [
  { name: 'Cortes Master', percentage: 55, count: 101, color: '#f2ca50' }, // Gold
  { name: 'Perfilado Barba', percentage: 25, count: 46, color: '#4b8eff' }, // Electric Blue
  { name: 'Tratamientos Combo', percentage: 20, count: 37, color: '#353534' }, // Charcoal Dark
];

export const INITIAL_BOOKING_SLOTS: BookingSlot[] = [
  // Day 17 (Jueves) - To show pre-filled exactly like Today's slots image
  { id: '17-0900', time: '09:00 AM', status: 'occupied', client: 'Julian Casablancas', service: 'Perfilado de Barba', phone: '+34 611 222 333', date: '17' },
  { id: '17-1000', time: '10:00 AM', status: 'occupied', client: 'Alex Turner', service: 'Combo Completo', phone: '+34 655 444 333', date: '17' },
  { id: '17-1100', time: '11:00 AM', status: 'available', client: '', service: '', date: '17' },
  { id: '17-1200', time: '12:00 PM', status: 'pending', client: 'Kevin Parker', service: 'Corte Ejecutivo', phone: '+34 677 888 999', date: '17' },
  { id: '17-1400', time: '02:00 PM', status: 'available', client: '', service: '', date: '17' },
  { id: '17-1500', time: '03:00 PM', status: 'occupied', client: 'Miles Kane', service: 'Corte Ejecutivo', phone: '+34 655 888 777', date: '17' },
  { id: '17-1600', time: '04:00 PM', status: 'available', client: '', service: '', date: '17' },
  { id: '17-1700', time: '05:00 PM', status: 'available', client: '', service: '', date: '17' },

  // Day 16 (Miércoles)
  { id: '16-0900', time: '09:00 AM', status: 'occupied', client: 'Damian Albarn', service: 'Corte Ejecutivo', date: '16' },
  { id: '16-1000', time: '10:00 AM', status: 'occupied', client: 'Paul McCartney', service: 'Perfilado de Barba', date: '16' },
  { id: '16-1100', time: '11:00 AM', status: 'occupied', client: 'Dave Grohl', service: 'Combo Completo', date: '16' },
  { id: '16-1200', time: '12:00 PM', status: 'occupied', client: 'Liam Gallagher', service: 'Corte Ejecutivo', date: '16' },
  { id: '16-1400', time: '02:00 PM', status: 'available', client: '', service: '', date: '16' },
  { id: '16-1500', time: '03:00 PM', status: 'available', client: '', service: '', date: '16' },

  // Other days generally open with some bookings
  ...['14', '15', '18', '19', '20'].flatMap(day => [
    { id: `${day}-0900`, time: '09:00 AM', status: 'available', client: '', service: '', date: day },
    { id: `${day}-1000`, time: '10:00 AM', status: day === '18' ? 'occupied' : 'available', client: day === '18' ? 'Gus Depardieu' : '', service: 'Corte Ejecutivo', date: day },
    { id: `${day}-1100`, time: '11:00 AM', status: 'available', client: '', service: '', date: day },
    { id: `${day}-1200`, time: '12:00 PM', status: 'available', client: '', service: '', date: day },
    { id: `${day}-1400`, time: '02:00 PM', status: 'available', client: '', service: '', date: day },
    { id: `${day}-1500`, time: '03:00 PM', status: day === '19' ? 'occupied' : 'available', client: day === '19' ? 'Thom Yorke' : '', service: 'Combo Completo', date: day },
    { id: `${day}-1600`, time: '04:00 PM', status: 'available', client: '', service: '', date: day },
  ] as BookingSlot[]),
];
