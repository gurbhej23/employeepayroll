import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Camera,
  Clock3,
  Hash,
  Mail,
  Pencil,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import EmployeeAvatar from "../../components/EmployeeAvatar";
import ModalShell from "../../components/ui/ModalShell";
import { ToastNotice } from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";

const formatDate = (date) => {
  if (!date) return "Not provided";

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Not provided";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const humanize = (value) =>
  value
    ?.replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase()) || "Not provided";

const getPersonalInfo = (employee) => employee?.personalInfo || {};

const DetailRow = ({
  icon: Icon,
  label,
  value,
  accent = "indigo",
  valueClassName = "",
}) => (
  <div className="flex min-w-0 items-center gap-3 border-b border-slate-100 py-4 last:border-b-0">
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
        accent === "amber"
          ? "bg-amber-50 text-amber-700"
          : "bg-indigo-50 text-indigo-600"
      }`}
    >
      <Icon size={17} strokeWidth={1.9} />
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
        {label}
      </p>
      <p
        className={`mt-1 break-words text-base font-semibold leading-6 text-slate-900 ${valueClassName}`}
      >
        {value || "Not provided"}
      </p>
    </div>
  </div>
);

const TextField = ({ label, ...inputProps }) => (
  <label className="block">
    <span className="mb-1.5 block text-sm font-semibold text-slate-700">
      {label}
    </span>
    <input
      {...inputProps}
      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
    />
  </label>
);

const EmployeeProfile = () => {
  const { user, accessToken, updateUser } = useAuth();
  const photoInputRef = useRef(null);

  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    firstName: "",
    middleName: "",
    lastName: "",
    phone: "",
  });

  const fetchProfile = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (silent) setRefreshing(true);
        else setLoading(true);
        setError("");

        const response = await api.get("/employees/me", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!response.data?.success || !response.data?.employee) {
          throw new Error(
            response.data?.message || "Unable to fetch employee profile.",
          );
        }

        setEmployee(response.data.employee);
      } catch (requestError) {
        console.error("Employee profile fetch error:", requestError);
        setError(
          requestError.response?.data?.message ||
            requestError.message ||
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

  const openEditor = () => {
    const personal = getPersonalInfo(employee);
    setForm({
      firstName: personal.firstName || "",
      middleName: personal.middleName || "",
      lastName: personal.lastName || "",
      phone: personal.phone || "",
    });
    setEditing(true);
  };

  const closeEditor = () => {
    if (!savingProfile) setEditing(false);
  };

  const updateFormField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setNotice(null);

    try {
      const response = await api.patch(
        "/employees/me",
        {
          firstName: form.firstName.trim(),
          middleName: form.middleName.trim(),
          lastName: form.lastName.trim(),
          phone: form.phone.trim(),
        },
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );

      setEmployee(response.data.employee);
      updateUser({ fullName: response.data.user?.fullName });
      setEditing(false);
      setNotice({
        type: "success",
        message: "Your personal details have been updated.",
      });
    } catch (requestError) {
      console.error("Employee profile update error:", requestError);
      setNotice({
        type: "error",
        message:
          requestError.response?.data?.message ||
          "Unable to save your profile changes. Please try again.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    event.target.value = "";

    if (!file.type.startsWith("image/")) {
      setNotice({
        type: "error",
        message: "Choose an image file to continue.",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setNotice({ type: "error", message: "Image size must be under 5 MB." });
      return;
    }

    const imageForm = new FormData();
    imageForm.append("profileImage", file);

    setUploadingPhoto(true);
    setNotice(null);

    try {
      const response = await api.patch(
        "/employees/me/profile-image",
        imageForm,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      const profileImage =
        response.data?.employee?.profileImage || response.data?.profileImage;

      if (!response.data?.success || !profileImage) {
        throw new Error(
          response.data?.message || "The profile image could not be updated.",
        );
      }

      setEmployee((current) => ({ ...current, profileImage }));
      setNotice({ type: "success", message: "Profile photo updated." });
    } catch (requestError) {
      console.error("Employee profile photo upload error:", requestError);
      setNotice({
        type: "error",
        message:
          requestError.response?.data?.message ||
          requestError.message ||
          "Unable to update your photo. Please try again.",
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="h-9 w-48 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-64 animate-pulse rounded-[2rem] bg-slate-200" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-3xl bg-slate-200" />
          <div className="h-72 animate-pulse rounded-3xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (error || !employee) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/60">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle size={26} />
          </span>
          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Profile unavailable
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error || "Employee information could not be found."}
          </p>
          <button
            type="button"
            onClick={() => fetchProfile()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  const personal = getPersonalInfo(employee);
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
  const loginEmail = user?.email || "";
  const workEmail = personal.workEmail || "";
  const hasSeparateLoginEmail =
    loginEmail &&
    loginEmail.trim().toLowerCase() !== workEmail.trim().toLowerCase();
  const isActive = employment.employmentStatus === "ACTIVE";

  return (
    <div className="  space-y-6 ">
      <PageHeader
        eyebrow="Employee workspace"
        title="My profile"
        description="Your identity, contact details, and place in the team."
        icon={UserRound}
        actions={
          <PageHeaderAction
            icon={RefreshCw}
            loading={refreshing}
            onClick={() => fetchProfile({ silent: true })}
          >
            Refresh
          </PageHeaderAction>
        }
      />

      <section
        className="relative isolate overflow-hidden rounded-3xl bg-slate-950 text-white shadow-xl shadow-indigo-950/15"
        style={{
          background:
            "linear-gradient(118deg, #101b36 0%, #1e3471 56%, #087b9f 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-32 h-96 w-96 rounded-full border-[48px] border-white/[0.04]"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-36 right-[27%] h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-x-8 gap-y-6 p-6 sm:p-8 lg:p-9">
          <div className="flex min-w-[18rem] flex-1 flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="relative w-fit shrink-0">
              <EmployeeAvatar
                employee={employee}
                name={fullName}
                className="h-24 w-24 rounded-full text-2xl ring-4 ring-white/20 sm:h-28 sm:w-28"
                fallbackClassName="bg-indigo-500 text-white"
              />
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Choose a new profile photo"
                onChange={handlePhotoChange}
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                aria-label="Change photo"
                className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-white text-slate-800 shadow-md transition hover:scale-105 hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-70"
              >
                {uploadingPhoto ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Camera size={17} />
                )}
              </button>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-200">
                Employee profile
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                <h2 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
                  {fullName}
                </h2>
                <span
                  className={`  rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    isActive
                      ? "border-emerald-300/30 bg-emerald-300/15 text-emerald-100"
                      : "border-white/20 bg-white/10 text-white/90"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isActive ? "bg-emerald-300" : "bg-slate-300"
                    }`}
                  />
                  {humanize(employment.employmentStatus)}
                </span>
              </div>
              <p className="mt-2 text-base font-medium text-indigo-100">
                {employment.designation || "Team member"}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
                  <Hash size={13} className="text-cyan-200" />
                  {employment.employeeCode || "Employee ID unavailable"}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
                  <Building2 size={13} className="text-cyan-200" />
                  {department || "Department not assigned"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={openEditor}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-cyan-50 focus:outline-none focus:ring-4 focus:ring-white/20"
            >
              <Pencil size={16} />
              Edit personal details
            </button>
          </div>
        </div>
      </section>

      <ToastNotice
        message={notice?.message}
        type={notice?.type}
        onClose={() => setNotice(null)}
      />

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
              Your journey
            </p>
            <h3 className="mt-1 text-lg font-bold tracking-tight text-slate-900">
              Work at a glance
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              The key details of your role and team.
            </p>
          </div>
          <div className="px-5 py-2 sm:px-6 sm:py-3">
            <DetailRow
              icon={BriefcaseBusiness}
              label="Position"
              value={employment.designation}
            />
            <DetailRow icon={Building2} label="Department" value={department} />
            <DetailRow
              icon={CalendarDays}
              label="Joined the team"
              value={formatDate(employment.joiningDate)}
            />
            <DetailRow
              icon={Clock3}
              label="Employment type"
              value={humanize(employment.employmentType)}
            />
            <DetailRow
              icon={UserRound}
              label="Reporting manager"
              value={manager}
            />
          </div>
        </section>

        <div className="space-y-5">
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
                  Your details
                </p>
                <h3 className="mt-1 text-lg font-bold tracking-tight text-slate-900">
                  Personal information
                </h3>
              </div>
            </div>
            <div className="px-5 py-2 sm:px-6 sm:py-3">
              <DetailRow icon={UserRound} label="Full name" value={fullName} />
              <DetailRow
                icon={Mail}
                label="Work email"
                value={personal.workEmail}
                valueClassName="break-all"
              />
              <DetailRow
                icon={Phone}
                label="Phone number"
                value={personal.phone}
              />
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <ShieldCheck size={18} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900">
                    Account access
                  </h3>
                  <p className="mt-1 text-sm leading-5 text-slate-600">
                    Your sign-in identity and role in PayrollPro.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-indigo-100 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-indigo-700">
                Employee
              </span>
            </div>
            {hasSeparateLoginEmail && (
              <div className="px-5 py-2 sm:px-6 sm:py-3">
                <DetailRow
                  icon={Mail}
                  label="Login email"
                  value={loginEmail}
                  valueClassName="break-all"
                />
              </div>
            )}
          </section>

          <p className="px-1 text-xs leading-5 text-slate-500">
            Role, department, employee ID, and other employment records are
            maintained by HR. Contact your HR team if any of those details need
            correction.
          </p>
        </div>
      </div>

      <ModalShell
        open={editing}
        onClose={closeEditor}
        title="Edit personal details"
        description="Update your name and contact number. Work and account details are managed by HR."
        eyebrow="My profile"
        size="lg"
        closeDisabled={savingProfile}
        footer={
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={closeEditor}
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="employee-profile-form"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
            >
              {savingProfile ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {savingProfile ? "Saving..." : "Save changes"}
            </button>
          </div>
        }
      >
        <form
          id="employee-profile-form"
          onSubmit={handleSaveProfile}
          className="space-y-4 p-5 sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="First name"
              value={form.firstName}
              onChange={updateFormField("firstName")}
              maxLength={80}
              autoComplete="given-name"
              required
            />
            <TextField
              label="Middle name"
              value={form.middleName}
              onChange={updateFormField("middleName")}
              maxLength={80}
              autoComplete="additional-name"
            />
            <TextField
              label="Last name"
              value={form.lastName}
              onChange={updateFormField("lastName")}
              maxLength={80}
              autoComplete="family-name"
              required
            />
            <TextField
              label="Phone number"
              type="tel"
              value={form.phone}
              onChange={updateFormField("phone")}
              maxLength={32}
              autoComplete="tel"
            />
          </div>
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500">
            Your work email and employment information are read-only here to
            keep account and payroll records consistent.
          </p>
        </form>
      </ModalShell>
    </div>
  );
};

export default EmployeeProfile;
