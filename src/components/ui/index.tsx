import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

// --- Button ---
type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const sizeClass =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs min-h-[34px]'
      : size === 'lg'
        ? 'px-6 py-3.5 text-sm sm:text-base min-h-[48px]'
        : 'px-4 py-2.5 text-sm min-h-[40px]';

  const variantClass =
    variant === 'primary'
      ? 'neon-btn-primary font-semibold'
      : variant === 'secondary'
        ? 'neon-btn-secondary font-semibold'
        : variant === 'danger'
          ? 'bg-[#FF416C]/15 text-[#FF416C] border border-[#FF416C]/45 hover:bg-[#FF416C]/25 font-semibold'
          : variant === 'ghost'
            ? 'bg-transparent text-[#B9B5CC] hover:text-white hover:bg-white/5 font-medium'
            : 'bg-[#121020] text-white border border-[#8B5CF6]/30 hover:border-[#00F0FF]/60 font-medium';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF] transition-all ${sizeClass} ${variantClass} ${className}`}
      {...rest}
    >
      {loading && (
        <span
          className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}

// --- Input / Select / Textarea ---
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className = '', id, ...rest }: InputProps) {
  const input = (
    <input
      id={id}
      className={`w-full px-3.5 py-2.5 text-sm bg-[#0D0918] border ${
        error ? 'border-[#FF416C]/70' : 'border-[#8B5CF6]/25 focus:border-[#00F0FF]/70'
      } rounded-lg text-white placeholder:text-[#B9B5CC]/50 focus:outline-none focus:ring-2 focus:ring-[#00F0FF]/35 transition-colors ${className}`}
      {...rest}
    />
  );
  if (!label && !error) return input;
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-medium text-[#B9B5CC]">{label}</span>}
      {input}
      {error && <span className="text-xs text-[#FF416C]">{error}</span>}
    </label>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export function Select({ label, className = '', children, ...rest }: SelectProps) {
  const el = (
    <select
      className={`w-full px-3.5 py-2.5 text-sm bg-[#0D0918] border border-[#8B5CF6]/25 focus:border-[#00F0FF]/70 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00F0FF]/35 transition-colors ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
  if (!label) return el;
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-[#B9B5CC]">{label}</span>
      {el}
    </label>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export function Textarea({ label, className = '', ...rest }: TextareaProps) {
  const el = (
    <textarea
      className={`w-full px-3.5 py-2.5 text-sm bg-[#0D0918] border border-[#8B5CF6]/25 focus:border-[#00F0FF]/70 rounded-lg text-white placeholder:text-[#B9B5CC]/50 focus:outline-none focus:ring-2 focus:ring-[#00F0FF]/35 transition-colors ${className}`}
      {...rest}
    />
  );
  if (!label) return el;
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-[#B9B5CC]">{label}</span>
      {el}
    </label>
  );
}

// --- Card ---
export function Card({
  children,
  className = '',
  hover = false,
  accent = 'cyan',
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  accent?: 'cyan' | 'pink';
}) {
  return (
    <div
      className={`rounded-xl border border-[#8B5CF6]/24 bg-[#121020]/90 backdrop-blur-md ${
        hover ? (accent === 'pink' ? 'neon-card neon-card-pink' : 'neon-card') : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

// --- Badge (used strictly for semantic statuses with explicit labels) ---
type BadgeTone = 'neutral' | 'cyan' | 'pink' | 'purple' | 'success' | 'error' | 'warning';

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral: 'text-[#B9B5CC] bg-white/5 border-white/10',
    cyan: 'text-[#00F0FF] bg-[#00F0FF]/10 border-[#00F0FF]/30',
    pink: 'text-[#FF008C] bg-[#FF008C]/10 border-[#FF008C]/35',
    purple: 'text-[#C4B5FD] bg-[#8B5CF6]/15 border-[#8B5CF6]/35',
    success: 'text-[#00E5A0] bg-[#00E5A0]/10 border-[#00E5A0]/35',
    error: 'text-[#FF416C] bg-[#FF416C]/10 border-[#FF416C]/35',
    warning: 'text-amber-300 bg-amber-500/10 border-amber-500/35',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded border whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

// --- Modal ---
export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="absolute inset-0 bg-[#07050F]/80 backdrop-blur-sm"
      />
      <div
        className={`relative z-10 w-full ${maxWidth} rounded-2xl bg-[#121020] border border-[#8B5CF6]/40 shadow-[0_0_50px_rgba(139,92,246,0.22)] p-6 space-y-5 max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <h2 className="font-display text-xl font-bold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[#B9B5CC] hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// --- ConfirmDialog ---
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <div className="flex items-start gap-3 text-sm text-[#B9B5CC]">
        <AlertTriangle
          className={`w-5 h-5 shrink-0 mt-0.5 ${danger ? 'text-[#FF416C]' : 'text-[#00F0FF]'}`}
          aria-hidden="true"
        />
        <p className="leading-relaxed">{description}</p>
      </div>
      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          size="sm"
          loading={loading}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

// --- Dropdown ---
export function Dropdown({
  trigger,
  children,
  align = 'right',
}: {
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((p) => !p)}>{trigger}</div>
      {open && (
        <div
          className={`absolute top-full mt-2 min-w-[210px] rounded-xl bg-[#121020] border border-[#8B5CF6]/35 shadow-[0_12px_40px_rgba(0,0,0,0.65)] py-1.5 z-50 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

// --- Tabs ---
export function Tabs<T extends string>({
  items,
  active,
  onChange,
  className = '',
}: {
  items: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0D0918] border border-[#8B5CF6]/20 ${className}`}
    >
      {items.map((item) => {
        const isSelected = active === item.id;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={isSelected}
            onClick={() => onChange(item.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isSelected
                ? 'bg-[#FF008C]/20 text-white border border-[#FF008C]/50'
                : 'text-[#B9B5CC] hover:text-white border border-transparent'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

// --- DataTable ---
export interface Column<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  render: (row: T) => ReactNode;
}

export function DataTable<T extends { id?: string; uid?: string }>({
  columns,
  rows,
  emptyTitle,
  emptyDescription,
  emptyAction,
}: {
  columns: Column<T>[];
  rows: T[];
  emptyTitle: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
    );
  }
  return (
    <div className="rounded-xl border border-[#8B5CF6]/24 bg-[#121020]/90 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs font-medium text-[#B9B5CC] bg-[#0D0918]/80">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`py-3.5 px-4 sm:px-5 whitespace-nowrap ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((row, idx) => (
              <tr key={row.id || row.uid || idx} className="hover:bg-white/[0.025] transition-colors">
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={`py-3.5 px-4 sm:px-5 ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- SkeletonLoader ---
export function SkeletonLoader({ rows = 3, className = '' }: { rows?: number; className?: string }) {
  return (
    <div className={`space-y-3 animate-pulse ${className}`} aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-16 rounded-xl bg-gradient-to-r from-[#121020] via-[#1C1732] to-[#121020] border border-[#8B5CF6]/15"
        />
      ))}
    </div>
  );
}

// --- EmptyState ---
export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#8B5CF6]/30 bg-[#0D0918]/60 px-6 py-12 text-center space-y-3">
      {icon && <div className="flex justify-center text-[#00F0FF]/80">{icon}</div>}
      <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
      {description && <p className="text-sm text-[#B9B5CC] max-w-md mx-auto">{description}</p>}
      {action && <div className="pt-2 flex justify-center">{action}</div>}
    </div>
  );
}

// --- Toast ---
type ToastTone = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const showToast = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = ++counter.current;
    setToasts((prev) => [...prev, { id, tone, message }].slice(-4));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm border backdrop-blur-md shadow-xl ${
              toast.tone === 'success'
                ? 'bg-[#0D1A18]/95 border-[#00E5A0]/50 text-[#00E5A0]'
                : toast.tone === 'error'
                  ? 'bg-[#1B0D14]/95 border-[#FF416C]/50 text-[#FF416C]'
                  : 'bg-[#121020]/95 border-[#00F0FF]/45 text-[#00F0FF]'
            }`}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : toast.tone === 'error' ? (
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span className="text-white text-xs sm:text-sm leading-snug flex-1">{toast.message}</span>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-[#B9B5CC] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) return { showToast: () => {} };
  return ctx;
}
