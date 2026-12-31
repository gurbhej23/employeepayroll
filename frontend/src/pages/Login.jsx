import { useState } from "react";
import loginBg from "../assets/images/adminpanel.jpeg";
import { Eye, EyeOff } from "lucide-react";
import { loginAdmin } from "../services/authService";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError("");

      const response = await loginAdmin(email, password);

      if (!response.success) {
        setError(response.message || "Login Failed");
        return;
      }

      const role = response.user.roleName;

      if (!["ADMIN", "EMPLOYEE", "HR"].includes(role)) {
        setError("Access denied. Admin account required.");
        return;
      }

      login(response.accessToken, response.user);
      if (role === "ADMIN") {
        navigate("/admin/dashboard");
      } else if (role === "HR") {
        navigate("/hr/dashboard");
      } else if (role === "EMPLOYEE") {
        navigate("/employee/dashboard");
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to connect to the server",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    /* 1. grid-cols-2 splits the screen 50% / 50% on desktop */
    <div className="grid min-h-screen w-full lg:grid-cols-2">
      {/* LEFT HALF: Branded Visual Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:flex">
        <img
          src={loginBg}
          alt="Abstract dark slate waves"
          className="absolute inset-0 h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-900/40 to-slate-950/60" />

        {/* Brand Logo */}
        <div className="relative z-10 flex items-center gap-2.5 text-xl font-bold tracking-tight">
          PayrollPro
        </div>

        {/* Center Tagline */}
        <div className="relative z-10 max-w-md">
          <h2 className="text-3xl font-semibold leading-snug">
            Everything your workforce needs, in one place.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Manage employees, attendance, leaves and payroll through one secure
            platform
          </p>
        </div>

        {/* Bottom Copyright */}
        <div className="relative z-10 text-xs text-slate-400">
          © 2026 PayrollPro. All rights reserved.
        </div>
      </div>

      {/* RIGHT HALF: Centered White Form Panel */}
      <div className="flex items-center justify-center bg-white px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          {/* Single clean heading */}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Enter your credentials to access the dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                autoComplete="email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@company.com"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  autoComplete="current-password"
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 pr-14 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
