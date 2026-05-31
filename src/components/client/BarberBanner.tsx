interface BarberBannerProps {
  barberStatus: 'disponible' | 'ocupado';
}

export default function BarberBanner({ barberStatus }: BarberBannerProps) {
  return (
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
  );
}
