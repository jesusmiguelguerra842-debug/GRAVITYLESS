import { type ReactNode } from 'react';
import { ToastProvider } from './context/ToastContext';
import { BarberProvider } from './context/BarberContext';
import { BookingProvider } from './context/BookingContext';
import { PlayProvider } from '@playhtml/react';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <PlayProvider initOptions={{
      cursors: {
        enabled: true,
      },
    }}>
      <ToastProvider>
        <BarberProvider>
          <BookingProvider>
            {children}
          </BookingProvider>
        </BarberProvider>
      </ToastProvider>
    </PlayProvider>
  );
}
