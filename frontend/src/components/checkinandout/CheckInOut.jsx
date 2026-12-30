import { Link } from "react-router-dom"; 

import EmployeeAvatar from "../EmployeeAvatar";
import {
  RefreshCw,
  CalendarDays,
  Users,
  Calendar,
  Eye,
} from "lucide-react";

const STATUS_CONFIG = [
  { name: "Present", status: "PRESENT", color: "#16a34a" },
  { name: "Late", status: "LATE", color: "#f97316" },
  { name: "Half Day", status: "HALF_DAY", color: "#facc15" },
  { name: "Absent", status: "ABSENT", color: "#dc2626" },
  { name: "On Leave", status: "ON_LEAVE", color: "#3b82f6" },
  { name: "Holiday", status: "HOLIDAY", color: "#8b5cf6" },
];

const isLateAttendance = (record) =>
  Boolean(
    record?.isLate ||
      record?.status === "LATE" ||
      Number(record?.lateMinutes || 0) > 0,
  );

export function ClockInOut({
  activeEmployeeCount = 0,
  attendanceRecords = [],
  loading = false,
  error = "",
  onRefresh,
}) {
  const checkedInRecords = attendanceRecords.filter((record) => record.checkIn);

  const formatTime = (date) => {
    if (!date) return "--:--";

    return new Date(date).toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getStatusStyle = (status) => {
    const styles = {
      PRESENT: "bg-emerald-50 text-emerald-700",
      LATE: "bg-red-50 text-red-600",
      HALF_DAY: "bg-amber-50 text-amber-700",
      ABSENT: "bg-red-50 text-red-600",
      ON_LEAVE: "bg-blue-50 text-blue-700",
      HOLIDAY: "bg-purple-50 text-purple-700",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
  };

  const checkedInEmployeeCount = new Set(
    checkedInRecords.map(
      (record) =>
        record.employeeId?._id ||
        record.employeeId?.employmentInfo?.employeeCode ||
        record._id,
    ),
  ).size;
  const notCheckedInCount = Math.max(
    0,
    activeEmployeeCount - checkedInEmployeeCount,
  );

  return (
    <section className="flex h-fit max-h-[calc(100dvh_-_2rem)] min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-bold text-slate-900">
            Clock-In / Out
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Today's employee attendance
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Show today's employee attendance"
            className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50 sm:px-3"
          >
            <CalendarDays size={14} aria-hidden="true" />
            Today
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh today's employee attendance"
            title="Refresh attendance"
            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-indigo-700 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
              aria-hidden="true"
            />
          </button>
        </div>
      </header>

      <div className="min-h-0 max-h-[350px] flex-1 space-y-2 overflow-y-auto overscroll-contain p-3">
        {loading && (
          <div className="flex min-h-36 flex-col items-center justify-center py-8 text-center">
            <RefreshCw
              size={22}
              className="animate-spin text-indigo-600"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm text-slate-500">Loading attendance...</p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-center">
            <p className="text-sm text-rose-700">{error}</p>
            <button
              type="button"
              onClick={onRefresh}
              className="mt-2 text-sm font-semibold text-indigo-700 hover:underline"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && attendanceRecords.length === 0 && (
          <div className="flex min-h-36 flex-col items-center justify-center py-8 text-center">
            <Users size={30} className="text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              No attendance records yet today
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Employee attendance will appear here.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          attendanceRecords.map((record) => {
            const employee = record.employeeId;
            const employeeName =
              [employee?.personalInfo?.firstName, employee?.personalInfo?.lastName]
                .filter(Boolean)
                .join(" ") || "Employee";
            const employeeCode =
              employee?.employmentInfo?.employeeCode || "Employee";
            const status = record.status || "PRESENT";
            const primaryStatus = status === "LATE" ? "PRESENT" : status;
            const showLateBadge =
              (status === "PRESENT" || status === "LATE") &&
              isLateAttendance(record);
            const statusLabel = primaryStatus
              .replaceAll("_", " ")
              .toLowerCase()
              .replace(/\b\w/g, (letter) => letter.toUpperCase());

            return (
              <article
                key={record._id}
                className="flex min-h-[56px] items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 transition hover:border-indigo-200 hover:bg-slate-50/60 sm:gap-3 sm:px-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <EmployeeAvatar
                    employee={employee}
                    name={employeeName}
                    className="h-9 w-9 rounded-full text-xs"
                    fallbackClassName="bg-blue-100 text-blue-700"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-900 sm:text-sm">
                      {employeeName}
                    </p>
                    <p
                      className="truncate text-[10px] text-slate-500 sm:text-[11px]"
                      title={`${employeeCode} | In ${formatTime(record.checkIn)} | Out ${formatTime(record.checkOut)}`}
                    >
                      {employeeCode} | In {formatTime(record.checkIn)} | Out{" "}
                      {formatTime(record.checkOut)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                  <span
                    className={`rounded-full px-2 py-1 text-[9px] font-semibold sm:text-[10px] ${getStatusStyle(primaryStatus)}`}
                  >
                    {statusLabel}
                  </span>
                  {showLateBadge && (
                    <span className="rounded-full bg-orange-50 px-2 py-1 text-[9px] font-semibold text-orange-700 sm:text-[10px]">
                      Late
                    </span>
                  )}
                </div>
              </article>
            );
          })}

        {!loading &&
          !error &&
          checkedInRecords.length === 1 &&
          activeEmployeeCount > 0 && (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
              {notCheckedInCount > 0 ? (
                <>
                  <span className="tabular-nums">{notCheckedInCount}</span> active{" "}
                  {notCheckedInCount === 1 ? "employee" : "employees"} not checked
                  in yet
                </>
              ) : (
                "All active employees are currently checked in."
              )}
            </p>
          )}
      </div>

      <footer className="shrink-0 border-t border-slate-100 p-2.5">
        <Link
          to="/admin/attendance"
          className="block min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 text-center text-xs font-semibold text-slate-700 transition hover:border-indigo-100 hover:bg-indigo-50 hover:text-indigo-700"
        >
          View All Attendance
        </Link>
      </footer>
    </section>
  );
}

export function AttendanceOverviewCard({
  periodLabel = "Today",
  attendanceRecords = [],
  loading = false,
  error = "",
  onRefresh,
}) {
  const attendance = attendanceRecords;

  // Calculate status counts
  const statusData = STATUS_CONFIG.map((item) => {
    const count = attendance.filter((record) => {
      if (item.status === "LATE") return isLateAttendance(record);
      if (item.status === "PRESENT") {
        return record.status === "PRESENT" || record.status === "LATE";
      }
      return record.status === item.status;
    }).length;

    const percent =
      attendance.length > 0 ? Math.round((count / attendance.length) * 100) : 0;

    return {
      ...item,
      value: count,
      percent,
    };
  }); 
  // Absent employees
  const absentees = attendance.filter((record) => record.status === "ABSENT");

  // Get employee name
  const getEmployeeName = (record) => {
    const employee = record.employeeId;

    return (
      [employee?.personalInfo?.firstName, employee?.personalInfo?.lastName]
        .filter(Boolean)
        .join(" ") || "Employee"
    );
  };

  return (
    <section className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Attendance Overview
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Employee attendance summary
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label={`Show attendance for ${periodLabel}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-blue-600 disabled:opacity-50"
          >
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            {periodLabel}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh attendance overview"
            title="Refresh attendance"
            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-blue-600 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <div className="flex flex-col">
      {/* Loading */}
      {loading && (
        <div className="flex h-56 items-center justify-center">
          <RefreshCw className="animate-spin text-blue-600" size={25} />
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="py-10 text-center">
          <p className="text-sm text-red-600">{error}</p>

          <button
            onClick={onRefresh}
            className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Main Content */}
      {!loading && !error && (
        <div className="flex flex-col">
          {/* Semi Donut Chart */} 

          {/* Status Breakdown */}
          <div className="mt-4 space-y-2.5">
            <p className="text-sm font-semibold text-slate-800">
              Status Breakdown
            </p>

            <ul className="space-y-2.5">
              {statusData.map((item) => {
                const isZero = item.value === 0;
                const isPresent = item.status === "PRESENT";
                const isLate = item.status === "LATE";

                return (
                  <li
                    key={item.name}
                    className="flex items-center justify-between gap-3"
                  >
                    <span
                      className={`inline-flex items-center gap-2 text-sm ${
                        isZero
                          ? "text-slate-400"
                          : isPresent
                            ? "font-semibold text-slate-900"
                            : isLate
                              ? "font-semibold text-orange-700"
                            : "text-slate-600"
                      }`}
                    >
                      <span
                        className={`${
                          isZero ? "h-2 w-2 opacity-40" : "h-2.5 w-2.5"
                        } rounded-full`}
                        style={{
                          backgroundColor: item.color,
                        }}
                      />

                      {item.name}

                      <span
                        className={`text-xs tabular-nums ${
                          isZero ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        ({item.value})
                      </span>
                    </span>

                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        isZero ? "text-slate-400" : "text-slate-900"
                      }`}
                    >
                      {item.percent}%
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Absentees Footer */}
          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3.5 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                title="Counts employees explicitly marked ABSENT; employees without an attendance record are not included."
                className="whitespace-nowrap text-xs font-medium text-slate-600"
              >
                Absentees
              </span>

              <div className="flex -space-x-2">
                {absentees.slice(0, 3).map((record) => {
                  const name = getEmployeeName(record);

                  return (
                    <EmployeeAvatar
                      employee={record.employeeId}
                      name={name}
                      key={record._id}
                      title={name}
                      className="h-7 w-7 rounded-full border-2 border-white text-[10px]"
                      fallbackClassName="bg-rose-100 text-rose-700"
                    />
                  );
                })}

                {absentees.length > 3 && (
                  <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-semibold text-white">
                    +{absentees.length - 3}
                  </span>
                )}
              </div>

              <span className="text-xs font-semibold tabular-nums text-slate-700">
                {absentees.length}
              </span>
            </div>

            <Link
              to="/admin/attendance"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
            >
              <Eye size={14} />
              View Details
            </Link>
          </div>
        </div>
      )}
      </div>
    </section>
  );
}

export default ClockInOut;
