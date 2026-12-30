import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  X,
  MapPin,
  Users,
  CheckCircle,
  XCircle,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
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
  PaginationControls,
  Input,
  Select,
  StatCard,
  StatusBadge,
  ToastNotice,
} from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";
import EmployeeAvatar from "../../components/EmployeeAvatar";

function DepartmentModal({
  open,
  onClose,
  onSubmit,
  editing,
  employees,
  saving,
}) {
  const [form, setForm] = useState({
    departmentName: "",
    code: "",
    description: "",
    location: "",
    departmentHead: "",
    status: "ACTIVE",
  });

  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setError("");
      setForm({
        departmentName: editing?.departmentName || "",
        code: editing?.code || "",
        description: editing?.description || "",
        location: editing?.location || "",
        departmentHead:
          editing?.departmentHead?._id || editing?.departmentHead || "",
        status: editing?.status || "ACTIVE",
      });
    });

    return () => {
      active = false;
    };
  }, [open, editing]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.departmentName.trim() || !form.code.trim()) {
      setError("Department name and department code are required.");
      return;
    }

    onSubmit({
      ...form,
      departmentName: form.departmentName.trim(),
      code: form.code.trim().toUpperCase(),
      departmentHead: form.departmentHead || null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {editing ? "Edit Department" : "Create Department"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editing
                ? "Update department information."
                : "Add a new department to your organization."}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Department Name *
              </label>
              <input
                name="departmentName"
                value={form.departmentName}
                onChange={handleChange}
                placeholder="e.g. Human Resources"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Department Code *
              </label>
              <input
                name="code"
                value={form.code}
                onChange={handleChange}
                placeholder="e.g. HR001"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm uppercase outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Location
              </label>
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Ludhiana"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Department Head
              </label>
              <Select
                name="departmentHead"
                ariaLabel="Department head"
                value={form.departmentHead}
                onChange={(departmentHead) =>
                  setForm((previous) => ({ ...previous, departmentHead }))
                }
                options={[
                  { value: "", label: "No department head" },
                  ...employees.map((employee) => ({
                    value: employee._id,
                    label:
                      `${employee.personalInfo?.firstName || ""} ${employee.personalInfo?.lastName || ""} (${employee.employmentInfo?.employeeCode || ""})`.trim(),
                  })),
                ]}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Department Status
              </label>
              <Select
                name="status"
                ariaLabel="Department status"
                value={form.status}
                onChange={(status) =>
                  setForm((previous) => ({ ...previous, status }))
                }
                options={[
                  { value: "ACTIVE", label: "Active" },
                  { value: "INACTIVE", label: "Inactive" },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              placeholder="Enter department description..."
              className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editing
                  ? "Update Department"
                  : "Create Department"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DepartmentDetails({ department, onClose }) {
  if (!department) return null;

  const head = department.departmentHead;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="bg-indigo-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
              <Building2 size={25} />
            </div>

            <button
              onClick={onClose}
              className="rounded-lg p-2 hover:bg-white/15"
            >
              <X size={20} />
            </button>
          </div>

          <h2 className="mt-5 text-2xl font-bold">
            {department.departmentName}
          </h2>
          <p className="mt-1 text-sm text-indigo-100">{department.code}</p>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Description
            </p>
            <p className="mt-2 text-sm text-slate-700">
              {department.description || "No description provided"}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <MapPin size={19} className="text-indigo-600" />
              <p className="mt-2 text-xs text-slate-500">Location</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {department.location || "Not specified"}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <BriefcaseBusiness size={19} className="text-indigo-600" />
              <p className="mt-2 text-xs text-slate-500">Status</p>
              <div className="mt-2">
                <StatusBadge status={department.status} />
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Department Head
            </p>

            <p className="mt-2 text-sm font-semibold text-slate-800">
              {head
                ? `${head.personalInfo?.firstName || ""} ${head.personalInfo?.lastName || ""}`.trim()
                : "Not assigned"}
            </p>

            {head?.employmentInfo?.employeeCode && (
              <p className="mt-1 text-xs text-slate-500">
                Employee ID: {head.employmentInfo.employeeCode}
              </p>
            )}
          </div>

          <button
            onClick={onClose}
            className="w-full rounded-xl bg-slate-100 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------
// Main Departments Page
// ------------------------------------------

export default function Departments() {
  const { accessToken } = useAuth();

  const [urlState, setUrlState] = useUrlQueryState({
    tab: "active",
    search: "",
    status: "ALL",
    page: 1,
    deletedPage: 1,
  });
  const { search, page, deletedPage } = urlState;
  const activeTab = urlState.tab;
  const statusFilter = urlState.status;
  const setActiveTab = (value) => setUrlState({ tab: value, page: 1 });
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setStatusFilter = (value) => setUrlState({ status: value, page: 1 });
  const setPage = (value) => setUrlState("page", value);
  const setDeletedPage = (value) => setUrlState("deletedPage", value);

  const [departments, setDepartments] = useState([]);
  const [deletedDepartments, setDeletedDepartments] = useState([]);
  const [deletedPagination, setDeletedPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [totalPages, setTotalPages] = useState(1);
  const [totalDepartments, setTotalDepartments] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  const headers = useMemo(
    () => ({
      Authorization: `Bearer ${accessToken}`,
    }),
    [accessToken],
  );

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Fetch departments
  const fetchDepartments = useCallback(async () => {
    if (!accessToken) return;

    setLoading(true);

    try {
      if (activeTab === "deleted") {
        const response = await api.get("/departments/deleted", {
          headers,
          params: { page: deletedPage, limit: 10, view: "list" },
        });

        setDeletedDepartments(response.data.departments || []);
        setDeletedPagination(response.data.pagination || { currentPage: deletedPage, limit: 10, totalItems: response.data.totalDepartments || 0, totalPages: Math.ceil((response.data.totalDepartments || 0) / 10) });
      } else {
        const response = await api.get("/departments", {
          headers,
          params: {
            search: search.trim() || undefined,
            status: statusFilter !== "ALL" ? statusFilter : undefined,
            page,
            limit: 10,
            view: "list",
          },
        });

        setDepartments(response.data.departments || []);
        setTotalDepartments(response.data.totalDepartments || 0);
        setTotalPages(Math.max(1, response.data.totalPages || 1));
      }
    } catch (error) {
      showToast(
        error.response?.data?.message || "Unable to fetch departments",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, activeTab, headers, page, search, statusFilter, deletedPage]);

  // Fetch employees for department head selection
  const fetchEmployees = useCallback(async () => {
    if (!accessToken) return;

    try {
      const response = await api.get("/employees", {
        headers,
        params: {
          limit: 100,
          view: "directory",
        },
      });

      const employeeList = response.data.employees || response.data.data || [];

      setEmployees(
        employeeList.filter(
          (employee) =>
            employee.approvalStatus === "APPROVED" &&
            employee.employmentInfo?.employmentStatus === "ACTIVE",
        ),
      );
    } catch (error) {
      console.error("Fetch employees error:", error);
    }
  }, [accessToken, headers]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchDepartments();
    });

    return () => {
      active = false;
    };
  }, [fetchDepartments]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchEmployees();
    });

    return () => {
      active = false;
    };
  }, [fetchEmployees]);

  // Statistics
  const stats = useMemo(() => {
    const active = departments.filter(
      (item) => item.status === "ACTIVE",
    ).length;

    const inactive = departments.filter(
      (item) => item.status === "INACTIVE",
    ).length;

    const assigned = departments.filter((item) => item.departmentHead).length;

    return {
      active,
      inactive,
      assigned,
    };
  }, [departments]);

  // Create / Update
  const handleSaveDepartment = async (formData) => {
    setSaving(true);

    try {
      if (editing) {
        await api.put(`/departments/${editing._id}`, formData, { headers });

        showToast("Department updated successfully");
      } else {
        await api.post("/departments", formData, { headers });

        showToast("Department created successfully");
      }

      setModalOpen(false);
      setEditing(null);
      fetchDepartments();
    } catch (error) {
      showToast(
        error.response?.data?.message || "Unable to save department",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete
  const handleDelete = async () => {
    if (!confirm?.department) return;

    setActionLoading(true);

    try {
      await api.delete(`/departments/${confirm.department._id}`, { headers });

      showToast("Department deleted successfully");
      setConfirm(null);
      fetchDepartments();
    } catch (error) {
      showToast(
        error.response?.data?.message || "Unable to delete department",
        "error",
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Restore
  const handleRestore = async () => {
    if (!confirm?.department) return;

    setActionLoading(true);

    try {
      await api.patch(
        `/departments/restore/${confirm.department._id}`,
        {},
        { headers },
      );

      showToast("Department restored successfully");
      setConfirm(null);
      fetchDepartments();
    } catch (error) {
      showToast(
        error.response?.data?.message || "Unable to restore department",
        "error",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const openAddModal = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEditModal = (department) => {
    setEditing(department);
    setModalOpen(true);
  };

  const changeTab = (tab) => {
    setActiveTab(tab);
    setPage(1);
    setSearch("");
    setStatusFilter("ALL");
  };

  return (
    <div className="min-h-screen bg-slate-50 ">
      <ToastNotice
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />

      <DepartmentModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSaveDepartment}
        editing={editing}
        employees={employees}
        saving={saving}
      />

      <DepartmentDetails
        department={selectedDepartment}
        onClose={() => setSelectedDepartment(null)}
      />

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title || "Confirm action"}
        description={confirm?.message || "Are you sure you want to continue?"}
        onClose={() => setConfirm(null)}
        onConfirm={confirm?.type === "restore" ? handleRestore : handleDelete}
        loading={actionLoading}
        confirmLabel={confirm?.actionLabel || "Confirm"}
        loadingLabel="Please wait..."
        tone={confirm?.type === "restore" ? "success" : "danger"}
      />

      <PageHeader
        className="mb-8"
        eyebrow="Organization Management"
        title="Department Management"
        description="Organize your workforce and manage company departments."
        icon={Building2}
        actions={
          <>
            <PageHeaderAction
              icon={RefreshCw}
              onClick={fetchDepartments}
              loading={loading}
            >
              Refresh
            </PageHeaderAction>
            {activeTab === "active" && (
              <PageHeaderAction
                icon={Plus}
                variant="primary"
                onClick={openAddModal}
              >
                Add Department
              </PageHeaderAction>
            )}
          </>
        }
      />

      {/* Statistics */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Departments"
          value={totalDepartments}
          subtitle="Departments matching current filters"
          icon={Building2}
          color="bg-indigo-50 text-indigo-600"
        />

        <StatCard
          title="Active Departments"
          value={stats.active}
          subtitle="Active in current page"
          icon={CheckCircle}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Inactive Departments"
          value={stats.inactive}
          subtitle="Inactive in current page"
          icon={XCircle}
          color="bg-amber-50 text-amber-600"
        />

        <StatCard
          title="Department Heads"
          value={stats.assigned}
          subtitle="Departments with a head assigned"
          icon={Users}
          color="bg-sky-50 text-sky-600"
        />
      </div>

      {/* Main Content */}
      <Card className="overflow-hidden">
        {/* Tabs */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex gap-2">
            <Button
              variant={activeTab === "active" ? "subtle" : "ghost"}
              size="sm"
              onClick={() => changeTab("active")}
            >
              All Departments
            </Button>

            <Button
              variant={activeTab === "deleted" ? "subtle" : "ghost"}
              size="sm"
              onClick={() => changeTab("deleted")}
            >
              <Trash2 size={15} />
              Deleted
            </Button>
          </div>

          <p className="text-xs text-slate-400">
            {activeTab === "active"
              ? `${totalDepartments} departments found`
              : `${deletedDepartments.length} deleted departments`}
          </p>
        </div>

        {/* Search and Filters */}
        {activeTab === "active" && (
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 md:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <Input
                type="text"
                placeholder="Search by department name, code or location..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full py-3 pl-11 pr-4"
              />
            </div>

            <div className="min-w-44">
              <Select
                ariaLabel="Filter departments by status"
                value={statusFilter}
                onChange={(status) => {
                  setStatusFilter(status);
                  setPage(1);
                }}
                className="w-full"
                options={[
                  { value: "ALL", label: "All Status" },
                  { value: "ACTIVE", label: "Active" },
                  { value: "INACTIVE", label: "Inactive" },
                ]}
              />
            </div>
          </div>
        )}
        {/* Department Table */}
        <DataTable minWidth="min-w-[850px]">
          <thead className="bg-slate-50">
            <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-6 py-4">Department</th>
              <th className="px-6 py-4">Code</th>
              <th className="px-6 py-4">Location</th>
              <th className="px-6 py-4">Department Head</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan="6" className="px-6 py-16 text-center">
                  <RefreshCw
                    size={25}
                    className="mx-auto animate-spin text-indigo-600"
                  />
                  <p className="mt-3 text-sm text-slate-500">
                    Loading departments...
                  </p>
                </td>
              </tr>
            ) : (
              <>
                {(activeTab === "active" ? departments : deletedDepartments)
                  .length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-16 text-center">
                      <Building2 size={35} className="mx-auto text-slate-300" />
                      <p className="mt-3 font-semibold text-slate-700">
                        No departments found
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        {activeTab === "active"
                          ? "Create your first department to get started."
                          : "There are no deleted departments."}
                      </p>
                    </td>
                  </tr>
                ) : (
                  (activeTab === "active"
                    ? departments
                    : deletedDepartments
                  ).map((department) => {
                    const head = department.departmentHead;

                    return (
                      <tr
                        key={department._id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3 justify-center">
                            <div>
                              <p className="font-semibold text-slate-800">
                                {department.departmentName}
                              </p>
                              <p className="mt-1 max-w-[220px] truncate text-xs text-slate-400">
                                {department.description || "No description"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                            {department.code}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 justify-center text-sm text-slate-600">
                            <MapPin size={15} className="text-slate-400" />
                            {department.location || "Not specified"}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          {head ? (
                            <div className="flex min-w-0 items-center justify-center gap-2.5">
                              <EmployeeAvatar
                                employee={head}
                                className="h-9 w-9 rounded-full text-xs"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-700">
                                  {head.personalInfo?.firstName}{" "}
                                  {head.personalInfo?.lastName}
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                  {head.employmentInfo?.employeeCode || ""}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-slate-400">
                              Not assigned
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge status={department.status} />
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => setSelectedDepartment(department)}
                              title="View department"
                              className="rounded-lg p-2 transition text-blue-600 hover:bg-blue-50"
                            >
                              <Eye size={17} />
                            </button>

                            {activeTab === "active" ? (
                              <>
                                <button
                                  onClick={() => openEditModal(department)}
                                  title="Edit department"
                                  className="rounded-lg p-2 transition text-amber-600 hover:bg-amber-50"
                                >
                                  <Pencil size={17} />
                                </button>

                                <button
                                  onClick={() =>
                                    setConfirm({
                                      type: "delete",
                                      title: "Delete Department?",
                                      message: `Are you sure you want to delete ${department.departmentName}? This department cannot be deleted while employees are assigned to it.`,
                                      actionLabel: "Delete",
                                      department,
                                    })
                                  }
                                  title="Delete department"
                                  className="rounded-lg p-2 transition text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 size={17} />
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() =>
                                  setConfirm({
                                    type: "restore",
                                    title: "Restore Department?",
                                    message: `Do you want to restore ${department.departmentName}?`,
                                    actionLabel: "Restore",
                                    department,
                                  })
                                }
                                title="Restore department"
                                className="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"
                              >
                                <RotateCcw size={17} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </>
            )}
          </tbody>
        </DataTable>

        {activeTab === "deleted" && (
          <PaginationControls
            pagination={deletedPagination}
            itemLabel="deleted departments"
            loading={loading}
            onPageChange={setDeletedPage}
          />
        )}

        {/* Pagination */}
        {activeTab === "active" && (
          <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-500">
              Page <span className="font-semibold text-slate-800">{page}</span>{" "}
              of{" "}
              <span className="font-semibold text-slate-800">{totalPages}</span>
            </p>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page === 1 || loading}
              >
                <ChevronLeft size={16} />
                Previous
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={page >= totalPages || loading}
              >
                Next
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Footer Information */}
      <div className="mt-5 flex flex-col gap-2 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <p>Department Management · Employee Payroll System</p>
        <p>Manage your organization's structure efficiently.</p>
      </div>
    </div>
  );
}
