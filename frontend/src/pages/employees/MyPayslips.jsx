import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Eye,
  FileText,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import { ModalShell, Select, StatCard, StatusBadge, PaginationControls } from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";

const statusOptions = [
  { value: "ALL", label: "All statuses" },
  { value: "APPROVED", label: "Approved" },
  { value: "PAID", label: "Paid" },
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDayCount = (value) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

const getMonthName = (month, year) => {
  if (!month || !year) return "Salary period unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(year), Number(month) - 1, 1)));
};

const InfoTile = ({ label, value }) => (
  <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
    <p className="text-xs font-semibold text-slate-500">{label}</p>
    <p className="mt-1 break-words text-sm font-semibold text-slate-900">{value || "Not available"}</p>
  </div>
);

const PayslipLine = ({ label, value, bold = false, negative = false }) => (
  <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-3 last:border-0">
    <span className={`min-w-0 text-sm ${bold ? "font-bold text-slate-900" : "text-slate-600"}`}>
      {label}
    </span>
    <span className={`shrink-0 text-sm tabular-nums ${negative ? "text-rose-600" : "text-slate-800"} ${bold ? "font-bold" : "font-medium"}`}>
      {negative ? "− " : ""}{formatCurrency(value)}
    </span>
  </div>
);

const AttendanceTile = ({ label, value }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-center shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50/40">
    <p className="text-2xl font-bold tabular-nums text-slate-900">{formatDayCount(value)}</p>
    <p className="mt-1 text-xs font-medium text-slate-500">{label}</p>
  </div>
);

const PayslipModal = ({ payslip, user, onClose, onPrint }) => {
  const gross = Number(payslip.grossSalary) || 0;
  const totalDeductions = Number(payslip.totalDeductions) || 0;
  const unpaidLeaveDeduction = Number(payslip.unpaidLeaveDeduction) || 0;
  const unpaidAbsenceDeduction = Number(payslip.unpaidAbsenceDeduction) || 0;
  const otherDeductions = Math.max(
    0,
    totalDeductions - unpaidLeaveDeduction - unpaidAbsenceDeduction,
  );
  const totalWorkingDays = Number(payslip.totalWorkingDays) || 0;
  const presentDays = Number(payslip.presentDays) || 0;
  const unpaidAbsenceDays = Number(payslip.unpaidAbsenceDays) || 0;
  const paidLeaveDays = Number(payslip.paidLeaveDays) || 0;
  const unpaidLeaveDays = Number(payslip.unpaidLeaveDays) || 0;
  const accountedAttendanceDays =
    presentDays + unpaidAbsenceDays + paidLeaveDays + unpaidLeaveDays;
  const attendanceMismatch =
    totalWorkingDays > 0 && Math.abs(totalWorkingDays - accountedAttendanceDays) > 0.01;

  return (
    <ModalShell
      open={Boolean(payslip)}
      onClose={onClose}
      title="Payslip details"
      description={getMonthName(payslip.month, payslip.year)}
      eyebrow="Salary statement"
      size="3xl"
      panelClassName="payslip-print-panel"
      headerClassName="payslip-print-hidden"
      bodyClassName="payslip-print-content"
      footer={
        <div className="payslip-print-hidden flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Printer size={16} /> Print / Save PDF
          </button>
        </div>
      }
    >
      <article id="payslip-print" className="payslip-print-document space-y-5 px-5 py-5 sm:px-7">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-5 text-white sm:p-6">
          <div aria-hidden="true" className="absolute -right-12 -top-20 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200">
                <Receipt size={23} />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-200">Employee Payroll System</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight">Salary statement</h2>
                <p className="mt-1 text-sm text-slate-300">Saved payroll record</p>
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-base font-bold">{getMonthName(payslip.month, payslip.year)}</p>
              <p className="mt-1 text-xs text-slate-300">Generated {formatDate(payslip.createdAt)}</p>
              <div className="mt-3 sm:flex sm:justify-end"><StatusBadge status={payslip.status} indicator="icon" /></div>
            </div>
          </div>
        </div>

        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900">Employee & payment details</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <InfoTile label="Employee name" value={user?.fullName || "Employee"} />
            <InfoTile label="Email address" value={user?.email} />
            <InfoTile label="Salary period" value={getMonthName(payslip.month, payslip.year)} />
            <InfoTile label="Payment date" value={formatDate(payslip.paidAt)} />
            <InfoTile label="Payment method" value={payslip.paymentMethod?.replaceAll("_", " ")} />
            <InfoTile label="Transaction reference" value={payslip.transactionReference} />
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900">Earnings</h3>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <PayslipLine label="Basic salary" value={payslip.basicSalary} />
            <PayslipLine
              label="Other earnings and allowances"
              value={Math.max(0, gross - (Number(payslip.basicSalary) || 0))}
            />
            <PayslipLine label="Gross salary" value={gross} bold />
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900">Deductions</h3>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <PayslipLine label="Salary deductions" value={otherDeductions} negative />
            <PayslipLine label="Unpaid leave deduction" value={unpaidLeaveDeduction} negative />
            <PayslipLine
              label="Absence and half-day deduction"
              value={unpaidAbsenceDeduction}
              negative
            />
            <PayslipLine label="Total deductions" value={totalDeductions} bold negative />
          </div>
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Attendance summary</h3>
              <p className="mt-1 text-xs text-slate-500">Counts copied from this saved payroll record.</p>
            </div>
            {totalWorkingDays > 0 && (
              <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                attendanceMismatch
                  ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                  : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
              }`}>
                {attendanceMismatch ? "Review required" : "Reconciled"}
              </span>
            )}
          </div>
          {attendanceMismatch && (
            <div role="alert" className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p className="font-semibold">Attendance totals do not reconcile.</p>
              <p className="mt-1 leading-5">
                {formatDayCount(accountedAttendanceDays)} of {formatDayCount(totalWorkingDays)} scheduled days are accounted for.
                This slip keeps the saved values unchanged; ask payroll to verify this period.
              </p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <AttendanceTile label="Scheduled days" value={totalWorkingDays} />
            <AttendanceTile label="Present days" value={presentDays} />
            <AttendanceTile label="Half days" value={payslip.halfDays} />
            <AttendanceTile label="Absent days" value={payslip.absentDays} />
            <AttendanceTile label="Paid leave" value={paidLeaveDays} />
            <AttendanceTile label="Unpaid leave" value={unpaidLeaveDays} />
            <AttendanceTile label="Deductible absence days" value={unpaidAbsenceDays} />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Accounted days: <span className="font-semibold tabular-nums text-slate-700">{formatDayCount(accountedAttendanceDays)} / {formatDayCount(totalWorkingDays)}</span>
            <span className="ml-1">(present + deductible absence + leave)</span>
          </p>
        </section>

        <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold text-indigo-700">Net salary</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-indigo-950">
                {formatCurrency(payslip.netSalary)}
              </p>
            </div>
            <p className="text-xs text-indigo-700">Gross salary less total deductions</p>
          </div>
        </section>

        <p className="border-t border-slate-100 pt-4 text-center text-xs leading-5 text-slate-500">
          Printed from the saved payroll record. Values are not recalculated when this slip is printed.
        </p>
      </article>
    </ModalShell>
  );
};

const MyPayslips = () => {
  const { accessToken, user } = useAuth();
  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    search: "",
    status: "ALL",
  });
  const { page, search } = urlState;
  const statusFilter = urlState.status;
  const setPage = (value) => setUrlState("page", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setStatusFilter = (value) => setUrlState({ status: value, page: 1 });

  const [payslips, setPayslips] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");
  const [selectedPayslip, setSelectedPayslip] = useState(null);

  const fetchPayslips = useCallback(
    async ({ silent = false } = {}) => {
      if (!accessToken) {
        setLoading(false);
        setError("Please log in to view your payslips.");
        return;
      }

      if (silent) setRefreshing(true);
      else setLoading(true);

      try {
        const response = await api.get("/payroll/my", {
          headers: { Authorization: `Bearer ${accessToken}` },
          params: { page, limit: 10, view: "list" },
        });
        if (response.data?.success !== true || !Array.isArray(response.data.payslips)) {
          throw new Error(response.data?.message || "Unexpected payslip response.");
        }

        setPayslips(response.data.payslips);
        setPagination(response.data.pagination || {
          currentPage: page,
          limit: 10,
          totalItems: response.data.count || response.data.payslips.length,
          totalPages: Math.ceil((response.data.count || response.data.payslips.length) / 10),
        });
        setHasLoaded(true);
        setError("");
      } catch (requestError) {
        console.error("Fetch payslips error:", requestError);
        setError(
          requestError.response?.data?.message ||
            requestError.message ||
            "Unable to load your payslips.",
        );
      } finally {
        if (!silent) setLoading(false);
        setRefreshing(false);
      }
    },
    [accessToken, page],
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchPayslips();
    });
    return () => {
      active = false;
    };
  }, [fetchPayslips]);

  const filteredPayslips = useMemo(() => {
    const query = search.trim().toLowerCase();
    return payslips.filter((item) => {
      const monthName = getMonthName(item.month, item.year).toLowerCase();
      const matchesSearch = !query || monthName.includes(query) || String(item.year).includes(query);
      const matchesStatus = statusFilter === "ALL" || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [payslips, search, statusFilter]);

  const summary = useMemo(() => {
    const paidPayslips = payslips.filter((item) => item.status === "PAID");
    return {
      totalNet: payslips.reduce((total, item) => total + (Number(item.netSalary) || 0), 0),
      totalPaid: paidPayslips.reduce((total, item) => total + (Number(item.netSalary) || 0), 0),
      paidCount: paidPayslips.length,
      latest: payslips[0] || null,
    };
  }, [payslips]);

  const hasFilters = Boolean(search || statusFilter !== "ALL");
  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  return (
    <div className="space-y-7 pb-3">
      <PageHeader
        eyebrow="Finance & Compensation"
        title="My Payslips"
        description="View your finalized salary statements and payment history."
        icon={FileText}
        actions={
          <>
            <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-indigo-100 backdrop-blur">
              <CalendarDays size={16} /> {todayLabel}
            </span>
            <PageHeaderAction
              icon={RefreshCw}
              loading={refreshing}
              onClick={() => fetchPayslips({ silent: true })}
            >
              Refresh
            </PageHeaderAction>
          </>
        }
      />

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p className="min-w-0 flex-1 leading-5">{error}</p>
          <button
            type="button"
            onClick={() => fetchPayslips({ silent: true })}
            className="shrink-0 font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      <section aria-labelledby="payslip-overview-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="payslip-overview-title" className="text-lg font-bold text-slate-900">Payment Overview</h2>
            <p className="mt-1 text-xs text-slate-500">A summary of approved and paid salary records.</p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">Personal Summary</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Payslips"
            value={hasLoaded ? payslips.length : error ? "Unavailable" : payslips.length}
            description={hasLoaded || !error ? "Available salary statements" : "Payslip data could not be loaded"}
            icon={FileText}
            color="indigo"
            loading={loading}
          />
          <StatCard
            title="Total Net Salary"
            value={hasLoaded ? formatCurrency(summary.totalNet) : error ? "Unavailable" : formatCurrency(summary.totalNet)}
            description={hasLoaded || !error ? "Across available payslips" : "Payslip data could not be loaded"}
            icon={Wallet}
            color="blue"
            loading={loading}
          />
          <StatCard
            title="Total Paid"
            value={hasLoaded ? formatCurrency(summary.totalPaid) : error ? "Unavailable" : formatCurrency(summary.totalPaid)}
            description={hasLoaded || !error ? `${summary.paidCount} paid payslips` : "Payslip data could not be loaded"}
            icon={CheckCircle2}
            color="green"
            loading={loading}
          />
          <StatCard
            title="Latest Payslip"
            value={hasLoaded ? summary.latest ? formatCurrency(summary.latest.netSalary) : "—" : error ? "Unavailable" : "—"}
            description={
              hasLoaded || !error
                ? summary.latest
                  ? getMonthName(summary.latest.month, summary.latest.year)
                  : "No payslip available"
                : "Payslip data could not be loaded"
            }
            icon={TrendingUp}
            color="violet"
            loading={loading}
          />
        </div>
      </section>

      <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Payslip History</h2>
            <p className="mt-1 text-xs text-slate-500">Your approved and paid salary records.</p>
          </div>
          <span className="w-fit rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
            {filteredPayslips.length} {filteredPayslips.length === 1 ? "record" : "records"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 border-b border-slate-100 bg-slate-50/40 p-5 sm:grid-cols-[minmax(220px,1.5fr)_minmax(160px,1fr)] sm:p-6">
          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Search payslips</span>
            <span className="relative block">
              <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search month or year..."
                aria-label="Search payslips by month or year"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              />
            </span>
          </label>
          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Payment status</span>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
              ariaLabel="Filter payslips by payment status"
            />
          </label>
        </div>

        {loading ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-5 py-12 text-center">
            <RefreshCw size={25} className="animate-spin text-indigo-600" />
            <p className="mt-3 text-sm font-medium text-slate-500">Loading your payslips...</p>
          </div>
        ) : error && !hasLoaded ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-5 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600"><AlertCircle size={22} /></div>
            <p className="mt-3 text-sm font-semibold text-slate-800">Payslips are unavailable</p>
            <p className="mt-1 max-w-sm text-sm leading-5 text-slate-500">Refresh to try loading your salary records again.</p>
          </div>
        ) : filteredPayslips.length ? (
          <>
            <div className="grid gap-3 p-4 xl:hidden">
              {filteredPayslips.map((item) => (
                <article key={item._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500">Salary period</p>
                      <h3 className="mt-1 font-bold text-slate-900">{getMonthName(item.month, item.year)}</h3>
                      <p className="mt-1 text-xs text-slate-500">Generated {formatDate(item.createdAt)}</p>
                    </div>
                    <StatusBadge status={item.status} indicator="icon" />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <InfoTile label="Gross salary" value={formatCurrency(item.grossSalary)} />
                    <InfoTile label="Deductions" value={formatCurrency(item.totalDeductions)} />
                    <InfoTile label="Net salary" value={formatCurrency(item.netSalary)} />
                    <InfoTile label="Paid on" value={item.paidAt ? formatDate(item.paidAt) : "Not paid yet"} />
                  </div>
                  <div className="mt-3 flex justify-end border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setSelectedPayslip(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg p-2 transition text-blue-600 hover:bg-blue-50"
                    >
                      <Eye size={14} /> View details
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden xl:block">
              <table className="w-full table-fixed text-left">
                <thead className="bg-slate-50">
                  <tr className="text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="w-[24%] px-4 py-4 font-semibold">Salary period</th>
                    <th className="w-[17%] px-4 py-4 font-semibold">Gross salary</th>
                    <th className="w-[16%] px-4 py-4 font-semibold">Deductions</th>
                    <th className="w-[17%] px-4 py-4 font-semibold">Net salary</th>
                    <th className="w-[14%] px-4 py-4 font-semibold">Status</th>
                    <th className="w-[12%] px-4 py-4 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayslips.map((item) => (
                    <tr key={item._id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><CalendarDays size={18} /></span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-800">{getMonthName(item.month, item.year)}</span>
                            <span className="mt-1 block text-xs text-slate-500">Generated {formatDate(item.createdAt)}</span>
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm font-medium tabular-nums text-slate-700">{formatCurrency(item.grossSalary)}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm font-medium tabular-nums text-rose-600">{formatCurrency(item.totalDeductions)}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm font-bold tabular-nums text-emerald-700">{formatCurrency(item.netSalary)}</td>
                      <td className="px-4 py-4"><StatusBadge status={item.status} indicator="icon" /></td>
                      <td className="px-4 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedPayslip(item)}
                          aria-label={`View ${getMonthName(item.month, item.year)} payslip`}
                          className="inline-flex items-center gap-1.5 rounded-lg p-2 transition text-blue-600 hover:bg-blue-50"
                        >
                          <Eye size={14} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              {hasFilters ? <Search size={24} /> : <Receipt size={26} />}
            </div>
            <h3 className="mt-4 font-semibold text-slate-800">
              {hasFilters ? "No payslips match these filters" : "No payslips available yet"}
            </h3>
            <p className="mt-1 max-w-sm text-sm leading-5 text-slate-500">
              {hasFilters
                ? "Try another month or status, or clear the current filters."
                : "Approved and paid salary statements will appear here."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => { setSearch(""); setStatusFilter("ALL"); }}
                className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        <PaginationControls
          pagination={pagination}
          itemLabel="payslips"
          loading={loading}
          onPageChange={setPage}
        />
      </section>

      {selectedPayslip && (
        <PayslipModal
          payslip={selectedPayslip}
          user={user}
          onClose={() => setSelectedPayslip(null)}
          onPrint={() => window.print()}
        />
      )}
    </div>
  );
};

export default MyPayslips;
