import React from 'react';

interface AdminPinModalProps {
  isOpen: boolean;
  pinInput: string;
  error: string | null;
  onPinChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export default function AdminPinModal({ isOpen, pinInput, error, onPinChange, onSubmit, onClose }: AdminPinModalProps) {
  if (!isOpen) return null;

  return (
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
            onClick={onClose}
            className="text-slate-400 hover:text-white text-sm font-semibold"
          >
            Cerrar
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-[0.35em] text-slate-500 font-bold">
              Código
            </label>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => onPinChange(e.target.value)}
              className="mt-3 w-full rounded-2xl border border-white/10 bg-[#0f172a] px-4 py-3 text-white outline-none transition focus:border-cyan-400"
              placeholder="Ej. 1234"
              autoFocus
            />
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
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
  );
}
