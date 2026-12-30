
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Search,
  RefreshCw,
  PartyPopper,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  X,
  AlertCircle,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import { Select, StatCard, PaginationControls } from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";

const HOLIDAY_TYPES = [
  "PUBLIC",
  "NATIONAL",
  "FESTIVAL",
  "COMPANY",
];

const holidayTypeOptions = [
  { value: "ALL", label: "All types" },
  ...HOLIDAY_TYPES.map((type) => ({
    value: type,
    label: type.charAt(0) + type.slice(1).toLowerCase(),
  })),
];

const TYPE_STYLES = {
  PUBLIC: "bg-blue-100 text-blue-700",
  NATIONAL: "bg-purple-100 text-purple-700",
  FESTIVAL: "bg-orange-100 text-orange-700",
  COMPANY: "bg-emerald-100 text-emerald-700",
};

const formatDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Holiday dates are compared using UTC date parts because the
// backend stores them as JavaScript Date values.
const getHolidayDateKey = (dateValue) => {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatHolidayDate = (dateValue) => {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

const getTypeLabel = (type) => {
  return type
    ? type.charAt(0) + type.slice(1).toLowerCase()
    : "Public";
};

const MyHolidays = () => {
  const { accessToken } = useAuth();
  const today = new Date();
  const currentMonthKey = `${today.getFullYear()}-${String(
    today.getMonth() + 1,
  ).padStart(2, "0")}`;

  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    search: "",
    type: "ALL",
    month: currentMonthKey,
    date: formatDateKey(today),
  });
  const { page, search } = urlState;
  const selectedType = urlState.type;
  const validMonthKey = /^\d{4}-(0[1-9]|1[0-2])$/.test(urlState.month)
    ? urlState.month
    : currentMonthKey;
  const currentMonth = useMemo(
    () => new Date(`${validMonthKey}-01T00:00:00`),
    [validMonthKey],
  );
  const selectedDate = urlState.date;
  const setPage = (value) => setUrlState("page", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setSelectedType = (value) => setUrlState({ type: value, page: 1 });
  const setCurrentMonth = (nextMonth) => {
    const date =
      typeof nextMonth === "function" ? nextMonth(currentMonth) : nextMonth;
    const monthKey = `${date.getFullYear()}-${String(
      date.getMonth() + 1,
    ).padStart(2, "0")}`;
    setUrlState("month", monthKey);
  };
  const setSelectedDate = (value) => setUrlState("date", value);

  const [holidays, setHolidays] = useState([]);
  const [tableHolidays, setTableHolidays] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [notificationsRead, setNotificationsRead] = useState(false);

  const [selectedHoliday, setSelectedHoliday] = useState(null);

  const fetchHolidays = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const headers = { Authorization: `Bearer ${accessToken}` };
      const [calendarResponse, tableResponse] = await Promise.all([
        api.get("/holidays", {
          headers,
          params: { page: 1, limit: 100, view: "calendar" },
        }),
        api.get("/holidays", {
          headers,
          params: { page, limit: 10, view: "calendar" },
        }),
      ]);

      setHolidays(calendarResponse.data.holidays || []);
      setTableHolidays(tableResponse.data.holidays || []);
      setPagination(tableResponse.data.pagination || {
        currentPage: page,
        limit: 10,
        totalItems: tableResponse.data.count || 0,
        totalPages: Math.ceil((tableResponse.data.count || 0) / 10),
      });
    } catch (err) {
      console.error("Fetch holidays error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load holidays. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, page]);

  useEffect(() => {
    if (!accessToken) return undefined;

    let isActive = true;
    Promise.resolve().then(() => {
      if (isActive) void fetchHolidays();
    });

    return () => {
      isActive = false;
    };
  }, [accessToken, fetchHolidays]);

  const todayKey = formatDateKey(new Date());

  const monthYear = currentMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const filteredHolidays = useMemo(() => {
    return tableHolidays
      .filter((holiday) => {
        const matchesSearch =
          holiday.name?.toLowerCase().includes(search.toLowerCase()) ||
          holiday.description?.toLowerCase().includes(search.toLowerCase());

        const matchesType =
          selectedType === "ALL" || holiday.type === selectedType;

        return matchesSearch && matchesType;
      })
      .sort(
        (a, b) =>
          new Date(a.date).getTime() - new Date(b.date).getTime()
      );
  }, [tableHolidays, search, selectedType]);

  const monthHolidays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    return holidays
      .filter((holiday) => {
        const date = new Date(holiday.date);

        return (
          !Number.isNaN(date.getTime()) &&
          date.getUTCFullYear() === year &&
          date.getUTCMonth() === month
        );
      })
      .sort(
        (a, b) =>
          new Date(a.date).getTime() - new Date(b.date).getTime()
      );
  }, [holidays, currentMonth]);

  const upcomingHolidays = useMemo(() => {
    return holidays
      .filter((holiday) => getHolidayDateKey(holiday.date) >= todayKey)
      .sort(
        (a, b) =>
          new Date(a.date).getTime() - new Date(b.date).getTime()
      )
      .slice(0, 5);
  }, [holidays, todayKey]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const leadingDays = (firstWeekday + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cellCount = Math.ceil((leadingDays + daysInMonth) / 7) * 7;

    return Array.from({ length: cellCount }, (_, index) => {
      const day = index - leadingDays + 1;
      if (day < 1 || day > daysInMonth) return null;

      const date = new Date(year, month, day);
      return { day, key: formatDateKey(date) };
    });
  }, [currentMonth]);

  const holidayByDate = useMemo(() => {
    return holidays.reduce((dates, holiday) => {
      const key = getHolidayDateKey(holiday.date);
      if (key) dates[key] = holiday;
      return dates;
    }, {});
  }, [holidays]);

  const notifications = useMemo(() => {
    const items = [];
    const nextHoliday = upcomingHolidays[0];
    const thisMonthRemaining = monthHolidays.filter(
      (holiday) => getHolidayDateKey(holiday.date) >= todayKey
    );

    if (nextHoliday) {
      const nextKey = getHolidayDateKey(nextHoliday.date);
      const daysAway = Math.max(0, Math.round(
        (Date.parse(`${nextKey}T00:00:00Z`) - Date.parse(`${todayKey}T00:00:00Z`)) / 86400000
      ));
      items.push({
        title: `${nextHoliday.name} ${daysAway === 0 ? "is today" : `is in ${daysAway} ${daysAway === 1 ? "day" : "days"}`}`,
        detail: formatHolidayDate(nextHoliday.date),
        tone: "indigo",
      });

      const holidayDate = new Date(`${nextKey}T00:00:00Z`);
      if (holidayDate.getUTCDay() === 5 || holidayDate.getUTCDay() === 1) {
        items.push({
          title: "Long weekend ahead",
          detail: `${formatHolidayDate(nextHoliday.date)}${holidayDate.getUTCDay() === 5 ? " — enjoy your weekend" : " — a great start to the week"}`,
          tone: "orange",
        });
      }
    }

    if (thisMonthRemaining.length === 0) {
      items.push({
        title: `No holidays left in ${monthYear}`,
        detail: nextHoliday
          ? `Next one is in ${new Date(nextHoliday.date).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}`
          : "There are no upcoming holidays scheduled.",
        tone: "emerald",
      });
    }

    return items.slice(0, 3);
  }, [monthHolidays, monthYear, todayKey, upcomingHolidays]);

  return (
    <div className="space-y-7 pb-3">
      <PageHeader
        eyebrow="Employee Self Service"
        title="Holiday Calendar"
        description="Plan ahead with your company’s public holidays, festivals, and important dates."
        icon={CalendarDays} 
        actions={
          <PageHeaderAction
            icon={RefreshCw}
            loading={loading}
            onClick={fetchHolidays}
            aria-label="Refresh holiday calendar"
            className="cursor-pointer"
          >
            Refresh
          </PageHeaderAction>
        }
      />

      {/* Summary Cards */}
      <section aria-labelledby="holiday-overview-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="holiday-overview-title" className="text-lg font-bold text-slate-900">
              Holiday Overview
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              A quick look at the holiday calendar.
            </p>
          </div>
          <span className="hidden shrink-0 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 sm:inline-flex">
            Personal Summary
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="Total Holidays"
            value={holidays.length}
            description="All active holidays"
            icon={CalendarDays}
            color="indigo"
            loading={loading}
          />
          <StatCard
            title="This Month"
            value={monthHolidays.length}
            description={`Holidays in ${monthYear}`}
            icon={CalendarCheck}
            color="green"
            loading={loading}
          />
          <StatCard
            title="Upcoming Holidays"
            value={upcomingHolidays.length}
            description="Next five scheduled holidays"
            icon={PartyPopper}
            color="orange"
            loading={loading}
          />
        </div>
      </section>

      {/* Error */}
      {error && (
        <div role="alert" className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-start gap-3">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p className="min-w-0 leading-5">{error}</p>
          </div>
          <button
            type="button"
            onClick={fetchHolidays}
            className="shrink-0 cursor-pointer font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center text-slate-500 shadow-sm">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <RefreshCw className="animate-spin" size={22} />
          </div>
          <p className="text-sm font-medium">Loading holiday calendar...</p>
        </div>
      ) : (
        <>
          {/* Calendar and notifications */}
          <section className="grid min-w-0 grid-cols-1 items-stretch gap-4 xl:grid-cols-2" aria-label="Holiday calendar and notifications">
            <article className="h-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{monthYear}</h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">Company holiday calendar</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                    aria-label="Previous month"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-100"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                    aria-label="Next month"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-100"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="px-3 pb-3 pt-2 sm:px-4">
                <div className="grid grid-cols-7 gap-1" role="grid" aria-label={monthYear}>
                  {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((weekday) => (
                    <div key={weekday} className="py-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-400" role="columnheader">
                      {weekday}
                    </div>
                  ))}
                  {calendarDays.map((entry, index) => {
                    if (!entry) return <span key={`empty-${index}`} aria-hidden="true" />;

                    const holiday = holidayByDate[entry.key];
                    const isSelected = selectedDate === entry.key;
                    const isToday = todayKey === entry.key;

                    return (
                      <button
                        key={entry.key}
                        type="button"
                        onClick={() => setSelectedDate(entry.key)}
                        aria-label={`${entry.day}${holiday ? `, ${holiday.name}` : ""}${isToday ? ", today" : ""}`}
                        aria-pressed={isSelected}
                        className={`relative flex h-6 cursor-pointer flex-col items-center justify-center rounded-lg text-xs font-medium tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${
                          isSelected
                            ? "bg-indigo-600 text-white shadow-sm"
                            : isToday
                              ? "bg-indigo-50 font-bold text-indigo-700"
                              : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span>{entry.day}</span>
                        {holiday && <span className={`absolute bottom-1 h-1 w-1 rounded-full ${isSelected ? "bg-white" : "bg-emerald-500"}`} />}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex items-center gap-4 border-t border-slate-100 pt-2 text-[10px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Holiday</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-indigo-600" />Selected date</span>
                </div>
              </div>
            </article>

            <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Notifications</h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">Holiday reminders and updates</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotificationsRead(true)}
                  disabled={notificationsRead || notifications.length === 0}
                  className="shrink-0 cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                >
                  {notificationsRead ? "All caught up" : "Mark all as read"}
                </button>
              </div>

              {notifications.length > 0 ? (
                <ul className="flex flex-1 flex-col divide-y divide-slate-100">
                  {notifications.map((notification, index) => {
                    const toneClass = notification.tone === "orange"
                      ? "bg-orange-500"
                      : notification.tone === "emerald"
                        ? "bg-emerald-500"
                        : "bg-indigo-500";

                    return (
                      <li key={`${notification.title}-${index}`} className={`flex min-h-[54px] flex-1 items-start gap-3 px-4 py-3 transition sm:px-5 ${notificationsRead ? "opacity-60" : ""}`}>
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notificationsRead ? "bg-slate-300" : toneClass}`} aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800">{notification.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{notification.detail}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center px-5 py-8 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><CalendarCheck size={18} /></span>
                  <p className="mt-2 text-xs font-semibold text-slate-700">You’re all caught up</p>
                  <p className="mt-1 text-[11px] text-slate-500">No upcoming holiday notifications.</p>
                </div>
              )}
            </article>
          </section>

          {/* Holiday Directory */}
          <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Holiday Directory</h2>
                <p className="mt-1 text-xs text-slate-500">Browse and filter active company holidays.</p>
              </div>
              <span className="w-fit shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 tabular-nums">
                {filteredHolidays.length} {filteredHolidays.length === 1 ? "holiday" : "holidays"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 border-b border-slate-100 bg-slate-50/50 p-5 sm:grid-cols-[minmax(220px,1.4fr)_minmax(180px,1fr)] sm:p-6">
              <label className="min-w-0">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">Search holidays</span>
                <span className="relative block">
                  <Search
                    aria-hidden="true"
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by name or description..."
                    aria-label="Search holidays by name or description"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </span>
              </label>

              <label className="min-w-0">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">Holiday type</span>
                <Select
                  value={selectedType}
                  onChange={setSelectedType}
                  options={holidayTypeOptions}
                  ariaLabel="Filter holidays by type"
                />
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead className="bg-slate-50 text-center text-[11px] uppercase tracking-[0.12em] text-slate-500">
                  <tr className="border-b border-slate-100">
                    <th className="px-4 py-3.5 font-semibold">Holiday</th>
                    <th className="px-4 py-3.5 font-semibold">Date</th>
                    <th className="px-4 py-3.5 font-semibold">Type</th>
                    <th className="px-4 py-3.5 font-semibold">Description</th>
                    <th className="px-4 py-3.5 font-semibold">
                      Details
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
              {filteredHolidays.map((holiday) => (
                    <tr
                      key={holiday._id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-4 py-4 text-center">
                        <div className="mx-auto flex max-w-xs items-center justify-center gap-3 text-left">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            <CalendarDays size={17} />
                          </div>
                          <span className="truncate text-sm font-semibold text-slate-800">
                            {holiday.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-center text-sm text-slate-600 tabular-nums">
                        {formatHolidayDate(holiday.date)}
                      </td>

                      <td className="px-4 py-4 text-center">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                            TYPE_STYLES[holiday.type] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {getTypeLabel(holiday.type)}
                        </span>
                      </td>

                      <td className="max-w-[220px] truncate px-4 py-4 text-center text-sm text-slate-500">
                        {holiday.description || "—"}
                      </td>

                      <td className="px-4 py-4 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedHoliday(holiday)}
                          className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-100"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredHolidays.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-4 py-12 text-center">
                        <CalendarDays
                          size={30}
                          className="mx-auto text-slate-300"
                        />
                        <p className="mt-3 text-sm font-medium text-slate-500">
                          No holidays found.
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Try changing your search or filter.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <PaginationControls
              pagination={pagination}
              itemLabel="holidays"
              loading={loading}
              onPageChange={setPage}
            />
          </section>
        </>
      )}

      {/* Holiday Details Modal */}
      {selectedHoliday && (
        <div className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="holiday-details-title"
            className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                  <PartyPopper size={21} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-600">
                    Company calendar
                  </p>
                  <h2 id="holiday-details-title" className="mt-0.5 text-lg font-bold tracking-tight text-slate-900">
                    Holiday Details
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">Holiday information</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedHoliday(null)}
                className="shrink-0 cursor-pointer rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-100"
                aria-label="Close holiday details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50 to-sky-50 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-indigo-700">HOLIDAY</p>
                    <p className="mt-1 break-words text-lg font-bold text-slate-900">
                      {selectedHoliday.name}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-slate-600 tabular-nums">
                      <CalendarDays size={16} className="text-indigo-600" />
                      {formatHolidayDate(selectedHoliday.date)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      TYPE_STYLES[selectedHoliday.type] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {getTypeLabel(selectedHoliday.type)}
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Description
                </p>
                <p className="min-h-16 whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700">
                  {selectedHoliday.description || "No description available."}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => setSelectedHoliday(null)}
                className="min-h-11 w-full cursor-pointer rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyHolidays;
