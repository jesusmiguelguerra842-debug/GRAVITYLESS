import { type ReactNode } from 'react';
import { ToastProvider } from './context/ToastContext';
import { BarberProvider } from './context/BarberContext';
import { BookingProvider } from './context/BookingContext';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <BarberProvider>
        <BookingProvider>
          {children}
        </BookingProvider>
      </BarberProvider>
    </ToastProvider>
  );
}
