import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function ToastBanner() {
  const { toast } = useStore();
  if (!toast) return null;

  const isError = toast.type === 'error';
  return (
    <div className="fixed bottom-5 right-5 z-50 animate-fade-in-up">
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-sm font-medium ${
          isError
            ? 'bg-rose-600 text-white border-rose-500'
            : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-800 dark:border-slate-200'
        }`}
      >
        {isError ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 dark:text-emerald-600" />}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
