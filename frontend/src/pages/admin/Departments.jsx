import { useCallback, useMemo, useState } from "react";
import {
  Building2,
  Plus,
  RefreshCw,
  Users,
  CheckCircle,
  XCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import {
  Button,
  Card,
  ConfirmDialog,
  PaginationControls,
  StatCard,
  ToastNotice,
} from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";
import DepartmentDetailsModal from "../../features/departments/components/DepartmentDetailsModal";
import DepartmentFilters from "../../features/departments/components/DepartmentFilters";
import DepartmentFormModal from "../../features/departments/components/DepartmentFormModal";
import DepartmentsTable from "../../features/departments/components/DepartmentsTable";
import useDepartments from "../../features/departments/hooks/useDepartments";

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

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  const {
    departments,
    deletedDepartments,
    deletedPagination,
    employees,
    loading,
    saving,
    actionLoading,
    totalPages,
    totalDepartments,
    fetchDepartments,
    saveDepartment,
    deleteDepartment,
    restoreDepartment,
  } = useDepartments({
    accessToken,
    activeTab,
    search,
    statusFilter,
    page,
    deletedPage,
    notify,
  });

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

  const handleSaveDepartment = async (formData) => {
    const saved = await saveDepartment(formData, editing);
    if (saved) {
      setModalOpen(false);
      setEditing(null);
    }
  };

  const handleConfirmAction = async () => {
    const succeeded =
      confirm?.type === "restore"
        ? await restoreDepartment(confirm.department)
        : await deleteDepartment(confirm?.department);

    if (succeeded) {
      setConfirm(null);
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

      <DepartmentFormModal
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

      <DepartmentDetailsModal
        department={selectedDepartment}
        onClose={() => setSelectedDepartment(null)}
      />

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title || "Confirm action"}
        description={confirm?.message || "Are you sure you want to continue?"}
        onClose={() => setConfirm(null)}
        onConfirm={handleConfirmAction}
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
        <DepartmentFilters
          activeTab={activeTab}
          search={search}
          statusFilter={statusFilter}
          totalDepartments={totalDepartments}
          deletedCount={deletedDepartments.length}
          onTabChange={changeTab}
          onSearchChange={setSearch}
          onStatusChange={setStatusFilter}
        />

        <DepartmentsTable
          departments={departments}
          deletedDepartments={deletedDepartments}
          activeTab={activeTab}
          loading={loading}
          onView={setSelectedDepartment}
          onEdit={openEditModal}
          onDelete={(department) =>
            setConfirm({
              type: "delete",
              title: "Delete Department?",
              message: `Are you sure you want to delete ${department.departmentName}? This department cannot be deleted while employees are assigned to it.`,
              actionLabel: "Delete",
              department,
            })
          }
          onRestore={(department) =>
            setConfirm({
              type: "restore",
              title: "Restore Department?",
              message: `Do you want to restore ${department.departmentName}?`,
              actionLabel: "Restore",
              department,
            })
          }
        />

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
                size="icon"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page === 1 || loading}
                icon={ChevronLeft}
                aria-label="Previous page"
                title="Previous page"
              />

              <Button
                variant="secondary"
                size="icon"
                onClick={() =>
                  setPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={page >= totalPages || loading}
                icon={ChevronRight}
                aria-label="Next page"
                title="Next page"
              />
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
