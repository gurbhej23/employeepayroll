import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  RefreshCw,
  CalendarCheck,
  CalendarX,
  X,
  Eye,
  FileText,
  ClipboardList,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import { Button, Card, DataTable, Input, Notice, Select, StatCard, PaginationControls } from "../../components/ui";
import IconButton from "../../components/ui/IconButton";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";
import EmployeeAvatar from "../../components/EmployeeAvatar";

const requestLeaves = async (accessToken, page = 1) => {
  const response = await api.get("/leaves", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    params: { page, limit: 10, view: "list" },
  });

  return response.data;
};

const LeaveManagement = () => {
  const { accessToken } = useAuth();
  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    search: "",
    status: "ALL",
  });
  const { page, search } = urlState;
  const filterStatus = urlState.status;
  const setPage = (value) => setUrlState("page", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setFilterStatus = (value) => setUrlState("status", value);

  const [leaves, setLeaves] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedLeave, setSelectedLeave] = useState(null);
  const [actionType, setActionType] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");

  const [notification, setNotification] = useState({
    message: "",
    type: "",
  });

  const [actionLoading, setActionLoading] = useState(false);

  // Fetch all leaves
  const fetchLeaves = async () => {
    if (!accessToken) return;

    try {
      const response = await requestLeaves(accessToken, page);
      setLeaves(response.leaves || []);
      setPagination(response.pagination || { currentPage: page, limit: 10, totalItems: response.count || 0, totalPages: Math.ceil((response.count || 0) / 10) });
      setError("");
    } catch (err) {
      console.error("Leave fetch error:", err);

      setError(
        err.response?.data?.message || "Unable to load leave applications.",
      );
    } finally {
      setLoading(false);
    }
  };

  const refreshLeaves = () => {
    setLoading(true);
    setError("");
    return fetchLeaves();
  };

  useEffect(() => {
    if (!accessToken) return;

    let active = true;

    requestLeaves(accessToken, page)
      .then((response) => {
        if (!active) return;
        setLeaves(response.leaves || []);
        setPagination(response.pagination || { currentPage: page, limit: 10, totalItems: response.count || 0, totalPages: Math.ceil((response.count || 0) / 10) });
        setError("");
      })
      .catch((error) => {
        if (!active) return;
        console.error("Leave fetch error:", error);
        setError(
          error.response?.data?.message || "Unable to load leave applications.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, page]);

  // Notification
  const showNotification = (message, type = "success") => {
    setNotification({ message, type });

    setTimeout(() => {
      setNotification({ message: "", type: "" });
    }, 3000);
  };

  // Employee name
  const getEmployeeName = (leave) => {
    const employee = leave.employeeId;

    return (
      [
        employee?.personalInfo?.firstName,
        employee?.personalInfo?.middleName,
        employee?.personalInfo?.lastName,
      ]
        .filter(Boolean)
        .join(" ") || "Unknown Employee"
    );
  };

  // Date formatting
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
  };

  // Status styling
  const getStatusStyle = (status) => {
    const styles = {
      PENDING: "bg-amber-50 text-amber-700 border-amber-200",
      APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
      REJECTED: "bg-red-50 text-red-600 border-red-200",
      CANCELLED: "bg-gray-100 text-gray-600 border-gray-200",
    };

    return styles[status] || "bg-gray-100 text-gray-600 border-gray-200";
  };

  // Statistics
  const stats = useMemo(() => {
    return {
      total: leaves.length,
      pending: leaves.filter((item) => item.status === "PENDING").length,
      approved: leaves.filter((item) => item.status === "APPROVED").length,
      rejected: leaves.filter((item) => item.status === "REJECTED").length,
    };
  }, [leaves]);

  // Search and filter
  const filteredLeaves = useMemo(() => {
    return leaves.filter((leave) => {
      const employeeName = getEmployeeName(leave).toLowerCase();

      const employeeCode =
        leave.employeeId?.employmentInfo?.employeeCode?.toLowerCase() || "";

      const searchValue = search.toLowerCase();

      const searchMatch =
        employeeName.includes(searchValue) ||
        employeeCode.includes(searchValue) ||
        leave.leaveType?.toLowerCase().includes(searchValue);

      const statusMatch =
        filterStatus === "ALL" || leave.status === filterStatus;

      return searchMatch && statusMatch;
    });
  }, [leaves, search, filterStatus]);

  // Open confirmation modal
  const openActionModal = (leave, action) => {
    setSelectedLeave(leave);
    setActionType(action);
    setRejectionReason("");
  };

  // Close modal
  const closeModal = () => {
    setSelectedLeave(null);
    setActionType("");
    setRejectionReason("");
  };

  // Approve or reject leave
  const handleLeaveAction = async () => {
    if (!selectedLeave || actionLoading) return;

    if (actionType === "REJECT" && !rejectionReason.trim()) {
      showNotification("Please enter a rejection reason.", "error");
      return;
    }

    try {
      setActionLoading(true);

      const config = {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      };

      let response;

      if (actionType === "APPROVE") {
        response = await api.patch(
          `/leaves/${selectedLeave._id}/approve`,
          {},
          config,
        );
      } else {
        response = await api.patch(
          `/leaves/${selectedLeave._id}/reject`,
          {
            rejectionReason: rejectionReason.trim(),
          },
          config,
        );
      }

      showNotification(
        response.data.message ||
          `Leave ${actionType.toLowerCase()}d successfully`,
      );

      closeModal();
      await refreshLeaves();
    } catch (err) {
      console.error("Leave action error:", err);

      showNotification(
        err.response?.data?.message || "Something went wrong.",
        "error",
      );
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Notification */}
      {notification.message && (
        <div
          className={`fixed right-5 top-5 z-[60] flex items-center gap-3 rounded-xl px-5 py-3.5 shadow-xl ${
            notification.type === "error"
              ? "bg-red-600 text-white"
              : "bg-emerald-600 text-white"
          }`}
        >
          {notification.type === "error" ? (
            <XCircle size={19} />
          ) : (
            <CheckCircle size={19} />
          )}

          <p className="text-sm font-medium">{notification.message}</p>

          <button
            onClick={() => setNotification({ message: "", type: "" })}
            aria-label="Close notification"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <PageHeader
        eyebrow="Time Off & Leave"
        title="Leave Management"
        description="Manage employee leave applications and requests."
        icon={CalendarDays}
        actions={
          <PageHeaderAction
            icon={RefreshCw}
            onClick={refreshLeaves}
            loading={loading}
          >
            Refresh
          </PageHeaderAction>
        }
      />

      {/* Professional Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Leave Requests"
          value={stats.total}
          subtitle="All applications received"
          icon={<ClipboardList size={22} />}
          color="blue"
          percentage="Overview"
        />

        <StatCard
          title="Pending Requests"
          value={stats.pending}
          subtitle="Waiting for approval"
          icon={<Clock size={22} />}
          color="amber"
          percentage="Needs attention"
        />

        <StatCard
          title="Approved Leaves"
          value={stats.approved}
          subtitle="Successfully approved"
          icon={<CalendarCheck size={22} />}
          color="green"
          percentage={
            stats.total > 0
              ? `${Math.round((stats.approved / stats.total) * 100)}% of total`
              : "0% of total"
          }
        />

        <StatCard
          title="Rejected Leaves"
          value={stats.rejected}
          subtitle="Rejected applications"
          icon={<CalendarX size={22} />}
          color="red"
          percentage={
            stats.total > 0
              ? `${Math.round((stats.rejected / stats.total) * 100)}% of total`
              : "0% of total"
          }
        />
      </div>

      {/* Leave Table */}
      <Card className="overflow-hidden">
        {/* Table Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Leave Applications
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Review and manage employee leave requests.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            {/* Search */}
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <Input
                aria-label="Search leave applications"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee..."
                className="h-10 min-h-10 w-full py-2 pl-10 pr-3 sm:w-56"
              />
            </div>

            {/* Filter */}
            <Select
              ariaLabel="Filter leave applications by status"
              value={filterStatus}
              onChange={setFilterStatus}
              placeholder="All Status"
              searchable={false}
              className="w-full sm:w-40"
              options={[
                { value: "ALL", label: "All Status" },
                { value: "PENDING", label: "Pending" },
                { value: "APPROVED", label: "Approved" },
                { value: "REJECTED", label: "Rejected" },
                { value: "CANCELLED", label: "Cancelled" },
              ]}
            />
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="py-12 text-center">
            <RefreshCw
              size={25}
              className="mx-auto animate-spin text-blue-600"
            />

            <p className="mt-3 text-sm text-gray-500">
              Loading leave applications...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="px-5 py-12 text-center">
            <Notice type="error" className="mx-auto max-w-2xl text-left">{error}</Notice>

            <Button
              variant="secondary"
              onClick={refreshLeaves}
              className="mt-3"
            >
              Try Again
            </Button>
          </div>
        )}

        {/* Table */}
        {!loading && !error && (
          <DataTable minWidth="min-w-[950px]">
              <thead className="bg-slate-50">
                <tr className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4">Employee Code</th>
                  <th className="px-5 py-4">Employee</th>
                  <th className="px-5 py-4">Leave Type</th>
                  <th className="px-5 py-4">Duration</th>
                  <th className="px-5 py-4">Days</th>
                  <th className="px-5 py-4">Reason</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredLeaves.map((leave) => {
                  const employeeName = getEmployeeName(leave);

                  return (
                    <tr
                      key={leave._id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-4">
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                          {leave.employeeId?.employmentInfo?.employeeCode ||
                            "-"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <EmployeeAvatar
                            employee={leave.employeeId}
                            name={employeeName}
                            className="h-9 w-9 rounded-full text-xs"
                          />
                          <p className="whitespace-nowrap text-xs font-semibold text-slate-800">
                            {employeeName}
                          </p>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="text-xs font-medium text-slate-700">
                          {leave.leaveType || "-"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-2 whitespace-nowrap text-xs text-slate-600">
                          <CalendarDays size={15} className="text-slate-400" />

                          {formatDate(leave.startDate)}
                          <span className="text-slate-400">-</span>
                          {formatDate(leave.endDate)}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="text-xs font-semibold text-slate-700">
                          {leave.totalDays || 0} days
                        </span>
                      </td>

                      <td className="max-w-[180px] px-5 py-4">
                        <p className="truncate text-xs text-slate-600">
                          {leave.reason || "-"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(
                            leave.status,
                          )}`}
                        >
                          {leave.status?.replace("_", " ")}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <IconButton
                            action="view"
                            onClick={() => {
                              setSelectedLeave(leave);
                              setActionType("VIEW");
                            }}
                            title="View Details"
                            variant="ghost"
                          >
                            <Eye size={16} />
                          </IconButton>

                          {leave.status === "PENDING" && (
                            <>
                              <IconButton
                                onClick={() =>
                                  openActionModal(leave, "APPROVE")
                                }
                                title="Approve"
                                variant="ghost"
                                className="h-9 w-9 rounded-lg border border-emerald-100 p-2 text-emerald-600 hover:bg-emerald-50"
                              >
                                <CheckCircle size={16} />
                              </IconButton>

                              <IconButton
                                onClick={() => openActionModal(leave, "REJECT")}
                                title="Reject"
                                variant="ghost"
                                className="h-9 w-9 rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50"
                              >
                                <XCircle size={16} />
                              </IconButton>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredLeaves.length === 0 && (
                  <tr>
                    <td colSpan="8" className="py-14 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                        <FileText size={27} className="text-slate-400" />
                      </div>

                      <p className="mt-4 text-sm font-semibold text-slate-700">
                        No leave applications found
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Try changing your search or filter.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
          </DataTable>
        )}

        {/* Table Footer */}
        {!loading && !error && (
          <PaginationControls
            pagination={pagination}
            itemLabel="leave applications"
            onPageChange={setPage}
          />
        )}
      </Card>

      {/* View Details Modal */}

      {/* Professional View Details Modal */}
      {selectedLeave && actionType === "VIEW" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/70 bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <FileText size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900">
                    Leave Details
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Complete employee leave application information
                  </p>
                </div>
              </div>

              <button
                onClick={closeModal}
                aria-label="Close leave details"
                className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <X size={19} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-slate-50/70 p-5 sm:p-7">
              {/* Employee Information */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800">
                    Employee Information
                  </h3>

                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-600">
                    Employee
                  </span>
                </div>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <EmployeeAvatar
                    employee={selectedLeave.employeeId}
                    name={getEmployeeName(selectedLeave)}
                    className="h-14 w-14 rounded-2xl text-xl shadow-md"
                    fallbackClassName="bg-gradient-to-br from-blue-500 to-indigo-600 text-white"
                  />

                  <div className="min-w-0 flex-1">
                    <h4 className="text-base font-bold text-slate-900">
                      {getEmployeeName(selectedLeave)}
                    </h4>

                    <p className="mt-1 text-xs text-slate-500">
                      Employee Code:{" "}
                      <span className="font-semibold text-slate-700">
                        {selectedLeave.employeeId?.employmentInfo
                          ?.employeeCode || "-"}
                      </span>
                    </p>
                  </div>

                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                        selectedLeave.status,
                      )}`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {selectedLeave.status?.replace("_", " ") || "UNKNOWN"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Leave Summary Cards */}
              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-800">
                  Leave Summary
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {/* Leave Type */}
                  <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
                      <CalendarDays size={19} />
                    </div>

                    <p className="mt-3 text-xs font-medium text-blue-700">
                      Leave Type
                    </p>

                    <h4 className="mt-1 text-sm font-bold text-slate-900">
                      {selectedLeave.leaveType || "-"}
                    </h4>
                  </div>

                  {/* Total Days */}
                  <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm">
                      <Clock size={19} />
                    </div>

                    <p className="mt-3 text-xs font-medium text-amber-700">
                      Total Duration
                    </p>

                    <h4 className="mt-1 text-sm font-bold text-slate-900">
                      {selectedLeave.totalDays || 0} Days
                    </h4>
                  </div>

                  {/* Status */}
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                      <CheckCircle size={19} />
                    </div>

                    <p className="mt-3 text-xs font-medium text-emerald-700">
                      Application Status
                    </p>

                    <h4 className="mt-1 text-sm font-bold text-slate-900">
                      {selectedLeave.status || "-"}
                    </h4>
                  </div>
                </div>
              </div>

              {/* Leave Dates */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <CalendarDays size={18} className="text-blue-600" />

                  <h3 className="text-sm font-bold text-slate-800">
                    Leave Duration
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Start Date
                    </p>

                    <p className="mt-2 text-base font-bold text-slate-900">
                      {formatDate(selectedLeave.startDate)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      End Date
                    </p>

                    <p className="mt-2 text-base font-bold text-slate-900">
                      {formatDate(selectedLeave.endDate)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Reason */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center gap-2">
                  <FileText size={18} className="text-blue-600" />

                  <h3 className="text-sm font-bold text-slate-800">
                    Leave Reason
                  </h3>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
                    {selectedLeave.reason || "No reason provided."}
                  </p>
                </div>
              </div>

              {/* Rejection Information */}
              {selectedLeave.rejectionReason && (
                <div className="rounded-2xl border border-red-200 bg-red-50/60 p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <XCircle size={18} className="text-red-600" />

                    <h3 className="text-sm font-bold text-red-800">
                      Rejection Information
                    </h3>
                  </div>

                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-red-700">
                    {selectedLeave.rejectionReason}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:px-7">
              <p className="hidden text-xs text-slate-400 sm:block">
                Leave application details
              </p>

              <button
                onClick={closeModal}
                className="w-full rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 sm:w-auto"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve / Reject Modal */}
      {selectedLeave &&
        (actionType === "APPROVE" || actionType === "REJECT") && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/70 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                  {actionType === "APPROVE" ? "Approve Leave" : "Reject Leave"}
                </h2>

                <button
                  onClick={closeModal}
                  aria-label="Close leave action"
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4 p-5">
                <p className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">
                  Are you sure you want to{" "}
                  <strong>{actionType.toLowerCase()}</strong> the leave request
                  of <strong>{getEmployeeName(selectedLeave)}</strong>?
                </p>

                {actionType === "REJECT" && (
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Rejection Reason *
                    </label>

                    <textarea
                      rows="4"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Enter reason for rejecting this leave..."
                      className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 border-t border-slate-200 bg-slate-50/50 p-5">
                <button
                  onClick={closeModal}
                  disabled={actionLoading}
                  className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  onClick={handleLeaveAction}
                  disabled={
                    actionLoading ||
                    (actionType === "REJECT" && !rejectionReason.trim())
                  }
                  className={`flex-1 rounded-xl py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    actionType === "APPROVE"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-red-600 hover:bg-red-700"
                  }`}
                >
                  {actionLoading
                    ? "Processing..."
                    : `Confirm ${
                        actionType === "APPROVE" ? "Approval" : "Rejection"
                      }`}
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default LeaveManagement;
