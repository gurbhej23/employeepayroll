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
  <div className="group flex min-h-[5.75rem] min-w-0 items-start gap-3 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/80 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-100/50">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100 transition group-hover:bg-indigo-600 group-hover:text-white group-hover:ring-indigo-600">
      <Icon size={18} strokeWidth={2} />
    </div>

    <div className="min-w-0 flex-1">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
        {label}
      </p>

      <p
        className={`mt-1.5 break-words text-sm font-semibold leading-5 text-slate-800 ${valueClassName}`}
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
    className={`overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/60 ${className}`}
  >
    <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-blue-50 text-indigo-600 ring-1 ring-inset ring-indigo-100/80">
        <Icon size={19} strokeWidth={2} />
      </div>

      <div>
        <h3 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          {title}
        </h3>
        <p className="mt-0.5 text-xs leading-5 text-slate-500">
          {description}
        </p>
      </div>
    </div>

    <div
      className={`grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2 sm:p-6 ${contentClassName}`}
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
      <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-5">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-600 to-blue-500 text-white shadow-lg shadow-indigo-200">
          <RefreshCw size={25} className="animate-spin" />
        </div>

        <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
          Loading Your Profile
        </h3>

        <p className="mt-1 text-center text-sm text-slate-500">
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
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/60">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 ring-1 ring-inset ring-rose-100">
            <AlertCircle size={28} />
          </div>

          <h2 className="mt-5 text-xl font-bold tracking-tight text-slate-900">
            Profile Unavailable
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error || "Employee information could not be found."}
          </p>

          <button
            type="button"
            onClick={fetchProfile}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-100"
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
    <div className="space-y-6 pb-4">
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

      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-lg shadow-slate-200/50">
        <div className="relative isolate overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-900 px-5 py-7 sm:px-8 sm:py-9">
          <div
            aria-hidden="true"
            className="absolute -right-10 -top-24 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-36 left-1/3 h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl"
          />

          <div className="relative flex flex-col gap-5 md:flex-row md:items-center">
            <div className="w-fit rounded-[1.65rem] border border-white/30 bg-white/15 p-1.5 shadow-xl shadow-slate-950/25 backdrop-blur-sm">
              <EmployeeAvatar
                employee={employee}
                name={fullName}
                className="h-20 w-20 rounded-3xl text-2xl ring-2 ring-white/70 sm:h-24 sm:w-24"
                fallbackClassName="bg-gradient-to-br from-indigo-500 to-blue-400 text-white"
              />
            </div>

            <div className="min-w-0 flex-1 text-white">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {fullName}
                </h2>
                <BadgeCheck
                  size={20}
                  className="shrink-0 text-cyan-300"
                  aria-label="Verified employee"
                />
              </div>

              <p className="mt-1 text-sm font-medium text-indigo-100 sm:text-base">
                {employment.designation || "Employee"}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white/90 backdrop-blur-sm">
                  <Hash size={14} className="text-indigo-200" />
                  {employment.employeeCode || "ID unavailable"}
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white/90 backdrop-blur-sm">
                  <Building2 size={14} className="text-indigo-200" />
                  {department || "Department unavailable"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm md:min-w-44 md:flex-col md:items-start">
              <span className="text-xs font-medium text-indigo-100">
                Employment status
              </span>
              <StatusBadge status={employmentStatus} indicator="icon" />
            </div>
          </div>
        </div>

        <div className="grid gap-px bg-slate-100 sm:grid-cols-3">
          <div className="bg-white px-5 py-4 sm:px-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Work email
            </p>
            <p className="mt-1 break-all text-sm font-semibold text-slate-800">
              {personal.workEmail || "Not provided"}
            </p>
          </div>
          <div className="bg-white px-5 py-4 sm:px-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Joined
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {formatDate(employment.joiningDate)}
            </p>
          </div>
          <div className="bg-white px-5 py-4 sm:px-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Employment type
            </p>
            <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
              {employment.employmentType?.replaceAll("_", " ").toLowerCase() ||
                "Not provided"}
            </p>
          </div>
        </div>
      </section>

      {/* PROFILE INFORMATION */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* PERSONAL INFORMATION */}

        <Section
          className="xl:col-span-7"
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
          className="xl:col-span-5"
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
          className="xl:col-span-12"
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

      <div className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 to-blue-50/70 p-4 sm:p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-inset ring-indigo-100">
          <ShieldCheck size={19} />
        </div>

        <div>
          <p className="text-sm font-bold text-slate-900">
            Need to update your details?
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-600">
            Your profile is securely linked to your employee account. Contact
            your HR administrator to request a correction.
          </p>
        </div>
      </div>
    </div>
  );
};

export default EmployeeProfile;
