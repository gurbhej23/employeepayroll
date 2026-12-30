import { useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

const variants = {
  success: {
    className: "border-emerald-200 bg-emerald-50 text-emerald-900",
    iconClassName: "text-emerald-700",
    icon: CheckCircle2,
  },
  error: {
    className: "border-rose-200 bg-rose-50 text-rose-900",
    iconClassName: "text-rose-700",
    icon: AlertCircle,
  },
  info: {
    className: "border-sky-200 bg-sky-50 text-sky-900",
    iconClassName: "text-sky-700",
    icon: Info,
  },
};

export default function ToastNotice({
  message,
  type = "info",
  onClose,
  duration = 3500,
  className = "",
}) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!message) return undefined;

    const timerId = window.setTimeout(() => {
      onCloseRef.current?.();
    }, duration);

    return () => window.clearTimeout(timerId);
  }, [duration, message, type]);

  if (!message) return null;

  const variant = variants[type] || variants.info;
  const Icon = variant.icon;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      aria-live={type === "error" ? "assertive" : "polite"}
      className={`fixed right-4 top-4 z-[110] w-[calc(100%_-_2rem)] max-w-md ${className}`}
    >
      <div
        className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-sm font-semibold shadow-lg shadow-slate-900/10 ${variant.className}`}
      >
        <Icon
          size={19}
          className={`shrink-0 ${variant.iconClassName}`}
          aria-hidden="true"
        />
        <p className="min-w-0 flex-1 leading-5">{message}</p>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss notification"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-black/5 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
          >
            <X size={17} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
