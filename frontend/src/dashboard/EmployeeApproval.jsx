import {
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  RefreshCw,
  Users,
  Mail,
  CalendarDays,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import api from "../services/api";
import { ModalShell, PaginationControls } from "../components/ui";
import PageHeader, { PageHeaderAction } from "../components/ui/PageHeader";
import EmployeeAvatar from "../components/EmployeeAvatar";

function getEmployeeDisplayName(employee) {
  const firstName = employee.personalInfo?.firstName || "";
  const lastName = employee.personalInfo?.lastName || "";
  const name =
    [firstName, lastName].filter(Boolean).join(" ") || "Unknown employee";

  return { name };
}

function EmployeeApprovalActions({ employee, onOpen, compact = false }) {
  return (
    <div
      className={`flex items-center ${
        compact ? "justify-center gap-1" : "flex-wrap justify-end gap-2"
      }`}
    >
      <button
        onClick={() => onOpen(employee, "view")}
        aria-label={`View ${employee.personalInfo?.firstName || "employee"}`}
        title="View employee"
        className="inline-flex items-center gap-1.5 rounded-lg p-2 transition text-blue-600 hover:bg-blue-50"
      >
        <Eye size={16} />
        {!compact && <span>View</span>}
      </button>

      <button
        onClick={() => onOpen(employee, "approve")}
        aria-label={`Approve ${employee.personalInfo?.firstName || "employee"}`}
        title="Approve employee"
        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-100 bg-emerald-50 p-2 text-xs font-semibold text-emerald-700 transition hover:border-emerald-200 hover:bg-emerald-100"
      >
        <CheckCircle size={16} />
        {!compact && <span>Approve</span>}
      </button>

      <button
        onClick={() => onOpen(employee, "reject")}
        aria-label={`Reject ${employee.personalInfo?.firstName || "employee"}`}
        title="Reject employee"
        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-100 bg-rose-50 p-2 text-xs font-semibold text-rose-700 transition hover:border-rose-200 hover:bg-rose-100"
      >
        <XCircle size={16} />
        {!compact && <span>Reject</span>}
      </button>
    </div>
  );
}

const EmployeeApproval = () => {
  const { accessToken } = useAuth();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });

  const [showModal, setShowModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [modalType, setModalType] = useState("");

  const [remarks, setRemarks] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const selectedDisplay = selectedEmployee
    ? getEmployeeDisplayName(selectedEmployee)
    : null;
  const selectedEmployment = selectedEmployee?.employmentInfo || {};
  const selectedJoiningDate = selectedEmployment.joiningDate
    ? new Date(selectedEmployment.joiningDate).toLocaleDateString("en-US", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Not provided";

  // Fetch pending employees
  const fetchPendingEmployees = async (page = 1) => {
    try {
      setLoading(true);

      const response = await api.get(
        `/employees/pending?page=${page}&limit=10&view=approval`,
        {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        },
      );

      setEmployees(response.data.employees || []);
      setPagination(response.data.pagination || {
        currentPage: page,
        limit: 10,
        totalItems: response.data.count || 0,
        totalPages: Math.ceil((response.data.count || 0) / 10),
      });
    } catch (error) {
      console.log("Fetch error:", error.response?.data || error.message);
    } finally {
      setLoading(false);
    }
  };

  // Initial API call
  useEffect(() => {
    if (!accessToken) return;

    let ignore = false;

    const loadEmployees = async () => {
      try {
        const response = await api.get(
          "/employees/pending?page=1&limit=10&view=approval",
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        );

        if (!ignore) {
          setEmployees(response.data.employees || []);
          setPagination(response.data.pagination || {
            currentPage: 1,
            limit: 10,
            totalItems: response.data.count || 0,
            totalPages: Math.ceil((response.data.count || 0) / 10),
          });
        }
      } catch (error) {
        if (!ignore) {
          console.log("Fetch error:", error.response?.data || error.message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadEmployees();

    return () => {
      ignore = true;
    };
  }, [accessToken]);

  // Open popup
  const openModal = (employee, type) => {
    console.log("Employee selected:", employee);

    setSelectedEmployee(employee);
    setModalType(type);
    setRemarks("");
    setErrorMessage("");
    setShowModal(true);
  };

  // Close popup
  const closeModal = () => {
    if (actionLoading) return;

    setShowModal(false);
    setSelectedEmployee(null);
    setModalType("");
    setRemarks("");
    setErrorMessage("");
  };

  // Approve employee
  const handleApprove = async () => {
    if (!selectedEmployee?._id) {
      setErrorMessage("Please select an employee.");
      return;
    }

    try {
      setActionLoading(true);
      setErrorMessage("");

      const response = await api.patch(
        `/employees/${selectedEmployee._id}/approve`,
        {},
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      console.log(response.data.message);

      setShowModal(false);
      setSelectedEmployee(null);
      setModalType("");

      await fetchPendingEmployees();
    } catch (error) {
      console.log("Approve error:", error.response?.data || error.message);

      setErrorMessage(
        error.response?.data?.message || "Unable to approve employee.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Reject employee
  const handleReject = async () => {
    if (!selectedEmployee?._id) {
      setErrorMessage("Please select an employee.");
      return;
    }

    if (!remarks.trim()) {
      setErrorMessage("Rejection remarks are required.");
      return;
    }

    try {
      setActionLoading(true);
      setErrorMessage("");

      const response = await api.patch(
        `/employees/${selectedEmployee._id}/reject`,
        { remarks },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      console.log(response.data.message);

      setShowModal(false);
      setSelectedEmployee(null);
      setModalType("");
      setRemarks("");

      await fetchPendingEmployees();
    } catch (error) {
      console.log("Reject error:", error.response?.data || error.message);

      setErrorMessage(
        error.response?.data?.message || "Unable to reject employee.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People Operations"
        title="Employee Approval"
        description="Review and approve employee profiles submitted by HR."
        icon={Users}
        actions={
          <PageHeaderAction
            icon={RefreshCw}
            onClick={fetchPendingEmployees}
            loading={loading}
            aria-label="Refresh pending employee requests"
            title="Refresh pending employee requests"
          >
            Refresh
          </PageHeaderAction>
        }
      />

      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-amber-50" />
        <div className="relative flex items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-700">
                Pending approvals
              </p>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                Awaiting review
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p
                aria-live="polite"
                className="text-3xl font-bold leading-none tabular-nums tracking-tight text-slate-900"
              >
                {employees.length}
              </p>
              <p className="text-sm text-slate-500">
                {employees.length === 1
                  ? "employee request"
                  : "employee requests"}{" "}
                waiting for Admin review
              </p>
            </div>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 sm:h-14 sm:w-14">
            <Clock size={23} strokeWidth={1.8} />
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="font-semibold tracking-tight text-slate-900">
                Pending Employee Requests
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Review employee information before taking action.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold tabular-nums text-slate-600">
            {employees.length} {employees.length === 1 ? "request" : "requests"}
          </span>
        </div>

        <div className="space-y-3 p-4 lg:hidden">
          {loading ? (
            <div className="flex min-h-48 flex-col items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
              <RefreshCw size={20} className="animate-spin text-indigo-600" />
              <span className="mt-3">Loading employee requests...</span>
            </div>
          ) : employees.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center rounded-xl bg-slate-50 px-5 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200">
                <Users size={22} />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800">
                No pending employees found
              </p>
              <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                New employee requests will appear here for review.
              </p>
            </div>
          ) : (
            employees.map((employee) => {
              const { name } = getEmployeeDisplayName(employee);

              return (
                <article
                  key={employee._id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <EmployeeAvatar
                        employee={employee}
                        name={name}
                        className="h-10 w-10 rounded-xl text-sm"
                        fallbackClassName="bg-indigo-50 text-indigo-700"
                      />
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-slate-900">
                          {name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {employee.employmentInfo?.employeeCode ||
                            "No employee ID"}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                      <Clock size={12} /> Pending
                    </span>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-3">
                    <div className="col-span-2 min-w-0">
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Email
                      </dt>
                      <dd className="mt-1 break-all text-sm text-slate-700">
                        {employee.personalInfo?.workEmail || "N/A"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Designation
                      </dt>
                      <dd className="mt-1 break-words text-sm text-slate-700">
                        {employee.employmentInfo?.designation || "N/A"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Joining date
                      </dt>
                      <dd className="mt-1 text-sm text-slate-700">
                        {employee.employmentInfo?.joiningDate
                          ? new Date(
                              employee.employmentInfo.joiningDate,
                            ).toLocaleDateString()
                          : "N/A"}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <EmployeeApprovalActions
                      employee={employee}
                      onOpen={openModal}
                    />
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="hidden lg:block">
          <table className="w-full table-fixed text-left text-sm">
            <colgroup>
              <col className="w-[12%]" />
              <col className="w-[18%]" />
              <col className="w-[22%]" />
              <col className="w-[14%]" />
              <col className="w-[12%]" />
              <col className="w-[10%]" />
              <col className="w-[12%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                <th className="px-3 py-3.5 lg:px-4">Employee ID</th>
                <th className="px-3 py-3.5 lg:px-4">Employee</th>
                <th className="px-3 py-3.5 lg:px-4">Email</th>
                <th className="px-3 py-3.5 lg:px-4">Designation</th>
                <th className="px-3 py-3.5 lg:px-4">Joining Date</th>
                <th className="px-2 py-3.5 text-center lg:px-3">Status</th>
                <th className="px-2 py-3.5 text-center lg:px-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-14 text-center text-sm text-slate-500"
                  >
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw
                        size={17}
                        className="animate-spin text-indigo-600"
                      />
                      Loading employee requests...
                    </div>
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                        <Users size={22} />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-slate-800">
                        No pending employees found
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        New employee requests will appear here for review.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                employees.map((employee) => {
                  const { name } = getEmployeeDisplayName(employee);

                  return (
                    <tr
                      className="align-middle transition-colors hover:bg-indigo-50/30"
                      key={employee._id}
                    >
                      <td className="break-words px-3 py-4 text-xs font-semibold tabular-nums text-slate-600 lg:px-4">
                        {employee.employmentInfo?.employeeCode || "N/A"}
                      </td>
                      <td className="px-3 py-4 lg:px-4">
                        <div className="flex min-w-0 items-center justify-center gap-2.5">
                          <EmployeeAvatar
                            employee={employee}
                            name={name}
                            className="h-9 w-9 rounded-xl text-xs"
                            fallbackClassName="bg-indigo-50 text-indigo-700"
                          />
                          <span className="break-words font-semibold text-slate-800">
                            {name}
                          </span>
                        </div>
                      </td>
                      <td className="break-all px-3 py-4 text-xs leading-5 text-slate-600 lg:px-4">
                        {employee.personalInfo?.workEmail || "N/A"}
                      </td>
                      <td className="break-words px-3 py-4 text-slate-600 lg:px-4">
                        {employee.employmentInfo?.designation || "N/A"}
                      </td>
                      <td className="break-words px-3 py-4 text-xs text-slate-600 lg:px-4">
                        {employee.employmentInfo?.joiningDate
                          ? new Date(
                              employee.employmentInfo.joiningDate,
                            ).toLocaleDateString()
                          : "N/A"}
                      </td>
                      <td className="px-2 py-4 text-center lg:px-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                          <Clock size={11} /> Pending
                        </span>
                      </td>
                      <td className="px-2 py-4 lg:px-3">
                        <EmployeeApprovalActions
                          employee={employee}
                          onOpen={openModal}
                          compact
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && (
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:px-6">
            Showing {employees.length} of {pagination.totalItems} pending requests
          </div>
        )}
        <PaginationControls
          pagination={pagination}
          itemLabel="pending requests"
          loading={loading}
          onPageChange={fetchPendingEmployees}
        />
      </section>

      <ModalShell
        open={showModal && Boolean(selectedEmployee)}
        onClose={closeModal}
        closeDisabled={actionLoading}
        title={
          modalType === "view"
            ? "Employee Details"
            : modalType === "approve"
              ? "Approve Employee"
              : "Reject Employee"
        }
        description={
          modalType === "approve"
            ? "Review details before granting access"
            : modalType === "reject"
              ? "Review the employee profile and provide a reason"
              : "Review the employee profile information"
        }
        size="2xl"
        bodyClassName="space-y-4 px-5 py-5 sm:px-6"
        footer={
          <div className="flex justify-end gap-3">
            <button
              onClick={closeModal}
              disabled={actionLoading}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            {modalType === "approve" && (
              <button
                onClick={handleApprove}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
              >
                <CheckCircle size={17} />
                {actionLoading ? "Approving..." : "Confirm Approve"}
              </button>
            )}

            {modalType === "reject" && (
              <button
                onClick={handleReject}
                disabled={actionLoading || !remarks.trim()}
                className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionLoading ? "Rejecting..." : "Confirm Reject"}
              </button>
            )}
          </div>
        }
      >
        {selectedEmployee && (
          <>
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm sm:p-5">
              <EmployeeAvatar
                employee={selectedEmployee}
                name={selectedDisplay?.name}
                className="h-14 w-14 rounded-full text-lg shadow-sm"
                fallbackClassName="bg-emerald-500 text-white"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-lg font-bold tracking-tight text-slate-900">
                  {selectedDisplay?.name}
                </h3>
                <span className="mt-1 inline-flex max-w-full truncate rounded-full bg-slate-200/80 px-2.5 py-1 text-xs font-medium text-slate-600">
                  {selectedEmployment.designation || "Designation not provided"}
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-slate-200/80 px-3 py-1.5 text-xs font-semibold text-slate-700">
                {selectedEmployment.employeeCode || "N/A"}
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              <div className="flex items-center gap-4 py-4">
                <Mail size={21} className="shrink-0 text-slate-500" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Email</p>
                  <p className="mt-1 break-all text-sm font-medium text-slate-900">
                    {selectedEmployee.personalInfo?.workEmail || "Not provided"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 py-4">
                <CalendarDays size={21} className="shrink-0 text-slate-500" />
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Joining Date
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {selectedJoiningDate}
                  </p>
                </div>
              </div>
            </div>

            {modalType === "approve" && (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3.5 text-sm text-emerald-800">
                <CheckCircle size={19} className="shrink-0 text-emerald-600" />
                <p>Are you sure you want to approve this employee?</p>
              </div>
            )}

            {/* Reject Message */}
            {modalType === "reject" && (
              <div className="mt-4">
                <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  Are you sure you want to reject this employee?
                </p>

                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Rejection Remarks *
                </label>

                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter reason for rejection..."
                  rows="3"
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-rose-400 focus:ring-4 focus:ring-rose-100"
                />
              </div>
            )}

            {/* Error Message */}
            {errorMessage && (
              <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {errorMessage}
              </p>
            )}
          </>
        )}
      </ModalShell>
    </div>
  );
};

export default EmployeeApproval;
