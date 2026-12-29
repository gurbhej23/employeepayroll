import { RefreshCw } from "lucide-react";

const variants = {
  primary:
    "border border-indigo-600 bg-indigo-600 text-white hover:border-indigo-700 hover:bg-indigo-700 focus-visible:ring-indigo-500",
  secondary:
    "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-slate-400",
  danger:
    "border border-rose-600 bg-rose-600 text-white hover:border-rose-700 hover:bg-rose-700 focus-visible:ring-rose-500",
  success:
    "border border-emerald-600 bg-emerald-600 text-white hover:border-emerald-700 hover:bg-emerald-700 focus-visible:ring-emerald-500",
  ghost:
    "border border-transparent bg-transparent text-slate-600 hover:bg-slate-100 focus-visible:ring-slate-400",
  subtle:
    "border border-indigo-100 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 focus-visible:ring-indigo-400",
};

const sizes = {
  sm: "min-h-9 gap-1.5 rounded-lg px-3 py-2 text-xs",
  md: "min-h-11 gap-2 rounded-xl px-4 py-2.5 text-sm",
  lg: "min-h-12 gap-2 rounded-xl px-5 py-3 text-sm",
  icon: "h-10 w-10 rounded-xl p-0 text-sm",
};

export default function Button({
  as: Component = "button",
  type = "button",
  variant = "primary",
  size = "md",
  icon: Icon,
  loading = false,
  disabled = false,
  className = "",
  children,
  ...props
}) {
  const isButton = Component === "button";
  const LeadingIcon = loading ? RefreshCw : Icon;
  return (
    <Component
      {...(isButton ? { type, disabled: disabled || loading } : {})}
      aria-busy={loading || undefined}
      {...props}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${className}`}
    >
      {LeadingIcon && (
        <LeadingIcon
          size={size === "sm" ? 15 : 17}
          aria-hidden="true"
          className={loading ? "animate-spin" : ""}
        />
      )}
      {children}
    </Component>
  );
}
