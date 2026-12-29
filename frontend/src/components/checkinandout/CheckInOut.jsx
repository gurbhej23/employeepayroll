import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom"; 

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import EmployeeAvatar from "../EmployeeAvatar";
import {
  Clock3,
  RefreshCw,
  CalendarDays,
  LogIn,
  LogOut,
  Timer,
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

const getTodayDate = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const isLateAttendance = (record) =>
  Boolean(
    record?.isLate ||
      record?.status === "LATE" ||
      Number(record?.lateMinutes || 0) > 0,
  );

const requestAttendanceRecords = async (accessToken) => {
  const response = await api.get("/attendance/all-attendance", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data.attendance || [];
};

export function ClockInOut({ activeEmployeeCount = 0 }) {
  const { accessToken } = useAuth();

  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTodayAttendance = useCallback(async () => {
    if (!accessToken) return;

    try {
      const today = getTodayDate();

      const records = await requestAttendanceRecords(accessToken);
      const todayRecords = records.filter(
        (record) =>
          record.checkIn &&
          new Date(record.attendanceDate).toISOString().slice(0, 10) === today,
      );

      setAttendance(todayRecords);
      setError("");
    } catch (err) {
      console.error("Error fetching attendance:", err);
      setError(
        err.response?.data?.message || "Could not load today's attendance.",
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  const refreshTodayAttendance = () => {
    setLoading(true);
    setError("");
    return fetchTodayAttendance();
  };

  useEffect(() => {
    if (!accessToken) return;

    let active = true;
    const today = getTodayDate();

    requestAttendanceRecords(accessToken)
      .then((records) => {
        if (!active) return;
        const todayRecords = records.filter(
          (record) =>
            record.checkIn &&
            new Date(record.attendanceDate).toISOString().slice(0, 10) === today,
        );
        setAttendance(todayRecords);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        console.error("Error fetching attendance:", err);
        setError(
          err.response?.data?.message || "Could not load today's attendance.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

  // Format time
  const formatTime = (date) => {
    if (!date) return "--:--";

    return new Date(date).toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Format working hours
  const formatHours = (hours) => {
    if (hours === undefined || hours === null) return "In Progress";

    return `${Number(hours).toFixed(2)} hrs`;
  };

  // Status styling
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
    attendance.map(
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
    <div className="flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div>
          <h3 className="whitespace-nowrap text-[17px] font-bold text-gray-800">
            Clock-In / Out
          </h3>

          <p className="mt-1 text-xs text-gray-500">
            Today's employee attendance
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refreshTodayAttendance}
            disabled={loading}
            aria-label="Show today's employee attendance"
            className="hidden items-center gap-1 rounded-lg bg-gray-50 px-3 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-100 hover:text-blue-600 disabled:opacity-50 sm:flex"
          >
            <CalendarDays size={14} />
            Today
          </button>

          <button
            type="button"
            onClick={refreshTodayAttendance}
            disabled={loading}
            aria-label="Refresh today's employee attendance"
            title="Refresh attendance"
            className="rounded-lg border border-gray-200 p-2 text-gray-500
            transition hover:bg-gray-50 hover:text-blue-600 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Attendance Content */}
      <div className="flex-1 space-y-3 p-4">
        {loading && (
          <div className="py-8 text-center">
            <RefreshCw
              size={22}
              className="mx-auto animate-spin text-blue-600"
            />
            <p className="mt-2 text-sm text-gray-500">Loading attendance...</p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg bg-red-50 p-4 text-center">
            <p className="text-sm text-red-600">{error}</p>

            <button
              type="button"
              onClick={refreshTodayAttendance}
              className="mt-2 text-sm font-semibold text-blue-600"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && attendance.length === 0 && (
          <div className="py-8 text-center">
            <Users size={30} className="mx-auto text-gray-300" />

            <p className="mt-3 text-sm font-medium text-gray-700">
              No check-ins yet today
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Employee check-ins will appear here.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          attendance.map((record) => {
            const employee = record.employeeId;

            const employeeName =
              [
                employee?.personalInfo?.firstName,
                employee?.personalInfo?.lastName,
              ]
                .filter(Boolean)
                .join(" ") || "Employee";

            const employeeCode =
              employee?.employmentInfo?.employeeCode || "Employee";

            const status = record.status || "PRESENT";

            return (
              <div
                key={record._id}
                className="rounded-xl border border-slate-200 bg-white p-3
              transition hover:border-blue-200 hover:shadow-sm"
              >
                {/* Employee Information */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {/* Avatar */}
                    <EmployeeAvatar
                      employee={employee}
                      name={employeeName}
                      className="h-10 w-10 rounded-full text-sm"
                      fallbackClassName="bg-blue-100 text-blue-700"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {employeeName}
                      </p>

                      <p className="text-xs text-gray-500">{employeeCode}</p>
                    </div>
                  </div>

                  {/* Check-in Badge */}
                  <div
                    title={`Checked in at ${formatTime(record.checkIn)}`}
                    className="flex shrink-0 items-center gap-1.5 rounded-md border border-emerald-100 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold tabular-nums text-emerald-700"
                  >
                    <Clock3 size={12} />
                    {formatTime(record.checkIn)}
                  </div>
                </div>

                {/* Attendance Details */}
                <div
                  className="mt-4 grid grid-cols-3 gap-2 rounded-xl
              bg-slate-50 p-3"
                >
                  <div>
                    <p className="mb-1 flex items-center gap-1 text-xs text-gray-500">
                      <LogIn size={12} className="text-emerald-600" />
                      Clock In
                    </p>

                    <p className="text-xs font-semibold tabular-nums text-gray-800">
                      {formatTime(record.checkIn)}
                    </p>
                  </div>

                  <div>
                    <p className="mb-1 flex items-center gap-1 text-xs text-gray-500">
                      <LogOut size={12} className="text-red-500" />
                      Clock Out
                    </p>

                    <p className="text-xs font-semibold tabular-nums text-gray-800">
                      {formatTime(record.checkOut)}
                    </p>
                  </div>

                  <div>
                    <p className="mb-1 flex items-center gap-1 text-xs text-gray-500">
                      <Timer size={12} className="text-amber-500" />
                      Working
                    </p>

                    <p className="text-xs font-semibold tabular-nums text-gray-800">
                      {record.checkOut
                        ? formatHours(record.workingHours)
                        : "In Progress"}
                    </p>
                  </div>
                </div>

                {/* Footer */}
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs
                font-semibold ${getStatusStyle(status)}`}
                  >
                    {status.replace("_", " ")}
                  </span>

                  <p className="text-xs text-gray-400">
                    Marked by: {record.markedBy?.fullName || "System"}
                  </p>
                </div>
              </div>
            );
          })}

        {!loading && !error && attendance.length === 1 && activeEmployeeCount > 0 && (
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

      {/* Footer */}
      {!loading && !error && (
        <div className="mt-auto border-t border-gray-100 p-3">
          <Link
            to="/admin/attendance"
            className="block w-full rounded-lg border border-gray-200
            bg-gray-50 py-2.5 text-center text-xs font-semibold
            text-gray-700 transition hover:bg-blue-50 hover:text-blue-600"
          >
            View All Attendance
          </Link>
        </div>
      )}
    </div>
  );
}

export function AttendanceOverviewCard({ periodLabel = "Today" }) {
  const { accessToken } = useAuth();

  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Get today's date in India
  // Fetch attendance data
  const fetchAttendance = useCallback(async () => {
    if (!accessToken) return;

    try {
      const today = getTodayDate();

      const records = await requestAttendanceRecords(accessToken);
      const todayRecords = records.filter((record) => {
        const recordDate = new Date(record.attendanceDate)
          .toISOString()
          .slice(0, 10);

        return recordDate === today;
      });

      setAttendance(todayRecords);
      setError("");
    } catch (err) {
      console.error("Attendance overview error:", err);

      setError(
        err.response?.data?.message || "Could not load attendance overview.",
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  const refreshAttendance = () => {
    setLoading(true);
    setError("");
    return fetchAttendance();
  };

  useEffect(() => {
    if (!accessToken) return;

    let active = true;
    const today = getTodayDate();

    requestAttendanceRecords(accessToken)
      .then((records) => {
        if (!active) return;
        const todayRecords = records.filter((record) => {
          const recordDate = new Date(record.attendanceDate)
            .toISOString()
            .slice(0, 10);

          return recordDate === today;
        });
        setAttendance(todayRecords);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        console.error("Attendance overview error:", err);
        setError(
          err.response?.data?.message || "Could not load attendance overview.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken]);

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
    <section className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
            onClick={refreshAttendance}
            disabled={loading}
            aria-label={`Show attendance for ${periodLabel}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-blue-600 disabled:opacity-50"
          >
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            {periodLabel}
          </button>

          <button
            type="button"
            onClick={refreshAttendance}
            disabled={loading}
            aria-label="Refresh attendance overview"
            title="Refresh attendance"
            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-blue-600 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col">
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
            onClick={refreshAttendance}
            className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Main Content */}
      {!loading && !error && (
        <div className="flex flex-1 flex-col">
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
          <div className="mt-auto flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3.5 py-3">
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
