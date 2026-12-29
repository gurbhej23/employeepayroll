import { useCallback, useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  Phone,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ShieldCheck,
  Clock,
  Hash,
  BadgeCheck,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import { StatusBadge } from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";
import EmployeeAvatar from "../../components/EmployeeAvatar";

// ======================================
// REUSABLE INFO ITEM
// ======================================

const InfoItem = ({ icon: Icon, label, value, valueClassName = "" }) => (
  <div className="flex min-h-22 min-w-0 items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm ring-1 ring-inset ring-slate-100">
      <Icon size={19} />
    </div>

    <div className="min-w-0 flex-1">
      <p className="text-xs font-semibold tracking-wide text-slate-500">
        {label}
      </p>

      <p
        className={`mt-1.5 wrap-break-words text-sm font-semibold leading-5 text-slate-900 ${valueClassName}`}
      >
        {value || "Not provided"}
      </p>
    </div>
  </div>
);

// ======================================
// REUSABLE SECTION
// ======================================

const Section = ({
  title,
  description,
  icon: Icon,
  children,
  className = "",
  contentClassName = "",
}) => (
  <section
    className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
  >
    <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/40 px-5 py-5 sm:px-6">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
        <Icon size={20} strokeWidth={2} />
      </div>

      <div>
        <h3 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          {title}
        </h3>
        <p className="mt-0.5 text-xs leading-5 text-slate-500 sm:text-sm">
          {description}
        </p>
      </div>
    </div>

    <div
      className={`grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6 ${contentClassName}`}
    >
      {children}
    </div>
  </section>
);

// ======================================
// FORMAT DATE
// ======================================

const formatDate = (date) => {
  if (!date) return "Not provided";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not provided";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

// ======================================
// EMPLOYEE PROFILE
// ======================================

const EmployeeProfile = () => {
  const { user, accessToken } = useAuth();

  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ======================================
  // FETCH LOGGED-IN EMPLOYEE PROFILE
  // ======================================

  const fetchProfile = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError("");

        const response = await api.get("/employees/me", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (response.data.success) {
          setEmployee(response.data.employee);
        } else {
          setError(
            response.data.message || "Unable to fetch employee profile.",
          );
        }
      } catch (err) {
        console.error("Employee Profile Error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load your profile. Please try again.",
        );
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
      if (!active) return;
      if (accessToken) {
        fetchProfile();
      } else {
        setLoading(false);
        setError("Please log in to view your profile.");
      }
    });

    return () => {
      active = false;
    };
  }, [accessToken, fetchProfile]);

  // ======================================
  // LOADING SCREEN
  // ======================================

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <RefreshCw size={27} className="animate-spin" />
        </div>

        <h3 className="mt-5 text-lg font-bold text-slate-800">
          Loading Your Profile
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Please wait while we fetch your information.
        </p>
      </div>
    );
  }

  // ======================================
  // ERROR SCREEN
  // ======================================

  if (error || !employee) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertCircle size={28} />
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Profile Unavailable
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error || "Employee information could not be found."}
          </p>

          <button
            onClick={fetchProfile}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ======================================
  // EMPLOYEE DATA
  // ======================================

  const personal = employee.personalInfo || {};
  const employment = employee.employmentInfo || {};

  const fullName =
    [personal.firstName, personal.middleName, personal.lastName]
      .filter(Boolean)
      .join(" ") ||
    user?.fullName ||
    "Employee";

  const department =
    typeof employment.departmentId === "object"
      ? employment.departmentId?.departmentName
      : null;

  const manager =
    typeof employment.reportingManagerId === "object"
      ? [
          employment.reportingManagerId?.personalInfo?.firstName,
          employment.reportingManagerId?.personalInfo?.lastName,
        ]
          .filter(Boolean)
          .join(" ")
      : null;

  const employmentStatus = employment.employmentStatus || "Not available";

  const accountEmail = user?.email || personal.workEmail;

  // ======================================
  // UI
  // ======================================

  return (
    <div className="space-y-7 pb-3">
      <PageHeader
        eyebrow="People Operations"
        title="My Profile"
        description="Review your personal details, employment information and employee account."
        icon={UserRound}
        actions={
          <PageHeaderAction
            icon={RefreshCw}
            loading={refreshing}
            onClick={() => fetchProfile({ silent: true })}
          >
            Refresh Profile
          </PageHeaderAction>
        }
      />

      <section className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <EmployeeAvatar
          employee={employee}
          name={fullName}
          className="h-16 w-16 rounded-2xl text-xl shadow-lg shadow-indigo-200 sm:h-18 sm:w-18"
          fallbackClassName="bg-linear-to-br from-indigo-600 to-blue-500 text-white"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {fullName}
            </h2>
            <BadgeCheck size={19} className="text-blue-600" />
          </div>

          <p className="mt-1 text-sm font-medium text-slate-500">
            {employment.designation || "Employee"}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
              <Hash size={14} className="text-slate-400" />
              {employment.employeeCode || "ID unavailable"}
            </span>
            <span className="inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
              <Building2 size={14} className="text-slate-400" />
              {department || "Department unavailable"}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <p className="text-xs font-medium text-slate-500">
            Employment status
          </p>
          <StatusBadge status={employmentStatus} indicator="icon" />
        </div>
      </section>

      {/* PROFILE INFORMATION */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* PERSONAL INFORMATION */}

        <Section
          title="Personal Information"
          description="Your personal contact information"
          icon={UserRound}
        >
          <InfoItem icon={UserRound} label="Full Name" value={fullName} />

          <InfoItem
            icon={Mail}
            label="Work Email"
            value={personal.workEmail}
            valueClassName="break-all"
          />

          <InfoItem icon={Phone} label="Phone Number" value={personal.phone} />
        </Section>

        {/* ACCOUNT INFORMATION */}

        <Section
          title="Account Information"
          description="Your PayrollPro login details"
          icon={ShieldCheck}
        >
          <InfoItem
            icon={Mail}
            label="Login Email"
            value={accountEmail}
            valueClassName="break-all"
          />

          <InfoItem
            icon={UserRound}
            label="Account Name"
            value={user?.fullName || fullName}
          />

          <InfoItem icon={ShieldCheck} label="Account Role" value="EMPLOYEE" />
        </Section>

        <Section
          className="xl:col-span-2"
          contentClassName="xl:grid-cols-3"
          title="Employment Information"
          description="Your official role, reporting line and work assignment"
          icon={BriefcaseBusiness}
        >
          <InfoItem
            icon={Hash}
            label="Employee ID"
            value={employment.employeeCode}
          />

          <InfoItem
            icon={BriefcaseBusiness}
            label="Designation"
            value={employment.designation}
          />

          <InfoItem icon={Building2} label="Department" value={department} />

          <InfoItem
            icon={CalendarDays}
            label="Joining Date"
            value={formatDate(employment.joiningDate)}
          />

          <InfoItem
            icon={BadgeCheck}
            label="Employment Type"
            value={employment.employmentType?.replaceAll("_", " ")}
          />

          <InfoItem icon={Clock} label="Reporting Manager" value={manager} />
        </Section>
      </div>

      {/* FOOTER */}

      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-blue-600" />

        <div>
          <p className="text-sm font-semibold text-blue-900">
            Your profile information
          </p>

          <p className="mt-1 text-xs leading-5 text-blue-700">
            These details are fetched securely from your employee account.
            Contact your HR administrator if any information needs correction.
          </p>
        </div>
      </div>
    </div>
  );
};

export default EmployeeProfile;
