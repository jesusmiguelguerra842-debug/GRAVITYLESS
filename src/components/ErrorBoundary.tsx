import { type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export default function ErrorBoundary({ children }: Props) {
  try {
    return <>{children}</>;
  } catch {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
          <span className="text-2xl text-red-400">!</span>
        </div>
        <h2 className="text-lg font-bold text-white mb-2">Algo sali\u00f3 mal</h2>
        <p className="text-sm text-slate-400 mb-4 max-w-md">Error inesperado</p>
      </div>
    );
  }
}
