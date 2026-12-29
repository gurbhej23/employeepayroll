import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";

const variants = {
  info: {
    icon: Info,
    classes: "border-blue-200 bg-blue-50 text-blue-800",
    iconClasses: "text-blue-600",
  },
  success: {
    icon: CheckCircle2,
    classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
    iconClasses: "text-emerald-600",
  },
  warning: {
    icon: TriangleAlert,
    classes: "border-amber-200 bg-amber-50 text-amber-800",
    iconClasses: "text-amber-600",
  },
  error: {
    icon: AlertCircle,
    classes: "border-rose-200 bg-rose-50 text-rose-800",
    iconClasses: "text-rose-600",
  },
};

export default function Notice({
  type = "info",
  title,
  children,
  className = "",
  role,
}) {
  const variant = variants[type] || variants.info;
  const Icon = variant.icon;
  return (
    <div
      role={role || (type === "error" ? "alert" : "status")}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm ${variant.classes} ${className}`}
    >
      <Icon size={18} className={`mt-0.5 shrink-0 ${variant.iconClasses}`} />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-1 leading-5" : "leading-5"}>{children}</div>
      </div>
    </div>
  );
}
