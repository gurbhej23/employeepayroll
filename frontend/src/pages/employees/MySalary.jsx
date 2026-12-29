import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Banknote,
  BriefcaseBusiness,
  CalendarDays,
  CircleDollarSign,
  Info,
  IndianRupee,
  Receipt,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import { StatCard, StatusBadge } from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (value) => {
  if (!value) return "Not provided";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not provided";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

const SalaryLine = ({ label, amount, deduction = false }) => (
  <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-3.5 last:border-0">
    <span className="min-w-0 text-sm text-slate-600">{label}</span>
    <span className={`shrink-0 text-sm font-semibold tabular-nums ${deduction ? "text-rose-600" : "text-slate-800"}`}>
      {deduction ? "− " : ""}{formatCurrency(amount)}
    </span>
  </div>
);

const DetailTile = ({ icon: Icon, label, value, tone = "indigo" }) => {
  const toneClasses = {
    indigo: "bg-indigo-50 text-indigo-600",
    violet: "bg-violet-50 text-violet-600",
    emerald: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneClasses[tone]}`}>
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <p className="mt-1 wrap-break-word text-sm font-semibold text-slate-900">{value}</p>
      </div>
    </div>
  );
};

const MySalary = () => {
  const { accessToken } = useAuth();
  const [salary, setSalary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");

  const authConfig = useMemo(
    () => ({ headers: { Authorization: `Bearer ${accessToken}` } }),
    [accessToken],
  );

  const fetchSalary = useCallback(
    async ({ silent = false } = {}) => {
      if (!accessToken) {
        setLoading(false);
        setError("Please log in to view your salary information.");
        return;
      }

      if (silent) setRefreshing(true);
      else setLoading(true);

      try {
        const response = await api.get("/salary-structures/my", authConfig);
        const salaryStructure = response.data?.salaryStructure;
        if (
          response.data?.success !== true ||
          !salaryStructure ||
          typeof salaryStructure !== "object"
        ) {
          throw new Error(response.data?.message || "Unexpected salary response.");
        }

        setSalary(salaryStructure);
        setHasLoaded(true);
        setError("");
      } catch (requestError) {
        const message = requestError.response?.data?.message || requestError.message;
        if (
          requestError.response?.status === 404 &&
          message === "Salary structure not found"
        ) {
          setSalary(null);
          setHasLoaded(true);
          setError("");
        } else {
          console.error("Fetch salary error:", requestError);
          setError(message || "Unable to load your salary information.");
        }
      } finally {
        if (!silent) setLoading(false);
        setRefreshing(false);
      }
    },
    [accessToken, authConfig],
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchSalary();
    });

    return () => {
      active = false;
    };
  }, [fetchSalary]);

  const totals = useMemo(() => {
    if (!salary) return null;

    const basic = Number(salary.basicSalary) || 0;
    const hra = Number(salary.hra) || 0;
    const medical = Number(salary.medicalAllowance) || 0;
    const transport = Number(salary.transportAllowance) || 0;
    const otherAllowances = Number(salary.otherAllowances) || 0;
    const pf = Number(salary.pfDeduction) || 0;
    const esi = Number(salary.esiDeduction) || 0;
    const otherDeductions = Number(salary.otherDeductions) || 0;
    const calculatedGross = basic + hra + medical + transport + otherAllowances;
    const gross = Number(salary.grossSalary ?? calculatedGross);
    const deductions = pf + esi + otherDeductions;
    const net = Number(salary.netSalary ?? gross - deductions);

    return {
      basic,
      hra,
      medical,
      transport,
      otherAllowances,
      pf,
      esi,
      otherDeductions,
      gross,
      deductions,
      net,
      allowances: hra + medical + transport + otherAllowances,
    };
  }, [salary]);

  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  const earnings = [
    { label: "Basic Salary", amount: totals?.basic },
    { label: "House Rent Allowance (HRA)", amount: totals?.hra },
    { label: "Medical Allowance", amount: totals?.medical },
    { label: "Transport Allowance", amount: totals?.transport },
    { label: "Other Allowances", amount: totals?.otherAllowances },
  ];

  const deductions = [
    { label: "Provident Fund (PF)", amount: totals?.pf },
    { label: "Employee State Insurance (ESI)", amount: totals?.esi },
    { label: "Other Deductions", amount: totals?.otherDeductions },
  ];

  return (
    <div className="space-y-7 pb-3">
      <PageHeader
        eyebrow="Finance & Compensation"
        title="My Salary"
        description="Review your current salary structure, monthly allowances and deductions."
        icon={Wallet}
        actions={
          <>
            <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-indigo-100 backdrop-blur">
              <CalendarDays size={16} />
              {todayLabel}
            </span>
            <PageHeaderAction
              icon={RefreshCw}
              loading={refreshing}
              onClick={() => fetchSalary({ silent: true })}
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
            onClick={() => fetchSalary({ silent: true })}
            className="shrink-0 font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Basic Salary", IndianRupee, "indigo"],
            ["Total Allowances", TrendingUp, "green"],
            ["Total Deductions", Receipt, "red"],
            ["Net Salary", CircleDollarSign, "violet"],
          ].map(([title, icon, color]) => (
            <StatCard key={title} title={title} value="—" description="Monthly structure" icon={icon} color={color} loading />
          ))}
        </section>
      ) : !salary || !totals ? (
        <section className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm sm:py-16">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            {error ? <AlertCircle size={27} /> : <Banknote size={27} />}
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            {error ? "Salary information unavailable" : hasLoaded ? "No active salary structure" : "Salary information unavailable"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {error
              ? "Refresh to try loading your salary details again."
              : "Your active salary structure has not been added yet. Please contact HR for an update."}
          </p>
          <button
            type="button"
            onClick={() => fetchSalary({ silent: true })}
            className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Check again
          </button>
        </section>
      ) : (
        <>
          <section aria-labelledby="salary-overview-title">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 id="salary-overview-title" className="text-lg font-bold text-slate-900">Monthly Overview</h2>
                <p className="mt-1 text-xs text-slate-500">Your active salary structure at a glance.</p>
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">Current structure</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard title="Basic Salary" value={formatCurrency(totals.basic)} description="Base monthly pay" icon={IndianRupee} color="indigo" />
              <StatCard title="Total Allowances" value={formatCurrency(totals.allowances)} description="Additional earnings" icon={TrendingUp} color="green" />
              <StatCard title="Total Deductions" value={formatCurrency(totals.deductions)} description="PF, ESI and other deductions" icon={Receipt} color="red" />
              <StatCard title="Net Salary" value={formatCurrency(totals.net)} description="After listed deductions" icon={CircleDollarSign} color="violet" />
            </div>
          </section>

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/40 px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Earnings & Allowances</h2>
                  <p className="mt-1 text-xs text-slate-500">Components included in your gross salary.</p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <TrendingUp size={20} />
                </span>
              </div>
              <div className="p-5 sm:px-6">
                {earnings.map((item) => <SalaryLine key={item.label} label={item.label} amount={item.amount} />)}
                <div className="mt-3 flex items-center justify-between gap-4 rounded-xl border border-emerald-100 bg-emerald-50/80 p-4">
                  <span className="text-sm font-bold text-emerald-900">Gross Salary</span>
                  <span className="text-base font-bold tabular-nums text-emerald-700">{formatCurrency(totals.gross)}</span>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/40 px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Salary Deductions</h2>
                  <p className="mt-1 text-xs text-slate-500">Items subtracted from your gross salary.</p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <Receipt size={20} />
                </span>
              </div>
              <div className="p-5 sm:px-6">
                {deductions.map((item) => <SalaryLine key={item.label} label={item.label} amount={item.amount} deduction />)}
                <div className="mt-3 flex items-center justify-between gap-4 rounded-xl border border-rose-100 bg-rose-50/80 p-4">
                  <span className="text-sm font-bold text-rose-900">Total Deductions</span>
                  <span className="text-base font-bold tabular-nums text-rose-700">{formatCurrency(totals.deductions)}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/40 px-5 py-4 sm:px-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <CircleDollarSign size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Net Salary Calculation</h2>
                <p className="mt-1 text-xs text-slate-500">A clear summary of the monthly calculation.</p>
              </div>
            </div>
            <div className="grid gap-3 p-5 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center sm:p-6">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-semibold text-slate-500">Gross salary</p>
                <p className="mt-2 text-lg font-bold tabular-nums text-slate-900">{formatCurrency(totals.gross)}</p>
              </div>
              <span className="hidden text-lg font-semibold text-slate-300 sm:block">−</span>
              <div className="rounded-xl border border-rose-100 bg-rose-50/70 p-4">
                <p className="text-xs font-semibold text-rose-700">Total deductions</p>
                <p className="mt-2 text-lg font-bold tabular-nums text-rose-700">{formatCurrency(totals.deductions)}</p>
              </div>
              <span className="hidden text-lg font-semibold text-slate-300 sm:block">=</span>
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/80 p-4">
                <p className="text-xs font-semibold text-indigo-700">Net salary</p>
                <p className="mt-2 text-lg font-bold tabular-nums text-indigo-800">{formatCurrency(totals.net)}</p>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/40 px-5 py-4 sm:px-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <BriefcaseBusiness size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Structure Information</h2>
                <p className="mt-1 text-xs text-slate-500">Effective date and status of your current salary structure.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 sm:p-6">
              <DetailTile icon={CalendarDays} label="Effective from" value={formatDate(salary.effectiveFrom)} tone="violet" />
              <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">Structure status</p>
                  <div className="mt-1"><StatusBadge status={salary.isActive ? "ACTIVE" : "INACTIVE"} /></div>
                </div>
              </div>
            </div>
          </section>

          <section className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm ring-1 ring-inset ring-blue-100">
              <Info size={19} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-blue-950">About your salary details</h2>
              <p className="mt-1 text-sm leading-5 text-blue-800">
                This page shows your configured salary structure. Your finalized monthly payment may vary because of attendance, unpaid leave or payroll adjustments. Check your payslip for the actual payment.
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default MySalary;
