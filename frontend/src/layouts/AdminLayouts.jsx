import { Outlet } from "react-router-dom";
// import { useAuth } from "../context/AuthContext";
// import { Bell } from "lucide-react";
import Navbar from "../components/navbar/Navbar";
import {
  Banknote,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  Folder,
  Landmark,
  LayoutDashboard,
  Settings,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
const menuItems = [
  { name: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Employees", path: "/admin/employees", icon: Users },
  { name: "Approvals", path: "/admin/approvals", icon: UserCheck },
  { name: "Departments", path: "/admin/departments", icon: Building2 },
  { name: "Attendance", path: "/admin/attendance", icon: CalendarCheck },
  { name: "Leaves", path: "/admin/leaves", icon: CalendarDays },
  { name: "Payroll", path: "/admin/payroll", icon: Banknote },
  { name: "Salary Structure", path: "/admin/salary", icon: Wallet },
  { name: "Documents", path: "/admin/documents", icon: Folder },
  { name: "Bank Details", path: "/admin/bank-details", icon: Landmark },
  { name: "Holidays", path: "/admin/holidays", icon: CalendarDays },
  { name: "Reports", path: "/admin/reports", icon: ChartNoAxesCombined },
  { name: "Settings", path: "/admin/settings", icon: Settings },
];

const AdminLayouts = () => {
  // const { user } = useAuth();

  return (
    <>
        <div className="flex min-h-screen bg-slate-50">
        {/* Sidebar */}
        <Navbar menuItems={menuItems} />

        {/* Main Section */}
        <div className="min-w-0 flex-1">
          {/* Navbar */}
          {/* <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 xl:px-8">
            <h2 className="text-[17px] font-semibold text-slate-800">
              Welcome Back, Admin
            </h2>

            <div className="flex items-center gap-3">
              <button className="text-slate-500">
                <Bell size={20} />
              </button>

              <div className="text-right leading-tight">
                <p className="text-[13px] font-semibold text-slate-800">
                  {user?.fullName || "Administrator"}
                </p>

                <p className="text-[11px] text-slate-500">Administrator</p>
              </div>
            </div>
          </header> */}

          {/* Page Content */}
          <main className="min-w-0 p-4 sm:p-6 xl:p-5">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
};

export default AdminLayouts;
