import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import IconButton from "./IconButton";

const variants = {
  success: { className: "bg-emerald-600", icon: CheckCircle2 },
  error: { className: "bg-rose-600", icon: AlertCircle },
  info: { className: "bg-slate-800", icon: Info },
};

export default function ToastNotice({
  message,
  type = "info",
  onClose,
  className = "",
}) {
  if (!message) return null;

  const variant = variants[type] || variants.info;
  const Icon = variant.icon;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      aria-live={type === "error" ? "assertive" : "polite"}
      className={`fixed right-4 top-4 z-[100] w-[calc(100%_-_2rem)] max-w-sm ${className}`}
    >
      <div
        className={`flex items-start gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold text-white shadow-xl shadow-slate-900/15 ${variant.className}`}
      >
        <Icon size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1 leading-5">{message}</p>
        {onClose && (
          <IconButton
            onClick={onClose}
            label="Dismiss notification"
            icon={X}
            className="!-mr-1 !-mt-1 !h-8 !w-8 shrink-0 text-white/80 hover:!bg-white/15 hover:!text-white focus-visible:!ring-white/80"
          />
        )}
      </div>
    </div>
  );
}
