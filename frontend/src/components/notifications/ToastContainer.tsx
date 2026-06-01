import { X, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToastStore } from '@/store/toastStore';
import { cn } from '@/lib/utils';

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore();
  const navigate = useNavigate();

  if (!toasts.length) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-3 w-full max-w-sm pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="alert"
          className={cn(
            'pointer-events-auto toast-slide-in',
            'rounded-xl border border-sky-200 bg-white shadow-lg p-4 flex gap-3'
          )}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600">
            <Bell className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-slate-900 text-sm">{toast.title}</p>
            <p className="text-sm text-slate-600 mt-0.5 line-clamp-2">{toast.message}</p>
            {toast.link && (
              <button
                type="button"
                className="text-xs font-medium text-sky-600 hover:underline mt-2"
                onClick={() => {
                  dismiss(toast.id);
                  navigate(toast.link!);
                }}
              >
                View details →
              </button>
            )}
          </div>
          <button
            type="button"
            className="shrink-0 text-slate-400 hover:text-slate-600"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
