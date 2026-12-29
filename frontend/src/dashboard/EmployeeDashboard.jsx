import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";

import { Link } from "react-router-dom";
import api from "../services/api";
import {
  formatStoredDate,
  getStoredDateKey,
} from "../utils/attendanceTimezone";
import { StatCard } from "../components/ui";
import PageHeader, { PageHeaderAction } from "../components/ui/PageHeader";
import EmployeeAvatar from "../components/EmployeeAvatar";

import {
  UserRound,
  CalendarCheck,
  CalendarDays,
  Wallet,
  FileText,
  Clock3,
  ArrowUpRight,
  ChevronRight,
  BriefcaseBusiness,
  Bell,
  TrendingUp,
  CircleDollarSign,
  RefreshCw,
  AlertCircle,
  Camera,
} from "lucide-react";

const initialDashboardData = {
  employee: null,
  attendance: [],
  leaves: [],
  payslips: [],
  holidays: [],
  attendancePolicy: null,
};

const dashboardRequests = [
  {
    path: "/employees/me",
    section: "profile",
    key: "employee",
    type: "object",
  },
  {
    path: "/attendance/my-attendance",
    section: "attendance",
    key: "attendance",
    type: "array",
  },
  {
    path: "/leaves/my",
    section: "leave requests",
    key: "leaves",
    type: "array",
  },
  { path: "/payroll/my", section: "payslips", key: "payslips", type: "array" },
  {
    path: "/holidays",
    section: "holiday calendar",
    key: "holidays",
    type: "array",
  },
  {
    path: "/attendance/policy",
    section: "attendance settings",
    key: "attendancePolicy",
    responseKey: "policy",
    type: "object",
  },
];

const getDateKey = (value, timezone = "Asia/Kolkata") => {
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

const formatTime = (value, timezone = "Asia/Kolkata") => {
  if (!value) return "--";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: timezone,
  });
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const humanize = (value) =>
  String(value || "")
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getPayrollPeriod = (payslip) => {
  if (!payslip?.month || !payslip?.year) return "Latest available payslip";

  return new Date(
    Number(payslip.year),
    Number(payslip.month) - 1,
    1,
  ).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
};

const QuickAction = ({ title, description, icon: Icon, to }) => {
  return (
    <Link
      to={to}
      className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition duration-300 hover:border-blue-200 hover:bg-blue-50/40 hover:shadow-md"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
        <Icon size={22} />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>

      <ChevronRight
        size={19}
        className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600"
      />
    </Link>
  );
};

const EmptyState = ({ icon: Icon, title, description }) => {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-9 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <Icon size={23} />
      </div>

      <h4 className="mt-3 text-sm font-semibold text-slate-700">{title}</h4>

      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
        {description}
      </p>
    </div>
  );
};

const EmployeeDashboard = () => {
  const { user, accessToken } = useAuth();
  const [dashboardData, setDashboardData] = useState(initialDashboardData);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [sectionErrors, setSectionErrors] = useState({});
  const [profileImageUploading, setProfileImageUploading] = useState(false);
  const [profileImageMessage, setProfileImageMessage] = useState("");

  const fetchDashboardData = useCallback(
    async ({ silent = false } = {}) => {
      if (!accessToken) {
        setLoading(false);
        setSectionErrors(
          Object.fromEntries(
            dashboardRequests.map(({ key }) => [
              key,
              "Authentication required",
            ]),
          ),
        );
        setError("Please log in to view your employee dashboard.");
        return;
      }

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const config = {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      };

      try {
        const results = await Promise.allSettled(
          dashboardRequests.map(({ path }) => api.get(path, config)),
        );

        const nextErrors = {};
        const updates = {};

        results.forEach((result, index) => {
          const request = dashboardRequests[index];
          if (result.status !== "fulfilled") {
            nextErrors[request.key] =
              result.reason?.response?.data?.message ||
              result.reason?.message ||
              "Request failed";
            return;
          }

          const payload = result.value.data;
          const value = payload?.[request.responseKey || request.key];
          const validValue =
            request.type === "array"
              ? Array.isArray(value)
              : value && typeof value === "object" && !Array.isArray(value);

          if (payload?.success !== true || !validValue) {
            nextErrors[request.key] =
              payload?.message || "The server returned an unexpected response";
            return;
          }

          updates[request.key] = value;
        });

        setDashboardData((previous) => ({ ...previous, ...updates }));
        setSectionErrors(nextErrors);

        const failedSections = dashboardRequests
          .filter((request) => nextErrors[request.key])
          .map((request) => request.section);

        setError(
          failedSections.length
            ? `Could not load ${failedSections.join(", ")}. Refresh to try again.`
            : "",
        );
      } catch (requestError) {
        console.error("Employee dashboard fetch error:", requestError);
        setSectionErrors(
          Object.fromEntries(
            dashboardRequests.map(({ key }) => [key, "Request failed"]),
          ),
        );
        setError("Unable to refresh dashboard data. Please try again.");
      } finally {
        if (!silent) setLoading(false);
        setRefreshing(false);
      }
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

  const personal = dashboardData.employee?.personalInfo || {};
  const employeeName =
    [personal.firstName, personal.middleName, personal.lastName]
      .filter(Boolean)
      .join(" ") ||
    user?.fullName ||
    "Employee";
  const accountEmail = personal.workEmail || user?.email;
  const employmentStatus =
    dashboardData.employee?.employmentInfo?.employmentStatus;
  const accountStatus = employmentStatus
    ? humanize(employmentStatus)
    : "Active session";

  const firstName = employeeName.split(" ")[0];
  const timezone = dashboardData.attendancePolicy?.timezone || "Asia/Kolkata";

  const currentMonth = getDateKey(new Date(), timezone).slice(0, 7);
  const currentMonthAttendance = dashboardData.attendance.filter((record) =>
    getStoredDateKey(record.attendanceDate).startsWith(currentMonth),
  );
  const pendingLeaveCount = dashboardData.leaves.filter(
    (leave) => leave.status === "PENDING",
  ).length;
  const latestPayslip = dashboardData.payslips[0];
  const todayKey = getDateKey(new Date(), timezone);

  const upcomingHolidays = useMemo(
    () =>
      dashboardData.holidays
        .filter((holiday) => getStoredDateKey(holiday.date) >= todayKey)
        .sort((left, right) =>
          getStoredDateKey(left.date).localeCompare(
            getStoredDateKey(right.date),
          ),
        )
        .slice(0, 3),
    [dashboardData.holidays, todayKey, timezone],
  );

  const handleProfileImageUpload = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileImageMessage("Please select an image file.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileImageMessage("Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("profileImage", file);

    try {
      setProfileImageUploading(true);
      setProfileImageMessage("");

      const response = await api.patch(
        "/employees/me/profile-image",
        formData,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      if (response.data.success) {
        const newImage =
          response.data.employee?.profileImage || response.data.profileImage;

        if (newImage) {
          setDashboardData((previous) => ({
            ...previous,
            employee: {
              ...previous.employee,
              profileImage: newImage,
            },
          }));
        }

        setProfileImageMessage("Profile picture updated successfully.");
      }
    } catch (error) {
      console.error("Profile image upload error:", error);

      setProfileImageMessage(
        error.response?.data?.message || "Failed to upload profile picture.",
      );
    } finally {
      setProfileImageUploading(false);
      e.target.value = "";
    }
  };

  const recentActivity = useMemo(() => {
    const activity = [
      ...dashboardData.attendance.map((record) => ({
        id: `attendance-${record._id}`,
        kind: "attendance",
        title: "Attendance recorded",
        description: `${humanize(record.status)}${record.isLate || record.status === "LATE" ? ` · Late ${record.lateMinutes || 0} min` : ""} · Check-in ${formatTime(record.checkIn, timezone)}`,
        date: record.attendanceDate,
        icon: CalendarCheck,
        iconClassName: "bg-blue-50 text-blue-600",
      })),
      ...dashboardData.leaves.map((leave) => ({
        id: `leave-${leave._id}`,
        kind: "leave",
        title: `${humanize(leave.leaveType)} leave ${humanize(leave.status).toLowerCase()}`,
        description: `${formatStoredDate(leave.startDate)} · ${leave.totalDays || 0} day(s)`,
        date: leave.updatedAt || leave.createdAt || leave.startDate,
        icon: CalendarDays,
        iconClassName: "bg-violet-50 text-violet-600",
      })),
      ...dashboardData.payslips.map((payslip) => ({
        id: `payslip-${payslip._id}`,
        kind: "payslip",
        title: "Payslip available",
        description: `${getPayrollPeriod(payslip)} · ${formatCurrency(payslip.netSalary)}`,
        date:
          payslip.paidAt ||
          payslip.approvedAt ||
          payslip.updatedAt ||
          payslip.createdAt,
        icon: Wallet,
        iconClassName: "bg-emerald-50 text-emerald-600",
      })),
    ];

    return activity
      .sort(
        (left, right) => new Date(right.date || 0) - new Date(left.date || 0),
      )
      .slice(0, 4);
  }, [
    dashboardData.attendance,
    dashboardData.leaves,
    dashboardData.payslips,
    timezone,
  ]);

  return (
    <div className="space-y-7 pb-3">
      <PageHeader
        eyebrow="People Operations"
        title="Employee Dashboard"
        description={`Welcome back, ${firstName}. Keep up with your attendance, leave, compensation and employee services from one place.`}
        icon={BriefcaseBusiness}
        actions={
          <>
            <PageHeaderAction
              icon={RefreshCw}
              loading={refreshing}
              onClick={() => fetchDashboardData({ silent: true })}
            >
              Refresh
            </PageHeaderAction>
            <PageHeaderAction
              as={Link}
              to="/employee/profile"
              icon={ArrowUpRight}
              variant="primary"
            >
              My Profile
            </PageHeaderAction>
          </>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p className="flex-1 leading-5">{error}</p>
          <button
            type="button"
            onClick={() => fetchDashboardData({ silent: true })}
            className="shrink-0 font-semibold text-amber-900 underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">My Overview</h2>
            <p className="mt-1 text-xs text-slate-500">
              Your personal employment summary.
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600">
            Personal Summary
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Attendance"
            value={
              sectionErrors.attendance
                ? "Unavailable"
                : currentMonthAttendance.length
            }
            description={
              sectionErrors.attendance
                ? "Attendance data could not be loaded"
                : `${currentMonthAttendance.filter((record) => record.status === "PRESENT").length} present days this month`
            }
            icon={CalendarCheck}
            iconBg="bg-blue-50"
            iconColor="text-blue-600"
            loading={loading}
          />

          <StatCard
            title="Pending Leaves"
            value={sectionErrors.leaves ? "Unavailable" : pendingLeaveCount}
            description={
              sectionErrors.leaves
                ? "Leave data could not be loaded"
                : "Requests awaiting HR review"
            }
            icon={CalendarDays}
            iconBg="bg-violet-50"
            iconColor="text-violet-600"
            loading={loading}
          />

          <StatCard
            title="Latest Net Pay"
            value={
              sectionErrors.payslips
                ? "Unavailable"
                : latestPayslip
                  ? formatCurrency(latestPayslip.netSalary)
                  : "—"
            }
            description={
              sectionErrors.payslips
                ? "Payslip data could not be loaded"
                : latestPayslip
                  ? `${humanize(latestPayslip.status)} · ${getPayrollPeriod(latestPayslip)}`
                  : "No approved payslip yet"
            }
            icon={CircleDollarSign}
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
            loading={loading}
          />

          <StatCard
            title="Payslips"
            value={
              sectionErrors.payslips
                ? "Unavailable"
                : dashboardData.payslips.length
            }
            description={
              sectionErrors.payslips
                ? "Payslip data could not be loaded"
                : "Available approved records"
            }
            icon={FileText}
            iconBg="bg-amber-50"
            iconColor="text-amber-600"
            loading={loading}
          />
        </div>
      </section>

      {/* Quick Actions */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>
          <p className="mt-1 text-xs text-slate-500">
            Quickly access your employee services.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <QuickAction
            title="View Attendance"
            description="Check your daily attendance records"
            icon={Clock3}
            to="/employee/attendance"
          />

          <QuickAction
            title="Apply for Leave"
            description="Submit and track leave requests"
            icon={CalendarDays}
            to="/employee/leaves"
          />

          <QuickAction
            title="View Salary"
            description="Check your salary structure"
            icon={Wallet}
            to="/employee/salary"
          />

          <QuickAction
            title="Download Payslips"
            description="Access your monthly payslips"
            icon={FileText}
            to="/employee/payslips"
          />

          <QuickAction
            title="My Documents"
            description="Access your employment documents"
            icon={BriefcaseBusiness}
            to="/employee/documents"
          />

          <QuickAction
            title="Bank Details"
            description="View your registered bank details"
            icon={UserRound}
            to="/employee/bank-details"
          />
        </div>
      </section>

      {/* Bottom Sections */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Recent Activity */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="font-bold text-slate-900">Recent Activity</h3>
              <p className="mt-1 text-xs text-slate-500">
                Your latest workplace activities.
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <TrendingUp size={20} />
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="flex animate-pulse items-center gap-3"
                >
                  <div className="h-10 w-10 rounded-xl bg-slate-100" />
                  <div className="flex-1">
                    <div className="h-3 w-40 rounded bg-slate-200" />
                    <div className="mt-2 h-3 w-56 max-w-full rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentActivity.length ? (
            <div className="divide-y divide-slate-100 px-5">
              {recentActivity.map((activity) => {
                const ActivityIcon = activity.icon;

                return (
                  <div
                    key={activity.id}
                    className="flex items-start gap-3 py-4 first:pt-4"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${activity.iconClassName}`}
                    >
                      <ActivityIcon size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-800">
                        {activity.title}
                      </p>
                      <p className="mt-1 wrap-break-word text-xs leading-5 text-slate-500">
                        {activity.description}
                      </p>
                    </div>
                    <time className="shrink-0 text-[11px] font-medium text-slate-400">
                      {formatDate(activity.date, timezone)}
                    </time>
                  </div>
                );
              })}
            </div>
          ) : sectionErrors.attendance ||
            sectionErrors.leaves ||
            sectionErrors.payslips ? (
            <EmptyState
              icon={AlertCircle}
              title="Activity could not be loaded"
              description="Refresh the dashboard to try loading your latest updates again."
            />
          ) : (
            <EmptyState
              icon={Bell}
              title="No recent activity"
              description="Your attendance, leave and payslip updates will appear here."
            />
          )}
        </div>

        {/* Upcoming Holidays */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="font-bold text-slate-900">Upcoming Holidays</h3>
              <p className="mt-1 text-xs text-slate-500">
                Stay informed about company holidays.
              </p>
            </div>

            <Link
              to="/employee/holidays"
              className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View All
              <ArrowUpRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 2 }).map((_, index) => (
                <div
                  key={index}
                  className="flex animate-pulse items-center gap-3"
                >
                  <div className="h-10 w-10 rounded-xl bg-slate-100" />
                  <div className="flex-1">
                    <div className="h-3 w-36 rounded bg-slate-200" />
                    <div className="mt-2 h-3 w-24 rounded bg-slate-100" />
                  </div>
                  <div className="h-3 w-20 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : upcomingHolidays.length ? (
            <div className="divide-y divide-slate-100 px-5">
              {upcomingHolidays.map((holiday) => (
                <div
                  key={holiday._id}
                  className="flex items-center gap-3 py-4 first:pt-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <CalendarDays size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {holiday.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {humanize(holiday.type) || "Company holiday"}
                    </p>
                  </div>
                  <time
                    dateTime={holiday.date}
                    className="shrink-0 text-xs font-semibold text-slate-600"
                  >
                    {formatStoredDate(holiday.date)}
                  </time>
                </div>
              ))}
            </div>
          ) : sectionErrors.holidays ? (
            <EmptyState
              icon={AlertCircle}
              title="Holiday calendar unavailable"
              description="Refresh the dashboard to try loading the company holiday calendar again."
            />
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="No upcoming holidays"
              description="There are no upcoming dates on the company holiday calendar."
            />
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-3 py-4 gap-3">
            <div>
              <h3 className="font-bold text-slate-900">Account Information</h3>
              <p className="mt-1 text-xs text-slate-500">
                Your registered employee account.
              </p>
            </div>

            <Link
              to="/employee/profile"
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Manage Profile
              <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 px-5">
            <div>
              <div className="flex items-center justify-between gap-3 py-3">
                <p className="text-xs font-medium text-slate-400">Full Name</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {employeeName}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 py-4">
                <p className="text-xs font-medium text-slate-400">
                  Email Address
                </p>
                <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                  {accountEmail || "Not available"}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 py-4">
                <p className="text-xs font-medium text-slate-400">
                  Account Role
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {humanize(user?.role) || "Employee"}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 py-4">
                <p className="text-xs font-medium text-slate-400">
                  Account Status
                </p>
                <p className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-emerald-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {accountStatus}
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {/* PROFILE IMAGE SECTION - ADD HERE */}
                <div className="flex items-center gap-4 py-5">
                  <div className="relative">
                    <EmployeeAvatar
                      employee={dashboardData.employee}
                      name={employeeName}
                      className="h-20 w-20 rounded-full border-2 border-slate-200"
                      fallbackClassName="bg-blue-100 text-blue-700"
                    />

                    <label
                      title="Change profile picture"
                      className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white hover:bg-blue-700"
                    >
                      {profileImageUploading ? (
                        <RefreshCw size={14} className="animate-spin" />
                      ) : (
                        <Camera size={14} />
                      )}

                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={profileImageUploading}
                        onChange={handleProfileImageUpload}
                      />
                    </label>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {employeeName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Update your profile picture
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      JPG, PNG or other image formats · Maximum 5 MB
                    </p>
                  </div>
                </div>

                {profileImageMessage && (
                  <p className="pb-3 text-sm text-blue-600" role="status">
                    {profileImageMessage}
                  </p>
                )} 
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default EmployeeDashboard;
