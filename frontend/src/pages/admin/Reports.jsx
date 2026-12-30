import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  CalendarCheck,
  Wallet,
  Clock,
  Download,
  RefreshCw,
  Search,
  FileBarChart,
  TrendingUp,
  Building2,
  Filter,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  Label,
  LabelList,
} from "recharts";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useUrlQueryState from "../../hooks/useUrlQueryState";
import {
  Button,
  Card,
  DatePicker,
  Notice,
  Select,
  StatCard,
  StatusBadge,
  ToastNotice,
  PaginationControls,
} from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";
import EmployeeAvatar from "../../components/EmployeeAvatar";

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

const COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
];

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value || 0));

const getEmployeeName = (employee) => {
  const personal = employee?.personalInfo;

  if (!personal) return "Unknown Employee";

  return [personal.firstName, personal.middleName, personal.lastName]
    .filter(Boolean)
    .join(" ");
};

const getEmployeeCode = (employee) =>
  employee?.employmentInfo?.employeeCode || "-";

const getDepartment = (employee) => {
  const department = employee?.employmentInfo?.departmentId;

  if (!department) return "Unassigned";

  return (
    department.departmentName ||
    department.name ||
    department.code ||
    "Unassigned"
  );
};

const getMonthName = (month) =>
  new Date(2000, Number(month) - 1, 1).toLocaleString("en-IN", {
    month: "short",
  });

const downloadCSV = (filename, rows) => {
  if (!rows || !rows.length) return;

  const headers = Object.keys(rows[0]);

  const escapeCSV = (value) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) =>
      headers.map((header) => escapeCSV(row[header])).join(","),
    ),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
};

// Reusable section heading
const SectionHeading = ({ title, description, action }) => (
  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
    <div>
      <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      <p className="mt-1 text-sm text-gray-500">{description}</p>
    </div>

    {action}
  </div>
);

// Chart container
const ChartCard = ({ title, subtitle, children, height = "h-64", className = "" }) => (
  <Card className={`p-4 ${className}`}>
    <div className="mb-3">
      <h3 className="font-bold text-gray-900">{title}</h3>
      {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
    </div>

    <div className={`${height} w-full`}>{children}</div>
  </Card>
);

// Table wrapper
const TableWrapper = ({ headers, children }) => (
  <div className="overflow-x-auto rounded-xl border border-gray-100">
    <table className="w-full min-w-[700px] text-left text-sm">
      <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
        <tr>
          {headers.map((header) => (
            <th key={header} className="px-5 py-4 font-semibold">
              {header}
            </th>
          ))}
        </tr>
      </thead>

      <tbody className="divide-y divide-gray-100">{children}</tbody>
    </table>
  </div>
);

const EmptyTable = ({ colSpan }) => (
  <tr>
    <td colSpan={colSpan} className="px-5 py-12 text-center text-gray-500">
      <FileBarChart className="mx-auto mb-2 text-gray-300" size={30} />
      No records found.
    </td>
  </tr>
);

const Reports = () => {
  const { accessToken } = useAuth();

  const currentDate = new Date();

  const [urlState, setUrlState] = useUrlQueryState({
    tab: "overview",
    page: 1,
    startDate: "",
    endDate: "",
    month: currentDate.getMonth() + 1,
    year: currentDate.getFullYear(),
    search: "",
    employeeStatus: "ALL",
    attendanceStatus: "ALL",
    leaveStatus: "ALL",
    payrollStatus: "ALL",
  });
  const { page, search, startDate, endDate } = urlState;
  const activeTab = urlState.tab;
  const selectedMonth = urlState.month;
  const selectedYear = urlState.year;
  const employeeStatus = urlState.employeeStatus;
  const attendanceStatus = urlState.attendanceStatus;
  const leaveStatus = urlState.leaveStatus;
  const payrollStatus = urlState.payrollStatus;
  const setActiveTab = (value) => setUrlState({ tab: value, page: 1 });
  const setPage = (value) => setUrlState("page", value);
  const setStartDate = (value) => setUrlState({ startDate: value, page: 1 });
  const setEndDate = (value) => setUrlState({ endDate: value, page: 1 });
  const setSelectedMonth = (value) => setUrlState({ month: value, page: 1 });
  const setSelectedYear = (value) => setUrlState({ year: value, page: 1 });
  const setSearch = (value) => setUrlState({ search: value, page: 1 });
  const setEmployeeStatus = (value) => setUrlState({ employeeStatus: value, page: 1 });
  const setAttendanceStatus = (value) => setUrlState({ attendanceStatus: value, page: 1 });
  const setLeaveStatus = (value) => setUrlState({ leaveStatus: value, page: 1 });
  const setPayrollStatus = (value) => setUrlState({ payrollStatus: value, page: 1 });
  const [pagination, setPagination] = useState({ currentPage: 1, limit: 10, totalItems: 0, totalPages: 0 });

  const [employeeData, setEmployeeData] = useState(null);
  const [attendanceData, setAttendanceData] = useState(null);
  const [leaveData, setLeaveData] = useState(null);
  const [payrollData, setPayrollData] = useState(null);
  const [departmentData, setDepartmentData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [toast, setToast] = useState("");

  const showToast = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  };

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const headers = {
        Authorization: `Bearer ${accessToken}`,
      };

      const attendanceParams = {};
      const leaveParams = {};
      const pageParams = activeTab === "overview" ? undefined : { page, limit: 10 };

      if (startDate) {
        attendanceParams.startDate = startDate;
        leaveParams.startDate = startDate;
      }

      if (endDate) {
        attendanceParams.endDate = endDate;
        leaveParams.endDate = endDate;
      }

      let activeReport;
      if (activeTab === "overview") {
        const [employees, attendance, leaves, payroll, departments] =
          await Promise.all([
            api.get("/reports/employees", {
              headers,
              params: { view: "summary" },
            }),
            api.get("/reports/attendance", {
              headers,
              params: { ...attendanceParams, view: "summary" },
            }),
            api.get("/reports/leaves", {
              headers,
              params: { ...leaveParams, view: "summary" },
            }),
            api.get("/reports/payroll", {
              headers,
              params: {
                month: selectedMonth,
                year: selectedYear,
                view: "summary",
              },
            }),
            api.get("/reports/departments", { headers }),
          ]);

        setEmployeeData(employees.data);
        setAttendanceData(attendance.data);
        setLeaveData(leaves.data);
        setPayrollData(payroll.data);
        setDepartmentData(departments.data);
      } else {
        const params = {
          ...(activeTab === "employees" && employeeStatus !== "ALL"
            ? { status: employeeStatus }
            : {}),
          ...(activeTab === "attendance" ? attendanceParams : {}),
          ...(activeTab === "attendance" && attendanceStatus !== "ALL"
            ? { status: attendanceStatus }
            : {}),
          ...(activeTab === "leaves" ? leaveParams : {}),
          ...(activeTab === "leaves" && leaveStatus !== "ALL"
            ? { status: leaveStatus }
            : {}),
          ...(activeTab === "payroll"
            ? { month: selectedMonth, year: selectedYear }
            : {}),
          ...(activeTab === "payroll" && payrollStatus !== "ALL"
            ? { status: payrollStatus }
            : {}),
          ...pageParams,
        };
        const response = await api.get(`/reports/${activeTab}`, {
          headers,
          params,
        });
        activeReport = response.data;

        const setters = {
          employees: setEmployeeData,
          attendance: setAttendanceData,
          leaves: setLeaveData,
          payroll: setPayrollData,
          departments: setDepartmentData,
        };
        setters[activeTab](activeReport);
      }

      if (activeReport) {
        const totalItems = activeReport.totalRecords ?? 0;
        setPagination(activeReport.pagination || {
          currentPage: page,
          limit: 10,
          totalItems,
          totalPages: Math.ceil(totalItems / 10),
        });
      }
    } catch (err) {
      console.error("Reports fetching error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load reports. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [
    accessToken,
    activeTab,
    page,
    startDate,
    endDate,
    selectedMonth,
    selectedYear,
    employeeStatus,
    attendanceStatus,
    leaveStatus,
    payrollStatus,
    setLoading,
    setError,
    setEmployeeData,
    setAttendanceData,
    setLeaveData,
    setPayrollData,
    setDepartmentData,
    setPagination,
  ]);

  useEffect(() => {
    if (!accessToken) return undefined;

    let isActive = true;
    Promise.resolve().then(() => {
      if (isActive) fetchReports();
    });

    return () => {
      isActive = false;
    };
  }, [accessToken, fetchReports]);

  const employees = employeeData?.employees || EMPTY_ARRAY;
  const attendance = attendanceData?.attendance || EMPTY_ARRAY;
  const leaves = leaveData?.leaves || EMPTY_ARRAY;
  const payrolls = payrollData?.payrolls || EMPTY_ARRAY;
  const departments = departmentData?.departments || EMPTY_ARRAY;

  // Summary values
  const employeeSummary = employeeData?.summary || EMPTY_OBJECT;
  const attendanceSummary = attendanceData?.summary || EMPTY_OBJECT;
  const leaveSummary = leaveData?.summary || EMPTY_OBJECT;
  const payrollSummary = payrollData?.summary || EMPTY_OBJECT;
  const departmentSummary = departmentData?.summary || EMPTY_OBJECT;

  // Chart data
  const employeeChartData = useMemo(
    () =>
      [
        { name: "Active", value: employeeSummary.ACTIVE || 0 },
        { name: "Inactive", value: employeeSummary.INACTIVE || 0 },
        { name: "Resigned", value: employeeSummary.RESIGNED || 0 },
        { name: "Terminated", value: employeeSummary.TERMINATED || 0 },
      ].filter((item) => item.value > 0),
    [employeeSummary],
  );

  const attendanceChartData = useMemo(
    () => [
      { name: "Present", value: attendanceSummary.PRESENT || 0 },
      { name: "Absent", value: attendanceSummary.ABSENT || 0 },
      { name: "Late", value: attendanceSummary.LATE || 0 },
      { name: "Half Day", value: attendanceSummary.HALF_DAY || 0 },
      { name: "On Leave", value: attendanceSummary.ON_LEAVE || 0 },
      { name: "Holiday", value: attendanceSummary.HOLIDAY || 0 },
    ],
    [attendanceSummary],
  );

  const departmentChartData = useMemo(
    () =>
      departments.map((department) => ({
        name: department.departmentName,
        employees: department.totalEmployees,
      })),
    [departments],
  );

  const payrollChartData = useMemo(
    () =>
      payrolls.map((item) => ({
        name: getEmployeeName(item.employeeId),
        netSalary: item.netSalary || 0,
        grossSalary: item.grossSalary || 0,
      })),
    [payrolls],
  );

  // Search filters
  const filteredEmployees = useMemo(
    () =>
      employees.filter((employee) => {
        const name = getEmployeeName(employee).toLowerCase();
        const code = getEmployeeCode(employee).toLowerCase();

        const matchesSearch =
          name.includes(search.toLowerCase()) ||
          code.includes(search.toLowerCase());

        const matchesStatus =
          employeeStatus === "ALL" ||
          employee.employmentInfo?.employmentStatus === employeeStatus;

        return matchesSearch && matchesStatus;
      }),
    [employees, search, employeeStatus],
  );

  const filteredAttendance = useMemo(
    () =>
      attendance.filter((item) => {
        const name = getEmployeeName(item.employeeId).toLowerCase();

        const matchesSearch = name.includes(search.toLowerCase());

        const matchesStatus =
          attendanceStatus === "ALL" ||
          (attendanceStatus === "LATE"
            ? Boolean(item.isLate) || item.status === "LATE"
            : item.status === attendanceStatus);

        return matchesSearch && matchesStatus;
      }),
    [attendance, search, attendanceStatus],
  );

  const filteredLeaves = useMemo(
    () =>
      leaves.filter((item) => {
        const name = getEmployeeName(item.employeeId).toLowerCase();

        const matchesSearch = name.includes(search.toLowerCase());

        const matchesStatus =
          leaveStatus === "ALL" || item.status === leaveStatus;

        return matchesSearch && matchesStatus;
      }),
    [leaves, search, leaveStatus],
  );

  const filteredPayrolls = useMemo(
    () =>
      payrolls.filter((item) => {
        const name = getEmployeeName(item.employeeId).toLowerCase();

        const matchesSearch = name.includes(search.toLowerCase());

        const matchesStatus =
          payrollStatus === "ALL" || item.status === payrollStatus;

        return matchesSearch && matchesStatus;
      }),
    [payrolls, search, payrollStatus],
  );

  const exportEmployees = () => {
    downloadCSV(
      "employee-report.csv",
      filteredEmployees.map((item) => ({
        Employee: getEmployeeName(item),
        Code: getEmployeeCode(item),
        Department: getDepartment(item),
        Designation: item.employmentInfo?.designation || "-",
        Type: item.employmentInfo?.employmentType || "-",
        Status: item.employmentInfo?.employmentStatus || "-",
        JoiningDate: item.employmentInfo?.joiningDate
          ? new Date(item.employmentInfo.joiningDate).toLocaleDateString()
          : "-",
        Email: item.personalInfo?.workEmail || "-",
      })),
    );

    showToast("Employee report exported.");
  };

  const exportAttendance = () => {
    downloadCSV(
      "attendance-report.csv",
      filteredAttendance.map((item) => ({
        Employee: getEmployeeName(item.employeeId),
        EmployeeCode: getEmployeeCode(item.employeeId),
        Date: item.attendanceDate
          ? new Date(item.attendanceDate).toLocaleDateString()
          : "-",
        CheckIn: item.checkIn
          ? new Date(item.checkIn).toLocaleTimeString()
          : "-",
        CheckOut: item.checkOut
          ? new Date(item.checkOut).toLocaleTimeString()
          : "-",
        WorkingHours: item.workingHours,
        OvertimeHours: item.overtimeHours,
        IsLate: Boolean(item.isLate) || item.status === "LATE",
        LateMinutes: item.lateMinutes || 0,
        Status: item.status,
      })),
    );

    showToast("Attendance report exported.");
  };

  const exportLeaves = () => {
    downloadCSV(
      "leave-report.csv",
      filteredLeaves.map((item) => ({
        Employee: getEmployeeName(item.employeeId),
        EmployeeCode: getEmployeeCode(item.employeeId),
        LeaveType: item.leaveType,
        StartDate: new Date(item.startDate).toLocaleDateString(),
        EndDate: new Date(item.endDate).toLocaleDateString(),
        TotalDays: item.totalDays,
        Status: item.status,
        Reason: item.reason,
      })),
    );

    showToast("Leave report exported.");
  };

  const exportPayroll = () => {
    downloadCSV(
      "payroll-report.csv",
      filteredPayrolls.map((item) => ({
        Employee: getEmployeeName(item.employeeId),
        EmployeeCode: getEmployeeCode(item.employeeId),
        Month: getMonthName(item.month),
        Year: item.year,
        BasicSalary: item.basicSalary,
        GrossSalary: item.grossSalary,
        Deductions: item.totalDeductions,
        NetSalary: item.netSalary,
        Status: item.status,
      })),
    );

    showToast("Payroll report exported.");
  };

  const exportDepartments = () => {
    downloadCSV(
      "department-report.csv",
      departments.map((item) => ({
        Department: item.departmentName,
        TotalEmployees: item.totalEmployees,
        Active: item.ACTIVE,
        Inactive: item.INACTIVE,
        Resigned: item.RESIGNED,
        Terminated: item.TERMINATED,
      })),
    );

    showToast("Department report exported.");
  };

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "employees", label: "Employees" },
    { id: "attendance", label: "Attendance" },
    { id: "leaves", label: "Leaves" },
    { id: "payroll", label: "Payroll" },
    { id: "departments", label: "Departments" },
  ];

  const resetFilters = () => {
    setStartDate("");
    setEndDate("");
    setSearch("");
    setEmployeeStatus("ALL");
    setAttendanceStatus("ALL");
    setLeaveStatus("ALL");
    setPayrollStatus("ALL");
    setSelectedMonth(currentDate.getMonth() + 1);
    setSelectedYear(currentDate.getFullYear());
  };

  return (
    <div className="min-h-screen space-y-4 bg-slate-50/70">
      <ToastNotice
        message={toast}
        type="success"
        onClose={() => setToast("")}
      />

      <PageHeader
        eyebrow="Management & Analytics"
        title="Reports & Analytics"
        description="Monitor employee performance, attendance, leaves and payroll."
        icon={FileBarChart}
        actions={
          <PageHeaderAction
            icon={RefreshCw}
            onClick={fetchReports}
            loading={loading}
            size="sm"
          >
            Refresh Reports
          </PageHeaderAction>
        }
      />

      {/* Global filters */}
      <Card className="p-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter size={17} className="text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-800">Report Filters</h2>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            className="text-blue-600 hover:text-blue-700"
          >
            Reset filters
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Start Date
            </label>
            <DatePicker
              value={startDate}
              onChange={setStartDate}
              ariaLabel="Report start date"
              placeholder="Select start date"
              inputClassName="!min-h-9 !h-9 !rounded-lg !pl-10 !pr-10 !py-1.5 !text-xs"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              End Date
            </label>
            <DatePicker
              min={startDate || undefined}
              value={endDate}
              onChange={setEndDate}
              ariaLabel="Report end date"
              placeholder="Select end date"
              inputClassName="!min-h-9 !h-9 !rounded-lg !pl-10 !pr-10 !py-1.5 !text-xs"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Payroll Month
            </label>
            <Select
              ariaLabel="Filter reports by payroll month"
              value={selectedMonth}
              onChange={(month) => setSelectedMonth(Number(month))}
              options={Array.from({ length: 12 }, (_, index) => ({
                value: index + 1,
                label: getMonthName(index + 1),
              }))}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Payroll Year
            </label>
            <Select
              ariaLabel="Filter reports by payroll year"
              value={selectedYear}
              onChange={(year) => setSelectedYear(Number(year))}
              options={Array.from(
                { length: 7 },
                (_, i) => currentDate.getFullYear() - 3 + i,
              ).map((year) => ({ value: year, label: String(year) }))}
            />
          </div>
        </div>
      </Card>

      {/* Error */}
      {error && (
        <Notice type="error" className="items-center">
          <div className="flex flex-1 items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={fetchReports}>
            Retry
            </Button>
          </div>
        </Notice>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Employees"
          value={formatNumber(employeeSummary.totalEmployees)}
          description={`${employeeSummary.ACTIVE || 0} active employees`}
          icon={Users}
          color="indigo"
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          showIconBackground
          accentClassName="bg-blue-500"
          loading={loading}
        />

        <StatCard
          title="Attendance Records"
          value={formatNumber(attendanceSummary.totalRecords)}
          description={`${attendanceSummary.PRESENT || 0} present records`}
          icon={CalendarCheck}
          color="emerald"
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
          showIconBackground
          accentClassName="bg-emerald-500"
          loading={loading}
        />

        <StatCard
          title="Total Leave Requests"
          value={formatNumber(leaveSummary.totalLeaves)}
          description={`${leaveSummary.PENDING || 0} pending requests`}
          icon={Clock}
          color="amber"
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
          showIconBackground
          accentClassName="bg-amber-500"
          loading={loading}
        />

        <StatCard
          title="Net Payroll"
          value={formatCurrency(payrollSummary.netSalary)}
          description={`${payrollSummary.PAID || 0} paid payroll records`}
          icon={Wallet}
          color="purple"
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
          showIconBackground
          accentClassName="bg-purple-500"
          loading={loading}
        />
      </div>

      {/* Tabs */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <div className="flex min-w-max gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setPage(1);
                setSearch("");
              }}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview */}
      {activeTab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ChartCard
              title="Employee Distribution"
              subtitle="Employees by employment status"
              height="h-[88px]"
            >
              {employeeChartData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={employeeChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="34%"
                      cy="50%"
                      outerRadius={42}
                      innerRadius={28}
                      paddingAngle={3}
                    >
                      <Label
                        value={formatNumber(employeeSummary.totalEmployees || 0)}
                        position="center"
                        fill="#0f172a"
                        fontSize={16}
                        fontWeight={700}
                      />
                      {employeeChartData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend
                      layout="vertical"
                      align="right"
                      verticalAlign="middle"
                      wrapperStyle={{ fontSize: 11, right: 4 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart />
              )}
            </ChartCard>

            <ChartCard
              title="Attendance Overview"
              subtitle="Distribution of attendance records"
              height="h-[88px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={attendanceChartData}
                  layout="vertical"
                  margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
                >
                  <CartesianGrid horizontal={false} stroke="#eef2f7" />
                  <XAxis type="number" allowDecimals={false} hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={68}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                  />
                  <Tooltip />
                  <Bar dataKey="value" name="Records" barSize={8} radius={[0, 5, 5, 0]}>
                    <LabelList dataKey="value" position="right" fill="#334155" fontSize={10} />
                    {attendanceChartData.map((item) => (
                      <Cell
                        key={item.name}
                        fill={item.name === "Present" ? "#10b981" : "#cbd5e1"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            <ChartCard
              title="Department Distribution"
              subtitle="Employee count by department"
              height="h-[78px]"
            >
              {departmentChartData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={departmentChartData}
                    layout="vertical"
                    margin={{ top: 0, right: 12, bottom: 0, left: 0 }}
                  >
                    <CartesianGrid horizontal={false} stroke="#eef2f7" />
                    <XAxis type="number" allowDecimals={false} hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: "#64748b" }}
                    />
                    <Tooltip />
                    <Bar dataKey="employees" name="Employees" barSize={9} radius={[0, 5, 5, 0]}>
                      <LabelList dataKey="employees" position="right" fill="#334155" fontSize={10} />
                      {departmentChartData.map((item, index) => (
                        <Cell key={item.name} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart />
              )}
            </ChartCard>

            <ChartCard
              title="Payroll Overview"
              subtitle={`Gross and net salary for ${getMonthName(selectedMonth)} ${selectedYear}`}
              height="h-[78px]"
            >
              {payrollChartData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={payrollChartData} margin={{ top: 4, right: 6, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#64748b" }} />
                    <YAxis hide />
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Bar dataKey="grossSalary" name="Gross Salary" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                      <LabelList dataKey="grossSalary" position="top" formatter={formatCurrency} fill="#334155" fontSize={9} />
                    </Bar>
                    <Bar dataKey="netSalary" name="Net Salary" fill="#10b981" radius={[4, 4, 0, 0]}>
                      <LabelList dataKey="netSalary" position="top" formatter={formatCurrency} fill="#334155" fontSize={9} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart />
              )}
            </ChartCard>

            <Card className="p-4">
              <h3 className="font-bold text-slate-900">Leave Summary</h3>
              <p className="mt-1 text-xs text-slate-500">Current filtered leave records</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  ["Approved", leaveSummary.APPROVED, "bg-emerald-50 text-emerald-700"],
                  ["Pending", leaveSummary.PENDING, "bg-amber-50 text-amber-700"],
                  ["Rejected", leaveSummary.REJECTED, "bg-rose-50 text-rose-700"],
                  ["Cancelled", leaveSummary.CANCELLED, "bg-slate-100 text-slate-600"],
                ].map(([label, value, classes]) => (
                  <span key={label} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${classes}`}>
                    {label}: {value || 0}
                  </span>
                ))}
              </div>
            </Card>
          </div>

          <Card className="p-4">
            <div className="mb-4">
              <h3 className="font-bold text-slate-900">Payroll Summary</h3>
              <p className="mt-1 text-xs text-slate-500">
                Gross salary, deductions and net payroll for {getMonthName(selectedMonth)} {selectedYear}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                ["Gross Salary", payrollSummary.grossSalary, "bg-blue-500"],
                ["Total Deductions", payrollSummary.totalDeductions, "bg-rose-500"],
                ["Net Salary", payrollSummary.netSalary, "bg-emerald-500"],
              ].map(([label, value, barColor]) => (
                <div key={label} className="min-w-0">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-1 font-bold tabular-nums text-slate-900">{formatCurrency(value)}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full w-full rounded-full ${barColor}`} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Employee report */}
      {activeTab === "employees" && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <SectionHeading
            title="Employee Report"
            description={`${filteredEmployees.length} employees found`}
            action={
              <button
                onClick={exportEmployees}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Download size={16} />
                Export CSV
              </button>
            }
          />

          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SearchInput search={search} setSearch={setSearch} />

            <Select
              ariaLabel="Filter employees by employment status"
              value={employeeStatus}
              onChange={setEmployeeStatus}
              options={[
                { value: "ALL", label: "All Employment Status" },
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" },
                { value: "RESIGNED", label: "Resigned" },
                { value: "TERMINATED", label: "Terminated" },
              ]}
            />
          </div>

          <TableWrapper
            headers={[
              "Employee",
              "Code",
              "Department",
              "Designation",
              "Type",
              "Status",
            ]}
          >
            {filteredEmployees.length === 0 ? (
              <EmptyTable colSpan={6} />
            ) : (
              filteredEmployees.map((employee) => (
                <tr key={employee._id} className="hover:bg-gray-50">
                  <td className="px-5 py-4">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <EmployeeAvatar
                        employee={employee}
                        name={getEmployeeName(employee)}
                        className="h-9 w-9 rounded-full text-xs"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900">
                          {getEmployeeName(employee)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {employee.personalInfo?.workEmail || "-"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {getEmployeeCode(employee)}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {getDepartment(employee)}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {employee.employmentInfo?.designation || "-"}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {employee.employmentInfo?.employmentType || "-"}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge
                      status={employee.employmentInfo?.employmentStatus}
                    />
                  </td>
                </tr>
              ))
            )}
          </TableWrapper>
          <PaginationControls pagination={pagination} itemLabel="employees" loading={loading} onPageChange={setPage} />
        </div>
      )}

      {/* Attendance report */}
      {activeTab === "attendance" && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <SectionHeading
            title="Attendance Report"
            description={`${filteredAttendance.length} attendance records found`}
            action={
              <button
                onClick={exportAttendance}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Download size={16} />
                Export CSV
              </button>
            }
          />

          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SearchInput search={search} setSearch={setSearch} />

            <Select
              ariaLabel="Filter attendance by status"
              value={attendanceStatus}
              onChange={setAttendanceStatus}
              options={[
                { value: "ALL", label: "All Attendance Status" },
                ...[
                  "PRESENT",
                  "ABSENT",
                  "HALF_DAY",
                  "LATE",
                  "ON_LEAVE",
                  "HOLIDAY",
                ].map((status) => ({
                  value: status,
                  label: status.replaceAll("_", " "),
                })),
              ]}
            />
          </div>

          <TableWrapper
            headers={[
              "Employee",
              "Code",
              "Date",
              "Check In",
              "Check Out",
              "Hours",
              "Status",
            ]}
          >
            {filteredAttendance.length === 0 ? (
              <EmptyTable colSpan={7} />
            ) : (
              filteredAttendance.map((item) => (
                <tr key={item._id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 font-semibold text-gray-900">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <EmployeeAvatar employee={item.employeeId} name={getEmployeeName(item.employeeId)} className="h-9 w-9 rounded-full text-xs" />
                      {getEmployeeName(item.employeeId)}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {getEmployeeCode(item.employeeId)}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {item.attendanceDate
                      ? new Date(item.attendanceDate).toLocaleDateString()
                      : "-"}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {item.checkIn
                      ? new Date(item.checkIn).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "-"}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {item.checkOut
                      ? new Date(item.checkOut).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "-"}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {item.workingHours || 0}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={item.status} />
                      {(item.isLate || item.status === "LATE") &&
                        item.status !== "LATE" && (
                          <span className="rounded-full bg-orange-50 px-2 py-1 text-[11px] font-semibold text-orange-700">
                            Late
                            {item.lateMinutes
                              ? ` · ${item.lateMinutes} min`
                              : ""}
                          </span>
                        )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </TableWrapper>
          <PaginationControls pagination={pagination} itemLabel="attendance records" loading={loading} onPageChange={setPage} />
        </div>
      )}

      {/* Leave report */}
      {activeTab === "leaves" && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <SectionHeading
            title="Leave Report"
            description={`${filteredLeaves.length} leave requests found`}
            action={
              <button
                onClick={exportLeaves}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Download size={16} />
                Export CSV
              </button>
            }
          />

          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SearchInput search={search} setSearch={setSearch} />

            <Select
              ariaLabel="Filter leave applications by status"
              value={leaveStatus}
              onChange={setLeaveStatus}
              options={[
                { value: "ALL", label: "All Leave Status" },
                ...["PENDING", "APPROVED", "REJECTED", "CANCELLED"].map(
                  (status) => ({ value: status, label: status }),
                ),
              ]}
            />
          </div>

          <TableWrapper
            headers={[
              "Employee",
              "Code",
              "Leave Type",
              "Start Date",
              "End Date",
              "Days",
              "Status",
            ]}
          >
            {filteredLeaves.length === 0 ? (
              <EmptyTable colSpan={7} />
            ) : (
              filteredLeaves.map((item) => (
                <tr key={item._id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 font-semibold text-gray-900">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <EmployeeAvatar employee={item.employeeId} name={getEmployeeName(item.employeeId)} className="h-9 w-9 rounded-full text-xs" />
                      {getEmployeeName(item.employeeId)}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {getEmployeeCode(item.employeeId)}
                  </td>
                  <td className="px-5 py-4 text-gray-600">{item.leaveType}</td>
                  <td className="px-5 py-4 text-gray-600">
                    {new Date(item.startDate).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {new Date(item.endDate).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-4 font-semibold text-gray-700">
                    {item.totalDays}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={item.status} />
                  </td>
                </tr>
              ))
            )}
          </TableWrapper>
          <PaginationControls pagination={pagination} itemLabel="leave requests" loading={loading} onPageChange={setPage} />
        </div>
      )}

      {/* Payroll report */}
      {activeTab === "payroll" && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <SectionHeading
            title="Payroll Report"
            description={`${filteredPayrolls.length} payroll records found`}
            action={
              <button
                onClick={exportPayroll}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Download size={16} />
                Export CSV
              </button>
            }
          />

          <div className="mb-5">
            <SearchInput search={search} setSearch={setSearch} />
          </div>

          <div className="mb-5 flex flex-wrap gap-2">
            {[
              "ALL",
              "DRAFT",
              "PENDING_APPROVAL",
              "APPROVED",
              "PAID",
              "CANCELLED",
            ].map((status) => (
              <button
                key={status}
                onClick={() => setPayrollStatus(status)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                  payrollStatus === status
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {status.replaceAll("_", " ")}
              </button>
            ))}
          </div>

          <TableWrapper
            headers={[
              "Employee",
              "Code",
              "Basic",
              "Gross",
              "Deductions",
              "Net Salary",
              "Status",
            ]}
          >
            {filteredPayrolls.length === 0 ? (
              <EmptyTable colSpan={7} />
            ) : (
              filteredPayrolls.map((item) => (
                <tr key={item._id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 font-semibold text-gray-900">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <EmployeeAvatar employee={item.employeeId} name={getEmployeeName(item.employeeId)} className="h-9 w-9 rounded-full text-xs" />
                      {getEmployeeName(item.employeeId)}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {getEmployeeCode(item.employeeId)}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {formatCurrency(item.basicSalary)}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {formatCurrency(item.grossSalary)}
                  </td>
                  <td className="px-5 py-4 text-red-600">
                    {formatCurrency(item.totalDeductions)}
                  </td>
                  <td className="px-5 py-4 font-bold text-gray-900">
                    {formatCurrency(item.netSalary)}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={item.status} />
                  </td>
                </tr>
              ))
            )}
          </TableWrapper>
          <PaginationControls pagination={pagination} itemLabel="payroll records" loading={loading} onPageChange={setPage} />
        </div>
      )}

      {/* Department report */}
      {activeTab === "departments" && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <SectionHeading
            title="Department Report"
            description={`${departments.length} departments found`}
            action={
              <button
                onClick={exportDepartments}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Download size={16} />
                Export CSV
              </button>
            }
          />

          <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard
              title="Total Departments"
              value={departmentSummary.totalDepartments || 0}
              description="Departments with approved employees"
              icon={Building2}
              color="indigo"
            />

            <StatCard
              title="Department Employees"
              value={departmentSummary.totalEmployees || 0}
              description="Approved employee profiles"
              icon={UserCheck}
              color="green"
            />
          </div>

          <TableWrapper
            headers={[
              "Department",
              "Total Employees",
              "Active",
              "Inactive",
              "Resigned",
              "Terminated",
            ]}
          >
            {departments.length === 0 ? (
              <EmptyTable colSpan={6} />
            ) : (
              departments.map((item) => (
                <tr key={item.departmentId} className="hover:bg-gray-50">
                  <td className="px-5 py-4 font-semibold text-gray-900">
                    {item.departmentName}
                  </td>
                  <td className="px-5 py-4 font-bold text-indigo-600">
                    {item.totalEmployees}
                  </td>
                  <td className="px-5 py-4 text-green-600">{item.ACTIVE}</td>
                  <td className="px-5 py-4 text-gray-600">{item.INACTIVE}</td>
                  <td className="px-5 py-4 text-gray-600">{item.RESIGNED}</td>
                  <td className="px-5 py-4 text-red-600">{item.TERMINATED}</td>
                </tr>
              ))
            )}
          </TableWrapper>
          <PaginationControls pagination={pagination} itemLabel="departments" loading={loading} onPageChange={setPage} />
        </div>
      )}

      {/* Footer */}
      <div className="flex flex-col justify-between gap-2 border-t border-gray-200 pt-5 text-xs text-gray-500 sm:flex-row">
        <p>Employee Payroll Management System</p>
        <p>Reports & Analytics</p>
      </div>
    </div>
  );
};

// Search input
const SearchInput = ({ search, setSearch }) => (
  <div className="relative">
    <Search
      size={17}
      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
    />

    <input
      type="text"
      placeholder="Search employee..."
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
    />
  </div>
);

// Empty chart
const EmptyChart = () => (
  <div className="flex h-full flex-col items-center justify-center text-gray-400">
    <TrendingUp size={35} className="mb-2" />
    <p className="text-sm">No chart data available</p>
  </div>
);

export default Reports;
