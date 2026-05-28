interface Props {
  text?: string;
  className?: string;
}

export default function LoadingSpinner({ text = 'Cargando...', className = '' }: Props) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 ${className}`}>
      <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin mb-3"></div>
      <p className="text-xs text-slate-500 font-mono tracking-wider">{text}</p>
    </div>
  );
}
