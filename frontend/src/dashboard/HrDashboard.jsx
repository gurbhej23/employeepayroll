import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  BriefcaseBusiness,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  Clock,
  FolderOpen,
  Landmark,
  RefreshCw,
  UserCheck,
  UserX,
  Users,
  Wallet,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import {
  formatStoredDate,
  getStoredDateKey,
} from "../utils/attendanceTimezone";
import PageHeader, { PageHeaderAction } from "../components/ui/PageHeader";
import { StatCard as SharedStatCard } from "../components/ui";
import EmployeeAvatar from "../components/EmployeeAvatar";

const PAGE_SIZE = 100;

const initialDashboardData = {
  employeeSummary: { totalEmployees: 0, employees: [] },
  pendingEmployees: [],
  attendance: [],
  leaves: [],
  payrolls: [],
  holidays: [],
};

const dashboardSections = [
  { key: "employees", responseKey: "employees", label: "employees" },
  {
    key: "pendingEmployees",
    responseKey: "employees",
    label: "pending approvals",
  },
  { key: "attendance", responseKey: "attendance", label: "attendance" },
  { key: "leaves", responseKey: "leaves", label: "leave requests" },
  { key: "payrolls", responseKey: "payrolls", label: "payroll" },
  { key: "holidays", responseKey: "holidays", label: "holidays" },
];

const getIndiaDateKey = (value, timezone = "Asia/Kolkata") => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

const formatDate = (value, timezone = "Asia/Kolkata") => {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: timezone,
  });
};

const formatCount = (value) => new Intl.NumberFormat("en-IN").format(value);

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const getEmployeeName = (employee) => {
  const personalInfo = employee?.personalInfo;
  const name = [
    personalInfo?.firstName,
    personalInfo?.middleName,
    personalInfo?.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  return name || personalInfo?.workEmail || "Employee";
};

const fetchApprovedEmployees = async (config) => {
  const firstResponse = await api.get(
    `/employees?page=1&limit=${PAGE_SIZE}`,
    config,
  );
  const firstPage = firstResponse.data;
  const firstPagination = firstPage.pagination || firstPage;
  const totalPages = Math.max(1, Number(firstPagination.totalPages) || 1);

  const remainingPages = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) =>
      api.get(`/employees?page=${index + 2}&limit=${PAGE_SIZE}`, config),
    ),
  );

  return {
    totalEmployees: Number(firstPagination.totalEmployees ?? firstPagination.totalItems) || 0,
    employees: [
      ...(firstPage.employees || firstPage.data || []),
      ...remainingPages.flatMap((response) => response.data.employees || response.data.data || []),
    ],
  };
};

const withoutBackground = (className = "") =>
  className
    .split(/\s+/)
    .filter((token) => token && !token.startsWith("bg-"))
    .join(" ");

const StatCard = ({ title, value, description, icon, iconStyle }) => (
  <SharedStatCard
    title={title}
    value={value}
    description={description}
    icon={icon}
    iconStyle={iconStyle}
  />
);

const QuickLink = ({ title, description, icon: Icon, to, color }) => (
  <Link
    to={to}
    className="group relative flex min-w-0 items-center gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 transition duration-200 hover:border-indigo-200 hover:bg-indigo-50/30 hover:shadow-md"
  >
    <div
      className={`shrink-0 rounded-xl p-3 transition group-hover:scale-105 ${withoutBackground(color)}`}
    >
      <Icon size={21} />
    </div>
    <div className="min-w-0 flex-1">
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
    </div>
    <ArrowRight
      size={17}
      className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-indigo-600"
    />
  </Link>
);

const SectionHeading = ({ title, description, action }) => (
  <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 className="text-lg font-bold tracking-tight text-slate-900">
        {title}
      </h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
    {action}
  </div>
);

const EmptyPanel = ({ icon: Icon, title, description }) => (
  <div className="flex flex-col items-center px-5 py-10 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
      <Icon size={22} />
    </div>
    <p className="mt-3 text-sm font-semibold text-slate-700">{title}</p>
    <p className="mt-1 max-w-sm text-xs leading-5 text-slate-400">
      {description}
    </p>
  </div>
);

const getActivityRows = ({ attendance, leaves, payrolls }) => {
  const attendanceActivities = attendance.map((record) => ({
    id: `attendance-${record._id}`,
    employee: record.employeeId,
    title: `${getEmployeeName(record.employeeId)} attendance updated`,
    description: `${String(record.status || "Attendance").replaceAll("_", " ")}${record.isLate || record.status === "LATE" ? ` · Late ${record.lateMinutes || 0} min` : ""} · ${formatStoredDate(record.attendanceDate)}`,
    date: record.updatedAt || record.createdAt || record.attendanceDate,
    icon: CalendarCheck,
    iconStyle: "bg-blue-50 text-blue-600",
  }));

  const leaveActivities = leaves.map((leave) => ({
    id: `leave-${leave._id}`,
    employee: leave.employeeId,
    title: `${getEmployeeName(leave.employeeId)} leave request`,
    description: `${String(leave.status || "Pending").replaceAll("_", " ")} · ${formatStoredDate(leave.startDate)}`,
    date: leave.updatedAt || leave.createdAt || leave.startDate,
    icon: CalendarDays,
    iconStyle: "bg-orange-50 text-orange-600",
  }));

  const payrollActivities = payrolls.map((payroll) => ({
    id: `payroll-${payroll._id}`,
    employee: payroll.employeeId,
    title: `${getEmployeeName(payroll.employeeId)} payroll updated`,
    description: `${String(payroll.status || "Payroll").replaceAll("_", " ")} · ${formatCurrency(payroll.netSalary)}`,
    date: payroll.updatedAt || payroll.createdAt,
    icon: Banknote,
    iconStyle: "bg-violet-50 text-violet-600",
  }));

  return [...attendanceActivities, ...leaveActivities, ...payrollActivities]
    .filter(
      (activity) =>
        activity.date && !Number.isNaN(new Date(activity.date).getTime()),
    )
    .sort((left, right) => new Date(right.date) - new Date(left.date))
    .slice(0, 5);
};

const HrDashboard = () => {
  const { user, accessToken } = useAuth();
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [dashboardData, setDashboardData] = useState(initialDashboardData);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sectionErrors, setSectionErrors] = useState({});

  const fetchDashboardData = useCallback(
    async ({ silent = false } = {}) => {
      if (!accessToken) {
        setLoading(false);
        setSectionErrors({ dashboard: "Please log in to view HR data." });
        return;
      }

      if (silent) setRefreshing(true);
      else setLoading(true);

      const config = {
        headers: { Authorization: `Bearer ${accessToken}` },
      };

      const results = await Promise.allSettled([
        fetchApprovedEmployees(config),
        api.get("/employees/pending", config),
        api.get("/attendance/all-attendance", config),
        api.get("/leaves", config),
        api.get("/payroll", config),
        api.get("/holidays", config),
      ]);

      const nextData = {};
      const nextErrors = {};

      results.forEach((result, index) => {
        const section = dashboardSections[index];

        if (result.status === "rejected") {
          nextErrors[section.key] =
            result.reason?.response?.data?.message ||
            result.reason?.message ||
            "Could not load this section.";
          return;
        }

        if (index === 0) {
          nextData.employeeSummary = result.value;
          return;
        }

        const payload = result.value.data;
        const sectionValue = payload?.[section.responseKey];

        if (payload?.success === false || !Array.isArray(sectionValue)) {
          nextErrors[section.key] =
            payload?.message || "The server returned an unexpected response.";
          return;
        }

        nextData[section.key] = sectionValue;
      });

      setDashboardData((previous) => ({ ...previous, ...nextData }));
      setSectionErrors(nextErrors);
      setLoading(false);
      setRefreshing(false);
    },
    [accessToken],
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchDashboardData();
    });

    return () => {
      active = false;
    };
  }, [fetchDashboardData]);

  useEffect(() => {
    if (!accessToken) return;
    api
      .get("/attendance/policy", {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      .then((response) => {
        if (response.data.policy?.timezone) {
          setTimezone(response.data.policy.timezone);
        }
      })
      .catch(() => {});
  }, [accessToken]);

  const today = getIndiaDateKey(new Date(), timezone);
  const currentMonth = today.slice(0, 7);

  const stats = useMemo(() => {
    const employees = dashboardData.employeeSummary.employees;
    const todayAttendance = dashboardData.attendance.filter(
      (record) => getStoredDateKey(record.attendanceDate) === today,
    );
    const monthlyPayroll = dashboardData.payrolls
      .filter(
        (payroll) =>
          Number(payroll.month) === Number(currentMonth.slice(5, 7)) &&
          Number(payroll.year) === Number(currentMonth.slice(0, 4)) &&
          payroll.status !== "CANCELLED",
      )
      .reduce((total, payroll) => total + Number(payroll.netSalary || 0), 0);

    return {
      totalEmployees: dashboardData.employeeSummary.totalEmployees,
      activeEmployees: employees.filter(
        (employee) => employee.employmentInfo?.employmentStatus === "ACTIVE",
      ).length,
      inactiveEmployees: employees.filter(
        (employee) => employee.employmentInfo?.employmentStatus === "INACTIVE",
      ).length,
      pendingEmployees: dashboardData.pendingEmployees.length,
      presentToday: todayAttendance.filter((record) =>
        ["PRESENT", "LATE", "HALF_DAY"].includes(record.status),
      ).length,
      absentToday: todayAttendance.filter(
        (record) => record.status === "ABSENT",
      ).length,
      pendingLeaves: dashboardData.leaves.filter(
        (leave) => leave.status === "PENDING",
      ).length,
      monthlyPayroll,
    };
  }, [dashboardData, today, currentMonth, timezone]);

  const activities = useMemo(
    () => getActivityRows(dashboardData),
    [dashboardData],
  );

  const upcomingHolidays = useMemo(
    () =>
      dashboardData.holidays
        .filter((holiday) => getStoredDateKey(holiday.date) >= today)
        .sort((left, right) => new Date(left.date) - new Date(right.date))
        .slice(0, 4),
    [dashboardData.holidays, today, timezone],
  );

  const statValue = (sectionKey, value, currency = false) => {
    if (loading) return "…";
    if (sectionErrors[sectionKey]) return "—";
    return currency ? formatCurrency(value) : formatCount(value);
  };

  const hasErrors = Object.keys(sectionErrors).length > 0;

  return (
    <div className="space-y-8 pb-3">
      <PageHeader
        eyebrow="Your HR workspace"
        title={`Welcome${user?.fullName ? `, ${user.fullName}` : ""}`}
        description="Keep employee records, attendance, leave requests and payroll
              moving from one place."
        icon={Users}
        actions={
          <>
            <PageHeaderAction
              icon={RefreshCw}
              loading={refreshing}
              onClick={() => fetchDashboardData({ silent: true })}
              className="cursor-pointer"
            >
              Refresh data
            </PageHeaderAction>
            <PageHeaderAction
              as={Link}
              to="/hr/employees"
              icon={ArrowRight}
              variant="primary"
              className="cursor-pointer"
            >
              View employees
            </PageHeaderAction>
          </>
        }
      />

      {hasErrors && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">
              Some dashboard information did not load.
            </p>
            <p className="mt-1 text-xs leading-5">
              Use Refresh data to retry. Cards with unavailable data show a
              dash.
            </p>
          </div>
        </div>
      )}

      <section>
        <SectionHeading
          title="Workforce overview"
          description="Employee records currently stored in your payroll system."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total employees"
            value={statValue("employees", stats.totalEmployees)}
            description="Approved employee profiles"
            icon={Users}
            iconStyle="bg-blue-50 text-blue-600"
          />
          <StatCard
            title="Active employees"
            value={statValue("employees", stats.activeEmployees)}
            description="Currently active workforce"
            icon={UserCheck}
            iconStyle="bg-emerald-50 text-emerald-600"
          />
          <StatCard
            title="Inactive employees"
            value={statValue("employees", stats.inactiveEmployees)}
            description="Inactive employee profiles"
            icon={UserX}
            iconStyle="bg-rose-50 text-rose-600"
          />
          <StatCard
            title="Pending approvals"
            value={statValue("pendingEmployees", stats.pendingEmployees)}
            description="Waiting for Admin review"
            icon={Clock}
            iconStyle="bg-amber-50 text-amber-600"
          />
          <StatCard
            title="Present today"
            value={statValue("attendance", stats.presentToday)}
            description="Present and late check-ins"
            icon={CalendarCheck}
            iconStyle="bg-emerald-50 text-emerald-600"
          />
          <StatCard
            title="Absent today"
            value={statValue("attendance", stats.absentToday)}
            description="Explicitly marked absent"
            icon={UserX}
            iconStyle="bg-rose-50 text-rose-600"
          />
          <StatCard
            title="Pending leave requests"
            value={statValue("leaves", stats.pendingLeaves)}
            description="Waiting for HR or Admin review"
            icon={CalendarDays}
            iconStyle="bg-orange-50 text-orange-600"
          />
          <StatCard
            title="Monthly payroll"
            value={statValue("payrolls", stats.monthlyPayroll, true)}
            description="Net payroll generated this month"
            icon={Wallet}
            iconStyle="bg-violet-50 text-violet-600"
          />
        </div>
      </section>

      <section>
        <SectionHeading
          title="Quick access"
          description="Jump to the HR tools you use most."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <QuickLink
            title="Employee management"
            description="View employee profiles and workforce details."
            icon={Users}
            to="/hr/employees"
            color="bg-blue-50 text-blue-600"
          />
          <QuickLink
            title="Attendance management"
            description="Review daily attendance and working hours."
            icon={CalendarCheck}
            to="/hr/attendance"
            color="bg-emerald-50 text-emerald-600"
          />
          <QuickLink
            title="Leave management"
            description="Review and manage employee leave requests."
            icon={CalendarDays}
            to="/hr/leaves"
            color="bg-orange-50 text-orange-600"
          />
          <QuickLink
            title="Payroll management"
            description="Review monthly payroll records."
            icon={Banknote}
            to="/hr/payroll"
            color="bg-violet-50 text-violet-600"
          />
          <QuickLink
            title="Salary structures"
            description="Manage employee salary information."
            icon={BriefcaseBusiness}
            to="/hr/salary"
            color="bg-indigo-50 text-indigo-600"
          />
          <QuickLink
            title="Employee documents"
            description="Review employee documents and records."
            icon={FolderOpen}
            to="/hr/documents"
            color="bg-cyan-50 text-cyan-600"
          />
          <QuickLink
            title="Bank details"
            description="Review employee bank information."
            icon={Landmark}
            to="/hr/bank-details"
            color="bg-teal-50 text-teal-600"
          />
          <QuickLink
            title="Holiday calendar"
            description="View upcoming company holidays."
            icon={CalendarDays}
            to="/hr/holidays"
            color="bg-amber-50 text-amber-600"
          />
          <QuickLink
            title="HR reports"
            description="Explore workforce and payroll reports."
            icon={ChartNoAxesCombined}
            to="/hr/reports"
            color="bg-pink-50 text-pink-600"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <ClipboardList size={20} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Recent activity</h2>
              <p className="mt-1 text-xs text-slate-500">
                Latest attendance, leave and payroll updates
              </p>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4 p-5">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="flex animate-pulse items-center gap-3"
                >
                  <div className="h-10 w-10 rounded-xl bg-slate-100" />
                  <div className="flex-1">
                    <div className="h-3 w-40 rounded bg-slate-200" />
                    <div className="mt-2 h-3 w-28 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length ? (
            <div className="divide-y divide-slate-100 px-5">
              {activities.map((activity) => {
                const Icon = activity.icon;
                return (
                  <div
                    key={activity.id}
                    className="flex items-center gap-3 py-4"
                  >
                    {activity.employee && typeof activity.employee === "object" ? (
                      <EmployeeAvatar
                        employee={activity.employee}
                        name={getEmployeeName(activity.employee)}
                        className="h-10 w-10 rounded-xl text-xs"
                      />
                    ) : (
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${activity.iconStyle}`}
                      >
                        <Icon size={18} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {activity.title}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {activity.description}
                      </p>
                    </div>
                    <time className="shrink-0 text-xs font-medium text-slate-400">
                      {formatDate(activity.date, timezone)}
                    </time>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyPanel
              icon={ClipboardList}
              title="No recent activity"
              description="Attendance, leave and payroll updates will appear here."
            />
          )}
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                <CalendarDays size={20} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">Upcoming holidays</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Company dates coming up
                </p>
              </div>
            </div>
            <Link
              to="/hr/holidays"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 transition hover:text-indigo-800"
            >
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="flex animate-pulse items-center gap-3"
                >
                  <div className="h-10 w-10 rounded-xl bg-slate-100" />
                  <div className="flex-1">
                    <div className="h-3 w-36 rounded bg-slate-200" />
                    <div className="mt-2 h-3 w-24 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : sectionErrors.holidays ? (
            <EmptyPanel
              icon={AlertCircle}
              title="Holiday calendar unavailable"
              description="Refresh the dashboard to try loading holidays again."
            />
          ) : upcomingHolidays.length ? (
            <div className="divide-y divide-slate-100 px-5">
              {upcomingHolidays.map((holiday) => (
                <div key={holiday._id} className="flex items-center gap-3 py-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <CalendarDays size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {holiday.name}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {holiday.description || holiday.type || "Company holiday"}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs font-semibold text-slate-600">
                    {formatStoredDate(holiday.date)}
                  </time>
                </div>
              ))}
            </div>
          ) : (
            <EmptyPanel
              icon={CalendarDays}
              title="No upcoming holidays"
              description="There are no future dates on the company holiday calendar."
            />
          )}
        </div>
      </section>
    </div>
  );
};

export default HrDashboard;
