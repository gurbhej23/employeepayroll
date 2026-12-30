import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../../services/api";

function useDepartments({
  accessToken,
  activeTab,
  search,
  statusFilter,
  page,
  deletedPage,
  notify,
}) {
  const [departments, setDepartments] = useState([]);
  const [deletedDepartments, setDeletedDepartments] = useState([]);
  const [deletedPagination, setDeletedPagination] = useState({
    currentPage: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 0,
  });
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [totalDepartments, setTotalDepartments] = useState(0);

  const headers = useMemo(
    () => ({
      Authorization: `Bearer ${accessToken}`,
    }),
    [accessToken],
  );

  const fetchDepartments = useCallback(async () => {
    if (!accessToken) return;

    setLoading(true);

    try {
      if (activeTab === "deleted") {
        const response = await api.get("/departments/deleted", {
          headers,
          params: { page: deletedPage, limit: 10, view: "list" },
        });
        const totalItems =
          response.data.totalDepartments || 0;

        setDeletedDepartments(response.data.departments || []);
        setDeletedPagination(
          response.data.pagination || {
            currentPage: deletedPage,
            limit: 10,
            totalItems,
            totalPages: Math.ceil(totalItems / 10),
          },
        );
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
      notify(
        error.response?.data?.message || "Unable to fetch departments",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [
    accessToken,
    activeTab,
    deletedPage,
    headers,
    notify,
    page,
    search,
    statusFilter,
  ]);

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

  const saveDepartment = async (formData, editing) => {
    setSaving(true);

    try {
      if (editing) {
        await api.put(`/departments/${editing._id}`, formData, { headers });
        notify("Department updated successfully");
      } else {
        await api.post("/departments", formData, { headers });
        notify("Department created successfully");
      }

      fetchDepartments();
      return true;
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to save department",
        "error",
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const deleteDepartment = async (department) => {
    if (!department) return false;

    setActionLoading(true);

    try {
      await api.delete(`/departments/${department._id}`, { headers });
      notify("Department deleted successfully");
      fetchDepartments();
      return true;
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to delete department",
        "error",
      );
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  const restoreDepartment = async (department) => {
    if (!department) return false;

    setActionLoading(true);

    try {
      await api.patch(
        `/departments/restore/${department._id}`,
        {},
        { headers },
      );
      notify("Department restored successfully");
      fetchDepartments();
      return true;
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to restore department",
        "error",
      );
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  return {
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
  };
}

export default useDepartments;
