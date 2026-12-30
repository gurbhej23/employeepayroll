import { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  Search,
  RefreshCw,
  Eye,
  X,
  Pencil,
  CalendarCheck,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import { getAttendanceMetrics } from "../../utils/attendanceMetrics";
import {
  dateTimeInputToIso,
  formatDateTimeInput,
  formatStoredDate,
  getDateKeyInTimezone,
  getStoredDateKey,
  formatTimeInTimezone,
} from "../../utils/attendanceTimezone";
import {
  Button,
  Card,
  DataTable,
  DatePicker,
  DateTimePicker,
  Input,
  MonthPicker,
  Notice,
  Select,
  StatCard,
  Textarea, 
  PaginationControls,
} from "../../components/ui";
import IconButton from "../../components/ui/IconButton";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";
import EmployeeAvatar from "../../components/EmployeeAvatar";

const isLateAttendance = (record) =>
  Boolean(
    record?.isLate ||
      record?.status === "LATE" ||
      Number(record?.lateMinutes || 0) > 0,
  );

const getAttendanceStatusDisplay = (record) => {
  const isLate = isLateAttendance(record);
  const status =
    record?.status === "PRESENT" && isLate
      ? "LATE"
      : record?.status || "UNKNOWN";

  return {
    status,
    isLate,
    label:
      status === "LATE" && Number(record?.lateMinutes) > 0
        ? `LATE · ${record.lateMinutes} min`
        : status.replaceAll("_", " "),
  };
};

const getAttendanceEmployee = (record) => {
  const attendanceEmployee = record?.employeeId;
  if (attendanceEmployee?.personalInfo || attendanceEmployee?.employmentInfo) {
    return attendanceEmployee;
  }

  const markedByEmployee = record?.markedBy?.employeeId;
  return markedByEmployee?.personalInfo || markedByEmployee?.employmentInfo
    ? markedByEmployee
    : attendanceEmployee;
};

const getAttendanceEmployeeName = (record) => {
  const personalInfo = getAttendanceEmployee(record)?.personalInfo;
  const employeeName = [personalInfo?.firstName, personalInfo?.lastName]
    .filter(Boolean)
    .join(" ");

  return (
    employeeName ||
    record?.markedBy?.fullName ||
    record?.markedBy?.email ||
    "Unknown Employee"
  );
};

const getAttendanceEmployeeCode = (record) =>
  getAttendanceEmployee(record)?.employmentInfo?.employeeCode || "--";

const requestAttendanceRecords = async (accessToken, filters = {}) => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== "" && value != null),
  );
  const response = await api.get("/attendance/all-attendance", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    params: { ...params, view: "list" },
  });

  return response.data;
};

const Attendance = () => {
  const { accessToken } = useAuth();
  const [urlState, setUrlState] = useUrlQueryState({
    page: 1,
    search: "",
    date: "",
    month: "",
    department: "ALL",
    status: "ALL",
  });
  const { page, search } = urlState;
  const selectedDate = urlState.date;
  const selectedMonth = urlState.month;
  const selectedDepartment = urlState.department;
  const selectedStatus = urlState.status;
  const setPage = (value) => setUrlState("page", value);
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setSelectedDate = (value) => setUrlState({ date: value, page: 1 });
  const setSelectedMonth = (value) => setUrlState({ month: value, page: 1 });
  const setSelectedDepartment = (value) => setUrlState({ department: value, page: 1 });
  const setSelectedStatus = (value) => setUrlState({ status: value, page: 1 });

  const [attendance, setAttendance] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [departments, setDepartments] = useState([]);
  const [timezone, setTimezone] = useState("Asia/Kolkata");

  const [selectedAttendance, setSelectedAttendance] = useState(null);

  const [showEditModal, setShowEditModal] = useState(false);

  const [editForm, setEditForm] = useState({
    checkIn: "",
    checkOut: "",
    status: "PRESENT",
    isLate: false,
    isLateChanged: false,
    lateMinutes: 0,
    lateMinutesChanged: false,
    remarks: "",
  });

  // Fetch Attendance
  const fetchAttendance = async () => {
    try {
      const records = await requestAttendanceRecords(accessToken, {
        date: selectedDate,
        month: selectedDate ? "" : selectedMonth,
        departmentId: selectedDepartment === "ALL" ? "" : selectedDepartment,
        status: selectedStatus === "ALL" ? "" : selectedStatus,
        page,
        limit: 10,
      });
      setAttendance(records.attendance || []);
      setPagination(records.pagination || { currentPage: page, limit: 10, totalItems: records.count || 0, totalPages: Math.ceil((records.count || 0) / 10) });
      setError("");
    } catch (error) {
      console.error("Attendance Error:", error);

      setError(
        error.response?.data?.message || "Failed to load attendance records",
      );
    } finally {
      setLoading(false);
    }
  };

  const refreshAttendance = () => {
    setLoading(true);
    setError("");
    return fetchAttendance();
  };

  useEffect(() => {
    if (!accessToken) return;

    let active = true;

    Promise.all([
      requestAttendanceRecords(accessToken, {
        date: selectedDate,
        month: selectedDate ? "" : selectedMonth,
        departmentId: selectedDepartment === "ALL" ? "" : selectedDepartment,
        status: selectedStatus === "ALL" ? "" : selectedStatus,
        page,
        limit: 10,
      }),
      api.get("/departments?limit=100&view=list", {
        headers: { Authorization: `Bearer ${accessToken}` },
      }).catch(() => ({ data: { departments: [] } })),
      api.get("/attendance/policy", {
        headers: { Authorization: `Bearer ${accessToken}` },
      }).catch(() => ({ data: { policy: null } })),
    ])
      .then((records) => {
        if (!active) return;
        setAttendance(records[0].attendance || []);
        setPagination(records[0].pagination || { currentPage: page, limit: 10, totalItems: records[0].count || 0, totalPages: Math.ceil((records[0].count || 0) / 10) });
        setDepartments(records[1].data.departments || []);
        setTimezone(records[2].data.policy?.timezone || "Asia/Kolkata");
        setError("");
      })
      .catch((error) => {
        if (!active) return;
        console.error("Attendance Error:", error);
        setError(
          error.response?.data?.message || "Failed to load attendance records",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, selectedDate, selectedMonth, selectedDepartment, selectedStatus, page]);

  const openEditModal = (record) => {
    setSelectedAttendance(record);

    setEditForm({
      checkIn: formatDateTimeInput(record.checkIn, timezone),
      checkOut: formatDateTimeInput(record.checkOut, timezone),
      status: record.status === "LATE" ? "PRESENT" : record.status || "PRESENT",
      isLate: Boolean(record.isLate) || record.status === "LATE",
      isLateChanged: false,
      lateMinutes: record.lateMinutes || 0,
      lateMinutesChanged: false,
      remarks: record.remarks || "",
    });

    setShowEditModal(true);
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setSelectedAttendance(null);
  };

  const handleUpdateAttendance = async (e) => {
    e.preventDefault();

    try {
      const payload = {
        checkIn: dateTimeInputToIso(editForm.checkIn, timezone),
        checkOut: dateTimeInputToIso(editForm.checkOut, timezone),
        status: editForm.status,
        isLate: editForm.isLateChanged ? editForm.isLate : undefined,
        lateMinutes: editForm.lateMinutesChanged
          ? Number(editForm.lateMinutes)
          : undefined,
        remarks: editForm.remarks,
      };

      await api.put(`/attendance/${selectedAttendance._id}`, payload, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      setShowEditModal(false);
      setSelectedAttendance(null);

      await refreshAttendance();
    } catch (error) {
      console.error("Update Attendance Error:", error);

      setError(error.response?.data?.message || "Failed to update attendance");
    }
  };

  // Format Time
  const formatTime = (date) => {
    return formatTimeInTimezone(date, timezone);
  };

  // Format Date
  const formatDate = (date) => {
    return formatStoredDate(date);
  };

  // Get Date in India
  const getIndiaDate = (date) => {
    if (!date) return "";
    return date instanceof Date || typeof date === "number"
      ? getDateKeyInTimezone(date, timezone)
      : getStoredDateKey(date);
  };

  // Search and Filter
  const filteredAttendance = attendance.filter((record) => {
    const employee = getAttendanceEmployee(record);
    const fullName = getAttendanceEmployeeName(record);

    const employeeCode = employee?.employmentInfo?.employeeCode || "";

    const searchMatch =
      fullName.toLowerCase().includes(search.toLowerCase()) ||
      employeeCode.toLowerCase().includes(search.toLowerCase());

    const recordDate = getIndiaDate(record.attendanceDate);

    const dateMatch = !selectedDate || recordDate === selectedDate;

    const statusMatch =
      selectedStatus === "ALL" ||
      (selectedStatus === "LATE"
        ? isLateAttendance(record)
        : record.status === selectedStatus);

    const monthMatch =
      !selectedMonth || recordDate.startsWith(selectedMonth);

    const recordDepartment =
      employee?.employmentInfo?.departmentId?._id ||
      employee?.employmentInfo?.departmentId ||
      "";
    const departmentMatch =
      selectedDepartment === "ALL" || recordDepartment === selectedDepartment;

    return searchMatch && dateMatch && monthMatch && statusMatch && departmentMatch;
  });

  // Today's Records
  const today = getIndiaDate(new Date());

  const todayRecords = attendance.filter(
    (record) => getIndiaDate(record.attendanceDate) === today,
  );

  // Statistics
  const totalEmployees = new Set(
    attendance
      .map(
        (record) =>
          getAttendanceEmployee(record)?._id ||
          record.employeeId ||
          record.markedBy?._id,
      )
      .filter(Boolean),
  ).size;

  const presentToday = todayRecords.filter((record) =>
    ["PRESENT", "LATE", "HALF_DAY"].includes(record.status),
  ).length;

  const absentToday = todayRecords.filter(
    (record) => record.status === "ABSENT",
  ).length;

  const lateToday = todayRecords.filter(isLateAttendance).length;

  const stats = [
    {
      title: "Employees Recorded",
      value: totalEmployees,
      description: "Employees with attendance records",
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Present Today",
      value: presentToday,
      description: "Present, late or half-day",
      icon: UserCheck,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      title: "Absent Today",
      value: absentToday,
      description: "Marked absent",
      icon: UserX,
      color: "text-red-600",
      bg: "bg-red-50",
    },
    {
      title: "Late Arrivals",
      value: lateToday,
      description: "Late employees today",
      icon: Clock,
      color: "text-orange-600",
      bg: "bg-orange-50",
    },
  ];

  const selectedAttendanceStatus = getAttendanceStatusDisplay(selectedAttendance);
  const selectedAttendanceEmployee = getAttendanceEmployee(selectedAttendance);

  // Status Styling
  const getStatusStyle = (status) => {
    const styles = {
      PRESENT: "bg-green-100 text-green-700",
      ABSENT: "bg-red-100 text-red-700",
      LATE: "bg-orange-100 text-orange-700",
      HALF_DAY: "bg-yellow-100 text-yellow-700",
      ON_LEAVE: "bg-blue-100 text-blue-700",
      HOLIDAY: "bg-purple-100 text-purple-700",
    };

    return styles[status] || "bg-gray-100 text-gray-700";
  };

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        eyebrow="Time & Attendance"
        title="Attendance Management"
        description="Monitor and manage employee attendance records."
        icon={CalendarCheck}
        actions={
          <PageHeaderAction
            icon={RefreshCw}
            onClick={refreshAttendance}
            loading={loading}
            aria-label="Refresh attendance records"
          >
            Refresh
          </PageHeaderAction>
        }
      />

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <StatCard
            key={item.title}
            title={item.title}
            value={item.value}
            description={item.description}
            icon={item.icon}
            iconBg={item.bg}
            color={item.color}
            descriptionClassName={item.color}
            className="p-4"
          />
        ))}
      </div>

      {/* Attendance Records */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Attendance Records
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              View and filter employee attendance.
            </p>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium tabular-nums text-slate-600">
            {filteredAttendance.length} shown
          </span>
        </div>

        {/* Filters */}
        <div className="grid min-w-0 grid-cols-1 gap-2.5 border-b border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-5">
          {/* Search */}
          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <Input
              aria-label="Search employee name or ID"
              type="text"
              placeholder="Search employee name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 min-h-10 w-full min-w-0 py-2 pl-10 pr-4"
            />
          </div>

          {/* Date Filter */}
          <div className="relative min-w-0">
            <DatePicker
              id="attendance-date-filter"
              value={selectedDate}
              onChange={(value) => {
                setSelectedDate(value);
                if (value) setSelectedMonth("");
              }}
              ariaLabel="Filter attendance by date"
              placeholder="Select date"
            />
          </div>

          <MonthPicker
            ariaLabel="Filter attendance by month"
            value={selectedMonth}
            onChange={(month) => {
              setSelectedMonth(month);
              if (month) setSelectedDate("");
            }}
            placeholder="Select month"
            inputClassName="!h-11 !min-h-11 !pl-10 !pr-10"
          />

          <Select
            ariaLabel="Filter attendance by department"
            value={selectedDepartment}
            onChange={setSelectedDepartment}
            searchable
            placeholder="All departments"
            options={[
              { value: "ALL", label: "All departments" },
              ...departments.map((department) => ({
                value: department._id,
                label: department.departmentName,
              })),
            ]}
          />

          {/* Status Filter */}
          <Select
            ariaLabel="Filter attendance by status"
            value={selectedStatus}
            onChange={setSelectedStatus}
            placeholder="All Status"
            searchable={false}
            className="w-full min-w-0"
            options={[
              { value: "ALL", label: "All Status" },
              { value: "PRESENT", label: "Present" },
              { value: "ABSENT", label: "Absent" },
              { value: "LATE", label: "Late" },
              { value: "HALF_DAY", label: "Half Day" },
              { value: "ON_LEAVE", label: "On Leave" },
              { value: "HOLIDAY", label: "Holiday" },
            ]}
          />
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-sm text-slate-500">
            <RefreshCw size={22} className="animate-spin text-blue-600" />
            <span>Loading attendance records...</span>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="m-4 text-center sm:m-5">
            <Notice type="error" className="mb-3 text-left">{error}</Notice>

            <Button variant="secondary"
              onClick={refreshAttendance}
            >
              Try Again
            </Button>
          </div>
        )}

        {/* Table */}
        {!loading && !error && (
          <DataTable minWidth="min-w-[800px]" className="table-fixed text-[13px]">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="w-[9%] whitespace-nowrap px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wide">
                    Code
                  </th>
                  <th className="w-[14%] whitespace-nowrap px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wide">
                    Employee
                  </th>
                  <th className="w-[10%] whitespace-nowrap px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wide">
                    Date
                  </th>
                  <th className="w-[9%] whitespace-nowrap px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wide">
                    Check In
                  </th>
                  <th className="w-[9%] whitespace-nowrap px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wide">
                    Check Out
                  </th>
                  <th className="w-[13%] whitespace-nowrap px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wide">
                    Working Hours
                  </th>
                  <th className="w-[9%] whitespace-nowrap px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wide">
                    Overtime
                  </th>
                  <th className="w-[10%] whitespace-nowrap px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wide">
                    Status
                  </th>
                  <th className="w-[10%] whitespace-nowrap px-2 py-3 text-center text-[11px] font-semibold uppercase tracking-wide">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredAttendance.length > 0 ? (
                  filteredAttendance.map((record) => {
                    const employee = getAttendanceEmployee(record);
                    const metrics = getAttendanceMetrics(record);
                    const fullName = getAttendanceEmployeeName(record);
                    const { status: displayStatus, label: displayStatusLabel, isLate } =
                      getAttendanceStatusDisplay(record);

                    return (
                      <tr
                        key={record._id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-2 py-3 text-center">
                          <p className="inline-flex rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold tabular-nums text-slate-600">
                            {getAttendanceEmployeeCode(record)}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-left">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <EmployeeAvatar
                              employee={employee}
                              name={fullName}
                              className="h-9 w-9 rounded-full text-xs"
                            />
                            <p className="truncate font-semibold text-slate-800">
                              {fullName}
                            </p>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-2 py-3 text-center tabular-nums text-slate-600">
                          {formatDate(record.attendanceDate)}
                        </td>

                        <td className="whitespace-nowrap px-2 py-3 text-center tabular-nums text-slate-600">
                          {formatTime(record.checkIn)}
                        </td>

                        <td className="whitespace-nowrap px-2 py-3 text-center tabular-nums text-slate-600">
                          {formatTime(record.checkOut)}
                        </td>

                        <td className="whitespace-nowrap px-2 py-3 text-center font-medium tabular-nums text-slate-700">
                          {metrics.workingHours} hrs
                        </td>

                        <td className="whitespace-nowrap px-2 py-3 text-center font-medium tabular-nums text-slate-700">
                          {metrics.overtimeHours} hrs
                        </td>

                        <td className="whitespace-nowrap px-2 py-3 text-center flex flex-col items-center gap-2">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(displayStatus)}`}
                          >
                            {displayStatusLabel}
                          </span>
                          {isLate && displayStatus !== "LATE" && (
                              <span className="inline-flex whitespace-nowrap rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-700">
                                Late · {record.lateMinutes || 0} min
                              </span>
                            )}
                        </td>

                        {/* Action */}
                        <td className="whitespace-nowrap px-2 py-2.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <IconButton
                              action="view"
                              title="View attendance"
                              aria-label={`View attendance for ${fullName || "employee"}`}
                              onClick={() => setSelectedAttendance(record)}
                              variant="ghost"
                            >
                              <Eye size={16} />
                            </IconButton>

                            <IconButton
                              action="edit"
                              title="Edit attendance"
                              aria-label={`Edit attendance for ${fullName || "employee"}`}
                              onClick={() => openEditModal(record)}
                              variant="ghost"
                            >
                              <Pencil size={16} />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="9" className="px-4 py-14 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                          <Users size={22} />
                        </div>
                        <p className="mt-3 text-sm font-semibold text-slate-800">
                          No attendance records found
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Try changing the search, date, or status filter.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
          </DataTable>
        )}

        {/* Footer */}
        {!loading && !error && (
          <PaginationControls
            pagination={pagination}
            itemLabel="attendance records"
            loading={loading}
            onPageChange={setPage}
          />
        )}
      </Card>

      {/* Attendance Details Modal */}
      {selectedAttendance && !showEditModal && (
        <div
          className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setSelectedAttendance(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="attendance-details-title"
            className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/70 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h2
                  id="attendance-details-title"
                  className="text-lg font-semibold tracking-tight text-slate-900"
                >
                  Attendance Details
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Employee attendance information
                </p>
              </div>

              <IconButton
                type="button"
                onClick={() => setSelectedAttendance(null)}
                aria-label="Close attendance details"
                variant="ghost"
                className="ml-4 h-9 w-9 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X size={20} />
              </IconButton>
            </div>

            {/* Modal Body */}
            <div className="min-h-0 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <EmployeeAvatar
                    employee={getAttendanceEmployee(selectedAttendance)}
                    name={getAttendanceEmployeeName(selectedAttendance)}
                    className="h-11 w-11 rounded-xl text-sm"
                    fallbackClassName="bg-blue-100 text-blue-700"
                  />

                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">
                      Employee
                    </p>
                    <p className="mt-0.5 truncate text-base font-semibold text-slate-900">
                      {getAttendanceEmployeeName(selectedAttendance)}
                    </p>
                  </div>
                </div>

                <div className="pl-14 sm:pl-0 sm:text-right">
                  <p className="text-xs font-medium text-slate-500">
                    Employee Code
                  </p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-800">
                    {getAttendanceEmployeeCode(selectedAttendance)}
                  </p>
                </div>
              </div>

              <section>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Attendance timing
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[
                    [
                      "Attendance Date",
                      formatDate(selectedAttendance.attendanceDate),
                    ],
                    ["Check In", formatTime(selectedAttendance.checkIn)],
                    ["Check Out", formatTime(selectedAttendance.checkOut)],
                    [
                      "Working Hours",
                      `${getAttendanceMetrics(selectedAttendance).workingHours} hrs`,
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-3"
                    >
                      <p className="text-xs font-medium text-slate-500">
                        {label}
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Additional time
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {[
                    [
                      "Overtime",
                      `${getAttendanceMetrics(selectedAttendance).overtimeHours} hrs`,
                    ],
                    [
                      "Late Minutes",
                      `${selectedAttendance.lateMinutes ?? 0} min`,
                    ],
                    [
                      "Early Leave",
                      `${selectedAttendance.earlyLeaveMinutes ?? 0} min`,
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-3"
                    >
                      <p className="text-xs font-medium text-slate-500">
                        {label}
                      </p>
                      <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 px-3.5 py-3">
                  <p className="text-xs font-medium text-slate-500">
                    Attendance Status
                  </p>
                  <span
                    className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(selectedAttendanceStatus.status)}`}
                  >
                    {selectedAttendanceStatus.label}
                  </span>
                  {selectedAttendanceStatus.isLate &&
                    selectedAttendanceStatus.status !== "LATE" && (
                      <span className="ml-2 inline-flex rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">
                        Late · {selectedAttendance.lateMinutes || 0} min
                      </span>
                    )}
                </div>

                <div className="rounded-xl border border-slate-200 px-3.5 py-3">
                  <p className="text-xs font-medium text-slate-500">
                    Attendance Source
                  </p>
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    {selectedAttendance.attendanceSource || "--"}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
                <p className="text-xs font-medium text-slate-500">Remarks</p>
                <p className="mt-1.5 whitespace-pre-wrap wrap-break-words text-sm font-medium text-slate-800">
                  {selectedAttendance.remarks || "No remarks"}
                </p>
              </div>

              {selectedAttendance.correctionHistory?.length > 0 && (
                <section className="rounded-xl border border-slate-200 p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Correction history
                  </h3>
                  <div className="mt-3 space-y-3">
                    {[...selectedAttendance.correctionHistory]
                      .reverse()
                      .map((correction, index) => (
                        <div
                          key={`${correction.changedAt || index}-${index}`}
                          className="border-l-2 border-blue-200 pl-3"
                        >
                          <p className="text-xs font-semibold text-slate-700">
                            {correction.changedBy?.fullName || "Admin / HR"}
                            {correction.changedAt && (
                              <span className="ml-2 font-normal text-slate-400">
                                {new Date(correction.changedAt).toLocaleString(
                                  "en-IN",
                                  { timeZone: "Asia/Kolkata" },
                                )}
                              </span>
                            )}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                            {correction.reason}
                          </p>
                        </div>
                      ))}
                  </div>
                </section>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end border-t border-slate-200 bg-white px-5 py-4 sm:px-6">
              <Button
                type="button"
                onClick={() => setSelectedAttendance(null)}
                variant="secondary"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && selectedAttendance && (
        <div
          className="payroll-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-5"
          onClick={closeEditModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-attendance-title"
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <CalendarCheck size={21} />
                </div>
                <div className="min-w-0">
                  <h2
                    id="edit-attendance-title"
                    className="text-lg font-bold tracking-tight text-slate-900"
                  >
                    Edit Attendance
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Update shift times, status, or remarks.
                  </p>
                </div>
              </div>

              <IconButton
                type="button"
                onClick={closeEditModal}
                aria-label="Close edit attendance"
                variant="ghost"
                className="ml-2 h-9 w-9 shrink-0 rounded-full bg-slate-50 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X size={20} />
              </IconButton>
            </div>

            <form
              onSubmit={handleUpdateAttendance}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
                <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white shadow-sm">
                      {[
                        selectedAttendanceEmployee?.personalInfo?.firstName?.[0],
                        selectedAttendanceEmployee?.personalInfo?.lastName?.[0],
                      ]
                        .filter(Boolean)
                        .join("") || "EM"}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {getAttendanceEmployeeName(selectedAttendance)}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        <span className="mr-2 rounded-full bg-slate-200 px-2 py-0.5 font-medium text-slate-700">
                          {getAttendanceEmployeeCode(selectedAttendance)}
                        </span>
                        {selectedAttendanceEmployee?.employmentInfo?.designation || "Employee"}
                      </p>
                    </div>
                  </div>
                  <span className="ml-14 rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-600 sm:ml-auto">
                    {formatDate(selectedAttendance.attendanceDate)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Check In <span className="text-rose-600">*</span>
                    </label>
                    <DateTimePicker
                      value={editForm.checkIn}
                      onChange={(checkIn) =>
                        setEditForm({ ...editForm, checkIn })
                      }
                      ariaLabel="Check in date and time"
                      placeholder="Select date and time"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Check Out
                    </label>
                    <DateTimePicker
                      value={editForm.checkOut}
                      onChange={(checkOut) =>
                        setEditForm({ ...editForm, checkOut })
                      }
                      ariaLabel="Check out date and time"
                      placeholder="Select date and time"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[minmax(0,1.35fr)_auto_minmax(0,0.8fr)]">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Attendance Status <span className="text-rose-600">*</span>
                    </label>
                    <Select
                      ariaLabel="Attendance status"
                      value={editForm.status}
                      onChange={(status) => setEditForm({ ...editForm, status })}
                      searchable={false}
                      options={[
                        { value: "PRESENT", label: "Present" },
                        { value: "ABSENT", label: "Absent" },
                        { value: "HALF_DAY", label: "Half Day" },
                        { value: "ON_LEAVE", label: "On Leave" },
                        { value: "HOLIDAY", label: "Holiday" },
                      ]}
                    />
                  </div>

                  <label className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={editForm.isLate}
                      onChange={(event) =>
                        setEditForm({
                          ...editForm,
                          isLate: event.target.checked,
                          isLateChanged: true,
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="whitespace-nowrap">Mark as late</span>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Late Minutes
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      disabled={!editForm.isLate}
                      value={editForm.lateMinutes}
                      onChange={(event) =>
                        setEditForm({
                          ...editForm,
                          lateMinutes: event.target.value,
                          lateMinutesChanged: true,
                        })
                      }
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-400"
                    />
                  </label>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Correction remarks <span className="text-rose-600">*</span>
                  </label>
                  <Textarea
                    rows="3"
                    required
                    value={editForm.remarks}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        remarks: e.target.value,
                      })
                    }
                    placeholder="Enter remarks..."
                  />
                  <p className="mt-1.5 text-xs text-slate-400">
                    Provide a valid reason for updating attendance.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 bg-white px-5 py-3 sm:px-6">
                <Button
                  type="button"
                  onClick={closeEditModal}
                  variant="secondary"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                >
                  Update Attendance
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;
