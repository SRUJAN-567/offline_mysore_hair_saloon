import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function ToastStack() {
  const toasts = useAppStore((s) => s.toasts);
  const removeToast = useAppStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-16 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error' || toast.variant === 'warning'
              ? AlertCircle
              : Info;
        const accentColor =
          toast.variant === 'success'
            ? 'text-[#008A47] dark:text-[#00FF88]'
            : toast.variant === 'error'
              ? 'text-[#FF3B5C]'
              : toast.variant === 'warning'
                ? 'text-[#FFB800]'
                : 'text-[#008A47] dark:text-[#00FF88]';

        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 shadow-xl"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${accentColor}`} aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--text-primary)]">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
