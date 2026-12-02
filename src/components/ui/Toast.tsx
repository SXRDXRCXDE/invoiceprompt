import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { dismissToast } from '../../app/slices/settingsSlice';
import { cn } from '../../utils/cn';

export function Toast() {
  const toast = useAppSelector((state) => state.settings.toast);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      dispatch(dismissToast());
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [toast, dispatch]);

  if (!toast) return null;

  const icon =
    toast.type === 'success' ? (
      <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
    ) : toast.type === 'error' ? (
      <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
    ) : (
      <Info className="h-4 w-4 text-[#4F46E5] shrink-0" />
    );

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm w-full sm:w-auto px-4 sm:px-0">
      <div
        role="status"
        className={cn(
          'flex items-center gap-3 px-4 py-3 bg-white border rounded-lg shadow-lg text-sm text-[#111827]',
          toast.type === 'error' ? 'border-red-200' : 'border-[#E5E7EB]'
        )}
      >
        {icon}
        <span className="flex-1 text-xs sm:text-sm font-medium">{toast.message}</span>
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={() => dispatch(dismissToast())}
          className="p-1 text-[#6B7280] hover:text-[#111827] rounded"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
