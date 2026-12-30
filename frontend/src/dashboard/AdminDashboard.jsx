import { useCallback, useEffect, useState } from "react";

import { LayoutDashboard, RefreshCw, AlertCircle } from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

import DashboardStats from "../components/dashboard/DashboardStats";
import PageHeader, { PageHeaderAction } from "../components/ui/PageHeader";

import ClockInOut, {
  AttendanceOverviewCard,
} from "../components/checkinandout/CheckInOut";

const initialStats = {
  totalEmployees: 0,
  activeEmployee: 0,
  pendingEmployee: 0,
  monthlyPayroll: 0,
  attendanceEmployee: 0,
  leaveEmployee: 0,
  pendingLeave: 0,
  payrollPending: 0,
};

const AdminDashboard = () => {
  const { accessToken } = useAuth();

  const [show, setShow] = useState(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // --------------------------------
  // FETCH DASHBOARD DATA
  // --------------------------------

  const requestDashboardData = useCallback(async () => {
    if (!accessToken) return null;

    const config = {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    };

    const [
      employeeResponse,
      pendingEmployeeResponse,
      payrollResponse,
      attendanceResponse,
      leaveResponse,
    ] = await Promise.all([
      api.get("/employees?page=1&limit=100", config),
      api.get("/employees/pending", config),
      api.get("/payroll", config),
      api.get("/attendance/all-attendance", config),
      api.get("/leaves", config),
    ]);

    const employees = employeeResponse.data.data || employeeResponse.data.employees || [];
    const activeCount = employees.filter(
      (employee) => employee.employmentInfo?.employmentStatus === "ACTIVE",
    ).length;
    const pendingEmployeeCount =
      pendingEmployeeResponse.data.count ??
      pendingEmployeeResponse.data.employees?.length ??
      0;

    const payrolls = payrollResponse.data.payrolls || [];
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    const monthlyPayroll = payrolls
      .filter(
        (item) =>
          Number(item.month) === currentMonth &&
          Number(item.year) === currentYear &&
          item.status !== "CANCELLED",
      )
      .reduce((total, item) => total + Number(item.netSalary || 0), 0);
    const payrollPending = payrolls.filter(
      (item) => item.status === "PENDING_APPROVAL",
    ).length;

    const attendanceCount = attendanceResponse.data.count ?? 0;
    const leaves = leaveResponse.data.leaves || [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const leaveCount = leaves.filter((item) => {
      if (item.status !== "APPROVED") return false;

      const startDate = new Date(item.startDate);
      const endDate = new Date(item.endDate);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(0, 0, 0, 0);

      return today >= startDate && today <= endDate;
    }).length;
    const pendingLeave = leaves.filter(
      (item) => item.status === "PENDING",
    ).length;

    return {
      totalEmployees:
        employeeResponse.data.pagination?.totalEmployees ??
        employeeResponse.data.totalEmployees ??
        employees.length,
      activeEmployee: activeCount,
      pendingEmployee: pendingEmployeeCount,
      monthlyPayroll,
      attendanceEmployee: attendanceCount,
      leaveEmployee: leaveCount,
      pendingLeave,
      payrollPending,
    };
  }, [accessToken]);

  const refreshDashboardData = () => {
    setLoading(true);
    setError("");
    requestDashboardData()
      .then((data) => {
        if (data) setShow(data);
        setError("");
      })
      .catch((error) => {
        console.error("Dashboard error:", error);
        setError(
          error.response?.data?.message ||
            "Unable to load dashboard information. Please try again.",
        );
      })
      .finally(() => setLoading(false));
  };

  // --------------------------------
  // INITIAL FETCH
  // --------------------------------

  useEffect(() => {
    if (!accessToken) return;

    let active = true;

    requestDashboardData()
      .then((data) => {
        if (!active || !data) return;
        setShow(data);
        setError("");
      })
      .catch((error) => {
        if (!active) return;
        console.error("Dashboard error:", error);
        setError(
          error.response?.data?.message ||
            "Unable to load dashboard information. Please try again.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, requestDashboardData]);

  // --------------------------------
  // CURRENT DATE
  // --------------------------------

  // --------------------------------
  // RETURN
  // --------------------------------

  return (
    <div className="min-w-0 space-y-7">
      <PageHeader
        eyebrow="Admin Overview"
        title="Dashboard"
        description="Monitor your workforce, attendance and payroll in one place."
        icon={LayoutDashboard}
        actions={
          <PageHeaderAction
            icon={RefreshCw}
            onClick={refreshDashboardData}
            loading={loading}
          >
            {loading ? "Refreshing..." : "Refresh Dashboard"}
          </PageHeaderAction>
        }
      />

      {/* ERROR MESSAGE */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-600" />

          <div className="flex-1">
            <p className="text-sm font-semibold text-red-800">
              Dashboard loading failed
            </p>

            <p className="mt-1 text-sm text-red-700">{error}</p>
          </div>

          <button
            onClick={refreshDashboardData}
            className="text-sm font-semibold text-red-700 hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* STATISTICS */}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="relative flex min-h-[142px] animate-pulse flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-blue-500" />
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="h-4 w-32 rounded bg-slate-200" />
                  <div className="mt-3 h-9 w-20 rounded bg-slate-200" />
                </div>
                <div className="h-12 w-12 shrink-0 rounded-xl bg-blue-50" />
              </div>
              <div className="border-t border-slate-100 pt-3">
                <div className="h-4 w-36 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DashboardStats show={show} />
      )}

      {/* ATTENDANCE SECTION */}

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Attendance Management
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Monitor attendance activity and employee check-in/check-out.
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-1 items-stretch gap-5 xl:grid-cols-2">
          <div className="min-w-0">
            <AttendanceOverviewCard />
          </div>

          <div className="min-w-0">
            <ClockInOut activeEmployeeCount={show.activeEmployee} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
