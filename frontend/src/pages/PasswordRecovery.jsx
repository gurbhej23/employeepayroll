import { useState } from "react";
import { ArrowLeft, KeyRound, MailCheck, ShieldCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import loginBg from "../assets/images/adminpanel.jpeg";
import {
  requestPasswordReset,
  resetPassword,
} from "../services/authService";

export default function PasswordRecovery() {
  const { token } = useParams();
  const isResetMode = Boolean(token);
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (isResetMode && newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = isResetMode
        ? await resetPassword(token, newPassword, confirmPassword)
        : await requestPasswordReset(email);
      setSuccess(response.message);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Unable to complete your request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen w-full bg-white lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:flex">
        <img
          src={loginBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-900/40 to-slate-950/60" />

        <div className="relative z-10 text-xl font-bold tracking-tight">
          PayrollPro
        </div>

        <div className="relative z-10 max-w-md">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-indigo-200 ring-1 ring-white/15">
            <ShieldCheck size={25} aria-hidden="true" />
          </div>
          <h2 className="text-3xl font-semibold leading-snug">
            Secure access to your workforce.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Reset your password through a private, time-limited link sent to
            your account email.
          </p>
        </div>

        <div className="relative z-10 text-xs text-slate-400">
          © 2026 PayrollPro. All rights reserved.
        </div>
      </section>

      <main className="flex items-center justify-center bg-slate-50 px-5 py-10 sm:px-10 lg:bg-white">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-700"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to sign in
          </Link>

          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            {isResetMode ? (
              <KeyRound size={23} aria-hidden="true" />
            ) : (
              <MailCheck size={23} aria-hidden="true" />
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isResetMode ? "Choose a new password" : "Forgot your password?"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {isResetMode
              ? "Create a new password with at least 8 characters."
              : "Enter your account email and we’ll send you a secure password reset link."}
          </p>

          {success ? (
            <div
              role="status"
              className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800"
            >
              <p>{success}</p>
              {!isResetMode && (
                <p className="mt-2 text-emerald-700">
                  Check your inbox and spam folder. The link expires in one
                  hour.
                </p>
              )}
              {isResetMode && (
                <Link
                  to="/"
                  className="mt-3 inline-flex font-semibold text-indigo-700 hover:text-indigo-800"
                >
                  Return to sign in
                </Link>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              {!isResetMode ? (
                <label className="block">
                  <span className="block text-sm font-medium text-slate-700">
                    Email address
                  </span>
                  <input
                    type="email"
                    name="email"
                    value={email}
                    autoComplete="email"
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="example@company.com"
                    required
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
                  />
                </label>
              ) : (
                <>
                  <label className="block">
                    <span className="block text-sm font-medium text-slate-700">
                      New password
                    </span>
                    <input
                      type="password"
                      name="newPassword"
                      value={newPassword}
                      autoComplete="new-password"
                      onChange={(event) => setNewPassword(event.target.value)}
                      minLength={8}
                      required
                      className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-sm font-medium text-slate-700">
                      Confirm new password
                    </span>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={confirmPassword}
                      autoComplete="new-password"
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      minLength={8}
                      required
                      className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10"
                    />
                  </label>
                </>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : isResetMode
                    ? "Reset password"
                    : "Send reset link"}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
