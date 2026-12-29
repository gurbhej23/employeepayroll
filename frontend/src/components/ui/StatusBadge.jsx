import {
  Banknote,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Clock3,
  XCircle,
} from "lucide-react";

const statusStyles = {
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PRESENT: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PAID: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  VERIFIED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  PENDING_APPROVAL: "bg-amber-50 text-amber-700 ring-amber-200",
  LATE: "bg-orange-50 text-orange-700 ring-orange-200",
  HALF_DAY: "bg-orange-50 text-orange-700 ring-orange-200",
  ABSENT: "bg-rose-50 text-rose-700 ring-rose-200",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-200",
  TERMINATED: "bg-rose-50 text-rose-700 ring-rose-200",
  DELETED: "bg-rose-50 text-rose-700 ring-rose-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200",
  ON_LEAVE: "bg-blue-50 text-blue-700 ring-blue-200",
  HOLIDAY: "bg-violet-50 text-violet-700 ring-violet-200",
  INACTIVE: "bg-slate-100 text-slate-600 ring-slate-200",
  RESIGNED: "bg-slate-100 text-slate-600 ring-slate-200",
  DRAFT: "bg-slate-100 text-slate-600 ring-slate-200",
};

const statusIcons = {
  ACTIVE: CheckCircle2,
  PRESENT: CheckCircle2,
  APPROVED: CheckCircle2,
  PAID: Banknote,
  VERIFIED: CheckCircle2,
  PENDING: Clock3,
  PENDING_APPROVAL: Clock3,
  LATE: Clock3,
  HALF_DAY: Clock3,
  ABSENT: XCircle,
  REJECTED: XCircle,
  TERMINATED: XCircle,
  DELETED: XCircle,
  CANCELLED: XCircle,
  ON_LEAVE: CalendarDays,
  HOLIDAY: CalendarDays,
  INACTIVE: CircleDot,
  RESIGNED: CircleDot,
  DRAFT: CircleDot,
};

const humanizeStatus = (status) =>
  String(status || "UNKNOWN")
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function StatusBadge({
  status,
  label,
  indicator = "dot",
  className = "",
}) {
  const normalizedStatus = String(status || "UNKNOWN").toUpperCase();
  const Icon = statusIcons[normalizedStatus];
  const style = statusStyles[normalizedStatus] || statusStyles.INACTIVE;

  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style} ${className}`}
    >
      {indicator === "icon" && Icon ? (
        <Icon size={13} className="shrink-0" />
      ) : indicator === "dot" ? (
        <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
      ) : null}
      <span>{label || humanizeStatus(status)}</span>
    </span>
  );
}
