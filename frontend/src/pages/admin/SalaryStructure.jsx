import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  Users,
  TrendingUp,
  IndianRupee,
  Search,
  Plus,
  RefreshCw,
  Pencil,
  Power,
  X,
  Eye,
  CalendarDays,
  Banknote,
  CircleDollarSign,
  XCircle,
  BriefcaseBusiness,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import {
  ConfirmDialog,
  DatePicker,
  IconButton,
  Select,
  StatCard,
  ToastNotice,
  PaginationControls,
} from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";
import EmployeeAvatarImage from "../../components/EmployeeAvatar";

const salaryFields = [
  { name: "basicSalary", label: "Basic Salary" },
  { name: "hra", label: "House Rent Allowance" },
  { name: "medicalAllowance", label: "Medical Allowance" },
  { name: "transportAllowance", label: "Transport Allowance" },
  { name: "otherAllowances", label: "Other Allowances" },
  { name: "pfDeduction", label: "PF Deduction" },
  { name: "esiDeduction", label: "ESI Deduction" },
  { name: "otherDeductions", label: "Other Deductions" },
];

const emptyForm = {
  employeeId: "",
  effectiveFrom: new Date().toISOString().slice(0, 10),
  basicSalary: "",
  hra: "0",
  medicalAllowance: "0",
  transportAllowance: "0",
  otherAllowances: "0",
  pfDeduction: "0",
  esiDeduction: "0",
  otherDeductions: "0",
};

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

const calculateTotals = (form) => {
  const gross =
    Number(form.basicSalary || 0) +
    Number(form.hra || 0) +
    Number(form.medicalAllowance || 0) +
    Number(form.transportAllowance || 0) +
    Number(form.otherAllowances || 0);

  const deductions =
    Number(form.pfDeduction || 0) +
    Number(form.esiDeduction || 0) +
    Number(form.otherDeductions || 0);

  return {
    gross,
    deductions,
    net: gross - deductions,
  };
};

// --------------------------------------------------
// Employee Avatar
// --------------------------------------------------

function EmployeeAvatar({ employee, solid = false }) {
  return (
    <EmployeeAvatarImage
      employee={employee}
      name={getEmployeeName(employee)}
      className="h-11 w-11 rounded-xl text-sm"
      fallbackClassName={solid ? "bg-indigo-600 text-white" : "bg-indigo-100 text-indigo-700"}
    />
  );
}

// --------------------------------------------------
// Salary Modal
// --------------------------------------------------

function SalaryModal({
  open,
  onClose,
  onSubmit,
  employees,
  editingSalary,
  saving,
}) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;

      if (editingSalary) {
        setForm({
          employeeId: editingSalary.employeeId?._id || "",
          effectiveFrom: editingSalary.effectiveFrom
            ? new Date(editingSalary.effectiveFrom).toISOString().slice(0, 10)
            : "",
          basicSalary: editingSalary.basicSalary ?? "",
          hra: editingSalary.hra ?? 0,
          medicalAllowance: editingSalary.medicalAllowance ?? 0,
          transportAllowance: editingSalary.transportAllowance ?? 0,
          otherAllowances: editingSalary.otherAllowances ?? 0,
          pfDeduction: editingSalary.pfDeduction ?? 0,
          esiDeduction: editingSalary.esiDeduction ?? 0,
          otherDeductions: editingSalary.otherDeductions ?? 0,
        });
      } else {
        setForm({
          ...emptyForm,
          effectiveFrom: new Date().toISOString().slice(0, 10),
        });
      }

      setError("");
    });

    return () => {
      active = false;
    };
  }, [open, editingSalary]);

  if (!open) return null;

  const totals = calculateTotals(form);

  const changeField = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");

    if (!editingSalary && !form.employeeId) {
      setError("Please select an employee.");
      return;
    }

    if (!form.effectiveFrom || form.basicSalary === "") {
      setError("Effective date and basic salary are required.");
      return;
    }

    for (const field of salaryFields) {
      const value = Number(form[field.name] || 0);
      if (!Number.isFinite(value) || value < 0) {
        setError("Please enter valid non-negative salary amounts.");
        return;
      }
    }

    if (totals.net < 0) {
      setError("Deductions cannot exceed gross salary.");
      return;
    }

    const numericFields = Object.fromEntries(
      salaryFields.map((field) => [field.name, Number(form[field.name] || 0)]),
    );

    onSubmit({
      ...numericFields,
      effectiveFrom: form.effectiveFrom,
      ...(!editingSalary ? { employeeId: form.employeeId } : {}),
    });
  };

  const renderField = (field) => (
    <div key={field.name}>
      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
        {field.label}
        {field.name === "basicSalary" && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </label>
      <div className="relative">
        <IndianRupee
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="number"
          min="0"
          step="0.01"
          name={field.name}
          value={form[field.name]}
          onChange={changeField}
          required={field.name === "basicSalary"}
          placeholder="0.00"
          className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm font-medium outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"
        />
      </div>
    </div>
  );

  return (
    <div className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Compensation Management
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              {editingSalary
                ? "Edit Salary Structure"
                : "Create Salary Structure"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Configure earnings and deductions for an employee.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close salary structure form"
            className="rounded-full bg-slate-50 p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={21} />
          </button>
        </div>

        <form
          onSubmit={submit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_250px]">
              {!editingSalary ? (
                <div className="rounded-xl border border-slate-200 p-3">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                    Select Employee *
                  </label>
                  <Select
                    name="employeeId"
                    ariaLabel="Select employee for salary structure"
                    value={form.employeeId}
                    onChange={(employeeId) =>
                      setForm((previous) => ({ ...previous, employeeId }))
                    }
                    options={[
                      { value: "", label: "Choose employee" },
                      ...employees.map((employee) => ({
                        value: employee._id,
                        label: `${getEmployeeName(employee)} (${getEmployeeCode(employee)})`,
                      })),
                    ]}
                  />
                </div>
              ) : (
                <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <EmployeeAvatar employee={editingSalary.employeeId} solid />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {getEmployeeName(editingSalary.employeeId)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Employee ID: {getEmployeeCode(editingSalary.employeeId)}
                    </p>
                  </div>
                  <span className="ml-auto rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    Active
                  </span>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 p-3">
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Effective From *
                </label>
                <DatePicker
                  id="salary-effective-from"
                  name="effectiveFrom"
                  value={form.effectiveFrom}
                  onChange={(effectiveFrom) =>
                    setForm((previous) => ({ ...previous, effectiveFrom }))
                  }
                  required
                  ariaLabel="Salary effective from date"
                  placeholder="Select effective date"
                  inputClassName="!rounded-lg !py-2.5 !pl-10"
                />
              </div>
            </div>

            <section className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <TrendingUp size={19} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Earnings</h3>
                  <p className="text-xs text-slate-400">
                    Monthly earnings and allowances
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {salaryFields.slice(0, 5).map(renderField)}
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <Wallet size={19} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Deductions</h3>
                  <p className="text-xs text-slate-400">
                    Monthly statutory and other deductions
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {salaryFields.slice(5).map(renderField)}
              </div>
            </section>

            <section className="rounded-xl bg-slate-950 p-4 text-white sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Salary Breakdown</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Automatically calculated from your entries
                  </p>
                </div>
                <CircleDollarSign className="text-indigo-300" size={22} />
              </div>

              <div className="grid gap-4 sm:grid-cols-3 sm:gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    Gross Salary
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-white">
                    {formatCurrency(totals.gross)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    Deductions
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-rose-300">
                    {formatCurrency(totals.deductions)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-sky-300">
                    Net Salary
                  </p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-sky-400">
                    {formatCurrency(totals.net)}
                  </p>
                </div>
              </div>
            </section>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-white px-5 py-3 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingSalary
                  ? "Save Changes"
                  : "Create Structure"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Details Modal
// --------------------------------------------------

function DetailsModal({ salary, onClose, onEdit }) {
  if (!salary) return null;

  const deductionTotal =
    Number(salary.pfDeduction || 0) +
    Number(salary.esiDeduction || 0) +
    Number(salary.otherDeductions || 0);

  return (
    <div className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Salary Information
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Salary Details
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close salary details"
            className="rounded-full bg-slate-50 p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <EmployeeAvatar employee={salary.employeeId} solid />
            <div className="min-w-0">
              <h3 className="truncate font-bold text-slate-900">
                {getEmployeeName(salary.employeeId)}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Employee ID: {getEmployeeCode(salary.employeeId)}
              </p>
              <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <CalendarDays size={15} className="shrink-0 text-slate-500" />
                <span>Effective from:</span>
                <strong className="font-semibold text-slate-700">
                  {formatDate(salary.effectiveFrom)}
                </strong>
              </p>
            </div>
            <span className="ml-auto rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
              Active
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className="min-h-[242px] rounded-xl border border-slate-200 p-4">
              <div className="flex items-start gap-2.5">
                <TrendingUp size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Earnings</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Monthly earnings breakdown
                  </p>
                </div>
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {salaryFields.slice(0, 5).map((field) => (
                  <div
                    key={field.name}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <span className="text-slate-500">{field.label}</span>
                    <span className="font-semibold text-slate-800">
                      {formatCurrency(salary[field.name])}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="min-h-[242px] rounded-xl border border-slate-200 p-4">
              <div className="flex items-start gap-2.5">
                <XCircle size={18} className="mt-0.5 shrink-0 text-rose-500" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Deductions</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Monthly deductions breakdown
                  </p>
                </div>
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {salaryFields.slice(5).map((field) => (
                  <div
                    key={field.name}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <span className="text-slate-500">{field.label}</span>
                    <span className="font-semibold text-rose-600">
                      {formatCurrency(salary[field.name])}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid gap-4 rounded-xl bg-slate-950 p-4 text-white sm:grid-cols-3 sm:gap-3 sm:p-5">
            <div>
              <p className="text-xs text-slate-400">Gross Salary</p>
              <p className="mt-1 text-lg font-bold tabular-nums">
                {formatCurrency(salary.grossSalary)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Total Deductions</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-rose-300">
                {formatCurrency(deductionTotal)}
              </p>
            </div>
            <div>
              <p className="text-xs text-sky-300">Net Salary</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-sky-400">
                {formatCurrency(salary.netSalary)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-100 bg-white px-5 py-3 sm:flex-row sm:items-center sm:px-6">
          <p className="text-xs text-slate-500">
            Updated on {formatDate(salary.updatedAt || salary.createdAt || salary.effectiveFrom)}
          </p>
          <div className="flex justify-end gap-3">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Close
            </button>
            <button
              onClick={() => onEdit(salary)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Pencil size={15} /> Edit Salary
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Main Page
// --------------------------------------------------

export default function SalaryStructure() {
  const { accessToken } = useAuth();
  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    search: "",
  });
  const { page, search } = urlState;
  const setPage = (value) => setUrlState("page", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });

  const [salaryStructures, setSalaryStructures] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingSalary, setEditingSalary] = useState(null);
  const [selectedSalary, setSelectedSalary] = useState(null);
  const [confirmSalary, setConfirmSalary] = useState(null);
  const [toast, setToast] = useState(null);

  const headers = useMemo(
    () => ({ Authorization: `Bearer ${accessToken}` }),
    [accessToken],
  );

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    if (!accessToken) return;

    setLoading(true);
    try {
      const [salaryResponse, employeeResponse] = await Promise.all([
        api.get("/salary-structures", { headers, params: { page, limit: 10 } }),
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

      setSalaryStructures(salaryResponse.data?.salaryStructures || []);
      setPagination(salaryResponse.data?.pagination || {
        currentPage: page,
        limit: 10,
        totalItems: salaryResponse.data?.count || 0,
        totalPages: Math.ceil((salaryResponse.data?.count || 0) / 10),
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
      console.error("Salary data error:", error);
      notify(
        error.response?.data?.message || "Unable to load salary information.",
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

  const stats = useMemo(() => {
    const total = salaryStructures.length;
    const gross = salaryStructures.reduce(
      (sum, item) => sum + Number(item.grossSalary || 0),
      0,
    );
    const net = salaryStructures.reduce(
      (sum, item) => sum + Number(item.netSalary || 0),
      0,
    );
    const average = total ? net / total : 0;

    return { total, gross, net, average };
  }, [salaryStructures]);

  const filteredStructures = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return salaryStructures;

    return salaryStructures.filter((item) => {
      const name = getEmployeeName(item.employeeId).toLowerCase();
      const code = getEmployeeCode(item.employeeId).toLowerCase();

      return name.includes(keyword) || code.includes(keyword);
    });
  }, [salaryStructures, search]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingSalary) {
        await api.put(`/salary-structures/${editingSalary._id}`, payload, {
          headers,
        });
        notify("Salary structure updated successfully.");
      } else {
        await api.post("/salary-structures", payload, { headers });
        notify("Salary structure created successfully.");
      }

      setShowModal(false);
      setEditingSalary(null);
      await fetchData();
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to save salary structure.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirmSalary) return;

    setDeactivating(true);
    try {
      await api.patch(
        `/salary-structures/${confirmSalary._id}/deactivate`,
        {},
        { headers },
      );

      notify("Salary structure deactivated successfully.");
      setConfirmSalary(null);
      setSelectedSalary(null);
      await fetchData();
    } catch (error) {
      notify(
        error.response?.data?.message ||
          "Unable to deactivate salary structure.",
        "error",
      );
    } finally {
      setDeactivating(false);
    }
  };

  const openEdit = (salary) => {
    setSelectedSalary(null);
    setEditingSalary(salary);
    setShowModal(true);
  };

  return (
    <div className="min-h-screen space-y-7 bg-[#f5f7fb]">
      <ToastNotice
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />

      <PageHeader
        eyebrow="Human Resource Management"
        title="Salary Structure"
        description="Manage employee compensation, salary components, deductions and monthly take-home pay from one place."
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
            <PageHeaderAction
              icon={Plus}
              variant="primary"
              onClick={() => {
                setEditingSalary(null);
                setShowModal(true);
              }}
            >
              Create Salary
            </PageHeaderAction>
          </>
        }
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Structures"
          value={stats.total}
          subtitle="Currently active employee records"
          icon={Users}
          color="text-indigo-600"
          iconBg="bg-indigo-50"
        />
        <StatCard
          title="Total Gross Salary"
          value={formatCurrency(stats.gross)}
          subtitle="Combined monthly gross amount"
          icon={Wallet}
          color="text-blue-600"
          iconBg="bg-blue-50"
        />
        <StatCard
          title="Total Net Salary"
          value={formatCurrency(stats.net)}
          subtitle="Combined monthly take-home amount"
          icon={Banknote}
          color="text-emerald-600"
          iconBg="bg-emerald-50"
        />
        <StatCard
          title="Average Net Salary"
          value={formatCurrency(stats.average)}
          subtitle="Average per active structure"
          icon={TrendingUp}
          color="text-violet-600"
          iconBg="bg-violet-50"
        />
      </div>

      {/* Table Section */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                Employee Compensation
              </h2>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-600">
                {filteredStructures.length}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              View and manage active salary structures.
            </p>
          </div>

          <div className="relative w-full lg:max-w-sm">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search employee name or ID..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-72 flex-col items-center justify-center">
            <RefreshCw size={27} className="animate-spin text-indigo-600" />
            <p className="mt-4 text-sm font-medium text-slate-500">
              Loading compensation records...
            </p>
          </div>
        ) : filteredStructures.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <div className="rounded-2xl bg-indigo-50 p-5 text-indigo-500">
              <Wallet size={32} />
            </div>
            <h3 className="mt-4 font-bold text-slate-900">
              {search ? "No matching records" : "No salary structures yet"}
            </h3>
            <p className="mt-2 max-w-sm text-sm text-slate-400">
              {search
                ? "Try searching with another employee name or employee ID."
                : "Start by creating a salary structure for an approved employee."}
            </p>
            {!search && (
              <button
                onClick={() => {
                  setEditingSalary(null);
                  setShowModal(true);
                }}
                className="mt-5 flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus size={17} /> Create First Structure
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-5 py-4">Basic Salary</th>
                  <th className="px-5 py-4">Gross Salary</th>
                  <th className="px-5 py-4">Deductions</th>
                  <th className="px-5 py-4">Net Salary</th>
                  <th className="px-5 py-4">Effective Date</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredStructures.map((salary) => {
                  const employee = salary.employeeId;
                  const deductions =
                    Number(salary.pfDeduction || 0) +
                    Number(salary.esiDeduction || 0) +
                    Number(salary.otherDeductions || 0);

                  return (
                    <tr
                      key={salary._id}
                      className="transition hover:bg-indigo-50/30"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3 justify-center">
                          <EmployeeAvatar employee={employee} />
                          <div>
                            <p className="font-semibold text-slate-900">
                              {getEmployeeName(employee)}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {getEmployeeCode(employee)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-700">
                        {formatCurrency(salary.basicSalary)}
                      </td>

                      <td className="px-5 py-4 text-sm font-bold text-slate-900">
                        {formatCurrency(salary.grossSalary)}
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-rose-600">
                        {formatCurrency(deductions)}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-bold text-emerald-600">
                          {formatCurrency(salary.netSalary)}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          Take-home pay
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-2 text-sm text-slate-600">
                          <CalendarDays size={15} className="text-slate-400" />
                          {formatDate(salary.effectiveFrom)}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-center gap-1.5">
                          <IconButton
                            action="view"
                            onClick={() => setSelectedSalary(salary)}
                            title="View details"
                            label="View salary details"
                            icon={Eye}
                          />
                          <IconButton
                            action="edit"
                            onClick={() => openEdit(salary)}
                            title="Edit salary"
                            label="Edit salary structure"
                            icon={Pencil}
                          />
                          <button
                            onClick={() => setConfirmSalary(salary)}
                            title="Deactivate"
                            className="rounded-lg p-2.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Power size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && (
          <PaginationControls
            pagination={pagination}
            itemLabel="salary structures"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </section>

      {/* Modals */}
      <SalaryModal
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingSalary(null);
        }}
        onSubmit={handleSave}
        employees={employees}
        editingSalary={editingSalary}
        saving={saving}
      />

      <DetailsModal
        salary={selectedSalary}
        onClose={() => setSelectedSalary(null)}
        onEdit={openEdit}
      />

      <ConfirmDialog
        open={Boolean(confirmSalary)}
        title="Deactivate Salary Structure?"
        description="This salary structure will no longer be active. You can create a new structure for this employee later."
        onClose={() => setConfirmSalary(null)}
        onConfirm={handleDeactivate}
        loading={deactivating}
        confirmLabel="Yes, Deactivate"
        loadingLabel="Deactivating..."
        icon={Power}
        tone="danger"
      />
    </div>
  );
}
