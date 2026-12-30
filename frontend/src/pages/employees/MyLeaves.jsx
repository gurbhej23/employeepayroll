import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarCheck,
  CalendarDays,
  CalendarX,
  CheckCircle2,
  Clock3,
  FileText,
  Filter,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import {
  ConfirmDialog,
  DatePicker,
  IconButton,
  ModalShell,
  Select,
  StatCard,
  StatusBadge,
  ToastNotice,
  PaginationControls,
} from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";

const LEAVE_TYPES = [
  "CASUAL",
  "SICK",
  "ANNUAL",
  "UNPAID",
  "MATERNITY",
  "PATERNITY",
];

const EMPTY_FORM = {
  leaveType: "CASUAL",
  startDate: "",
  endDate: "",
  reason: "",
};

const statusOptions = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

const typeOptions = [
  { value: "ALL", label: "All leave types" },
  ...LEAVE_TYPES.map((type) => ({
    value: type,
    label: type.charAt(0) + type.slice(1).toLowerCase(),
  })),
];

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

const getDateValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const calculateDays = (start, end) => {
  if (!start || !end || end < start) return 0;
  const first = Date.parse(`${start}T00:00:00Z`);
  const last = Date.parse(`${end}T00:00:00Z`);
  return Math.floor((last - first) / 86400000) + 1;
};

const humanize = (value) =>
  String(value || "")
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const MyLeaves = () => {
  const { accessToken } = useAuth();
  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    search: "",
    status: "ALL",
    type: "ALL",
  });
  const { page, search } = urlState;
  const statusFilter = urlState.status;
  const typeFilter = urlState.type;
  const setPage = (value) => setUrlState("page", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setStatusFilter = (value) => setUrlState({ status: value, page: 1 });
  const setTypeFilter = (value) => setUrlState({ type: value, page: 1 });

  const [leaves, setLeaves] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingLeave, setEditingLeave] = useState(null);
  const [confirmLeave, setConfirmLeave] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [toast, setToast] = useState(null);

  const authConfig = useMemo(
    () => ({ headers: { Authorization: `Bearer ${accessToken}` } }),
    [accessToken],
  );

  const fetchLeaves = useCallback(
    async ({ silent = false } = {}) => {
      if (!accessToken) {
        setLoading(false);
        setError("Please log in to view your leave applications.");
        return;
      }

      if (silent) setRefreshing(true);
      else setLoading(true);

      try {
        const response = await api.get("/leaves/my", {
          ...authConfig,
          params: { page, limit: 10, view: "list" },
        });
        if (response.data?.success !== true || !Array.isArray(response.data.leaves)) {
          throw new Error(response.data?.message || "Unexpected leave response.");
        }

        setLeaves(response.data.leaves);
        setPagination(response.data.pagination || {
          currentPage: page,
          limit: 10,
          totalItems: response.data.count || response.data.leaves.length,
          totalPages: Math.ceil((response.data.count || response.data.leaves.length) / 10),
        });
        setHasLoaded(true);
        setError("");
      } catch (requestError) {
        console.error("Fetch leaves error:", requestError);
        setError(
          requestError.response?.data?.message ||
            requestError.message ||
            "Unable to load leave applications.",
        );
      } finally {
        if (!silent) setLoading(false);
        setRefreshing(false);
      }
    },
    [accessToken, authConfig, page],
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchLeaves();
    });

    return () => {
      active = false;
    };
  }, [fetchLeaves]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message, type = "success") => setToast({ message, type });

  const stats = useMemo(
    () => ({
      total: leaves.length,
      pending: leaves.filter((leave) => leave.status === "PENDING").length,
      approved: leaves.filter((leave) => leave.status === "APPROVED").length,
      rejected: leaves.filter((leave) => leave.status === "REJECTED").length,
    }),
    [leaves],
  );

  const filteredLeaves = useMemo(() => {
    const query = search.trim().toLowerCase();
    return leaves.filter((leave) => {
      const matchesSearch =
        !query ||
        String(leave.reason || "").toLowerCase().includes(query) ||
        String(leave.leaveType || "").toLowerCase().includes(query);
      const matchesStatus = statusFilter === "ALL" || leave.status === statusFilter;
      const matchesType = typeFilter === "ALL" || leave.leaveType === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [leaves, search, statusFilter, typeFilter]);

  const hasFilters = Boolean(search || statusFilter !== "ALL" || typeFilter !== "ALL");
  const formDays = calculateDays(form.startDate, form.endDate);

  const openApplyForm = () => {
    setEditingLeave(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEditForm = (leave) => {
    setEditingLeave(leave);
    setForm({
      leaveType: leave.leaveType || "CASUAL",
      startDate: getDateValue(leave.startDate),
      endDate: getDateValue(leave.endDate),
      reason: leave.reason || "",
    });
    setShowForm(true);
  };

  const closeForm = () => {
    if (submitting) return;
    setShowForm(false);
    setEditingLeave(null);
    setForm(EMPTY_FORM);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.leaveType || !form.startDate || !form.endDate || !form.reason.trim()) {
      showToast("Please complete all fields.", "error");
      return;
    }
    if (form.endDate < form.startDate) {
      showToast("End date cannot be before start date.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        leaveType: form.leaveType,
        startDate: form.startDate,
        endDate: form.endDate,
        reason: form.reason.trim(),
      };

      if (editingLeave) {
        await api.put(`/leaves/${editingLeave._id}/my`, payload, authConfig);
        showToast("Leave application updated successfully.");
      } else {
        await api.post("/leaves/apply", payload, authConfig);
        showToast("Leave application submitted successfully.");
      }

      setShowForm(false);
      setEditingLeave(null);
      setForm(EMPTY_FORM);
      await fetchLeaves({ silent: true });
    } catch (requestError) {
      console.error("Leave submission error:", requestError);
      showToast(
        requestError.response?.data?.message || "Unable to save leave application.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = async () => {
    if (!confirmLeave) return;
    setSubmitting(true);
    try {
      await api.patch(`/leaves/${confirmLeave._id}/cancel`, {}, authConfig);
      setConfirmLeave(null);
      showToast("Leave application cancelled successfully.");
      await fetchLeaves({ silent: true });
    } catch (requestError) {
      console.error("Cancel leave error:", requestError);
      showToast(
        requestError.response?.data?.message || "Unable to cancel leave.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setTypeFilter("ALL");
  };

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
        eyebrow="People Operations"
        title="My Leave Requests"
        description="Submit leave applications and keep track of their review status in one place."
        icon={CalendarDays}
        actions={
          <>
            <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-indigo-100 backdrop-blur">
              <CalendarCheck size={16} />
              {todayLabel}
            </span>
            <PageHeaderAction
              icon={RefreshCw}
              loading={refreshing}
              onClick={() => fetchLeaves({ silent: true })}
            >
              Refresh
            </PageHeaderAction>
            <PageHeaderAction
              icon={Plus}
              variant="primary"
              onClick={openApplyForm}
            >
              Apply for Leave
            </PageHeaderAction>
          </>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p className="min-w-0 flex-1 leading-5">{error}</p>
          <button
            type="button"
            onClick={() => fetchLeaves({ silent: true })}
            className="shrink-0 font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      <section aria-labelledby="leave-overview-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="leave-overview-title" className="text-lg font-bold text-slate-900">
              Leave Overview
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              A summary of your submitted applications.
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            Personal Summary
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Applications"
            value={hasLoaded ? stats.total : error ? "Unavailable" : stats.total}
            description={hasLoaded || !error ? "All submitted requests" : "Application data could not be loaded"}
            icon={FileText}
            color="indigo"
            loading={loading}
          />
          <StatCard
            title="Pending Requests"
            value={hasLoaded ? stats.pending : error ? "Unavailable" : stats.pending}
            description={hasLoaded || !error ? "Waiting for review" : "Application data could not be loaded"}
            icon={Clock3}
            color="amber"
            loading={loading}
          />
          <StatCard
            title="Approved Leaves"
            value={hasLoaded ? stats.approved : error ? "Unavailable" : stats.approved}
            description={hasLoaded || !error ? "Approved applications" : "Application data could not be loaded"}
            icon={CheckCircle2}
            color="green"
            loading={loading}
          />
          <StatCard
            title="Rejected Leaves"
            value={hasLoaded ? stats.rejected : error ? "Unavailable" : stats.rejected}
            description={hasLoaded || !error ? "Requests not approved" : "Application data could not be loaded"}
            icon={XCircle}
            color="red"
            loading={loading}
          />
        </div>
      </section>

      <section className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 sm:p-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-inset ring-indigo-100">
          <CalendarCheck size={20} />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-indigo-950">Before you apply</h2>
          <p className="mt-1 text-sm leading-5 text-indigo-800">
            Choose the correct dates and include a clear reason. Pending applications can be edited or cancelled.
          </p>
        </div>
      </section>

      <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Leave Application History</h2>
            <p className="mt-1 text-xs text-slate-500">
              Review the details and status of each request.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-indigo-600 transition hover:text-indigo-800"
              >
                Clear filters
              </button>
            )}
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              {filteredLeaves.length} {filteredLeaves.length === 1 ? "request" : "requests"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-b border-slate-100 bg-slate-50/40 p-5 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.5fr)_minmax(160px,1fr)_minmax(180px,1fr)] sm:p-6">
          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Search applications</span>
            <span className="relative block">
              <Search
                size={17}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search reason or leave type..."
                aria-label="Search leave applications"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              />
            </span>
          </label>
          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Status</span>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
              ariaLabel="Filter leave requests by status"
            />
          </label>
          <label className="min-w-0">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Leave type</span>
            <Select
              value={typeFilter}
              onChange={setTypeFilter}
              options={typeOptions}
              ariaLabel="Filter leave requests by type"
            />
          </label>
        </div>

        {loading ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-5 py-12 text-center">
            <RefreshCw size={25} className="animate-spin text-indigo-600" />
            <p className="mt-3 text-sm font-medium text-slate-500">Loading your leave requests...</p>
          </div>
        ) : error && !hasLoaded ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-5 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <AlertCircle size={22} />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-800">Leave requests are unavailable</p>
            <p className="mt-1 max-w-sm text-sm leading-5 text-slate-500">Refresh the page to try loading your applications again.</p>
          </div>
        ) : filteredLeaves.length ? (
          <>
            <div className="grid gap-3 p-4 xl:hidden">
              {filteredLeaves.map((leave) => (
                <article key={leave._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500">Leave type</p>
                      <h3 className="mt-1 font-bold text-slate-900">{humanize(leave.leaveType)}</h3>
                    </div>
                    <StatusBadge status={leave.status} indicator="icon" />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] font-semibold text-slate-500">From</p>
                      <p className="mt-1 text-sm font-semibold text-slate-800">{formatDate(leave.startDate)}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] font-semibold text-slate-500">To</p>
                      <p className="mt-1 text-sm font-semibold text-slate-800">{formatDate(leave.endDate)}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] font-semibold text-slate-500">Duration</p>
                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {leave.totalDays || 0} {leave.totalDays === 1 ? "day" : "days"}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-[11px] font-semibold text-slate-500">Applied on</p>
                      <p className="mt-1 text-sm font-semibold text-slate-800">{formatDate(leave.createdAt)}</p>
                    </div>
                  </div>
                  {leave.reason && (
                    <p className="mt-3 wrap-break-word rounded-lg border border-slate-100 px-3 py-2 text-xs leading-5 text-slate-600">
                      <span className="font-semibold text-slate-700">Reason: </span>{leave.reason}
                    </p>
                  )}
                  {leave.status === "REJECTED" && leave.rejectionReason && (
                    <p className="mt-2 wrap-break-word rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">
                      <span className="font-semibold">Review note: </span>{leave.rejectionReason}
                    </p>
                  )}
                  {leave.status === "PENDING" && (
                    <div className="mt-3 flex justify-center gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => openEditForm(leave)}
                        className="inline-flex items-center gap-1.5 rounded-lg p-2 transition text-amber-600 hover:bg-amber-50"
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmLeave(leave)}
                        className="inline-flex items-center gap-1.5 rounded-lg p-2 transition text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={14} /> Cancel
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <div className="hidden xl:block">
              <table className="w-full table-fixed text-left">
                <thead className="bg-slate-50">
                  <tr className="text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="w-[19%] px-4 py-4 font-semibold">Leave type</th>
                    <th className="w-[23%] px-4 py-4 font-semibold">Duration</th>
                    <th className="w-[10%] px-4 py-4 font-semibold">Days</th>
                    <th className="w-[16%] px-4 py-4 font-semibold">Applied on</th>
                    <th className="w-[16%] px-4 py-4 font-semibold">Status</th>
                    <th className="w-[16%] px-4 py-4 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLeaves.map((leave) => (
                    <tr key={leave._id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-4 align-top">
                        <p className="text-sm font-semibold text-slate-800">{humanize(leave.leaveType)}</p>
                        <p className="mt-1 truncate text-xs text-slate-500" title={leave.reason || ""}>
                          {leave.reason || "No reason provided"}
                        </p>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <p className="text-sm font-medium text-slate-700">{formatDate(leave.startDate)}</p>
                        <p className="mt-1 text-xs text-slate-500">through {formatDate(leave.endDate)}</p>
                      </td>
                      <td className="px-4 py-4 align-top text-sm font-semibold tabular-nums text-slate-800">
                        {leave.totalDays || 0}
                      </td>
                      <td className="px-4 py-4 align-top text-sm text-slate-600">{formatDate(leave.createdAt)}</td>
                      <td className="px-4 py-4 align-top">
                        <StatusBadge status={leave.status} indicator="icon" />
                        {leave.status === "REJECTED" && leave.rejectionReason && (
                          <p className="mt-1 max-w-36 truncate text-xs text-rose-600" title={leave.rejectionReason}>
                            {leave.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 align-top">
                        {leave.status === "PENDING" ? (
                          <div className="flex justify-center gap-2">
                            <IconButton
                              type="button"
                              action="edit"
                              onClick={() => openEditForm(leave)}
                              title="Edit leave request"
                              label={`Edit ${humanize(leave.leaveType)} leave request`}
                              icon={Pencil}
                            />
                            <IconButton
                              type="button"
                              action="delete"
                              onClick={() => setConfirmLeave(leave)}
                              title="Cancel leave request"
                              label={`Cancel ${humanize(leave.leaveType)} leave request`}
                              icon={Trash2}
                            />
                          </div>
                        ) : (
                          <p className="text-right text-xs text-slate-400">No actions</p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              {hasFilters ? <Filter size={25} /> : <CalendarX size={27} />}
            </div>
            <h3 className="mt-4 font-semibold text-slate-800">
              {hasFilters ? "No leave requests match these filters" : "No leave applications yet"}
            </h3>
            <p className="mt-1 max-w-sm text-sm leading-5 text-slate-500">
              {hasFilters
                ? "Try a different search or clear the filters to see all your requests."
                : "Your submitted leave applications will appear here. Start a request whenever you need time away."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Clear filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openApplyForm}
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Plus size={16} /> Apply for Leave
              </button>
            )}
          </div>
        )}

        <PaginationControls
          pagination={pagination}
          itemLabel="leave applications"
          loading={loading}
          onPageChange={setPage}
        />
      </section>

      <ModalShell
        open={showForm}
        onClose={closeForm}
        closeDisabled={submitting}
        eyebrow={editingLeave ? "Update request" : "New request"}
        title={editingLeave ? "Edit leave application" : "Apply for leave"}
        description="Add the dates and details for your leave request."
        size="lg"
        bodyClassName="px-5 py-5 sm:px-6"
        footer={
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeForm}
              disabled={submitting}
              className="min-h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Keep as is
            </button>
            <button
              type="submit"
              form="leave-application-form"
              disabled={submitting}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <RefreshCw size={16} className="animate-spin" /> : <Send size={16} />}
              {submitting ? "Saving..." : editingLeave ? "Save changes" : "Submit request"}
            </button>
          </div>
        }
      >
        <form id="leave-application-form" onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Leave type</span>
            <Select
              value={form.leaveType}
              onChange={(leaveType) => setForm((previous) => ({ ...previous, leaveType }))}
              options={typeOptions.slice(1)}
              ariaLabel="Select leave type"
              buttonClassName="h-12"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Start date</span>
              <DatePicker
                id="leave-start-date"
                name="startDate"
                value={form.startDate}
                onChange={(startDate) =>
                  setForm((previous) => ({ ...previous, startDate }))
                }
                required
                ariaLabel="Leave start date"
                placeholder="Select start date"
                inputClassName="!h-12 !rounded-xl"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">End date</span>
              <DatePicker
                id="leave-end-date"
                name="endDate"
                value={form.endDate}
                min={form.startDate || undefined}
                onChange={(endDate) =>
                  setForm((previous) => ({ ...previous, endDate }))
                }
                required
                ariaLabel="Leave end date"
                placeholder="Select end date"
                inputClassName="!h-12 !rounded-xl"
              />
            </label>
          </div>

          {formDays > 0 && (
            <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-indigo-700">
              <CalendarDays size={20} className="shrink-0" />
              <div>
                <p className="text-sm font-semibold">{formDays} {formDays === 1 ? "day" : "days"}</p>
                <p className="text-xs text-indigo-600">Total requested duration</p>
              </div>
            </div>
          )}

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Reason for leave</span>
            <textarea
              name="reason"
              value={form.reason}
              onChange={handleFormChange}
              rows={4}
              required
              maxLength={500}
              placeholder="Share a short explanation for your request..."
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
            <span className="mt-1 block text-right text-xs text-slate-400">{form.reason.length}/500</span>
          </label>
        </form>
      </ModalShell>

      <ConfirmDialog
        open={Boolean(confirmLeave)}
        title="Cancel leave application?"
        description={
          confirmLeave
            ? `Cancel your ${humanize(confirmLeave.leaveType)} leave request? Its status will be changed to Cancelled.`
            : ""
        }
        onClose={() => !submitting && setConfirmLeave(null)}
        onConfirm={handleCancelLeave}
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        loading={submitting}
        loadingLabel="Cancelling..."
        tone="danger"
        icon={AlertCircle}
      />

      <ToastNotice
        message={toast?.message}
        type={toast?.type || "info"}
        onClose={() => setToast(null)}
      />
    </div>
  );
};

export default MyLeaves;
