import { useLocation, useNavigate, NavLink } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useEffect } from "react";

const Navbar = ({ menuItems }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const { pathname } = useLocation();

  useEffect(() => {
    const activeItem = [...menuItems]
      .sort((a, b) => b.path.length === a.path.length)
      .find(
        (item) =>
          pathname === item.path || pathname.startsWith(`${item.path}/`),
      );
    document.title = activeItem?.name || "PayrollPro";
  }, [pathname, menuItems]);

  return (
    <>
      <div className="shrink-0">
        <aside className="relative overflow-hidden w-64 bg-gradient-to-b from-[#07132b] via-[#091836] to-[#050d1f] text-white h-screen sticky top-0 flex flex-col">
          {/* Background glow & wave lines */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 overflow-hidden">
            <div className="absolute -bottom-16 -left-10 h-56 w-72 rounded-full bg-blue-600/30 blur-3xl"></div>
            <svg
              className="absolute bottom-0 left-0 w-full opacity-35"
              viewBox="0 0 240 160"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M-10 130 C 40 90, 120 110, 250 40"
                stroke="#2563eb"
                strokeWidth="1.2"
              />
              <path
                d="M-10 140 C 50 98, 130 115, 250 52"
                stroke="#3b82f6"
                strokeWidth="1"
                opacity="0.7"
              />
              <path
                d="M-10 150 C 60 105, 140 120, 250 65"
                stroke="#1d4ed8"
                strokeWidth="1"
                opacity="0.5"
              />
              <path
                d="M-10 160 C 70 112, 150 125, 250 78"
                stroke="#60a5fa"
                strokeWidth="0.8"
                opacity="0.4"
              />
            </svg>
          </div>

          {/* Sidebar content (kept above the background) */}
          <div className="relative z-10 flex flex-col h-full">
            <h1 className="text-2xl font-bold m-4 text-center">
              Payroll<span className="text-blue-400">Pro</span>
            </h1>
            <div className="border-t border-slate-700/70 mb-3"></div>
            <nav className="sidebar-scroll flex-1 min-h-0 space-y-1.5 p-1">
              {menuItems.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-2.5 rounded-lg text-[13.5px] transition ${
                        isActive
                          ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-900/40"
                          : "text-slate-300 hover:bg-slate-800/70"
                      }`
                    }
                  >
                    <Icon size={18} />
                    <span>{item.name}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="border-t border-slate-700/70 mt-3">
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 text-[13.5px] text-red-400 hover:bg-slate-800/70 w-full px-4 py-2.5 rounded-lg transition cursor-pointer"
              >
                <LogOut size={18} />
                Logout
              </button>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
};

export default Navbar;
