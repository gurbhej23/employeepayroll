import { isValidElement } from "react";

const tones = {
  blue: {
    icon: "text-blue-600",
    iconBg: "bg-blue-50",
    accent: "bg-blue-500",
    meta: "text-blue-700",
  },
  green: {
    icon: "text-emerald-600",
    iconBg: "bg-emerald-50",
    accent: "bg-emerald-500",
    meta: "text-emerald-700",
  },
  emerald: {
    icon: "text-emerald-600",
    iconBg: "bg-emerald-50",
    accent: "bg-emerald-500",
    meta: "text-emerald-700",
  },
  amber: {
    icon: "text-amber-600",
    iconBg: "bg-amber-50",
    accent: "bg-amber-500",
    meta: "text-amber-700",
  },
  orange: {
    icon: "text-orange-600",
    iconBg: "bg-orange-50",
    accent: "bg-orange-500",
    meta: "text-orange-700",
  },
  red: {
    icon: "text-rose-600",
    iconBg: "bg-rose-50",
    accent: "bg-rose-500",
    meta: "text-rose-700",
  },
  rose: {
    icon: "text-rose-600",
    iconBg: "bg-rose-50",
    accent: "bg-rose-500",
    meta: "text-rose-700",
  },
  indigo: {
    icon: "text-indigo-600",
    iconBg: "bg-indigo-50",
    accent: "bg-indigo-500",
    meta: "text-indigo-700",
  },
  violet: {
    icon: "text-violet-600",
    iconBg: "bg-violet-50",
    accent: "bg-violet-500",
    meta: "text-violet-700",
  },
  purple: {
    icon: "text-purple-600",
    iconBg: "bg-purple-50",
    accent: "bg-purple-500",
    meta: "text-purple-700",
  },
  sky: {
    icon: "text-sky-600",
    iconBg: "bg-sky-50",
    accent: "bg-sky-500",
    meta: "text-sky-700",
  },
  cyan: {
    icon: "text-cyan-600",
    iconBg: "bg-cyan-50",
    accent: "bg-cyan-500",
    meta: "text-cyan-700",
  },
};

export default function StatCard({
  title,
  value,
  icon,
  color,
  iconBg,
  iconColor,
  iconStyle,
  description,
  subtitle,
  loading = false,
  percentage,
  accent = true,
  compact = false,
  showIconBackground = true,
  accentClassName = "",
  descriptionClassName = "",
  className = "",
}) {
  const utilityTone = [color, iconStyle, iconBg, iconColor]
    .filter((value) => typeof value === "string")
    .map((value) => value.match(/(?:^|\s)(?:bg|text)-([a-z]+)-/)?.[1])
    .find((value) => tones[value]);
  const tone = tones[color] || tones[utilityTone] || tones.indigo;
  const hasUtilityColor =
    typeof color === "string" && /(?:bg-|text-)/.test(color);
  const iconClassSource =
    iconStyle ||
    (iconBg
      ? `${iconBg} ${iconColor || color || ""}`
      : hasUtilityColor
        ? color
        : tone.icon);
  const iconClasses = iconClassSource
    .split(/\s+/)
    .filter((className) => className && !className.startsWith("bg-"))
    .join(" ");
  const iconBackground =
    iconBg ||
    iconStyle?.split(/\s+/).find((className) => className.startsWith("bg-")) ||
    tone.iconBg;
  const Icon = icon;
  const iconContent = isValidElement(icon) ? (
    icon
  ) : Icon ? (
    <Icon size={23} />
  ) : null;
  const supportingText = subtitle || description;

  return (
    <article
      className={`group relative flex ${compact ? "min-h-[100px] p-3" : "min-h-[142px] p-4"} flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md ${className}`}
    >
      {(accent || percentage) && (
        <div
          className={`absolute inset-x-0 top-0 h-1 ${accentClassName || tone.accent}`}
        />
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`${compact ? "text-xs" : "text-sm"} font-semibold text-slate-500`}>{title}</p>
          <p className={`${compact ? "mt-2 text-xl" : "mt-3 text-3xl"} break-words font-bold tracking-tight text-slate-900 tabular-nums`}>
            {loading ? (
              <span
                aria-label="Loading value"
                className="inline-block h-7 w-20 animate-pulse rounded-md bg-slate-200 align-middle"
              />
            ) : (
              value
            )}
          </p>
        </div>

        {iconContent && (
          <div
            className={`flex ${compact ? "h-9 w-9 rounded-lg" : "h-12 w-12 rounded-xl"} shrink-0 items-center justify-center transition-transform duration-200 group-hover:scale-105 ${showIconBackground ? iconBackground : ""} ${iconClasses}`}
          >
            {iconContent}
          </div>
        )}
      </div>

      {(supportingText || percentage) && (
        <div className={`flex flex-wrap items-center justify-between border-t border-slate-100 ${compact ? "pt-2" : "pt-3"}`}>
          {supportingText && (
            <p
              className={`${compact ? "text-[11px] leading-4" : "text-xs leading-5"} min-w-0 text-slate-500 ${descriptionClassName}`}
            >
              {supportingText}
            </p>
          )}
          {percentage && (
            <span className={`shrink-0 text-[11px] font-semibold ${tone.meta}`}>
              {percentage}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
