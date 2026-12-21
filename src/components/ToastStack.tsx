import { Bell, CheckCircle2, AlertTriangle, X, Info } from 'lucide-react';
import type { AppToast } from '../types';

interface ToastStackProps {
  toasts: AppToast[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((toast) => {
        const iconMap = {
          emerald: <CheckCircle2 className="h-4 w-4 text-[#06B6D4] shrink-0 mt-0.5" />,
          amber: <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />,
          sky: <Bell className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />,
          rose: <Info className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />,
        };
        const borderMap = {
          emerald: 'border-[#06B6D4]/35',
          amber: 'border-amber-500/35',
          sky: 'border-sky-500/35',
          rose: 'border-rose-500/35',
        };

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${borderMap[toast.tone]} bg-[#101619]/95 backdrop-blur-md p-3.5 shadow-xl`}
            role="status"
          >
            {iconMap[toast.tone]}
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#EFF4F6] leading-snug">
                {toast.title}
              </p>
              <p className="mt-0.5 text-[12px] text-[#94A6AE] leading-snug">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-[#667982] hover:text-[#EFF4F6] p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
              aria-label={`Dismiss ${toast.title}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
