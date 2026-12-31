import { useCallback, useEffect, useRef, useState } from "react";

import { LayoutDashboard, RefreshCw, AlertCircle } from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { getDateKeyInTimezone } from "../utils/attendanceTimezone";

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
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [attendanceError, setAttendanceError] = useState("");
  const [selectedAttendanceDate, setSelectedAttendanceDate] = useState(() =>
    getDateKeyInTimezone(new Date()),
  );
  const attendanceRequestId = useRef(0);

  // --------------------------------
  // FETCH DASHBOARD DATA
  // --------------------------------

  const requestDashboardData = useCallback(async () => {
    if (!accessToken) return null;

    const response = await api.get("/dashboard/admin-summary", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const summary = response.data?.summary;
    if (
      response.data?.success !== true ||
      !summary ||
      !Array.isArray(summary.attendanceRecords)
    ) {
      throw new Error(
        response.data?.message || "The server returned an unexpected dashboard response.",
      );
    }

    return summary;
  }, [accessToken]);

  const applyDashboardData = useCallback((data) => {
    const stats = { ...data };
    delete stats.attendanceRecords;
    setShow(stats);
  }, []);

  const loadAttendanceForDate = useCallback(async (date) => {
    if (!accessToken || !date) return;

    const requestId = ++attendanceRequestId.current;
    setAttendanceLoading(true);
    setAttendanceError("");

    try {
      const response = await api.get("/attendance/by-date", {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: { date },
      });
      if (
        response.data?.success !== true ||
        !Array.isArray(response.data.attendance)
      ) {
        throw new Error(
          response.data?.message ||
            "The server returned an unexpected attendance response.",
        );
      }

      if (requestId === attendanceRequestId.current) {
        setAttendanceRecords(response.data.attendance);
      }
    } catch (attendanceRequestError) {
      if (requestId === attendanceRequestId.current) {
        console.error("Attendance date request failed:", attendanceRequestError);
        setAttendanceRecords([]);
        setAttendanceError(
          attendanceRequestError.response?.data?.message ||
            attendanceRequestError.message ||
            "Unable to load attendance for this date.",
        );
      }
    } finally {
      if (requestId === attendanceRequestId.current) {
        setAttendanceLoading(false);
      }
    }
  }, [accessToken]);

  const refreshDashboardData = useCallback(
    async (refreshStats = true) => {
      if (!refreshStats) {
        return loadAttendanceForDate(selectedAttendanceDate);
      }

      setLoading(true);
      setError("");
      try {
        const attendanceRequest = loadAttendanceForDate(selectedAttendanceDate);
        const data = await requestDashboardData();
        if (data) applyDashboardData(data);
        await attendanceRequest;
      } catch (dashboardError) {
        console.error("Dashboard error:", dashboardError);
        const message =
          dashboardError.response?.data?.message ||
          dashboardError.message ||
          "Unable to load dashboard information. Please try again.";
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [
      applyDashboardData,
      loadAttendanceForDate,
      requestDashboardData,
      selectedAttendanceDate,
    ],
  );

  // --------------------------------
  // INITIAL FETCH
  // --------------------------------

  useEffect(() => {
    if (!accessToken) return;

    let active = true;

    requestDashboardData()
      .then((data) => {
        if (!active || !data) return;
        applyDashboardData(data);
        setError("");
      })
      .catch((error) => {
        if (!active) return;
        console.error("Dashboard error:", error);
        const message =
          error.response?.data?.message ||
          error.message ||
          "Unable to load dashboard information. Please try again.";
        setError(message);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [accessToken, applyDashboardData, requestDashboardData]);

  useEffect(() => {
    if (!accessToken) return undefined;

    let active = true;
    Promise.resolve().then(() => {
      if (active) loadAttendanceForDate(selectedAttendanceDate);
    });

    return () => {
      active = false;
    };
  }, [accessToken, loadAttendanceForDate, selectedAttendanceDate]);

  const handleAttendanceDateChange = useCallback((date) => {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    attendanceRequestId.current += 1;
    setAttendanceRecords([]);
    setSelectedAttendanceDate(date);
  }, []);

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
            onClick={() => refreshDashboardData(true)}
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
            onClick={() => refreshDashboardData(true)}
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
            <AttendanceOverviewCard
              attendanceRecords={attendanceRecords}
              selectedDate={selectedAttendanceDate}
              onDateChange={handleAttendanceDateChange}
              loading={attendanceLoading}
              error={attendanceError}
              onRefresh={() => refreshDashboardData(false)}
            />
          </div>

          <div className="min-w-0">
            <ClockInOut
              activeEmployeeCount={show.activeEmployee}
              attendanceRecords={attendanceRecords}
              selectedDate={selectedAttendanceDate}
              onDateChange={handleAttendanceDateChange}
              loading={attendanceLoading}
              error={attendanceError}
              onRefresh={() => refreshDashboardData(false)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
