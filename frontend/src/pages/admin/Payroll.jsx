import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet, 
  Banknote,
  Search,
  Plus,
  RefreshCw,
  Eye,
  CheckCircle2,
  XCircle,
  Clock, 
  X,
  Download,
  FileText,
  CreditCard, 
  Filter,
  BriefcaseBusiness, 
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  IconButton,
  Input,
  Select,
  StatCard,
  StatusBadge,
  ToastNotice,
  PaginationControls,
} from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";
import EmployeeAvatarImage from "../../components/EmployeeAvatar";

// --------------------------------------------------
// Constants and helpers
// --------------------------------------------------

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const PAYMENT_METHODS = [
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CASH", label: "Cash" },
  { value: "CHEQUE", label: "Cheque" },
];

const STATUSES = ["PENDING_APPROVAL", "APPROVED", "PAID", "CANCELLED"];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "N/A";

const getEmployeeName = (employee) => {
  const p = employee?.personalInfo || {};
  return (
    [p.firstName, p.middleName, p.lastName].filter(Boolean).join(" ") ||
    "Unknown Employee"
  );
};

const getEmployeeCode = (employee) =>
  employee?.employmentInfo?.employeeCode || "N/A";

const getMonthName = (month) => MONTHS[Number(month) - 1] || "Unknown";

const getStatusLabel = (status) => {
  const labels = {
    PENDING_APPROVAL: "Pending Approval",
    APPROVED: "Approved",
    PAID: "Paid",
    CANCELLED: "Cancelled",
    DRAFT: "Draft",
  };
  return labels[status] || status || "Unknown";
};

const getPaymentLabel = (method) => {
  const labels = {
    BANK_TRANSFER: "Bank Transfer",
    CASH: "Cash",
    CHEQUE: "Cheque",
  };
  return labels[method] || method || "Not paid";
};

// --------------------------------------------------
// Employee Avatar
// --------------------------------------------------

function EmployeeAvatar({ employee }) {
  return (
    <EmployeeAvatarImage
      employee={employee}
      name={getEmployeeName(employee)}
      className="h-10 w-10 rounded-xl text-sm shadow-sm"
      fallbackClassName="bg-indigo-600 text-white"
    />
  );
}

// --------------------------------------------------
// Modal Header
// --------------------------------------------------

function ModalHeader({ eyebrow, title, subtitle, onClose }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
          {eyebrow}
        </p>
        <h2 className="mt-1 text-xl font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>
      <button
        onClick={onClose}
        className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
      >
        <X size={21} />
      </button>
    </div>
  );
}

// --------------------------------------------------
// Generate Payroll Modal
// --------------------------------------------------

function GeneratePayrollModal({ open, onClose, onSubmit, employees, saving, loading }) {
  const currentMonth = String(new Date().getMonth() + 1);
  const currentYear = String(new Date().getFullYear());

  const [form, setForm] = useState({
    employeeId: "",
    month: currentMonth,
    year: currentYear,
  });

  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setForm({
        employeeId: "",
        month: currentMonth,
        year: currentYear,
      });
      setError("");
    });

    return () => {
      active = false;
    };
  }, [open, currentMonth, currentYear]);

  if (!open) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    if (!form.employeeId) {
      setError("Please select an employee.");
      return;
    }

    onSubmit({
      employeeId: form.employeeId,
      month: Number(form.month),
      year: Number(form.year),
    });
  };

  return (
    <div className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <ModalHeader
          eyebrow="Payroll Processing"
          title="Generate Payroll"
          subtitle="Create a payroll record for an employee."
          onClose={onClose}
        />

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="rounded-xl bg-indigo-50 p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-white p-2 text-indigo-600">
                <Wallet size={21} />
              </div>
              <div>
                <p className="font-semibold text-slate-900">
                  New Payroll Generation
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Only approved employees with an active salary structure can
                  receive generated payroll.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-600">
              Select Employee *
            </label>
            <Select
              ariaLabel="Select employee for payroll"
              value={form.employeeId}
              onChange={(employeeId) =>
                setForm((previous) => ({ ...previous, employeeId }))
              }
              disabled={loading || employees.length === 0}
              options={[
                { value: "", label: "Choose employee" },
                ...employees.map((employee) => ({
                  value: employee._id,
                  label: `${getEmployeeName(employee)} (${getEmployeeCode(employee)})`,
                })),
              ]}
            />
            {loading ? (
              <p className="mt-2 text-xs text-slate-500">Loading approved employees...</p>
            ) : employees.length === 0 ? (
              <p role="status" className="mt-2 text-xs leading-5 text-amber-700">
                No approved employees are available. Approve an employee first; an active salary structure is also required to generate payroll.
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Only approved employees are listed. Each employee also needs an active salary structure.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Payroll Month *
              </label>
              <Select
                ariaLabel="Select payroll month"
                value={form.month}
                onChange={(month) =>
                  setForm((previous) => ({ ...previous, month }))
                }
                options={MONTHS.map((month, index) => ({
                  value: String(index + 1),
                  label: month,
                }))}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Payroll Year *
              </label>
              <input
                type="number"
                min="2000"
                max="2100"
                value={form.year}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    year: event.target.value,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || loading || employees.length === 0}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Plus size={17} />
              {saving ? "Generating..." : "Generate Payroll"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Mark Paid Modal
// --------------------------------------------------

function PaymentModal({ payroll, onClose, onSubmit, saving }) {
  const [form, setForm] = useState({
    paymentMethod: "BANK_TRANSFER",
    transactionReference: "",
  });

  const [error, setError] = useState("");

  useEffect(() => {
    if (!payroll) return undefined;

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setForm({
        paymentMethod: "BANK_TRANSFER",
        transactionReference: "",
      });
      setError("");
    });

    return () => {
      active = false;
    };
  }, [payroll]);

  if (!payroll) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    onSubmit({
      paymentMethod: form.paymentMethod,
      transactionReference: form.transactionReference.trim(),
    });
  };

  return (
    <div className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <ModalHeader
          eyebrow="Payment Processing"
          title="Mark Payroll as Paid"
          subtitle="Record the payment details for this payroll."
          onClose={onClose}
        />

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="rounded-2xl bg-emerald-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Net Payment Amount
            </p>
            <p className="mt-2 text-3xl font-bold text-emerald-800">
              {formatCurrency(payroll.netSalary)}
            </p>
            <p className="mt-2 text-sm text-emerald-700">
              {getEmployeeName(payroll.employeeId)} ·{" "}
              {getMonthName(payroll.month)} {payroll.year}
            </p>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-600">
              Payment Method *
            </label>
            <Select
              ariaLabel="Select payroll payment method"
              value={form.paymentMethod}
              onChange={(paymentMethod) =>
                setForm((previous) => ({ ...previous, paymentMethod }))
              }
              options={PAYMENT_METHODS}
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-600">
              Transaction Reference
            </label>
            <input
              type="text"
              value={form.transactionReference}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  transactionReference: event.target.value,
                }))
              }
              placeholder="Enter transaction or cheque reference"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />
            <p className="mt-2 text-xs text-slate-400">
              Optional for cash payments.
            </p>
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 size={17} />
              {saving ? "Processing..." : "Confirm Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Payroll Details Modal
// --------------------------------------------------

function PayrollDetailsModal({ payroll, onClose }) {
  if (!payroll) return null;

  const details = [
    ["Basic Salary", payroll.basicSalary],
    ["Gross Salary", payroll.grossSalary],
    ["Total Deductions", payroll.totalDeductions],
    ["Unpaid Leave Deduction", payroll.unpaidLeaveDeduction],
    ["Unpaid Absence Deduction", payroll.unpaidAbsenceDeduction],
    ["Net Salary", payroll.netSalary],
  ];

  const attendance = [
    ["Total Working Days", payroll.totalWorkingDays],
    ["Present Days", payroll.presentDays],
    ["Half Days", payroll.halfDays],
    ["Absent Days", payroll.absentDays],
    ["Unpaid Absence Days", payroll.unpaidAbsenceDays],
    ["Paid Leave Days", payroll.paidLeaveDays],
    ["Unpaid Leave Days", payroll.unpaidLeaveDays],
  ];

  return (
    <div className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <ModalHeader
          eyebrow="Payroll Information"
          title="Payroll Details"
          subtitle="Complete salary and payment breakdown"
          onClose={onClose}
        />

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <EmployeeAvatar employee={payroll.employeeId} />
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-slate-900">
                {getEmployeeName(payroll.employeeId)}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Employee ID: {getEmployeeCode(payroll.employeeId)}
              </p>
              <p className="mt-1 text-xs font-medium text-indigo-600">
                {getMonthName(payroll.month)} {payroll.year}
              </p>
            </div>
            <StatusBadge
              status={payroll.status}
              label={getStatusLabel(payroll.status)}
              indicator="icon"
            />
          </div>

          <section className="rounded-xl border border-slate-200 px-3 py-2.5">
            <h3 className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Salary Breakdown
            </h3>
            <div className="divide-y divide-slate-100">
              {details.map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 py-2 text-xs"
                >
                  <span className="text-slate-500">{label}</span>
                  <span
                    className={`font-semibold ${
                      label === "Net Salary"
                        ? "text-blue-700"
                        : label === "Total Deductions"
                          ? "text-rose-600"
                          : "text-slate-800"
                    }`}
                  >
                    {formatCurrency(value)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 p-3">
            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Attendance and Leave
            </h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {attendance.map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-lg bg-slate-50 p-2.5">
                  <p className="truncate text-[10px] leading-4 text-slate-500">{label}</p>
                  <p className={`mt-0.5 text-xs font-bold ${label === "Present Days" ? "text-emerald-600" : "text-slate-900"}`}>
                    {value ?? 0}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 p-3">
            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Payment Information
            </h3>
            <div className="grid grid-cols-1 gap-x-4 gap-y-2 text-[11px] sm:grid-cols-2">
              {[
                ["Payment Method", getPaymentLabel(payroll.paymentMethod)],
                ["Transaction Reference", payroll.transactionReference || "N/A"],
                ["Paid At", formatDate(payroll.paidAt)],
                ["Approved At", formatDate(payroll.approvedAt)],
              ].map(([label, value]) => (
                <div key={label} className="flex min-w-0 items-center justify-between gap-2">
                  <span className="shrink-0 text-slate-500">{label}</span>
                  <span className="truncate text-right font-semibold text-slate-800">
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 size={17} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Final Net Salary
              </p>
              <p className="mt-0.5 text-[10px] text-emerald-700">
                {getMonthName(payroll.month)} {payroll.year}
              </p>
            </div>
            <p className="shrink-0 text-base font-bold tabular-nums text-emerald-800">
              {formatCurrency(payroll.netSalary)}
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-white px-4 py-3 sm:px-5">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Main Payroll Page
// --------------------------------------------------

export default function Payroll() {
  const { accessToken } = useAuth();
  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    search: "",
    status: "ALL",
    month: "ALL",
    year: "ALL",
  });
  const { page, search } = urlState;
  const statusFilter = urlState.status;
  const monthFilter = urlState.month;
  const yearFilter = urlState.year;
  const setPage = (value) => setUrlState("page", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setStatusFilter = (value) => setUrlState({ status: value, page: 1 });
  const setMonthFilter = (value) => setUrlState({ month: value, page: 1 });
  const setYearFilter = (value) => setUrlState({ year: value, page: 1 });

  const [payrolls, setPayrolls] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paying, setPaying] = useState(false);

  const [showGenerate, setShowGenerate] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [paymentPayroll, setPaymentPayroll] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const [toast, setToast] = useState(null);

  const headers = useMemo(
    () => ({ Authorization: `Bearer ${accessToken}` }),
    [accessToken],
  );

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3500);
  };

  // Fetch payroll and employees
  const fetchData = useCallback(async () => {
    if (!accessToken) return;

    setLoading(true);

    try {
      const [payrollResponse, employeeResponse] = await Promise.all([
        api.get("/payroll", {
          headers,
          params: { page, limit: 10, view: "list" },
        }),
        api.get("/employees", {
          headers,
          params: { page: 1, limit: 100, view: "directory" },
        }),
      ]);

      const employeePayload = employeeResponse.data;
      const employeeData = Array.isArray(employeePayload)
        ? employeePayload
        : employeePayload?.employees ||
          employeePayload?.data?.employees ||
          employeePayload?.data ||
          [];

      setPayrolls(payrollResponse.data?.payrolls || []);
      setPagination(payrollResponse.data?.pagination || {
        currentPage: page,
        limit: 10,
        totalItems: payrollResponse.data?.count || 0,
        totalPages: Math.ceil((payrollResponse.data?.count || 0) / 10),
      });

      setEmployees(
        Array.isArray(employeeData)
          ? employeeData.filter(
              (employee) =>
                employee.approvalStatus === "APPROVED" &&
                employee.isDeleted !== true,
            )
          : [],
      );
    } catch (error) {
      console.error("Payroll fetch error:", error);
      notify(
        error.response?.data?.message || "Unable to load payroll records.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, headers, page]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchData();
    });

    return () => {
      active = false;
    };
  }, [fetchData]);

  // Summary cards
  const stats = useMemo(() => {
    const total = payrolls.length;

    const pending = payrolls.filter(
      (item) => item.status === "PENDING_APPROVAL",
    ).length;

    const approved = payrolls.filter(
      (item) => item.status === "APPROVED",
    ).length;

    const paid = payrolls.filter((item) => item.status === "PAID");

    const totalPaid = paid.reduce(
      (sum, item) => sum + Number(item.netSalary || 0),
      0,
    );

    const totalNet = payrolls.reduce(
      (sum, item) => sum + Number(item.netSalary || 0),
      0,
    );

    return {
      total,
      pending,
      approved,
      paidCount: paid.length,
      totalPaid,
      totalNet,
    };
  }, [payrolls]);

  // Filters
  const years = useMemo(
    () =>
      [...new Set(payrolls.map((item) => String(item.year)))].sort(
        (a, b) => Number(b) - Number(a),
      ),
    [payrolls],
  );

  const filteredPayrolls = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return payrolls.filter((item) => {
      const name = getEmployeeName(item.employeeId).toLowerCase();
      const code = getEmployeeCode(item.employeeId).toLowerCase();

      const matchesSearch =
        !keyword || name.includes(keyword) || code.includes(keyword);

      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;

      const matchesMonth =
        monthFilter === "ALL" || String(item.month) === monthFilter;

      const matchesYear =
        yearFilter === "ALL" || String(item.year) === yearFilter;

      return matchesSearch && matchesStatus && matchesMonth && matchesYear;
    });
  }, [payrolls, search, statusFilter, monthFilter, yearFilter]);

  // Generate payroll
  const handleGenerate = async (payload) => {
    setProcessing(true);

    try {
      await api.post("/payroll/generate", payload, { headers });

      notify("Payroll generated successfully.");
      setShowGenerate(false);
      await fetchData();
    } catch (error) {
      console.error("Generate payroll error:", error);
      notify(
        error.response?.data?.message || "Unable to generate payroll.",
        "error",
      );
    } finally {
      setProcessing(false);
    }
  };

  // Approve payroll
  const handleApprove = async (payroll) => {
    setProcessing(true);

    try {
      await api.patch(`/payroll/${payroll._id}/approve`, {}, { headers });

      notify("Payroll approved successfully.");
      setConfirmAction(null);
      await fetchData();
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to approve payroll.",
        "error",
      );
    } finally {
      setProcessing(false);
    }
  };

  // Mark payroll as paid
  const handlePayment = async (payload) => {
    if (!paymentPayroll) return;

    setPaying(true);

    try {
      await api.patch(`/payroll/${paymentPayroll._id}/pay`, payload, {
        headers,
      });

      notify("Payroll marked as paid successfully.");
      setPaymentPayroll(null);
      await fetchData();
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to process payment.",
        "error",
      );
    } finally {
      setPaying(false);
    }
  };

  // Cancel payroll
  const handleCancel = async (payroll) => {
    setProcessing(true);

    try {
      await api.patch(`/payroll/${payroll._id}/cancel`, {}, { headers });

      notify("Payroll cancelled successfully.");
      setConfirmAction(null);
      setSelectedPayroll(null);
      await fetchData();
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to cancel payroll.",
        "error",
      );
    } finally {
      setProcessing(false);
    }
  };

  // Delete payroll
  const handleDelete = async (payroll) => {
    setProcessing(true);

    try {
      await api.delete(`/payroll/${payroll._id}`, { headers });

      notify("Payroll record deleted successfully.");
      setConfirmAction(null);
      setSelectedPayroll(null);
      await fetchData();
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to delete payroll.",
        "error",
      );
    } finally {
      setProcessing(false);
    }
  };

  // CSV export
  const exportCSV = () => {
    if (!filteredPayrolls.length) {
      notify("No payroll records available to export.", "error");
      return;
    }

    const columns = [
      "Employee Name",
      "Employee Code",
      "Month",
      "Year",
      "Basic Salary",
      "Gross Salary",
      "Total Deductions",
      "Net Salary",
      "Status",
      "Payment Method",
      "Transaction Reference",
      "Paid At",
    ];

    const rows = filteredPayrolls.map((item) => [
      getEmployeeName(item.employeeId),
      getEmployeeCode(item.employeeId),
      getMonthName(item.month),
      item.year,
      item.basicSalary,
      item.grossSalary,
      item.totalDeductions,
      item.netSalary,
      getStatusLabel(item.status),
      getPaymentLabel(item.paymentMethod),
      item.transactionReference || "",
      item.paidAt ? formatDate(item.paidAt) : "",
    ]);

    const escapeCSV = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [
      columns.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `payroll-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();

    URL.revokeObjectURL(url);
    notify("Payroll CSV exported successfully.");
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setMonthFilter("ALL");
    setYearFilter("ALL");
  };

  return (
    <div className="min-h-screen space-y-7 bg-[#f5f7fb] ">
      <ToastNotice
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />

      <PageHeader
        eyebrow="Finance & Compensation"
        title="Payroll Management"
        description="Generate payroll, manage salary approvals, track employee payments and maintain accurate payroll records."
        icon={BriefcaseBusiness}
        actions={
          <>
            <PageHeaderAction
              icon={RefreshCw}
              onClick={fetchData}
              loading={loading}
            >
              Refresh
            </PageHeaderAction>
            <PageHeaderAction icon={Download} onClick={exportCSV}>
              Export CSV
            </PageHeaderAction>
            <PageHeaderAction
              icon={Plus}
              variant="primary"
              onClick={() => setShowGenerate(true)}
            >
              Generate Payroll
            </PageHeaderAction>
          </>
        }
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Payroll Records"
          value={stats.total}
          subtitle="All generated payroll records"
          icon={FileText}
          color="text-indigo-600"
          iconBg="bg-indigo-50"
        />

        <StatCard
          title="Pending Approval"
          value={stats.pending}
          subtitle="Awaiting admin approval"
          icon={Clock}
          color="text-amber-600"
          iconBg="bg-amber-50"
        />

        <StatCard
          title="Approved Payroll"
          value={stats.approved}
          subtitle="Ready for payment"
          icon={CheckCircle2}
          color="text-blue-600"
          iconBg="bg-blue-50"
        />

        <StatCard
          title="Total Amount Paid"
          value={formatCurrency(stats.totalPaid)}
          subtitle={`${stats.paidCount} completed payment(s)`}
          icon={Banknote}
          color="text-emerald-600"
          iconBg="bg-emerald-50"
        />
      </div>

      {/* Payroll Table */}
      <Card className="overflow-hidden">
        {/* Table heading */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                Payroll Records
              </h2>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-600">
                {filteredPayrolls.length}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Monitor employee salary processing and payment status.
            </p>
          </div>

          <div className="relative w-full lg:max-w-sm">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search employee name or ID..."
              className="w-full bg-slate-50 py-3 pl-11 pr-4 focus:border-indigo-400 focus:bg-white focus:ring-indigo-50"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400">
            <Filter size={15} />
            Filters
          </div>

          <Select
            ariaLabel="Filter payroll records by status"
            value={statusFilter}
            onChange={setStatusFilter}
            className="w-full sm:w-52"
            options={[
              { value: "ALL", label: "All Statuses" },
              ...STATUSES.map((status) => ({
                value: status,
                label: getStatusLabel(status),
              })),
            ]}
          />

          <Select
            ariaLabel="Filter payroll records by month"
            value={monthFilter}
            onChange={setMonthFilter}
            className="w-full sm:w-40"
            options={[
              { value: "ALL", label: "All Months" },
              ...MONTHS.map((month, index) => ({
                value: String(index + 1),
                label: month,
              })),
            ]}
          />

          <Select
            ariaLabel="Filter payroll records by year"
            value={yearFilter}
            onChange={setYearFilter}
            className="w-full sm:w-36"
            options={[
              { value: "ALL", label: "All Years" },
              ...years.map((year) => ({
                value: String(year),
                label: String(year),
              })),
            ]}
          />

          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
          >
            Clear filters
          </Button>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex min-h-72 flex-col items-center justify-center">
            <RefreshCw size={27} className="animate-spin text-indigo-600" />
            <p className="mt-4 text-sm font-medium text-slate-500">
              Loading payroll records..
            </p>
          </div>
        ) : filteredPayrolls.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <div className="rounded-2xl bg-indigo-50 p-5 text-indigo-500">
              <Wallet size={32} />
            </div>
            <h3 className="mt-4 font-bold text-slate-900">
              No payroll records found
            </h3>
            <p className="my-2 max-w-sm text-sm text-slate-400">
              Try changing your filters or generate a payroll record for an
              approved employee.
            </p>
            {payrolls.length === 0 && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowGenerate(true)}
                className="mt-2"
              >
                <Plus size={17} />
                Generate First Payroll
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-3 p-4 lg:hidden">
              {filteredPayrolls.map((payroll) => (
                <article
                  key={payroll._id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <EmployeeAvatar employee={payroll.employeeId} />
                      <div className="min-w-0">
                        <p className="wrap-break-word font-semibold text-slate-900">
                          {getEmployeeName(payroll.employeeId)}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {getEmployeeCode(payroll.employeeId)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={payroll.status}
                      label={getStatusLabel(payroll.status)}
                      indicator="icon"
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Payroll period
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {getMonthName(payroll.month)} {payroll.year}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Gross salary
                      </p>
                      <p className="mt-1 wrap-break-word text-sm font-semibold tabular-nums text-slate-800">
                        {formatCurrency(payroll.grossSalary)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Deductions
                      </p>
                      <p className="mt-1 wrap-break-word text-sm font-semibold tabular-nums text-rose-600">
                        {formatCurrency(payroll.totalDeductions)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Net salary
                      </p>
                      <p className="mt-1 wrap-break-word text-sm font-bold tabular-nums text-emerald-600">
                        {formatCurrency(payroll.netSalary)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        Take-home pay
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap justify-end gap-1 border-t border-slate-100 pt-3">
                    <IconButton
                      action="view"
                      onClick={() => setSelectedPayroll(payroll)}
                      title="View details"
                      label="View payroll details"
                      icon={Eye}
                    />

                    {payroll.status === "PENDING_APPROVAL" && (
                      <button
                        onClick={() =>
                          setConfirmAction({ type: "approve", payroll })
                        }
                        title="Approve payroll"
                        className="rounded-lg p-2.5 text-emerald-600 transition hover:bg-emerald-50"
                      >
                        <CheckCircle2 size={17} />
                      </button>
                    )}

                    {payroll.status === "APPROVED" && (
                      <button
                        onClick={() => setPaymentPayroll(payroll)}
                        title="Mark as paid"
                        className="rounded-lg p-2.5 text-blue-600 transition hover:bg-blue-50"
                      >
                        <CreditCard size={17} />
                      </button>
                    )}

                    {payroll.status !== "PAID" &&
                      payroll.status !== "CANCELLED" && (
                        <button
                          onClick={() =>
                            setConfirmAction({ type: "cancel", payroll })
                          }
                          title="Cancel payroll"
                          className="rounded-lg p-2.5 text-rose-500 transition hover:bg-rose-50"
                        >
                          <XCircle size={17} />
                        </button>
                      )}

                    {payroll.status !== "PAID" && (
                      <IconButton
                        action="delete"
                        onClick={() =>
                          setConfirmAction({ type: "delete", payroll })
                        }
                        title="Delete payroll"
                        label="Delete payroll"
                        icon={X}
                      />
                    )}
                  </div>
                </article>
              ))}
            </div>

            <DataTable
              minWidth="min-w-[1000px]"
              className="hidden table-fixed text-left lg:table"
            >
              <colgroup>
                <col className="w-[19%]" />
                <col className="w-[14%]" />
                <col className="w-[13%]" />
                <col className="w-[13%]" />
                <col className="w-[14%]" />
                <col className="w-[14%]" />
                <col className="w-[13%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-[11px]">
                  <th className="px-2 py-3 text-left sm:px-3 lg:px-5 lg:py-4">
                    Employee
                  </th>
                  <th className="px-2 py-3 text-center sm:px-3 lg:px-4 lg:py-4">
                    Payroll Period
                  </th>
                  <th className="px-2 py-3 text-center sm:px-3 lg:px-4 lg:py-4">
                    Gross Salary
                  </th>
                  <th className="px-2 py-3 text-center sm:px-3 lg:px-4 lg:py-4">
                    Deductions
                  </th>
                  <th className="px-2 py-3 text-center sm:px-3 lg:px-4 lg:py-4">
                    Net Salary
                  </th>
                  <th className="px-2 py-3 text-center sm:px-3 lg:px-4 lg:py-4">
                    Status
                  </th>
                  <th className="px-2 py-3 text-center sm:px-3 lg:px-4 lg:py-4">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredPayrolls.map((payroll) => (
                  <tr
                    key={payroll._id}
                    className="align-middle transition hover:bg-indigo-50/40"
                  >
                    <td className="px-2 py-4 sm:px-3 lg:px-5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <EmployeeAvatar employee={payroll.employeeId} />
                        <div className="min-w-0">
                          <p className="wrap-break-word text-sm font-semibold leading-5 text-slate-900 sm:text-base">
                            {getEmployeeName(payroll.employeeId)}
                          </p>
                          <p className="mt-1 wrap-break-word text-xs text-slate-400">
                            {getEmployeeCode(payroll.employeeId)}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-2 py-4 text-center sm:px-3 lg:px-4">
                      <p className="wrap-break-word text-sm font-semibold text-slate-800 sm:text-base">
                        {getMonthName(payroll.month)}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {payroll.year}
                      </p>
                    </td>

                    <td className="wrap-break-word px-2 py-4 text-center text-xs font-semibold tabular-nums text-slate-800 sm:px-3 sm:text-sm lg:px-4">
                      {formatCurrency(payroll.grossSalary)}
                    </td>

                    <td className="wrap-break-word px-2 py-4 text-center text-xs font-semibold tabular-nums text-rose-600 sm:px-3 sm:text-sm lg:px-4">
                      {formatCurrency(payroll.totalDeductions)}
                    </td>

                    <td className="px-2 py-4 text-center sm:px-3 lg:px-4">
                      <p className="wrap-break-word text-sm font-bold tabular-nums text-emerald-600 sm:text-base">
                        {formatCurrency(payroll.netSalary)}
                      </p>
                      <p className="mt-1 text-[9px] text-slate-400 sm:text-[10px]">
                        Take-home pay
                      </p>
                    </td>

                    <td className="px-1 py-4 text-center sm:px-2 lg:px-3">
                      <StatusBadge
                        status={payroll.status}
                        label={getStatusLabel(payroll.status)}
                        indicator="icon"
                      />
                    </td>

                    <td className="px-1 py-4 sm:px-2 lg:px-3">
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        <IconButton
                          action="view"
                          onClick={() => setSelectedPayroll(payroll)}
                          title="View details"
                          label="View payroll details"
                          icon={Eye}
                        />

                        {payroll.status === "PENDING_APPROVAL" && (
                          <button
                            onClick={() =>
                              setConfirmAction({
                                type: "approve",
                                payroll,
                              })
                            }
                            title="Approve payroll"
                            className="rounded-lg p-2.5 text-emerald-600 transition hover:bg-emerald-50"
                          >
                            <CheckCircle2 size={17} />
                          </button>
                        )}

                        {payroll.status === "APPROVED" && (
                          <button
                            onClick={() => setPaymentPayroll(payroll)}
                            title="Mark as paid"
                            className="rounded-lg p-2.5 text-blue-600 transition hover:bg-blue-50"
                          >
                            <CreditCard size={17} />
                          </button>
                        )}

                        {payroll.status !== "PAID" &&
                          payroll.status !== "CANCELLED" && (
                            <button
                              onClick={() =>
                                setConfirmAction({
                                  type: "cancel",
                                  payroll,
                                })
                              }
                              title="Cancel payroll"
                              className="rounded-lg p-2.5 text-rose-500 transition hover:bg-rose-50"
                            >
                              <XCircle size={17} />
                            </button>
                          )}

                        {payroll.status !== "PAID" && (
                          <IconButton
                            action="delete"
                            onClick={() =>
                              setConfirmAction({
                                type: "delete",
                                payroll,
                              })
                            }
                            title="Delete payroll"
                            label="Delete payroll"
                            icon={X}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </>
        )} 
        {!loading && (
          <PaginationControls
            pagination={pagination}
            itemLabel="payroll records"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </Card>

      {/* Generate Modal */}
      <GeneratePayrollModal
        open={showGenerate}
        onClose={() => setShowGenerate(false)}
        onSubmit={handleGenerate}
        employees={employees}
        saving={processing}
        loading={loading}
      />

      {/* Payment Modal */}
      <PaymentModal
        payroll={paymentPayroll}
        onClose={() => setPaymentPayroll(null)}
        onSubmit={handlePayment}
        saving={paying}
      />

      {/* Details Modal */}
      <PayrollDetailsModal
        payroll={selectedPayroll}
        onClose={() => setSelectedPayroll(null)}
      />

      {/* Action Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === "approve"
            ? "Approve Payroll?"
            : confirmAction?.type === "cancel"
              ? "Cancel Payroll?"
              : "Delete Payroll?"
        }
        description={
          confirmAction?.type === "approve"
            ? "This payroll will be approved and become eligible for payment."
            : confirmAction?.type === "cancel"
              ? "This payroll will be marked as cancelled. This action cannot be used for a paid payroll."
              : "This payroll record will be soft deleted. Paid payroll records cannot be deleted."
        }
        confirmLabel={
          confirmAction?.type === "approve"
            ? "Approve Payroll"
            : confirmAction?.type === "cancel"
              ? "Cancel Payroll"
              : "Delete Record"
        }
        tone={confirmAction?.type === "approve" ? "success" : "danger"}
        onClose={() => setConfirmAction(null)}
        loading={processing}
        loadingLabel="Processing..."
        onConfirm={() => {
          if (confirmAction?.type === "approve") {
            handleApprove(confirmAction.payroll);
          } else if (confirmAction?.type === "cancel") {
            handleCancel(confirmAction.payroll);
          } else if (confirmAction?.type === "delete") {
            handleDelete(confirmAction.payroll);
          }
        }}
      />
    </div>
  );
}
