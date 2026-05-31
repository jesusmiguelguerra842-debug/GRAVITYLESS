import { Plus, X, Smartphone } from 'lucide-react';

interface FABsProps {
  activeTab: 'client' | 'admin';
  barberStatus: 'disponible' | 'ocupado';
  onRegisterWalkIn: () => void;
  onSendWhatsApp: () => void;
}

export default function FABs({ activeTab, barberStatus, onRegisterWalkIn, onSendWhatsApp }: FABsProps) {
  return (
    <>
      {activeTab === 'admin' && (
        <button
          onClick={onRegisterWalkIn}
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

      {activeTab === 'client' && (
        <button
          onClick={onSendWhatsApp}
          className="fixed bottom-24 md:bottom-8 right-6 w-14 h-14 rounded-full flex items-center justify-center active:scale-90 hover:scale-105 transition-all z-50 duration-300 cursor-pointer bg-[#25D366] shadow-[0_8px_30px_rgba(37,211,102,0.35)]"
          title="Contactar al barbero por WhatsApp"
        >
          <Smartphone className="w-6 h-6 text-white font-extrabold" />
        </button>
      )}
    </>
  );
}
