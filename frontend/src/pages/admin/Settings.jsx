import { useEffect, useState } from "react";
import {
  Building2,
  Wallet,
  Clock,
  CalendarDays,
  ShieldCheck,
  Settings as SettingsIcon,
  Info,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Button, Card, FormField, Input, Notice } from "../../components/ui";
import PageHeader from "../../components/ui/PageHeader";

const defaultAttendanceSettings = {
  officeStartTime: "09:00",
  officeEndTime: "18:00",
  gracePeriodMinutes: 15,
  requiredDailyWorkingHours: 9,
  halfDayCheckInCutoff: "13:00",
  attendanceFinalizationTime: "18:15",
  timezone: "Asia/Kolkata",
  workingDays: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"],
};

const weekdays = [
  ["MONDAY", "Monday"],
  ["TUESDAY", "Tuesday"],
  ["WEDNESDAY", "Wednesday"],
  ["THURSDAY", "Thursday"],
  ["FRIDAY", "Friday"],
  ["SATURDAY", "Saturday"],
  ["SUNDAY", "Sunday"],
];

const tabs = [
  { id: "company", label: "Company Profile", icon: Building2 },
  { id: "payroll", label: "Payroll", icon: Wallet },
  { id: "attendance", label: "Attendance", icon: Clock },
  { id: "leave", label: "Leave", icon: CalendarDays },
  { id: "security", label: "Security", icon: ShieldCheck },
];

const SectionHeading = ({ title, description, icon: Icon }) => (
  <div className="mb-6 flex items-start gap-3 border-b border-slate-100 pb-5">
    {Icon && (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        <Icon size={19} />
      </div>
    )}
    <div className="min-w-0">
      <h2 className="text-lg font-bold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>
    </div>
  </div>
);

const Field = ({
  label,
  type = "text",
  placeholder,
  defaultValue,
  children,
}) => (
  <FormField label={label}>
    {children || (
      <Input
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
      />
    )}
  </FormField>
);

const Toggle = ({ label, description, defaultChecked = false }) => {
  const [enabled, setEnabled] = useState(defaultChecked);

  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-4 last:border-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">{description}</p>
      </div>

      <button
        type="button"
        onClick={() => setEnabled(!enabled)}
        aria-pressed={enabled}
        aria-label={`${label}: ${enabled ? "enabled" : "disabled"}`}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          enabled ? "bg-indigo-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
            enabled ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
};

const Settings = () => {
  const { accessToken } = useAuth();
  const [activeTab, setActiveTab] = useState("company");
  const [attendanceSettings, setAttendanceSettings] = useState(
    defaultAttendanceSettings,
  );
  const [attendanceSettingsLoading, setAttendanceSettingsLoading] =
    useState(false);
  const [attendanceSettingsSaving, setAttendanceSettingsSaving] =
    useState(false);
  const [attendanceSettingsMessage, setAttendanceSettingsMessage] =
    useState(null);
  const activeTabDetails = tabs.find((tab) => tab.id === activeTab);
  const activeLabel = activeTabDetails?.label;

  useEffect(() => {
    let active = true;
    const loadAttendanceSettings = async () => {
      setAttendanceSettingsLoading(true);
      try {
        const response = await api.get("/attendance/settings", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!active) return;
        setAttendanceSettings({
          ...defaultAttendanceSettings,
          ...response.data.settings,
          workingDays:
            response.data.settings?.workingDays ||
            defaultAttendanceSettings.workingDays,
        });
      } catch (error) {
        if (!active) return;
        setAttendanceSettingsMessage({
          type: "error",
          text:
            error.response?.data?.message ||
            "Could not load attendance settings.",
        });
      } finally {
        if (active) setAttendanceSettingsLoading(false);
      }
    };

    if (accessToken) {
      Promise.resolve().then(() => {
        if (active) loadAttendanceSettings();
      });
    }

    return () => {
      active = false;
    };
  }, [accessToken]);

  const updateAttendanceSetting = (field, value) => {
    setAttendanceSettings((current) => ({ ...current, [field]: value }));
  };

  const toggleWorkingDay = (day) => {
    setAttendanceSettings((current) => {
      const isSelected = current.workingDays.includes(day);
      const workingDays = isSelected
        ? current.workingDays.filter((item) => item !== day)
        : [...current.workingDays, day];
      return { ...current, workingDays };
    });
  };

  const saveAttendanceSettings = async () => {
    setAttendanceSettingsSaving(true);
    setAttendanceSettingsMessage(null);
    try {
      const response = await api.put(
        "/attendance/settings",
        attendanceSettings,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      setAttendanceSettings({
        ...defaultAttendanceSettings,
        ...response.data.settings,
      });
      setAttendanceSettingsMessage({
        type: "success",
        text: response.data.message || "Attendance settings saved.",
      });
    } catch (error) {
      setAttendanceSettingsMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Could not save attendance settings.",
      });
    } finally {
      setAttendanceSettingsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="System Settings"
        description="Configure company information and payroll system preferences."
        icon={SettingsIcon}
      />

      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:p-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
          <Info size={18} />
        </div>
        <div>
          <p className="text-sm font-semibold text-blue-900">
            Settings configuration
          </p>
          <p className="mt-1 max-w-4xl text-xs leading-5 text-blue-700">
            Attendance rules are loaded from and saved to your backend. Other
            sections are not connected to settings storage yet.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <Card as="aside" className="h-fit overflow-hidden p-0 lg:sticky lg:top-5">
          <div className="bg-linear-to-br from-slate-900 via-slate-900 to-indigo-900 px-4 py-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-indigo-200 ring-1 ring-white/10">
                <SettingsIcon size={19} />
              </div>
              <div>
                <p className="text-sm font-bold">Settings Center</p>
                <p className="mt-0.5 text-xs text-slate-300">Admin workspace</p>
              </div>
            </div>
          </div>
          <div className="space-y-1 p-3">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-pressed={active}
                  className={`group flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${active ? "border-indigo-100 bg-indigo-50 text-indigo-700 shadow-sm" : "border-transparent text-slate-600 hover:border-slate-100 hover:bg-slate-50"}`}
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${active ? "bg-white text-indigo-600 shadow-sm" : "bg-slate-50 text-slate-500 group-hover:bg-white"}`}>
                    <Icon size={17} />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-semibold">{tab.label}</span>
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="relative min-w-0 overflow-hidden p-0">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-indigo-500" />
          <div className="p-5 sm:p-7">
          {activeTab === "company" && (
            <>
              <SectionHeading
                title="Company Profile"
                description="Manage your organization's basic information."
                icon={Building2}
              />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="Company Name" placeholder="Enter company name" />
                <Field
                  label="Company Email"
                  type="email"
                  placeholder="company@example.com"
                />
                <Field label="Phone Number" placeholder="Enter phone number" />
                <Field label="Website" placeholder="https://example.com" />
                <Field label="GST Number" placeholder="Enter GST number" />
                <Field label="PAN Number" placeholder="Enter PAN number" />
                <div className="sm:col-span-2">
                  <Field
                    label="Company Address"
                    placeholder="Enter complete company address"
                  />
                </div>
                <Field label="City" placeholder="Enter city" />
                <Field label="Postal Code" placeholder="Enter postal code" />
                <Field label="Country" defaultValue="India" />
                <Field label="Currency">
                    <select className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
                    <option value="INR">INR - Indian Rupee</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                  </select>
                </Field>
              </div>
            </>
          )}

          {activeTab === "payroll" && (
            <>
              <SectionHeading
                title="Payroll Settings"
                description="Configure your payroll processing preferences."
                icon={Wallet}
              />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="Payroll Frequency">
                  <select className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
                    <option>Monthly</option>
                    <option>Weekly</option>
                    <option>Biweekly</option>
                  </select>
                </Field>
                <Field
                  label="Payroll Processing Day"
                  type="number"
                  defaultValue="1"
                />
                <Field label="Default Currency">
                  <select className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
                    <option>INR</option>
                    <option>USD</option>
                    <option>EUR</option>
                  </select>
                </Field>
                <Field
                  label="Salary Payment Day"
                  type="number"
                  defaultValue="30"
                />
              </div>
              <div className="mt-7">
                <h3 className="mb-2 text-sm font-bold text-slate-800">
                  Payroll Preferences
                </h3>
                <Toggle
                  label="Enable automatic payroll calculation"
                  description="Automatically calculate payroll using salary structures."
                  defaultChecked
                />
                <Toggle
                  label="Require payroll approval"
                  description="Require authorized approval before payment."
                  defaultChecked
                />
                <Toggle
                  label="Enable payslip generation"
                  description="Generate employee payslips after payroll approval."
                  defaultChecked
                />
              </div>
            </>
          )}

          {activeTab === "attendance" && (
            <>
              <SectionHeading
                title="Attendance Settings"
                description="Configure employee working hours and attendance rules."
                icon={Clock}
              />
              {attendanceSettingsLoading ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  Loading attendance settings...
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field label="Office Start Time" type="time">
                    <Input
                      type="time"
                      value={attendanceSettings.officeStartTime}
                      onChange={(event) =>
                        updateAttendanceSetting("officeStartTime", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Office End Time" type="time">
                    <Input
                      type="time"
                      value={attendanceSettings.officeEndTime}
                      onChange={(event) =>
                        updateAttendanceSetting("officeEndTime", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Grace Period (Minutes)" type="number">
                    <Input
                      type="number"
                      min="0"
                      max="240"
                      value={attendanceSettings.gracePeriodMinutes}
                      onChange={(event) =>
                        updateAttendanceSetting("gracePeriodMinutes", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Required Daily Working Hours" type="number">
                    <Input
                      type="number"
                      min="1"
                      max="24"
                      step="0.25"
                      value={attendanceSettings.requiredDailyWorkingHours}
                      onChange={(event) =>
                        updateAttendanceSetting("requiredDailyWorkingHours", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Half-Day Check-In Cutoff" type="time">
                    <Input
                      type="time"
                      value={attendanceSettings.halfDayCheckInCutoff}
                      onChange={(event) =>
                        updateAttendanceSetting("halfDayCheckInCutoff", event.target.value)
                      }
                    />
                    <p className="mt-1 text-xs text-slate-500">
                      Check-ins after this time are half-day when at least 4.5 hours are worked. Less than 4.5 hours is absent.
                    </p>
                  </Field>
                  <Field label="Attendance Finalization Time" type="time">
                    <Input
                      type="time"
                      value={attendanceSettings.attendanceFinalizationTime}
                      onChange={(event) =>
                        updateAttendanceSetting("attendanceFinalizationTime", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Office Timezone">
                    <Input
                      value={attendanceSettings.timezone}
                      onChange={(event) =>
                        updateAttendanceSetting("timezone", event.target.value)
                      }
                      placeholder="Asia/Kolkata"
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Weekly Working Days
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {weekdays.map(([value, label]) => {
                        const selected = attendanceSettings.workingDays.includes(value);
                        return (
                          <Button
                            key={value}
                            variant={selected ? "subtle" : "secondary"}
                            size="sm"
                            aria-pressed={selected}
                            onClick={() => toggleWorkingDay(value)}
                          >
                            {label}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
              {attendanceSettingsMessage && (
                <Notice type={attendanceSettingsMessage.type === "error" ? "error" : "success"} className="mt-5">
                  {attendanceSettingsMessage.text}
                </Notice>
              )}
            </>
          )}

          {activeTab === "leave" && (
            <>
              <SectionHeading
                title="Leave Settings"
                description="Configure general employee leave preferences."
                icon={CalendarDays}
              />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="Leave Year Starts">
                  <select className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
                    <option>January</option>
                    <option>April</option>
                    <option>July</option>
                  </select>
                </Field>
                <Field
                  label="Maximum Consecutive Leave Days"
                  type="number"
                  defaultValue="15"
                />
              </div>
              <div className="mt-7">
                <Toggle
                  label="Require leave approval"
                  description="Leave applications must be reviewed before approval."
                  defaultChecked
                />
                <Toggle
                  label="Allow leave cancellation"
                  description="Allow employees to cancel pending leave applications."
                  defaultChecked
                />
                <Toggle
                  label="Allow employees to edit pending leaves"
                  description="Allow changes to pending leave applications."
                  defaultChecked
                />
              </div>
            </>
          )}

          {activeTab === "security" && (
            <>
              <SectionHeading
                title="Security Settings"
                description="Configure account security and authentication preferences."
                icon={ShieldCheck}
              />
              <div className="space-y-1">
                <Toggle
                  label="Require strong passwords"
                  description="Encourage complex passwords for user accounts."
                  defaultChecked
                />
                <Toggle
                  label="Require password change on first login"
                  description="Ask new employees to change temporary passwords."
                  defaultChecked
                />
                <Toggle
                  label="Enable email verification"
                  description="Require email verification for user accounts."
                  defaultChecked
                />
                <Toggle
                  label="Enable account login notifications"
                  description="Notify users about account login activity."
                />
              </div>
              <div className="mt-7 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    className="mt-0.5 text-amber-600"
                    size={20}
                  />
                  <div>
                    <h3 className="text-sm font-bold text-amber-900">
                      Security reminder
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-amber-700">
                      Authentication and authorization must always be enforced
                      by your backend, regardless of these interface settings.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="mt-8 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold text-slate-700">
                {activeLabel} preferences
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Review options for the selected section.
              </p>
            </div>
            {activeTab === "attendance" ? (
              <Button
                type="button"
                onClick={saveAttendanceSettings}
                loading={attendanceSettingsSaving}
                disabled={attendanceSettingsLoading}
              >
                {attendanceSettingsSaving ? "Saving..." : "Save Attendance Settings"}
              </Button>
            ) : (
              <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-500">
                <Info size={15} />
                Save integration pending
              </div>
            )}
          </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
