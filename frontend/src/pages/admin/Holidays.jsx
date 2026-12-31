import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  X,
  PartyPopper,
  Building2,
  Globe,
  Flag,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import {
  ConfirmDialog,
  Button,
  DatePicker,
  IconButton,
  Select,
  StatCard,
  ToastNotice,
} from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";

// --------------------------------------
// CONSTANTS
// --------------------------------------

const HOLIDAY_TYPES = ["PUBLIC", "NATIONAL", "FESTIVAL", "COMPANY"];
const PAGE_SIZE = 10;

const TYPE_STYLES = {
  PUBLIC: "bg-blue-50 text-blue-700 border-blue-200",
  NATIONAL: "bg-purple-50 text-purple-700 border-purple-200",
  FESTIVAL: "bg-orange-50 text-orange-700 border-orange-200",
  COMPANY: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const TYPE_ICONS = {
  PUBLIC: Globe,
  NATIONAL: Flag,
  FESTIVAL: PartyPopper,
  COMPANY: Building2,
};

// --------------------------------------
// HELPER FUNCTIONS
// --------------------------------------

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getDateOnly = (date) => {
  const d = new Date(date);

  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const getHolidayCategory = (date) => {
  const today = getDateOnly(new Date());
  const holidayDate = getDateOnly(date);

  if (holidayDate.getTime() === today.getTime()) {
    return "TODAY";
  }

  return holidayDate > today ? "UPCOMING" : "PAST";
};

const getInputDate = (date) => {
  if (!date) return "";

  const d = new Date(date);

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getErrorMessage = (error) => {
  return (
    error.response?.data?.message || error.message || "Something went wrong"
  );
};

// --------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------

const TypeBadge = ({ type }) => {
  const Icon = TYPE_ICONS[type] || CalendarDays;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${
        TYPE_STYLES[type] || "bg-slate-100 text-slate-600 border-slate-200"
      }`}
    >
      <Icon size={13} />
      {type || "PUBLIC"}
    </span>
  );
};

const DateBadge = ({ date }) => {
  const category = getHolidayCategory(date);

  const styles = {
    TODAY: "bg-emerald-50 text-emerald-700",
    UPCOMING: "bg-blue-50 text-blue-700",
    PAST: "bg-slate-100 text-slate-500",
  };

  return (
    <span
      className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${styles[category]}`}
    >
      {category === "TODAY"
        ? "Today"
        : category === "UPCOMING"
          ? "Upcoming"
          : "Past"}
    </span>
  );
};

const ActionButton = ({ icon, title, onClick, color, action }) => (
  <IconButton
    type="button"
    icon={icon}
    action={action}
    onClick={onClick}
    title={title}
    label={title}
    className={color}
  />
);

const EmptyState = ({ onReset }) => (
  <div className="p-6 text-center">
    <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center">
      <CalendarDays size={30} className="text-slate-400" />
    </div>

    <h3 className="text-lg font-semibold text-slate-800 mt-4">
      No holidays found
    </h3>

    <p className="text-sm text-slate-500 mt-1">
      Try changing your search or filter.
    </p>

    <button
      onClick={onReset}
      className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700"
    >
      Clear filters
    </button>
  </div>
);

// --------------------------------------
// MAIN COMPONENT
// --------------------------------------

const Holidays = () => {
  const { accessToken } = useAuth();

  const [urlState, setUrlState] = useUrlQueryState({
    search: "",
    type: "ALL",
    date: "ALL",
    sort: "ASC",
    page: 1,
  });
  const { search, page } = urlState;
  const typeFilter = urlState.type;
  const dateFilter = urlState.date;
  const sortOrder = urlState.sort;
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setTypeFilter = (value) => setUrlState("type", value);
  const setDateFilter = (value) => setUrlState("date", value);
  const setSortOrder = (value) => setUrlState({ sort: value, page: 1 });
  const setPage = (value) => setUrlState("page", value);

  const [holidays, setHolidays] = useState([]);
  const [tableHolidays, setTableHolidays] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: PAGE_SIZE,
    totalItems: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [editingHoliday, setEditingHoliday] = useState(null);
  const [selectedHoliday, setSelectedHoliday] = useState(null);
  const [deletingHoliday, setDeletingHoliday] = useState(null);

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const [formData, setFormData] = useState({
    name: "",
    date: "",
    type: "PUBLIC",
    description: "",
  });

  // AUTH HEADERS
  const headers = useMemo(
    () => ({
      Authorization: `Bearer ${accessToken}`,
    }),
    [accessToken],
  );

  // TOAST
  const showMessage = useCallback((message, type = "success") => {
    setToast({ show: true, message, type });

    window.setTimeout(() => {
      setToast((previous) => ({ ...previous, show: false }));
    }, 3500);
  }, []);

  // --------------------------------------
  // FETCH HOLIDAYS
  // --------------------------------------

  const fetchHolidays = useCallback(async () => {
    try {
      setLoading(true);

      const [allResponse, pageResponse] = await Promise.all([
        api.get("/holidays", {
          headers,
          params: { page: 1, limit: 100, view: "stats" },
        }),
        api.get("/holidays", {
          headers,
          params: { page, limit: PAGE_SIZE, view: "list" },
        }),
      ]);

      setHolidays(allResponse.data.holidays || []);
      setTableHolidays(pageResponse.data.holidays || []);
      setPagination(
        pageResponse.data.pagination || {
          currentPage: page,
          limit: PAGE_SIZE,
          totalItems: pageResponse.data.count || 0,
          totalPages: Math.ceil((pageResponse.data.count || 0) / PAGE_SIZE),
        },
      );
    } catch (error) {
      console.error("Fetch holidays error:", error);
      showMessage(getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }, [headers, page, showMessage]);

  useEffect(() => {
    if (!accessToken) return undefined;

    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchHolidays();
    });

    return () => {
      active = false;
    };
  }, [accessToken, fetchHolidays]);

  // --------------------------------------
  // STATISTICS
  // --------------------------------------

  const stats = useMemo(() => {
    const today = getDateOnly(new Date());

    const upcoming = holidays.filter(
      (holiday) => getDateOnly(holiday.date) > today,
    );

    const past = holidays.filter(
      (holiday) => getDateOnly(holiday.date) < today,
    );

    const todayHolidays = holidays.filter(
      (holiday) => getDateOnly(holiday.date).getTime() === today.getTime(),
    );

    const festivals = holidays.filter((holiday) => holiday.type === "FESTIVAL");

    return {
      total: pagination.totalItems || holidays.length,
      upcoming: upcoming.length,
      past: past.length,
      today: todayHolidays.length,
      festivals: festivals.length,
    };
  }, [holidays, pagination.totalItems]);

  // --------------------------------------
  // SEARCH AND FILTER
  // --------------------------------------

  const filteredHolidays = useMemo(() => {
    let result = [...tableHolidays];

    if (search.trim()) {
      const value = search.toLowerCase();

      result = result.filter((holiday) =>
        [holiday.name, holiday.type, holiday.description]
          .filter(Boolean)
          .some((item) => item.toLowerCase().includes(value)),
      );
    }

    if (typeFilter !== "ALL") {
      result = result.filter((holiday) => holiday.type === typeFilter);
    }

    if (dateFilter !== "ALL") {
      result = result.filter(
        (holiday) => getHolidayCategory(holiday.date) === dateFilter,
      );
    }

    result.sort((a, b) => {
      const difference =
        new Date(a.date).getTime() - new Date(b.date).getTime();

      return sortOrder === "ASC" ? difference : -difference;
    });

    return result;
  }, [tableHolidays, search, typeFilter, dateFilter, sortOrder]);

  const totalPages = Math.max(1, pagination.totalPages || 0);
  const currentPage = pagination.currentPage || page;
  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const paginatedHolidays = filteredHolidays;

  // --------------------------------------
  // OPEN ADD MODAL
  // --------------------------------------

  const openAddModal = () => {
    setEditingHoliday(null);

    setFormData({
      name: "",
      date: "",
      type: "PUBLIC",
      description: "",
    });

    setShowModal(true);
  };

  // --------------------------------------
  // OPEN EDIT MODAL
  // --------------------------------------

  const openEditModal = (holiday) => {
    setEditingHoliday(holiday);

    setFormData({
      name: holiday.name || "",
      date: getInputDate(holiday.date),
      type: holiday.type || "PUBLIC",
      description: holiday.description || "",
    });

    setShowModal(true);
  };

  // --------------------------------------
  // FORM INPUT
  // --------------------------------------

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // --------------------------------------
  // CREATE / UPDATE HOLIDAY
  // --------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      showMessage("Please enter holiday name", "error");
      return;
    }

    if (!formData.date) {
      showMessage("Please select holiday date", "error");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: formData.name.trim(),
        date: formData.date,
        type: formData.type,
        description: formData.description.trim(),
      };

      if (editingHoliday) {
        await api.put(`/holidays/${editingHoliday._id}`, payload, { headers });

        showMessage("Holiday updated successfully");
      } else {
        await api.post("/holidays", payload, { headers });

        showMessage("Holiday created successfully");
      }

      setShowModal(false);
      setEditingHoliday(null);

      await fetchHolidays();
    } catch (error) {
      console.error("Save holiday error:", error);
      showMessage(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------
  // DELETE HOLIDAY
  // --------------------------------------

  const openDeleteModal = (holiday) => {
    setDeletingHoliday(holiday);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!deletingHoliday) return;

    try {
      setSaving(true);

      await api.delete(`/holidays/${deletingHoliday._id}`, { headers });

      showMessage("Holiday deactivated successfully");

      setShowDeleteModal(false);
      setDeletingHoliday(null);

      await fetchHolidays();
    } catch (error) {
      console.error("Delete holiday error:", error);
      showMessage(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------
  // VIEW HOLIDAY
  // --------------------------------------

  const handleView = (holiday) => {
    setSelectedHoliday(holiday);
    setShowDetails(true);
  };

  // --------------------------------------
  // RESET FILTERS
  // --------------------------------------

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setDateFilter("ALL");
    setSortOrder("ASC");
    setPage(1);
  };

  // --------------------------------------
  // RENDER
  // --------------------------------------

  return (
    <div className="min-h-screen bg-slate-50 ">
      <ToastNotice
        message={toast.show ? toast.message : ""}
        type={toast.type}
        onClose={() =>
          setToast((previous) => ({
            ...previous,
            show: false,
          }))
        }
      />

      <PageHeader
        className="mb-8"
        eyebrow="Calendar & Events"
        title="Holidays Management"
        description="Manage company holidays and maintain your organization's holiday calendar."
        icon={CalendarDays}
        actions={
          <>
            <PageHeaderAction
              icon={RefreshCw}
              onClick={fetchHolidays}
              loading={loading}
            >
              Refresh
            </PageHeaderAction>
            <PageHeaderAction
              icon={Plus}
              variant="primary"
              onClick={openAddModal}
            >
              Add Holiday
            </PageHeaderAction>
          </>
        }
      />

      {/* STATISTICS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
        <StatCard
          title="Total Holidays"
          value={stats.total}
          description="All active holidays"
          icon={CalendarDays}
          iconStyle="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Upcoming Holidays"
          value={stats.upcoming}
          description="Scheduled holidays ahead"
          icon={CalendarClock}
          iconStyle="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Today's Holidays"
          value={stats.today}
          description="Holidays scheduled today"
          icon={CalendarCheck}
          iconStyle="bg-orange-50 text-orange-600"
        />

        <StatCard
          title="Past Holidays"
          value={stats.past}
          description="Previously scheduled holidays"
          icon={CalendarX}
          iconStyle="bg-purple-50 text-purple-600"
        />
      </div>

      {/* QUICK INFORMATION */}
      {/* <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-5 sm:p-6 mb-8 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-white/15">
            <PartyPopper size={28} />
          </div>

          <div>
            <h2 className="font-bold text-lg">Holiday Calendar Overview</h2>

            <p className="text-sm text-blue-100 mt-1">
              {stats.upcoming} upcoming holidays and {stats.festivals} festival
              holidays are currently scheduled.
            </p>
          </div>
        </div>

        <div className="text-sm font-medium bg-white/15 rounded-xl px-4 py-3">
          {new Date().toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric",
          })}
        </div>
      </div> */}

      {/* HOLIDAYS TABLE CARD */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* TABLE HEADER */}
        <div className="p-5 sm:p-6 border-b border-slate-200">
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Holiday List</h2>

              <p className="text-sm text-slate-500 mt-1">
                View and manage all scheduled holidays.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {/* SEARCH */}
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  placeholder="Search holidays..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="w-full sm:w-60 pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* TYPE FILTER */}
              <Select
                ariaLabel="Filter holidays by type"
                value={typeFilter}
                onChange={(value) => {
                  setTypeFilter(value);
                  setPage(1);
                }}
                className="w-full sm:w-44"
                options={[
                  { value: "ALL", label: "All Types" },
                  ...HOLIDAY_TYPES.map((type) => ({
                    value: type,
                    label: type,
                  })),
                ]}
              />

              {/* DATE FILTER */}
              <Select
                ariaLabel="Filter holidays by date"
                value={dateFilter}
                onChange={(value) => {
                  setDateFilter(value);
                  setPage(1);
                }}
                className="w-full sm:w-40"
                options={[
                  { value: "ALL", label: "All Dates" },
                  { value: "UPCOMING", label: "Upcoming" },
                  { value: "TODAY", label: "Today" },
                  { value: "PAST", label: "Past" },
                ]}
              />
            </div>
          </div>

          {/* RESULT COUNT */}
          <div className="flex items-center justify-between mt-5">
            <p className="text-sm text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-800">
                {filteredHolidays.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-800">
                {holidays.length}
              </span>{" "}
              holidays
            </p>

            <button
              onClick={() => {
                setSortOrder((previous) =>
                  previous === "ASC" ? "DESC" : "ASC",
                );
                setPage(1);
              }}
              className="text-sm text-blue-600 font-semibold hover:text-blue-700"
            >
              Date: {sortOrder === "ASC" ? "Oldest first" : "Newest first"}
            </button>
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Holiday
                </th>

                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Date
                </th>

                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Type
                </th>

                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Category
                </th>

                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Created By
                </th>

                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-6 text-center">
                    <RefreshCw
                      size={25}
                      className="animate-spin text-blue-600 mx-auto"
                    />
                    <p className="text-sm text-slate-500 mt-3">
                      Loading holidays...
                    </p>
                  </td>
                </tr>
              ) : filteredHolidays.length === 0 ? (
                <tr>
                  <td colSpan="6">
                    <EmptyState onReset={resetFilters} />
                  </td>
                </tr>
              ) : (
                paginatedHolidays.map((holiday) => (
                  <tr
                    key={holiday._id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3 justify-center">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {holiday.name}
                          </p>

                          <p className="text-xs text-slate-400 mt-1 max-w-[230px] truncate">
                            {holiday.description || "No description"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-700">
                        {formatDate(holiday.date)}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <TypeBadge type={holiday.type} />
                    </td>

                    <td className="px-6 py-4">
                      <DateBadge date={holiday.date} />
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm text-slate-700">
                        {holiday.createdBy?.fullName || "Admin"}
                      </p>

                      <p className="text-xs text-slate-400 mt-1">
                        {holiday.createdBy?.email || ""}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <ActionButton
                          icon={Eye}
                          action="view"
                          title="View details"
                          onClick={() => handleView(holiday)}
                          color="text-blue-600 hover:bg-blue-50"
                        />

                        <ActionButton
                          icon={Pencil}
                          action="edit"
                          title="Edit holiday"
                          onClick={() => openEditModal(holiday)}
                          color="text-amber-600 hover:bg-amber-50"
                        />

                        <ActionButton
                          icon={Trash2}
                          action="delete"
                          title="Delete holiday"
                          onClick={() => openDeleteModal(holiday)}
                          color="text-red-600 hover:bg-red-50"
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && pagination.totalItems > PAGE_SIZE && (
          <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-6 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-500">
              Showing {startIndex + 1}–
              {Math.min(startIndex + PAGE_SIZE, pagination.totalItems)} of{" "}
              {pagination.totalItems} holidays
            </p>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Previous holidays page"
                title="Previous page"
                variant="secondary"
                size="icon"
                icon={ChevronLeft}
              />

              <span className="text-sm text-slate-600">
                Page {currentPage} of {totalPages}
              </span>

              <Button
                type="button"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Next holidays page"
                title="Next page"
                variant="secondary"
                size="icon"
                icon={ChevronRight}
              />
            </div>
          </div>
        )}
      </div>

      {/* ---------------------------------- */}
      {/* ADD / EDIT MODAL */}
      {/* ---------------------------------- */}

      {showModal && (
        <div className="payroll-modal-backdrop fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingHoliday ? "Edit Holiday" : "Add New Holiday"}
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  {editingHoliday
                    ? "Update holiday information."
                    : "Add a new holiday to your company calendar."}
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* HOLIDAY NAME */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Holiday Name <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Republic Day"
                  maxLength={100}
                  required
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* DATE AND TYPE */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Holiday Date <span className="text-red-500">*</span>
                  </label>

                  <DatePicker
                    id="holiday-date"
                    name="date"
                    value={formData.date}
                    onChange={(date) =>
                      setFormData((previous) => ({ ...previous, date }))
                    }
                    required
                    ariaLabel="Holiday date"
                    placeholder="Select holiday date"
                    inputClassName="!h-12 !rounded-xl !pl-10 !pr-10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Holiday Type
                  </label>

                  <Select
                    name="type"
                    ariaLabel="Holiday type"
                    value={formData.type}
                    onChange={(type) =>
                      setFormData((previous) => ({ ...previous, type }))
                    }
                    options={HOLIDAY_TYPES.map((type) => ({
                      value: type,
                      label: type,
                    }))}
                  />
                </div>
              </div>

              {/* DESCRIPTION */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Description
                </label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Enter additional holiday details..."
                  rows={4}
                  maxLength={500}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />

                <p className="text-xs text-slate-400 text-right mt-1">
                  {formData.description.length}/500
                </p>
              </div>

              {/* ACTIONS */}
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold disabled:opacity-60 flex items-center gap-2"
                >
                  {saving && <RefreshCw size={16} className="animate-spin" />}

                  {editingHoliday ? "Save Changes" : "Create Holiday"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------- */}
      {/* VIEW DETAILS MODAL */}
      {/* ---------------------------------- */}

      {showDetails && selectedHoliday && (
        <div className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-5">
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">
                  Company Calendar
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                  Holiday Details
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Company calendar information
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                aria-label="Close holiday details"
                className="rounded-full bg-slate-50 p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                  <CalendarDays size={21} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {selectedHoliday.name}
                  </p>
                </div>
                <TypeBadge type={selectedHoliday.type} />
              </div>

              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 px-3.5 py-3">
                  <dt className="text-xs font-medium text-slate-500">
                    Holiday Date
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-800">
                    {formatDate(selectedHoliday.date)}
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-200 px-3.5 py-3">
                  <dt className="text-xs font-medium text-slate-500">
                    Date Category
                  </dt>
                  <dd className="mt-1">
                    <DateBadge date={selectedHoliday.date} />
                  </dd>
                </div>
              </dl>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Description
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {selectedHoliday.description || "No description available."}
                </p>
              </section>

              <section className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                <p className="text-xs font-medium text-slate-500">Created By</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {selectedHoliday.createdBy?.fullName || "Admin"}
                </p>
                {selectedHoliday.createdBy?.email && (
                  <p className="mt-0.5 break-all text-xs text-slate-500">
                    {selectedHoliday.createdBy.email}
                  </p>
                )}
              </section>
            </div>

            <div className="flex justify-end border-t border-slate-100 bg-white px-5 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showDeleteModal && Boolean(deletingHoliday)}
        title="Deactivate holiday?"
        description={
          deletingHoliday && (
            <>
              <span className="font-semibold text-slate-800">
                {deletingHoliday.name}
              </span>{" "}
              will no longer appear in the active holiday list.
            </>
          )
        }
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingHoliday(null);
        }}
        onConfirm={handleDelete}
        confirmLabel="Deactivate holiday"
        loading={saving}
        loadingLabel="Deactivating..."
      />
    </div>
  );
};

export default Holidays;
