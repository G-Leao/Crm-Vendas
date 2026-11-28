import { ReactNode } from 'react';
import { X } from 'lucide-react';
export default function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 sm:items-center sm:p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="card max-h-[92vh] w-full max-w-md space-y-3 overflow-y-auto rounded-b-none p-5 sm:rounded-b-xl">
        <div className="flex items-center justify-between"><h2 className="font-semibold">{title}</h2><button onClick={onClose} aria-label="Fechar"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}
export const Field = ({ label, error, children }: { label: string; error?: string; children: ReactNode }) => (
  <div><label className="mb-1 block text-xs text-slate-400">{label}</label>{children}{error && <p className="mt-1 text-xs text-red-400">{error}</p>}</div>
);
