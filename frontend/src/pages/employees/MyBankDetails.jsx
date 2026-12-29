
import { useCallback, useEffect, useState } from "react";
import {
  Landmark,
  ShieldCheck,
  ShieldAlert,
  Plus,
  Pencil,
  RefreshCw,
  X,
  CheckCircle,
  XCircle,
  CreditCard,
  LockKeyhole,
  Building2,
  User,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Select, StatCard } from "../../components/ui";
import PageHeader, { PageHeaderAction } from "../../components/ui/PageHeader";

const emptyForm = {
  accountHolderName: "",
  accountNumber: "",
  bankName: "",
  branchName: "",
  ifscCode: "",
  accountType: "SAVINGS",
};

const accountTypeOptions = [
  { value: "SAVINGS", label: "Savings" },
  { value: "CURRENT", label: "Current" },
];

const MyBankDetails = () => {
  const { accessToken } = useAuth();

  const [bankDetails, setBankDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [toast, setToast] = useState(null);

  const headers = {
    Authorization: `Bearer ${accessToken}`,
  };

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, [setToast]);

  const fetchBankDetails = useCallback(async () => {
    try {
      setLoading(true);

      const response = await api.get("/bank-details/my", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      setBankDetails(response.data.bankDetails || null);
    } catch (error) {
      if (error.response?.status === 404) {
        setBankDetails(null);
      } else {
        notify(
          error.response?.data?.message || "Unable to load bank details",
          "error"
        );
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken, notify, setBankDetails, setLoading]);

  useEffect(() => {
    if (!accessToken) return undefined;

    let isActive = true;
    Promise.resolve().then(() => {
      if (isActive) void fetchBankDetails();
    });

    return () => {
      isActive = false;
    };
  }, [accessToken, fetchBankDetails]);

  const openAddModal = () => {
    setIsEditing(false);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = () => {
    setIsEditing(true);

    setForm({
      accountHolderName: bankDetails.accountHolderName || "",
      // The backend masks the account number. Leave blank to preserve it.
      accountNumber: "",
      bankName: bankDetails.bankName || "",
      branchName: bankDetails.branchName || "",
      ifscCode: bankDetails.ifscCode || "",
      accountType: bankDetails.accountType || "SAVINGS",
    });

    setShowModal(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: name === "ifscCode" ? value.toUpperCase() : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.accountHolderName.trim() ||
      !form.bankName.trim() ||
      !form.ifscCode.trim()
    ) {
      notify("Please fill in all required fields", "error");
      return;
    }

    if (!isEditing && !form.accountNumber.trim()) {
      notify("Please enter your account number", "error");
      return;
    }

    if (form.accountNumber && !/^\d{9,18}$/.test(form.accountNumber.trim())) {
      notify("Account number must contain 9 to 18 digits", "error");
      return;
    }

    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifscCode.trim())) {
      notify("Please enter a valid IFSC code", "error");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        accountHolderName: form.accountHolderName.trim(),
        bankName: form.bankName.trim(),
        branchName: form.branchName.trim(),
        ifscCode: form.ifscCode.trim(),
        accountType: form.accountType,
      };

      // Only send account number when adding or when changing it.
      if (form.accountNumber.trim()) {
        payload.accountNumber = form.accountNumber.trim();
      }

      if (isEditing) {
        await api.put("/bank-details/my", payload, { headers });
        notify("Bank details updated. Verification is required again.");
      } else {
        await api.post(
          "/bank-details/my",
          payload,
          { headers }
        );
        notify("Bank details added successfully");
      }

      setShowModal(false);
      setForm(emptyForm);
      await fetchBankDetails();
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to save bank details",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const verified = bankDetails?.isVerified;

  return (
    <div className="space-y-7 pb-3">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed right-5 top-5 z-[100] flex items-center gap-3 rounded-xl px-5 py-4 text-sm font-semibold text-white shadow-xl ${
            toast.type === "error" ? "bg-red-600" : "bg-emerald-600"
          }`}
        >
          {toast.type === "error" ? (
            <XCircle size={20} />
          ) : (
            <CheckCircle size={20} />
          )}
          {toast.message}
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="cursor-pointer rounded-md p-1 transition hover:bg-white/15"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Header */}
      <PageHeader
        eyebrow="Employee Self Service"
        title="My Bank Details"
        description="Manage the account used for your salary deposits and keep your banking information up to date."
        icon={LockKeyhole} 
        actions={
          <>
            <PageHeaderAction
              icon={RefreshCw}
              loading={loading}
              onClick={fetchBankDetails}
              aria-label="Refresh bank details"
              className="cursor-pointer"
            >
              Refresh
            </PageHeaderAction>
            <PageHeaderAction
              icon={bankDetails ? Pencil : Plus}
              variant="primary"
              disabled={loading}
              onClick={bankDetails ? openEditModal : openAddModal}
              className="cursor-pointer"
            >
              {bankDetails ? "Edit Details" : "Add Bank Details"}
            </PageHeaderAction>
          </>
        }
      />

      {/* Security banner */}
      <section className="flex flex-col gap-4 rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50 via-white to-sky-50 p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-white text-indigo-600 shadow-sm">
          <ShieldCheck size={23} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-900">
            Your banking information is protected
          </h3>
          <p className="mt-1 max-w-4xl text-sm leading-6 text-slate-600">
            Your account number is masked when displayed. Changes to your bank information require verification again by the Admin team.
          </p>
        </div>
      </section>

      {loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-16 text-slate-500 shadow-sm">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <RefreshCw className="animate-spin" size={22} />
          </div>
          <span className="text-sm font-medium">Loading bank details...</span>
        </div>
      ) : !bankDetails ? (
        /* Empty state */
        <section className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center shadow-sm sm:px-8">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600">
            <Landmark size={30} />
          </div>

          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            No Bank Details Added
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Add your bank account information to help your company process
            salary payments.
          </p>

          <button
            type="button"
            onClick={openAddModal}
            className="mt-6 inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200"
          >
            <Plus size={18} />
            Add Bank Details
          </button>
        </section>
      ) : (
        <>
          <section aria-labelledby="bank-overview-title">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 id="bank-overview-title" className="text-lg font-bold text-slate-900">
                  Account Overview
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your salary account at a glance.
                </p>
              </div>
              <span className="hidden shrink-0 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 sm:inline-flex">
                Personal Summary
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                title="Verification Status"
                value={verified ? "Verified" : "Pending"}
                description={verified ? "Confirmed by the Admin team" : "Awaiting Admin verification"}
                icon={verified ? CheckCircle : ShieldAlert}
                color={verified ? "green" : "amber"}
              />
              <StatCard
                title="Bank Name"
                value={bankDetails.bankName || "—"}
                description={bankDetails.branchName || "Registered salary bank"}
                icon={Landmark}
                color="indigo"
              />
              <StatCard
                title="Account Type"
                value={bankDetails.accountType || "—"}
                description="Used for salary deposits"
                icon={CreditCard}
                color="blue"
              />
            </div>
          </section>

          {/* Details */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Account Information
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your registered salary account details.
                </p>
              </div>

              <button
                type="button"
                onClick={openEditModal}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg p-2 transition text-amber-600 hover:bg-amber-50"
              >
                <Pencil size={16} />
                Edit Details
              </button>
            </div>

            <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
              <InfoItem
                icon={User}
                label="Account Holder Name"
                value={bankDetails.accountHolderName}
              />
              <InfoItem
                icon={Building2}
                label="Bank Name"
                value={bankDetails.bankName}
              />
              <InfoItem
                icon={CreditCard}
                label="Account Number"
                value={bankDetails.accountNumber}
              />
              <InfoItem
                icon={Landmark}
                label="Account Type"
                value={bankDetails.accountType}
              />
              <InfoItem
                icon={Building2}
                label="Branch Name"
                value={bankDetails.branchName || "Not provided"}
              />
              <InfoItem
                icon={ShieldCheck}
                label="IFSC Code"
                value={bankDetails.ifscCode}
              />
            </div>

            <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
              <p className="text-xs leading-5 text-slate-500">
                {verified
                  ? "Your bank details have been verified by the Admin team."
                  : "Your bank details are awaiting verification. Contact HR/Admin if verification is delayed."}
              </p>

              {bankDetails.verifiedAt && (
                <p className="mt-1 text-xs text-slate-500">
                  Verified on:{" "}
                  {new Date(bankDetails.verifiedAt).toLocaleDateString("en-IN")}
                </p>
              )}
            </div>
          </section>
        </>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="my-auto flex max-h-[min(90vh,860px)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-7 sm:py-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                  <Landmark size={21} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-600">
                    Employee Self Service
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                    {isEditing ? "Update Bank Details" : "Add Bank Details"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    Enter your accurate bank account information.
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close bank details dialog"
                onClick={() => setShowModal(false)}
                className="shrink-0 cursor-pointer rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-7">
                <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Account Holder Name *" id="account-holder-name">
                  <input
                    id="account-holder-name"
                    required
                    name="accountHolderName"
                    value={form.accountHolderName}
                    onChange={handleChange}
                    placeholder="Enter account holder name"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </FormField>

                <FormField label="Bank Name *" id="bank-name">
                  <input
                    id="bank-name"
                    required
                    name="bankName"
                    value={form.bankName}
                    onChange={handleChange}
                    placeholder="Enter bank name"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </FormField>

                <FormField
                  label={`Account Number ${isEditing ? "(Optional)" : "*"}`}
                  id="account-number"
                >
                  <input
                    id="account-number"
                    required={!isEditing}
                    name="accountNumber"
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    value={form.accountNumber}
                    onChange={handleChange}
                    placeholder={
                      isEditing
                        ? "Leave blank to keep existing number"
                        : "Enter account number"
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </FormField>

                <FormField label="IFSC Code *" id="ifsc-code">
                  <input
                    id="ifsc-code"
                    required
                    name="ifscCode"
                    value={form.ifscCode}
                    onChange={handleChange}
                    placeholder="e.g. SBIN0001234"
                    maxLength={11}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm uppercase tracking-wide text-slate-700 outline-none transition placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </FormField>

                <FormField label="Branch Name" id="branch-name">
                  <input
                    id="branch-name"
                    name="branchName"
                    value={form.branchName}
                    onChange={handleChange}
                    placeholder="Enter branch name"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  />
                </FormField>

                <FormField label="Account Type *" id="account-type">
                  <Select
                    id="account-type"
                    value={form.accountType}
                    onChange={(accountType) =>
                      setForm((previous) => ({ ...previous, accountType }))
                    }
                    options={accountTypeOptions}
                    ariaLabel="Select account type"
                  />
                </FormField>
                </div>

                {isEditing && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <div className="flex gap-3">
                      <ShieldAlert
                        size={20}
                        className="mt-0.5 shrink-0 text-amber-600"
                      />
                      <p className="text-sm leading-6 text-amber-800">
                        Updating your bank details will reset verification. The Admin team must verify the updated information again. Leave the account number blank if it has not changed.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-11 cursor-pointer rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <RefreshCw size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={17} />
                      {isEditing ? "Save Changes" : "Add Bank Details"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const InfoItem = ({ icon: Icon, label, value }) => (
  <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 hover:shadow-sm">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
      <Icon size={18} />
    </div>
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 break-words text-sm font-semibold text-slate-900 ${label === "Account Number" || label === "IFSC Code" ? "tabular-nums tracking-wide" : ""}`}>
        {value || "—"}
      </p>
    </div>
  </div>
);

const FormField = ({ label, id, children }) => (
  <div>
    <label htmlFor={id} className="mb-2 block text-sm font-semibold text-slate-700">
      {label}
    </label>
    {children}
  </div>
);

export default MyBankDetails;
