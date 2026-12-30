
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  Search,
  Plus,
  Trash2,
  X,
  RotateCcw,
  Eye,
  Pencil,
  ArrowLeft,
  RefreshCw,
  BriefcaseBusiness,
  Mail,
  User,
  LockKeyhole,
  Camera,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  ConfirmDialog,
  DatePicker,
  Select,
  StatCard,
  StatusBadge,
  Button,
  Card,
  DataTable,
  FormField as SharedFormField,
  Input,
  IconButton,
  ToastNotice,
  PaginationControls,
} from "../components/ui";
import PageHeader, { PageHeaderAction } from "../components/ui/PageHeader";
import EmployeeAvatar from "../components/EmployeeAvatar";

const initialFormData = {
  personalInfo: {
    firstName: "",
    middleName: "",
    lastName: "",
    workEmail: "",
    phone: "",
  },
  employmentInfo: {
    employeeCode: "",
    departmentId: "",
    designation: "",
    employmentType: "FULL_TIME",
    joiningDate: "",
    employmentStatus: "ACTIVE",
  },
};

const Employees = () => {
  const { accessToken } = useAuth();

  const [employeeList, setEmployeeList] = useState([]);
  const [pendingEmployees, setPendingEmployees] = useState([]);
  const [deletedEmployees, setDeletedEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [showDeleted, setShowDeleted] = useState(false);

  // SEARCH AND FILTER STATES
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [employmentStatusFilter, setEmploymentStatusFilter] = useState("");
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState("");

  // SERVER-SIDE PAGINATION
  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: 10,
    totalEmployees: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [deletedPagination, setDeletedPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [pendingPagination, setPendingPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });

  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);

  const [loading, setLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const [stats, setStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    inactiveEmployees: 0,
    pendingEmployees: 0,
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [restoreTarget, setRestoreTarget] = useState(null);
  const [restoreLoading, setRestoreLoading] = useState(false);

  const [notification, setNotification] = useState(null);

  const [formData, setFormData] = useState(initialFormData);
  const [editFormData, setEditFormData] = useState(initialFormData);
  const [profileImageLoading, setProfileImageLoading] = useState(false);

  const authConfig = useMemo(
    () => ({
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }),
    [accessToken],
  );

  // ACTIVE SERVER FILTERS
  const activeFilters = {
    search: debouncedSearch,
    departmentId: departmentFilter,
    employmentStatus: employmentStatusFilter,
    employmentType: employmentTypeFilter,
  };

  // NOTIFICATION
  const showNotification = useCallback((type, message) => {
    setNotification({ type, message });

    setTimeout(() => {
      setNotification(null);
    }, 3500);
  }, []);

  // DEBOUNCE SEARCH
  // API request happens 500ms after the user stops typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  // EMPLOYEE NAME
  const getEmployeeName = (employee) => {
    const personal = employee?.personalInfo || {};

    return (
      [personal.firstName, personal.middleName, personal.lastName]
        .filter(Boolean)
        .join(" ") || "N/A"
    );
  };

  // DEPARTMENT HELPERS
  const resolveDepartment = (department) => {
    if (!department) return null;
    if (typeof department === "object") return department;

    return (
      departments.find((item) => String(item._id) === String(department)) ||
      null
    );
  };

  const getDepartmentName = (department) => {
    const resolved = resolveDepartment(department);

    return (
      resolved?.departmentName ||
      resolved?.name ||
      (typeof department === "string" && department.length !== 24
        ? department
        : "Not assigned")
    );
  };

  const getDepartmentCode = (department) => {
    const resolved = resolveDepartment(department);
    return resolved?.code || resolved?.departmentCode || "";
  };

  const getDepartmentId = (department) => {
    if (!department) return "";

    if (typeof department === "object") {
      return department._id || "";
    }

    return department;
  };

  // FETCH EMPLOYEES WITH SERVER-SIDE SEARCH, FILTERS AND PAGINATION
  const fetchEmployees = useCallback(
    async (page = 1, filters = {}) => {
      setPageLoading(true);

      try {
        const params = new URLSearchParams();

        params.append("page", page);
        params.append("limit", 10);

        if (filters.search) {
          params.append("search", filters.search);
        }

        if (filters.departmentId) {
          params.append("departmentId", filters.departmentId);
        }

        if (filters.employmentStatus) {
          params.append("employmentStatus", filters.employmentStatus);
        }

        if (filters.employmentType) {
          params.append("employmentType", filters.employmentType);
        }

        const [response, departmentResponse] = await Promise.all([
          api.get(`/employees?${params.toString()}`, authConfig),
          api.get("/departments?limit=100", authConfig).catch((error) => {
            console.error("Fetch departments error:", error);
            return null;
          }),
        ]);

        if (departmentResponse) {
          setDepartments(departmentResponse.data.departments || []);
        }

        // Supports both new and old API response structures.
        const employees = Array.isArray(response.data.data)
          ? response.data.data
          : Array.isArray(response.data.employees)
            ? response.data.employees
            : [];

        const paginationData = response.data.pagination || response.data;

        const totalEmployees =
          paginationData.totalEmployees ??
          response.data.totalEmployees ??
          employees.length;

        const totalPages =
          paginationData.totalPages ??
          response.data.totalPages ??
          (totalEmployees > 0 ? Math.ceil(totalEmployees / 10) : 0);

        const nextPagination = {
          currentPage: paginationData.currentPage ?? page,
          limit: paginationData.limit ?? 10,
          totalEmployees,
          totalPages,
          hasNextPage: paginationData.hasNextPage ?? page < totalPages,
          hasPrevPage: paginationData.hasPrevPage ?? page > 1,
        };

        setEmployeeList(employees);
        setPagination(nextPagination);

        // These two counts are for the currently loaded page.
        // The total employee count comes from the backend.
        setStats((previous) => ({
          ...previous,
          totalEmployees,
          activeEmployees: employees.filter(
            (employee) =>
              employee.employmentInfo?.employmentStatus === "ACTIVE",
          ).length,
          inactiveEmployees: employees.filter(
            (employee) =>
              employee.employmentInfo?.employmentStatus === "INACTIVE",
          ).length,
        }));
      } catch (error) {
        console.error("Fetch employees error:", error);

        showNotification(
          "error",
          error.response?.data?.message || "Failed to fetch employees.",
        );
      } finally {
        setPageLoading(false);
      }
    },
    [authConfig, showNotification],
  );

  // FETCH PENDING EMPLOYEES
  const fetchPendingEmployees = useCallback(async (page = 1) => {
    try {
      const response = await api.get(`/employees/pending?page=${page}&limit=10`, authConfig);

      const employees = response.data.employees || [];
      const pendingCount = response.data.count ?? employees.length;

      setPendingEmployees(employees);
      setPendingPagination(response.data.pagination || {
        currentPage: page,
        limit: 10,
        totalItems: pendingCount,
        totalPages: Math.ceil(pendingCount / 10),
      });

      setStats((previous) => ({
        ...previous,
        pendingEmployees: pendingCount,
      }));
    } catch (error) {
      console.error("Fetch pending employees error:", error);
    }
  }, [authConfig]);

  // FETCH DELETED EMPLOYEES
  const fetchDeletedEmployees = async (page = 1) => {
    setPageLoading(true);
    try {
      const response = await api.get(`/employees/deleted?page=${page}&limit=10`, authConfig);
      setDeletedEmployees(response.data.employees || []);
      setDeletedPagination(response.data.pagination || {
        currentPage: response.data.currentPage || page,
        limit: 10,
        totalItems: response.data.totalEmployees || 0,
        totalPages: response.data.totalPages || 0,
      });
    } catch (error) {
      console.error("Fetch deleted employees error:", error);

      showNotification(
        "error",
        error.response?.data?.message || "Failed to fetch deleted employees.",
      );
    } finally {
      setPageLoading(false);
    }
  };

  // REFRESH EMPLOYEES
  const refreshEmployees = async () => {
    await fetchEmployees(pagination.currentPage, activeFilters);
  };

  // INITIAL LOAD: PENDING EMPLOYEES
  useEffect(() => {
    if (!accessToken) return;

    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchPendingEmployees();
    });

    return () => {
      active = false;
    };
  }, [accessToken, fetchPendingEmployees]);

  // LOAD EMPLOYEES WHEN SEARCH OR FILTERS CHANGE
  useEffect(() => {
    if (!accessToken || showDeleted) return;

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;

      // Every new search/filter starts from page 1.
      fetchEmployees(1, {
        search: debouncedSearch,
        departmentId: departmentFilter,
        employmentStatus: employmentStatusFilter,
        employmentType: employmentTypeFilter,
      });
    });

    return () => {
      active = false;
    };
  }, [
    accessToken,
    showDeleted,
    debouncedSearch,
    departmentFilter,
    employmentStatusFilter,
    employmentTypeFilter,
    fetchEmployees,
  ]);

  // ADD EMPLOYEE
  const handleAddEmployee = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const payload = {
        personalInfo: {
          ...formData.personalInfo,
        },
        employmentInfo: {
          ...formData.employmentInfo,
          departmentId: formData.employmentInfo.departmentId || undefined,
        },
      };

      await api.post("/employees", payload, authConfig);

      setShowModal(false);
      setFormData(initialFormData);

      await Promise.all([
        fetchEmployees(1, activeFilters),
        fetchPendingEmployees(),
      ]);

      showNotification(
        "success",
        "Employee submitted for Admin approval. It will move to the directory after approval.",
      );
    } catch (error) {
      console.error("Add employee error:", error);

      showNotification(
        "error",
        error.response?.data?.message || "Failed to create employee.",
      );
    } finally {
      setLoading(false);
    }
  };

  // VIEW EMPLOYEE
  const handleViewEmployee = (employee) => {
    setSelectedEmployee(employee);
    setShowViewModal(true);
  };

  // EDIT EMPLOYEE
  const handleEditEmployee = (employee) => {
    setSelectedEmployee(employee);

    const personal = employee.personalInfo || {};
    const employment = employee.employmentInfo || {};

    setEditFormData({
      personalInfo: {
        firstName: personal.firstName || "",
        middleName: personal.middleName || "",
        lastName: personal.lastName || "",
        workEmail: personal.workEmail || "",
        phone: personal.phone || "",
      },
      employmentInfo: {
        employeeCode: employment.employeeCode || "",
        departmentId: getDepartmentId(employment.departmentId),
        designation: employment.designation || "",
        employmentType: employment.employmentType || "FULL_TIME",
        joiningDate: employment.joiningDate
          ? new Date(employment.joiningDate).toISOString().split("T")[0]
          : "",
        employmentStatus: employment.employmentStatus || "ACTIVE",
      },
    });

    setShowEditModal(true);
  };

  // UPDATE EMPLOYEE
  const handleUpdateEmployee = async (e) => {
    e.preventDefault();

    if (!selectedEmployee?._id) return;

    try {
      setEditLoading(true);

      const payload = {
        personalInfo: {
          ...editFormData.personalInfo,
        },
        employmentInfo: {
          ...editFormData.employmentInfo,
          departmentId: editFormData.employmentInfo.departmentId || undefined,
        },
      };

      await api.put(`/employees/${selectedEmployee._id}`, payload, authConfig);

      setShowEditModal(false);
      setSelectedEmployee(null);

      await refreshEmployees();

      showNotification("success", "Employee updated successfully.");
    } catch (error) {
      console.error("Update employee error:", error);

      showNotification(
        "error",
        error.response?.data?.message || "Failed to update employee.",
      );
    } finally {
      setEditLoading(false);
    }
  };

  // UPLOAD PROFILE IMAGE
  const handleProfileImageChange = async (e, employeeId) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showNotification("error", "Please select an image file.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showNotification("error", "Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    const imageFormData = new FormData();
    imageFormData.append("profileImage", file);

    try {
      setProfileImageLoading(true);

      const response = await api.patch(
        `/employees/${employeeId}/profile-image`,
        imageFormData,
        authConfig,
      );

      if (response.data.success) {
        if (response.data.employee) {
          setSelectedEmployee(response.data.employee);
        }

        await refreshEmployees();

        showNotification("success", "Profile picture uploaded successfully.");
      }
    } catch (error) {
      console.error("Profile image upload error:", error);

      showNotification(
        "error",
        error.response?.data?.message || "Failed to upload profile picture.",
      );
    } finally {
      setProfileImageLoading(false);
      e.target.value = "";
    }
  };

  // DELETE EMPLOYEE
  const handleDeleteEmployee = async () => {
    if (!deleteTarget?._id) return;

    try {
      setDeleteLoading(true);

      await api.delete(`/employees/${deleteTarget._id}`, authConfig);

      setDeleteTarget(null);

      await Promise.all([
        refreshEmployees(),
        fetchDeletedEmployees(),
      ]);

      showNotification("success", "Employee deleted successfully.");
    } catch (error) {
      console.error("Delete employee error:", error);

      showNotification(
        "error",
        error.response?.data?.message || "Failed to delete employee.",
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  // RESTORE EMPLOYEE
  const handleRestoreEmployee = async () => {
    if (!restoreTarget?._id) return;

    try {
      setRestoreLoading(true);

      await api.patch(
        `/employees/${restoreTarget._id}/restore`,
        {},
        authConfig,
      );

      setRestoreTarget(null);

      await Promise.all([
        refreshEmployees(),
        fetchDeletedEmployees(),
      ]);

      showNotification("success", "Employee restored successfully.");
    } catch (error) {
      console.error("Restore employee error:", error);

      showNotification(
        "error",
        error.response?.data?.message || "Failed to restore employee.",
      );
    } finally {
      setRestoreLoading(false);
    }
  };

  // TOGGLE DELETED EMPLOYEES
  const handleToggleDeleted = async () => {
    if (!showDeleted) {
      await fetchDeletedEmployees();
    }

    setShowDeleted((previous) => !previous);
    setSearch("");
    setDebouncedSearch("");
    setDepartmentFilter("");
    setEmploymentStatusFilter("");
    setEmploymentTypeFilter("");
  };

  // DELETED EMPLOYEES LOCAL SEARCH
  const filteredDeletedEmployees = useMemo(() => {
    return deletedEmployees.filter((employee) => {
      const name = getEmployeeName(employee).toLowerCase();
      const code = (
        employee.employmentInfo?.employeeCode || ""
      ).toLowerCase();
      const email = (
        employee.personalInfo?.workEmail || ""
      ).toLowerCase();
      const query = search.toLowerCase();

      return (
        name.includes(query) || code.includes(query) || email.includes(query)
      );
    });
  }, [deletedEmployees, search]);

  // PENDING EMPLOYEES LOCAL SEARCH
  const filteredPendingEmployees = useMemo(() => {
    return pendingEmployees.filter((employee) => {
      const name = getEmployeeName(employee).toLowerCase();
      const code = (
        employee.employmentInfo?.employeeCode || ""
      ).toLowerCase();
      const email = (
        employee.personalInfo?.workEmail || ""
      ).toLowerCase();
      const query = search.toLowerCase();

      return (
        name.includes(query) || code.includes(query) || email.includes(query)
      );
    });
  }, [pendingEmployees, search]);

  // REFRESH BUTTON
  const handleRefresh = async () => {
    await Promise.all([
      refreshEmployees(),
      fetchPendingEmployees(),
    ]);

    if (showDeleted) {
      await fetchDeletedEmployees();
    }

    showNotification("success", "Employee list refreshed.");
  };

  // CLEAR FILTERS
  const handleClearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setDepartmentFilter("");
    setEmploymentStatusFilter("");
    setEmploymentTypeFilter("");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        className="mb-5"
        eyebrow="People & Workforce"
        title={showDeleted ? "Deleted Employees" : "Employees"}
        description={
          showDeleted
            ? "View and restore employee profiles that have been deleted."
            : "Manage employee profiles, employment information and employee records."
        }
        icon={Users}
        actions={
          <>
            <PageHeaderAction icon={RefreshCw} onClick={handleRefresh}>
              Refresh
            </PageHeaderAction>

            <PageHeaderAction
              icon={showDeleted ? ArrowLeft : Trash2}
              onClick={handleToggleDeleted}
            >
              {showDeleted ? "Back to Employees" : "Deleted Employees"}
            </PageHeaderAction>

            {!showDeleted && (
              <PageHeaderAction
                icon={Plus}
                variant="primary"
                onClick={() => setShowModal(true)}
              >
                Add Employee
              </PageHeaderAction>
            )}
          </>
        }
      />

      {/* STATISTICS */}
      {!showDeleted && (
        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Employees"
            value={stats.totalEmployees}
            description="All registered employee profiles"
            icon={Users}
            color="blue"
            accent
          />

          <StatCard
            title="Active Employees"
            value={stats.activeEmployees}
            description="Active employees on current page"
            icon={UserCheck}
            color="green"
            accent
          />

          <StatCard
            title="Inactive Employees"
            value={stats.inactiveEmployees}
            description="Inactive employees on current page"
            icon={UserX}
            color="amber"
            accent
          />

          <StatCard
            title="Pending Approval"
            value={stats.pendingEmployees}
            description="Waiting for admin review"
            icon={Clock}
            color="violet"
            accent
          />
        </div>
      )}

      {/* EMPLOYEE DIRECTORY */}
      <Card className="overflow-hidden">
        {/* TABLE HEADER */}
        <div className="border-b border-slate-200 p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {showDeleted ? "Deleted Employee Records" : "Employee Directory"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {showDeleted
                  ? "Restore employee records when required."
                  : "Search and filter employee information."}
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <Input
                type="text"
                placeholder="Search name, email or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 py-2.5 pl-10 pr-4 focus:bg-white"
              />
            </div>
          </div>

          {/* SERVER-SIDE FILTERS */}
          {!showDeleted && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <SelectField
                label="Department"
                value={departmentFilter}
                onChange={setDepartmentFilter}
                options={[
                  { label: "All Departments", value: "" },
                  ...departments.map((department) => ({
                    value: department._id,
                    label: department.departmentName || department.name,
                  })),
                ]}
              />

              <SelectField
                label="Employment Status"
                value={employmentStatusFilter}
                onChange={setEmploymentStatusFilter}
                options={[
                  { label: "All Statuses", value: "" },
                  { label: "Active", value: "ACTIVE" },
                  { label: "Inactive", value: "INACTIVE" },
                  { label: "Terminated", value: "TERMINATED" },
                ]}
              />

              <SelectField
                label="Employment Type"
                value={employmentTypeFilter}
                onChange={setEmploymentTypeFilter}
                options={[
                  { label: "All Types", value: "" },
                  { label: "Full Time", value: "FULL_TIME" },
                  { label: "Part Time", value: "PART_TIME" },
                  { label: "Contract", value: "CONTRACT" },
                  { label: "Intern", value: "INTERN" },
                ]}
              />

              <div className="flex items-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleClearFilters}
                  className="w-full"
                >
                  <X size={15} />
                  Clear Filters
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto">
          {pageLoading && !showDeleted ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3">
              <RefreshCw size={28} className="animate-spin text-blue-600" />
              <p className="text-sm text-slate-500">Loading employees...</p>
            </div>
          ) : (
            <DataTable minWidth="min-w-[850px]">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Employee
                  </th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Employee Code
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold uppercase tracking-wider text-slate-500">
                    Department / Code
                  </th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Designation
                  </th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {(showDeleted
                  ? filteredDeletedEmployees
                  : employeeList
                ).map((employee) => {
                  const personal = employee.personalInfo || {};
                  const employment = employee.employmentInfo || {};
                  const status = employment.employmentStatus || "UNKNOWN";

                  return (
                    <tr
                      key={employee._id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <EmployeeAvatar
                            employee={employee}
                            name={getEmployeeName(employee)}
                            className="h-11 w-11 rounded-full"
                            fallbackClassName="bg-slate-200 text-slate-700 text-xs"
                          />

                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">
                              {getEmployeeName(employee)}
                            </p>

                            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                              <Mail size={12} />
                              {personal.workEmail || "No email"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                          {employment.employeeCode || "N/A"}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-center text-sm text-slate-600">
                        <div className="flex flex-col items-center gap-1">
                          <span className="font-medium text-slate-700">
                            {getDepartmentName(employment.departmentId)}
                          </span>

                          {getDepartmentCode(employment.departmentId) && (
                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-700 tabular-nums">
                              {getDepartmentCode(employment.departmentId)}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {employment.designation || "N/A"}
                      </td>

                      <td className="px-6 py-4">
                        {showDeleted ? (
                          <StatusBadge status="DELETED" />
                        ) : (
                          <StatusBadge status={status} />
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          {showDeleted ? (
                            <IconButton
                              onClick={() => setRestoreTarget(employee)}
                              title="Restore employee"
                              label="Restore employee"
                              icon={RotateCcw}
                              variant="ghost"
                              className="h-9 w-9 rounded-lg text-green-600 hover:bg-green-50"
                            />
                          ) : (
                            <>
                              <ActionButton
                                title="View employee"
                                onClick={() => handleViewEmployee(employee)}
                                icon={Eye}
                                color="blue"
                              />

                              <ActionButton
                                title="Edit employee"
                                onClick={() => handleEditEmployee(employee)}
                                icon={Pencil}
                                color="amber"
                              />

                              <ActionButton
                                title="Delete employee"
                                onClick={() => setDeleteTarget(employee)}
                                icon={Trash2}
                                color="red"
                              />
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </DataTable>
          )}

          {/* EMPTY STATE */}
          {!pageLoading &&
            (showDeleted
              ? filteredDeletedEmployees.length === 0
              : employeeList.length === 0) && (
              <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Users size={30} />
                </div>

                <h3 className="text-base font-bold text-slate-800">
                  No employees found
                </h3>

                <p className="mt-2 max-w-sm text-sm text-slate-500">
                  {search ||
                  departmentFilter ||
                  employmentStatusFilter ||
                  employmentTypeFilter
                    ? "Try changing your search or filters."
                    : showDeleted
                      ? "There are no deleted employee records."
                      : "Start by adding your first employee."}
                </p>

                {!showDeleted &&
                  !search &&
                  !departmentFilter &&
                  !employmentStatusFilter &&
                  !employmentTypeFilter && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setShowModal(true)}
                      className="mt-5"
                    >
                      <Plus size={16} />
                      Add Employee
                    </Button>
                  )}
              </div>
            )}
        </div>

        {/* PAGINATION FOOTER */}
        <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-medium text-slate-500">
            {showDeleted ? (
              <>Showing {filteredDeletedEmployees.length} deleted employees</>
            ) : (
              <>
                Page {pagination.currentPage} of {pagination.totalPages || 1}
                {" · "}Total employees: {pagination.totalEmployees}
                {" · "}Showing {employeeList.length} on this page
              </>
            )}
          </p>

          <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={pageLoading || (showDeleted ? deletedPagination.currentPage <= 1 : !pagination.hasPrevPage)}
                onClick={() => showDeleted
                  ? fetchDeletedEmployees(deletedPagination.currentPage - 1)
                  : fetchEmployees(pagination.currentPage - 1, activeFilters)}
              >
                Previous
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={pageLoading || (showDeleted ? deletedPagination.currentPage >= deletedPagination.totalPages : !pagination.hasNextPage)}
                onClick={() => showDeleted
                  ? fetchDeletedEmployees(deletedPagination.currentPage + 1)
                  : fetchEmployees(pagination.currentPage + 1, activeFilters)}
              >
                Next
              </Button>
            </div>
        </div>
      </Card>

      {/* PENDING ADMIN APPROVAL */}
      {!showDeleted && (
        <Card as="section" className="mt-6 overflow-hidden border-amber-200">
          <div className="flex flex-col gap-3 border-b border-amber-100 bg-amber-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Clock size={19} className="text-amber-600" />
                Pending Admin Approval
              </h2>

              <p className="mt-1 text-sm text-slate-600">
                Employees added by HR appear here until an Admin approves them.
              </p>
            </div>

            <span className="inline-flex w-fit items-center rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">
              {pendingPagination.totalItems} pending
            </span>
          </div>

          {filteredPendingEmployees.length ? (
            <div className="overflow-x-auto">
              <DataTable minWidth="min-w-[760px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Employee
                    </th>
                    <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Employee Code
                    </th>
                    <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Department
                    </th>
                    <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Designation
                    </th>
                    <th className="px-6 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Approval Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredPendingEmployees.map((employee) => {
                    const employment = employee.employmentInfo || {};

                    return (
                      <tr
                        key={employee._id}
                        className="transition hover:bg-amber-50/30"
                      >
                        <td className="px-6 py-4">
                          <p className="font-semibold text-slate-900">
                            {getEmployeeName(employee)}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {employee.personalInfo?.workEmail || "No email"}
                          </p>
                        </td>

                        <td className="px-6 py-4 text-sm font-medium text-slate-700">
                          {employment.employeeCode || "--"}
                        </td>

                        <td className="px-6 py-4 text-sm text-slate-600">
                          {getDepartmentName(employment.departmentId)}
                        </td>

                        <td className="px-6 py-4 text-sm text-slate-600">
                          {employment.designation || "--"}
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge status={employee.approvalStatus} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </DataTable>
            </div>
          ) : (
            <div className="px-6 py-8 text-center">
              <p className="text-sm font-medium text-slate-600">
                {search
                  ? "No pending employees match your search."
                  : "No employees are waiting for approval."}
              </p>
            </div>
          )}
          <PaginationControls
            pagination={pendingPagination}
            itemLabel="pending employees"
            onPageChange={fetchPendingEmployees}
          />
        </Card>
      )}

      {/* ADD EMPLOYEE MODAL */}
      {showModal && (
        <EmployeeFormModal
          title="Add New Employee"
          description="Enter the employee's personal and employment information."
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleAddEmployee}
          onClose={() => {
            setShowModal(false);
            setFormData(initialFormData);
          }}
          loading={loading}
          submitText="Create Employee"
          departments={departments}
        />
      )}

      {/* EDIT EMPLOYEE MODAL */}
      {showEditModal && (
        <EmployeeFormModal
          title="Edit Employee"
          description="Update the employee's personal and employment information."
          formData={editFormData}
          setFormData={setEditFormData}
          onSubmit={handleUpdateEmployee}
          onClose={() => {
            setShowEditModal(false);
            setSelectedEmployee(null);
          }}
          loading={editLoading}
          submitText="Save Changes"
          departments={departments}
          isEdit
          selectedEmployee={selectedEmployee}
          onProfileImageChange={handleProfileImageChange}
          profileImageLoading={profileImageLoading}
        />
      )}

      {/* VIEW EMPLOYEE MODAL */}
      {showViewModal && selectedEmployee && (
        <ViewEmployeeModal
          employee={selectedEmployee}
          onClose={() => {
            setShowViewModal(false);
            setSelectedEmployee(null);
          }}
        />
      )}

      {/* DELETE CONFIRMATION */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Employee?"
        description={
          deleteTarget
            ? `Are you sure you want to delete ${getEmployeeName(
                deleteTarget,
              )}? This employee will be moved to deleted records.`
            : ""
        }
        icon={Trash2}
        tone="danger"
        confirmLabel="Delete Employee"
        loading={deleteLoading}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteEmployee}
      />

      {/* RESTORE CONFIRMATION */}
      <ConfirmDialog
        open={Boolean(restoreTarget)}
        title="Restore Employee?"
        description={
          restoreTarget
            ? `Do you want to restore ${getEmployeeName(
                restoreTarget,
              )}? This employee will be moved back to the employee directory.`
            : ""
        }
        icon={RotateCcw}
        tone="success"
        confirmLabel="Restore Employee"
        loading={restoreLoading}
        loadingLabel="Restoring..."
        onClose={() => setRestoreTarget(null)}
        onConfirm={handleRestoreEmployee}
      />

      {/* NOTIFICATION */}
      <ToastNotice
        message={notification?.message}
        type={notification?.type}
        onClose={() => setNotification(null)}
      />
    </div>
  );
};

// ACTION BUTTON
const ActionButton = ({ title, onClick, icon, color }) => {
  const actionByColor = {
    blue: "view",
    amber: "edit",
    red: "delete",
  };

  return (
    <IconButton
      type="button"
      action={actionByColor[color]}
      title={title}
      label={title}
      onClick={onClick}
      icon={icon}
    />
  );
};

// EMPLOYEE FORM MODAL
const EmployeeFormModal = ({
  title,
  description,
  formData,
  setFormData,
  onSubmit,
  onClose,
  loading,
  submitText,
  departments = [],
  isEdit = false,
  selectedEmployee,
  onProfileImageChange,
  profileImageLoading = false,
}) => {
  const personal = formData.personalInfo || {};
  const employment = formData.employmentInfo || {};

  const employeeName = [
    personal.firstName,
    personal.middleName,
    personal.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  const statusLabel = (employment.employmentStatus || "ACTIVE")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const isActive =
    (employment.employmentStatus || "ACTIVE").toUpperCase() === "ACTIVE";

  const updateField = (section, field, value) => {
    setFormData((previous) => ({
      ...previous,
      [section]: {
        ...previous[section],
        [field]: value,
      },
    }));
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* MODAL HEADER */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          </div>

          <IconButton
            type="button"
            onClick={onClose}
            label="Close employee form"
            icon={X}
            className="!h-9 !w-9 text-slate-400 hover:text-slate-700"
          />
        </div>

        {/* FORM */}
        <form onSubmit={onSubmit}>
          <div
            className={`max-h-[70vh] overflow-y-auto p-6 ${
              isEdit ? "space-y-5" : "space-y-7"
            }`}
          >
            {isEdit && (
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="relative h-14 w-14 shrink-0">
                  <EmployeeAvatar
                    employee={selectedEmployee}
                    name={employeeName}
                    className="h-14 w-14 rounded-full border"
                    fallbackClassName="bg-emerald-600 text-white text-sm"
                  />

                  <label
                    title="Change profile picture"
                    className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white hover:bg-blue-700"
                  >
                    {profileImageLoading ? (
                      <RefreshCw size={13} className="animate-spin" />
                    ) : (
                      <Camera size={13} />
                    )}

                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={profileImageLoading}
                      onChange={(e) =>
                        onProfileImageChange(e, selectedEmployee?._id)
                      }
                    />
                  </label>
                </div>

                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">
                    {employeeName || "Employee"}
                  </p>

                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {employment.employeeCode || "No employee code"}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                        isActive
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isActive ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      {statusLabel}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* PERSONAL INFORMATION */}
            <div>
              <div
                className={`mb-4 flex items-center ${
                  isEdit ? "gap-2" : "gap-3"
                }`}
              >
                {isEdit ? (
                  <User size={17} className="text-slate-500" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <User size={20} />
                  </div>
                )}

                <div>
                  <h3 className="font-semibold text-slate-900">
                    Personal Information
                  </h3>

                  {!isEdit && (
                    <p className="text-xs text-slate-500">
                      Basic employee details
                    </p>
                  )}
                </div>
              </div>

              <div
                className={`grid grid-cols-1 gap-x-4 gap-y-3.5 ${
                  isEdit ? "sm:grid-cols-3" : "sm:grid-cols-2"
                }`}
              >
                <FormField
                  label="First Name"
                  required
                  value={formData.personalInfo.firstName}
                  onChange={(value) =>
                    updateField("personalInfo", "firstName", value)
                  }
                  placeholder="Enter first name"
                  compact={isEdit}
                />

                <FormField
                  label="Middle Name"
                  value={formData.personalInfo.middleName}
                  onChange={(value) =>
                    updateField("personalInfo", "middleName", value)
                  }
                  placeholder="Enter middle name"
                  compact={isEdit}
                />

                <FormField
                  label="Last Name"
                  required
                  value={formData.personalInfo.lastName}
                  onChange={(value) =>
                    updateField("personalInfo", "lastName", value)
                  }
                  placeholder="Enter last name"
                  compact={isEdit}
                />

                <FormField
                  label="Work Email"
                  type="email"
                  required
                  value={formData.personalInfo.workEmail}
                  onChange={(value) =>
                    updateField("personalInfo", "workEmail", value)
                  }
                  placeholder="employee@company.com"
                  compact={isEdit}
                />

                <FormField
                  label="Phone Number"
                  type="tel"
                  value={formData.personalInfo.phone}
                  onChange={(value) =>
                    updateField("personalInfo", "phone", value)
                  }
                  placeholder="Enter phone number"
                  compact={isEdit}
                />
              </div>
            </div>

            <div className="border-t border-slate-100" />

            {/* EMPLOYMENT INFORMATION */}
            <div>
              <div
                className={`mb-4 flex items-center ${
                  isEdit ? "gap-2" : "gap-3"
                }`}
              >
                {isEdit ? (
                  <BriefcaseBusiness size={17} className="text-slate-500" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <BriefcaseBusiness size={20} />
                  </div>
                )}

                <div>
                  <h3 className="font-semibold text-slate-900">
                    Employment Information
                  </h3>

                  {!isEdit && (
                    <p className="text-xs text-slate-500">
                      Employee job and department details
                    </p>
                  )}
                </div>
              </div>

              <div
                className={`grid grid-cols-1 gap-x-4 gap-y-3.5 ${
                  isEdit ? "sm:grid-cols-3" : "sm:grid-cols-2"
                }`}
              >
                <FormField
                  label="Employee Code"
                  required
                  value={formData.employmentInfo.employeeCode}
                  onChange={(value) =>
                    updateField("employmentInfo", "employeeCode", value)
                  }
                  placeholder="EMP001"
                  disabled={isEdit}
                  compact={isEdit}
                />

                <SelectField
                  label="Department"
                  value={formData.employmentInfo.departmentId}
                  onChange={(value) =>
                    updateField("employmentInfo", "departmentId", value)
                  }
                  options={[
                    { label: "No department", value: "" },
                    ...departments.map((department) => ({
                      value: department._id,
                      label: `${department.departmentName} (${department.code})`,
                    })),
                  ]}
                  compact={isEdit}
                />

                <FormField
                  label="Designation"
                  required
                  value={formData.employmentInfo.designation}
                  onChange={(value) =>
                    updateField("employmentInfo", "designation", value)
                  }
                  placeholder="e.g. Software Developer"
                  compact={isEdit}
                />

                <FormField
                  label="Joining Date"
                  type="date"
                  required
                  value={formData.employmentInfo.joiningDate}
                  onChange={(value) =>
                    updateField("employmentInfo", "joiningDate", value)
                  }
                  compact={isEdit}
                />

                <SelectField
                  label="Employment Type"
                  value={formData.employmentInfo.employmentType}
                  onChange={(value) =>
                    updateField("employmentInfo", "employmentType", value)
                  }
                  options={[
                    { label: "Full Time", value: "FULL_TIME" },
                    { label: "Part Time", value: "PART_TIME" },
                    { label: "Contract", value: "CONTRACT" },
                    { label: "Intern", value: "INTERN" },
                  ]}
                  compact={isEdit}
                />

                <SelectField
                  label="Employment Status"
                  value={formData.employmentInfo.employmentStatus}
                  onChange={(value) =>
                    updateField("employmentInfo", "employmentStatus", value)
                  }
                  options={[
                    { label: "Active", value: "ACTIVE" },
                    { label: "Inactive", value: "INACTIVE" },
                    { label: "Terminated", value: "TERMINATED" },
                  ]}
                  compact={isEdit}
                />
              </div>
            </div>
          </div>

          {/* MODAL FOOTER */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-white px-6 py-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              onClick={onClose}
              variant="secondary"
              size="sm"
            >
              Cancel
            </Button>

            <Button type="submit" loading={loading} size="sm">
              {loading ? "Please wait..." : submitText}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

// FORM FIELD
const FormField = ({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  disabled = false,
  compact = false,
}) => {
  return (
    <SharedFormField
      label={label}
      required={required}
      labelClassName={`${
        compact ? "mb-1.5 text-xs font-medium" : "mb-2 text-sm font-semibold"
      } block text-slate-700`}
    >
      {type === "date" ? (
        <DatePicker
          value={value || ""}
          onChange={onChange}
          required={required}
          disabled={disabled}
          ariaLabel={label}
          placeholder={placeholder ?? "Select date"}
          inputClassName={compact ? "!h-9 !rounded-lg !pl-9 !pr-9" : ""}
        />
      ) : (
        <div className="relative">
          <Input
            type={type}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            className={`w-full border-slate-200 bg-white text-sm text-slate-800 transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 ${
              compact
                ? `!min-h-9 h-9 !rounded-lg ${
                    disabled ? "pl-2.5 pr-9" : "px-2.5"
                  }`
                : "rounded-xl px-4 py-2.5"
            }`}
          />

          {disabled && (
            <LockKeyhole
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
          )}
        </div>
      )}
    </SharedFormField>
  );
};

// SELECT FIELD
const SelectField = ({ label, value, onChange, options, compact = false }) => {
  return (
    <SharedFormField
      label={label}
      labelClassName={`${
        compact ? "mb-1.5 text-xs font-medium" : "mb-2 text-sm font-semibold"
      } block text-slate-700`}
    >
      <Select
        ariaLabel={label}
        value={value}
        onChange={onChange}
        options={options}
        searchable={false}
        size={compact ? "small" : "default"}
        buttonClassName={compact ? "!rounded-lg px-2.5 shadow-none" : ""}
      />
    </SharedFormField>
  );
};

// VIEW EMPLOYEE MODAL
const ViewEmployeeModal = ({ employee, onClose }) => {
  const personal = employee.personalInfo || {};
  const employment = employee.employmentInfo || {};

  const employeeName = [
    personal.firstName,
    personal.middleName,
    personal.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  const department =
    typeof employment.departmentId === "object"
      ? employment.departmentId?.name ||
        employment.departmentId?.departmentName ||
        employment.departmentId?.departmentCode ||
        "Not assigned"
      : employment.departmentId || "Not assigned";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* HEADER */}
        <div className="flex items-start justify-between border-b border-slate-200 p-6">
          <div className="flex items-center gap-4">
            <EmployeeAvatar
              employee={employee}
              name={employeeName}
              className="h-14 w-14 rounded-full"
              fallbackClassName="bg-blue-100 text-blue-700 text-sm"
            />

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {employeeName || "Employee Details"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {employment.designation || "Employee"}
              </p>
            </div>
          </div>

          <IconButton
            onClick={onClose}
            label="Close employee details"
            icon={X}
            className="!h-9 !w-9 text-slate-400 hover:text-slate-700"
          />
        </div>

        {/* CONTENT */}
        <div className="max-h-[65vh] space-y-7 overflow-y-auto p-6">
          <DetailSection title="Personal Information" icon={User}>
            <DetailItem label="First Name" value={personal.firstName} />
            <DetailItem label="Middle Name" value={personal.middleName} />
            <DetailItem label="Last Name" value={personal.lastName} />
            <DetailItem label="Work Email" value={personal.workEmail} />
            <DetailItem label="Phone Number" value={personal.phone} />
          </DetailSection>

          <DetailSection
            title="Employment Information"
            icon={BriefcaseBusiness}
          >
            <DetailItem label="Employee Code" value={employment.employeeCode} />

            <DetailItem label="Department" value={department} />

            <DetailItem label="Designation" value={employment.designation} />

            <DetailItem
              label="Employment Type"
              value={employment.employmentType?.replaceAll("_", " ")}
            />

            <DetailItem
              label="Joining Date"
              value={
                employment.joiningDate
                  ? new Date(employment.joiningDate).toLocaleDateString()
                  : "N/A"
              }
            />

            <DetailItem
              label="Employment Status"
              value={employment.employmentStatus}
            />

            <DetailItem
              label="Approval Status"
              value={employee.approvalStatus}
            />
          </DetailSection>
        </div>

        {/* FOOTER */}
        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-4">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

// DETAIL SECTION
const DetailSection = ({ title, icon: Icon, children }) => {
  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <Icon size={18} className="text-blue-600" />
        <h3 className="font-bold text-slate-900">{title}</h3>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
        {children}
      </div>
    </div>
  );
};

// DETAIL ITEM
const DetailItem = ({ label, value }) => {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium text-slate-800">
        {value || "N/A"}
      </p>
    </div>
  );
};

export default Employees;
