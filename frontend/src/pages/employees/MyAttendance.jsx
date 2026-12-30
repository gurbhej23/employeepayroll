import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarDays,
  Clock,
  LogIn,
  LogOut,
  CheckCircle2,
  XCircle,
  Timer,
  RefreshCw,
  Search,
  AlertCircle,
  TrendingUp,
  History,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import { getAttendanceMetrics } from "../../utils/attendanceMetrics";
import {
  formatStoredDate,
  getDateKeyInTimezone,
  getStoredDateKey,
  formatTimeInTimezone,
} from "../../utils/attendanceTimezone";
import { Select, StatCard, StatusBadge, PaginationControls } from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";

// ======================================
// DATE HELPERS
// ======================================

const getRecordDate = (date) => getStoredDateKey(date);
const formatDate = (date) => formatStoredDate(date);
const formatTime = (date, timezone) => formatTimeInTimezone(date, timezone);

const formatHours = (hours) => {
  if (hours === undefined || hours === null) return "--";

  return `${Number(hours).toFixed(2)} hrs`;
};

const getRemarksDisplay = (record) => {
  const remarks = record.remarks?.trim();
  if (remarks) return remarks;

  if (record.attendanceSource === "SYSTEM") return "Self check-in";
  if (record.attendanceSource === "AUTO") return "Automatically marked";
  if (record.attendanceSource === "MANUAL") return "Manually recorded";

  return "--";
};

const AttendanceStatus = ({ record }) => (
  <div className="flex flex-wrap items-center justify-center gap-1.5">
    <StatusBadge status={record.status} indicator="icon" />
    {(record.isLate || record.status === "LATE") && record.status !== "LATE" && (
      <span className="rounded-full bg-orange-50 px-2 py-1 text-[11px] font-semibold text-orange-700">
        Late{record.lateMinutes ? ` · ${record.lateMinutes} min` : ""}
      </span>
    )}
  </div>
);

const statusFilterOptions = [
  { value: "ALL", label: "All statuses" },
  { value: "PRESENT", label: "Present" },
  { value: "LATE", label: "Late" },
  { value: "ABSENT", label: "Absent" },
  { value: "HALF_DAY", label: "Half day" },
  { value: "ON_LEAVE", label: "On leave" },
  { value: "HOLIDAY", label: "Holiday" },
];

// ======================================
// MAIN COMPONENT
// ======================================

const MyAttendance = () => {
  const { accessToken } = useAuth();

  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    search: "",
    status: "ALL",
    from: "",
    to: "",
  });
  const { page, search } = urlState;
  const statusFilter = urlState.status;
  const fromDate = urlState.from;
  const toDate = urlState.to;
  const setPage = (value) => setUrlState("page", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setStatusFilter = (value) => setUrlState({ status: value, page: 1 });
  const setFromDate = (value) => setUrlState({ from: value, page: 1 });
  const setToDate = (value) => setUrlState({ to: value, page: 1 });

  const [attendance, setAttendance] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const today = getDateKeyInTimezone(new Date(), timezone);
  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: timezone,
  });

  const authConfig = useMemo(() => ({
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  }), [accessToken]);

  // ======================================
  // FETCH ATTENDANCE
  // ======================================

  const fetchAttendance = useCallback(async ({ silent = false } = {}) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");

      const response = await api.get("/attendance/my-attendance", {
        ...authConfig,
        params: { page, limit: 10, view: "list" },
      });

      const policyResponse = await api
        .get("/attendance/policy", authConfig)
        .catch(() => null);
      if (policyResponse?.data?.policy?.timezone) {
        setTimezone(policyResponse.data.policy.timezone);
      }

      if (response.data.success) {
        setAttendance(response.data.attendance || []);
        setPagination(response.data.pagination || {
          currentPage: page,
          limit: 10,
          totalItems: response.data.count || 0,
          totalPages: Math.ceil((response.data.count || 0) / 10),
        });
      } else {
        setError(response.data.message || "Unable to fetch attendance.");
      }
    } catch (err) {
      console.error("Attendance Fetch Error:", err);

      setError(
        err.response?.data?.message || "Unable to load attendance records.",
      );
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  }, [authConfig, page]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (accessToken) {
        fetchAttendance();
      } else {
        setLoading(false);
        setError("Please log in to view your attendance.");
      }
    });

    return () => {
      active = false;
    };
  }, [accessToken, fetchAttendance]);

  // ======================================
  // TODAY'S ATTENDANCE
  // ======================================

  const openAttendance = attendance.find((item) => item.checkIn && !item.checkOut);
  const todayAttendance =
    attendance.find((item) => getRecordDate(item.attendanceDate) === today) ||
    openAttendance;
  const attendanceIsFromEarlierDay = Boolean(
    todayAttendance && getRecordDate(todayAttendance.attendanceDate) !== today,
  );

  const hasCheckedIn = Boolean(todayAttendance?.checkIn);
  const hasCheckedOut = Boolean(todayAttendance?.checkOut);

  // ======================================
  // CHECK-IN / CHECK-OUT
  // ======================================

  const handleAttendanceAction = async (action) => {
    try {
      setActionLoading(action);
      setError("");
      setSuccess("");

      const endpoint =
        action === "check-in"
          ? "/attendance/check-in"
          : "/attendance/check-out";

      const response = await api.post(endpoint, {}, authConfig);

      if (response.data.success) {
        setSuccess(response.data.message);
        await fetchAttendance({ silent: true });
      }
    } catch (err) {
      console.error("Attendance Action Error:", err);

      setError(
        err.response?.data?.message ||
          "Attendance action failed. Please try again.",
      );
    } finally {
      setActionLoading("");
    }
  };

  // ======================================
  // MONTHLY STATISTICS
  // ======================================

  const stats = useMemo(() => {
    const currentMonth = today.slice(0, 7);

    const monthlyRecords = attendance.filter((item) =>
      getRecordDate(item.attendanceDate).startsWith(currentMonth),
    );

    return {
      total: monthlyRecords.length,

      present: monthlyRecords.filter((item) => item.status === "PRESENT")
        .length,

      late: monthlyRecords.filter((item) => item.isLate || item.status === "LATE")
        .length,

      absent: monthlyRecords.filter((item) => item.status === "ABSENT").length,

      halfDay: monthlyRecords.filter((item) => item.status === "HALF_DAY")
        .length,
    };
  }, [attendance, today]);

  // ======================================
  // FILTER ATTENDANCE
  // ======================================

  const filteredAttendance = useMemo(() => {
    return attendance.filter((item) => {
      const recordDate = getRecordDate(item.attendanceDate);

      const matchesSearch =
        formatDate(item.attendanceDate)
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        (item.remarks || "").toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "LATE"
          ? Boolean(item.isLate) || item.status === "LATE"
          : item.status === statusFilter);

      const matchesFromDate = !fromDate || recordDate >= fromDate;

      const matchesToDate = !toDate || recordDate <= toDate;

      return matchesSearch && matchesStatus && matchesFromDate && matchesToDate;
    });
  }, [attendance, search, statusFilter, fromDate, toDate]);

  const hasActiveFilters = Boolean(
    search.trim() || statusFilter !== "ALL" || fromDate || toDate,
  );

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setFromDate("");
    setToDate("");
  };

  // ======================================
  // LOADING STATE
  // ======================================

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <RefreshCw size={30} className="animate-spin text-blue-600" />
        <p className="mt-4 font-semibold text-slate-700">
          Loading attendance...
        </p>
      </div>
    );
  }

  // ======================================
  // PAGE UI
  // ======================================

  return (
    <div className="space-y-7 pb-3">
      <PageHeader
        eyebrow="People Operations"
        title="My Attendance"
        description="Review your daily attendance, manage today's check-in and explore your work history."
        icon={CalendarCheck}
        actions={
          <>
            <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-indigo-100 backdrop-blur">
              <CalendarDays size={16} />
              {todayLabel}
            </span>
            <PageHeaderAction
              icon={RefreshCw}
              loading={refreshing}
              onClick={() => fetchAttendance({ silent: true })}
            >
              Refresh
            </PageHeaderAction>
          </>
        }
      />

      {/* ALERTS */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p className="leading-5">{error}</p>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700"
        >
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <p className="leading-5">{success}</p>
        </div>
      )}

      {/* TODAY'S ATTENDANCE */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
              <CalendarCheck size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">
                Today's attendance
              </p>
              <h2 className="mt-1 text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {attendanceIsFromEarlierDay
                  ? `Open shift from ${formatDate(todayAttendance.attendanceDate)}`
                  : todayLabel}
              </h2>
            </div>
          </div>

          {todayAttendance ? (
            <AttendanceStatus record={todayAttendance} />
          ) : (
            <span className="inline-flex w-fit items-center rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
              Not checked in
            </span>
          )}
        </div>

        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm ring-1 ring-inset ring-slate-100">
                <LogIn size={19} />
              </span>
              <span>
                <span className="block text-xs font-semibold text-slate-500">
                  Check-in time
                </span>
                <span className="mt-1 block text-base font-bold tabular-nums text-slate-900">
                  {formatTime(todayAttendance?.checkIn, timezone)}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-inset ring-slate-100">
                <LogOut size={19} />
              </span>
              <span>
                <span className="block text-xs font-semibold text-slate-500">
                  Check-out time
                </span>
                <span className="mt-1 block text-base font-bold tabular-nums text-slate-900">
                  {formatTime(todayAttendance?.checkOut, timezone)}
                </span>
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row lg:pl-2">
            <button
              type="button"
              onClick={() => handleAttendanceAction("check-in")}
              disabled={hasCheckedIn || Boolean(actionLoading)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
            >
              {actionLoading === "check-in" ? (
                <RefreshCw size={17} className="animate-spin" />
              ) : (
                <LogIn size={17} />
              )}
              {hasCheckedIn ? "Checked in" : "Check in"}
            </button>

            <button
              type="button"
              onClick={() => handleAttendanceAction("check-out")}
              disabled={!hasCheckedIn || hasCheckedOut || Boolean(actionLoading)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
            >
              {actionLoading === "check-out" ? (
                <RefreshCw size={17} className="animate-spin" />
              ) : (
                <LogOut size={17} />
              )}
              {hasCheckedOut ? "Checked out" : "Check out"}
            </button>
          </div>
        </div>
      </section>

      {/* STATISTICS */}

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Monthly Overview</h2>

          <span className="text-xs font-medium text-slate-500">
            {new Date().toLocaleDateString("en-IN", {
              month: "long",
              year: "numeric",
              timeZone: "Asia/Kolkata",
            })}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            title="Total Records"
            value={stats.total}
            description="This month"
            icon={CalendarDays}
            color="blue"
            accent
          />

          <StatCard
            title="Present"
            value={stats.present}
            description="Present days"
            icon={CheckCircle2}
            color="green"
            accent
          />

          <StatCard
            title="Late"
            value={stats.late}
            description="Late arrivals"
            icon={Clock}
            color="amber"
            accent
          />

          <StatCard
            title="Absent"
            value={stats.absent}
            description="Absent days"
            icon={XCircle}
            color="red"
            accent
          />

          <StatCard
            title="Half Day"
            value={stats.halfDay}
            description="Half-day records"
            icon={Timer}
            color="orange"
            accent
          />
        </div>
      </div>

      {/* ATTENDANCE HISTORY */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <History size={20} className="text-blue-600" />
              Attendance History
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Your recorded attendance details.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-indigo-600 transition hover:text-indigo-800"
              >
                Clear filters
              </button>
            )}
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              {filteredAttendance.length} {filteredAttendance.length === 1 ? "record" : "records"}
            </span>
          </div>
        </div>

        {/* FILTERS */}

        <div className="grid grid-cols-1 gap-4 border-b border-slate-100 bg-slate-50/40 p-5 sm:grid-cols-2 xl:grid-cols-4 sm:p-6">
          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">
              Search records
            </span>
            <span className="relative block">
              <Search
                size={17}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Date or remarks..."
                aria-label="Search attendance records by date or remarks"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              />
            </span>
          </label>

          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">
              Attendance status
            </span>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusFilterOptions}
              ariaLabel="Filter attendance by status"
            />
          </label>

          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">
              From date
            </span>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
          </label>

          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">
              To date
            </span>
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
          </label>
        </div>

        {/* RESPONSIVE RECORDS */}

        {filteredAttendance.length > 0 ? (
          <>
            <div className="grid gap-3 p-4 xl:hidden">
              {filteredAttendance.map((item) => (
                <article
                  key={item._id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        Attendance date
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {formatDate(item.attendanceDate)}
                      </p>
                    </div>
                    <AttendanceStatus record={item} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] font-semibold text-slate-500">
                        Check in
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800">
                        {formatTime(item.checkIn, timezone)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] font-semibold text-slate-500">
                        Check out
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800">
                        {formatTime(item.checkOut, timezone)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] font-semibold text-slate-500">
                        Working hours
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800">
                        {formatHours(getAttendanceMetrics(item).workingHours)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] font-semibold text-slate-500">
                        Overtime
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800">
                        {formatHours(getAttendanceMetrics(item).overtimeHours)}
                      </p>
                    </div>
                  </div>

                  {getRemarksDisplay(item) !== "--" && (
                    <p className="mt-3 wrap-break-word rounded-lg border border-slate-100 px-3 py-2 text-xs leading-5 text-slate-600">
                      <span className="font-semibold text-slate-700">
                        Remarks:{" "}
                      </span>
                      {getRemarksDisplay(item)}
                    </p>
                  )}
                </article>
              ))}
            </div>

            <div className="hidden xl:block">
              <table className="w-full table-fixed text-left">
                <thead className="bg-slate-50">
                  <tr className="text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="w-[14%] px-4 py-4 font-semibold">Date</th>
                    <th className="w-[12%] px-4 py-4 font-semibold">Check in</th>
                    <th className="w-[12%] px-4 py-4 font-semibold">Check out</th>
                    <th className="w-[14%] px-4 py-4 font-semibold">Working hours</th>
                    <th className="w-[12%] px-4 py-4 font-semibold">Overtime</th>
                    <th className="w-[14%] px-4 py-4 font-semibold">Status</th>
                    <th className="w-[22%] px-4 py-4 font-semibold">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAttendance.map((item) => {
                    const remarks = getRemarksDisplay(item);
                    const metrics = getAttendanceMetrics(item);

                    return (
                      <tr key={item._id} className="transition hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-slate-800">
                          {formatDate(item.attendanceDate)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-slate-600">
                          {formatTime(item.checkIn, timezone)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-slate-600">
                          {formatTime(item.checkOut, timezone)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold tabular-nums text-slate-700">
                          {formatHours(metrics.workingHours)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-slate-600">
                          {formatHours(metrics.overtimeHours)}
                        </td>
                        <td className="px-4 py-4">
                          <AttendanceStatus record={item} />
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-500">
                          <span className="block truncate" title={remarks}>
                            {remarks}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <CalendarCheck size={27} />
            </div>
            <p className="mt-4 font-semibold text-slate-800">
              {hasActiveFilters
                ? "No attendance records match these filters"
                : "No attendance records yet"}
            </p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
              {hasActiveFilters
                ? "Adjust your search or clear the filters to see more records."
                : "Check in to create your first attendance record."}
            </p>
          </div>
        )}
        <PaginationControls
          pagination={pagination}
          itemLabel="attendance records"
          loading={loading}
          onPageChange={setPage}
        />
      </section>

      {/* INFORMATION */}

      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
        <TrendingUp size={20} className="mt-0.5 shrink-0 text-blue-600" />

        <div>
          <p className="text-sm font-semibold text-blue-900">
            Attendance Information
          </p>

          <p className="mt-1 text-xs leading-5 text-blue-700">
            Your attendance is recorded using your employee account. Check-in
            and check-out times are saved by the system. Contact your HR
            administrator if you notice an incorrect record.
          </p>
        </div>
      </div>
    </div>
  );
};

export default MyAttendance;
